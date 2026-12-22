import concurrent.futures
import csv
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
BASE = str(ROOT / ".local" / "import")
TEXTS = os.path.join(BASE, "texts")
CATALOG_CSV = os.path.join(BASE, "pg_catalog.csv")
TARGET = 1000
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"

os.makedirs(TEXTS, exist_ok=True)
catalog_path = os.path.join(BASE, "catalog.json")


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


def load_candidates():
    rows = []
    with open(CATALOG_CSV, encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            text_id = (row.get("Text#") or "").strip()
            if not text_id.isdigit():
                continue
            if (row.get("Type") or "").strip() != "Text":
                continue
            if "en" not in (row.get("Language") or ""):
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
    rows.sort(key=lambda item: int(item["id"]))
    return rows


def download_one(row):
    text_id = row["id"]
    path = os.path.join(TEXTS, f"{text_id}.txt")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return row, True, os.path.getsize(path)
    url = f"https://www.gutenberg.org/cache/epub/{text_id}/pg{text_id}.txt"
    tmp = path + ".part"
    for attempt in range(1, 4):
        result = curl([
            "--connect-timeout", "20",
            "--retry", "2",
            "--retry-delay", "2",
            "--max-filesize", "2000000",
            "--speed-limit", "20000",
            "--speed-time", "30",
            "-o", tmp,
            "-w", "%{http_code} %{size_download}",
            url,
        ], timeout=90)
        if result.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 1000:
            try:
                with open(tmp, "rb") as handle:
                    head = handle.read(300).lower()
                if b"<html" in head or b"<!doctype html" in head:
                    raise ValueError("html response")
                os.replace(tmp, path)
                return row, True, os.path.getsize(path)
            except Exception as exc:
                print(f"download {text_id} invalid: {exc}", flush=True)
        if os.path.exists(tmp):
            try:
                os.remove(tmp)
            except OSError:
                pass
        print(f"download {text_id} attempt {attempt} failed: rc={result.returncode} {result.stdout.strip()}", flush=True)
        if result.returncode == 63:
            break
        time.sleep(2 * attempt)
    return row, False, 0


def build_catalog_entry(row):
    tags = []
    for value in row["bookshelves"] + row["subjects"]:
        if value and value not in tags:
            tags.append(value)
        if len(tags) >= 12:
            break
    return {
        "sourceId": row["id"],
        "title": row["title"],
        "authors": row["authors"],
        "language": "en",
        "description": "",
        "subjects": row["subjects"],
        "bookshelves": row["bookshelves"],
        "downloadUrl": f"https://www.gutenberg.org/ebooks/{row['id']}",
        "coverUrl": None,
        "textFile": f"texts/{row['id']}.txt",
    }


def main():
    candidates = load_candidates()
    print(f"candidates={len(candidates)}", flush=True)
    successes = []
    index = 0
    batch_size = 100
    while len(successes) < TARGET and index < len(candidates):
        batch = candidates[index:index + batch_size]
        index += batch_size
        with concurrent.futures.ThreadPoolExecutor(max_workers=16) as executor:
            futures = [executor.submit(download_one, row) for row in batch]
            for future in concurrent.futures.as_completed(futures):
                row, ok, size = future.result()
                if not ok:
                    continue
                successes.append((row, size))
                if len(successes) >= TARGET:
                    break
        # 保持文本 ID 顺序，方便排查
        successes.sort(key=lambda item: int(item[0]["id"]))
        catalog = [build_catalog_entry(row) for row, _ in successes[:TARGET]]
        with open(catalog_path, "w", encoding="utf-8") as handle:
            json.dump(catalog, handle, ensure_ascii=False, indent=2)
        total_mb = sum(size for _, size in successes[:TARGET]) / 1024 / 1024
        print(f"progress: {len(successes)}/{TARGET}, total={total_mb:.1f} MB, next_row={index}", flush=True)
    print(f"DONE: {len(successes)} books downloaded", flush=True)


if __name__ == "__main__":
    main()
