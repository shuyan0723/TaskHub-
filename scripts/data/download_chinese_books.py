import concurrent.futures
import csv
import json
import os
from pathlib import Path
import re
import subprocess
import time

ROOT = Path(__file__).resolve().parents[2]
BASE = str(ROOT / ".local" / "import")
TEXTS = os.path.join(BASE, "texts")
CATALOG_PATH = os.path.join(BASE, "catalog.json")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"

os.makedirs(TEXTS, exist_ok=True)


def curl(args, timeout=90):
    return subprocess.run(
        ["curl.exe", "-s", "-L", "--max-time", str(timeout), "-A", UA] + args,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def clean_author(value):
    value = re.sub(r",\s*\d{3,4}\??(?:\s*BCE)?\s*-\s*\d{3,4}\??(?:\s*BCE)?", "", value)
    value = re.sub(r"\s*\[[^\]]+\]\s*$", "", value)
    return value.strip()


def split_field(value):
    return [part.strip() for part in (value or "").split(";") if part.strip()]


def load_chinese_rows(existing_ids):
    rows = []
    with open(os.path.join(BASE, "pg_catalog.csv"), encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            text_id = (row.get("Text#") or "").strip()
            language = (row.get("Language") or "").lower()
            if not text_id.isdigit() or text_id in existing_ids:
                continue
            if (row.get("Type") or "").strip() != "Text":
                continue
            if "zh" not in language:
                continue
            title = (row.get("Title") or "").replace("\r\n", " ").replace("\n", " ").strip()
            if not title:
                continue
            rows.append({
                "id": text_id,
                "title": title,
                "authors": [clean_author(a) for a in split_field(row.get("Authors")) if clean_author(a)],
                "bookshelves": [re.sub(r"^Category:\s*", "", b) for b in split_field(row.get("Bookshelves"))],
                "subjects": split_field(row.get("Subjects")),
            })
    return rows


def download_one(row):
    text_id = row["id"]
    path = os.path.join(TEXTS, f"{text_id}.txt")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return row, True
    url = f"https://www.gutenberg.org/cache/epub/{text_id}/pg{text_id}.txt"
    tmp = path + ".part"
    result = curl([
        "--connect-timeout", "20",
        "--retry", "2",
        "--retry-delay", "2",
        "--max-filesize", "6000000",
        "--speed-limit", "10000",
        "--speed-time", "30",
        "-o", tmp,
        "-w", "%{http_code} %{size_download}",
        url,
    ], timeout=120)
    if result.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 1000:
        try:
            with open(tmp, "rb") as handle:
                head = handle.read(300).lower()
            if b"<html" in head or b"<!doctype html" in head:
                raise ValueError("html response")
            os.replace(tmp, path)
            return row, True
        except Exception as exc:
            print(f"{text_id} invalid: {exc}", flush=True)
    if os.path.exists(tmp):
        try:
            os.remove(tmp)
        except OSError:
            pass
    print(f"{text_id} failed rc={result.returncode} {result.stdout.strip()}", flush=True)
    return row, False


def build_entry(row):
    return {
        "sourceId": row["id"],
        "title": row["title"],
        "authors": row["authors"],
        "language": "zh",
        "description": "",
        "subjects": row["subjects"],
        "bookshelves": row["bookshelves"],
        "downloadUrl": f"https://www.gutenberg.org/ebooks/{row['id']}",
        "coverUrl": None,
        "textFile": f"texts/{row['id']}.txt",
    }


def main():
    existing = json.load(open(CATALOG_PATH, encoding="utf-8"))
    existing_ids = {item["sourceId"] for item in existing}
    candidates = load_chinese_rows(existing_ids)
    print(f"chinese candidates={len(candidates)} existing={len(existing)}", flush=True)
    successes = []
    index = 0
    batch_size = 50
    while index < len(candidates):
        batch = candidates[index:index + batch_size]
        index += batch_size
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as executor:
            futures = [executor.submit(download_one, row) for row in batch]
            for future in concurrent.futures.as_completed(futures):
                row, ok = future.result()
                if ok:
                    successes.append(build_entry(row))
        print(f"chinese progress {len(successes)}/{len(candidates)} next={index}", flush=True)
    merged = existing + successes
    with open(CATALOG_PATH, "w", encoding="utf-8") as handle:
        json.dump(merged, handle, ensure_ascii=False, indent=2)
    print(f"DONE chinese={len(successes)} total={len(merged)}", flush=True)


if __name__ == "__main__":
    main()
