import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import time

ROOT = Path(__file__).resolve().parents[2]
BASE = str(ROOT / ".local")
CATALOG = os.path.join(BASE, "import", "catalog.json")
COVERS = os.path.join(BASE, "storage", "covers")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"
os.makedirs(COVERS, exist_ok=True)


def download(entry):
    sid = entry["sourceId"]
    path = os.path.join(COVERS, f"{sid}.jpg")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return sid, True
    url = f"https://www.gutenberg.org/cache/epub/{sid}/pg{sid}.cover.medium.jpg"
    tmp = path + ".part"
    result = subprocess.run(
        ["curl.exe", "-s", "-L", "--max-time", "60", "--max-filesize", "500000", "-A", UA,
         "-o", tmp, "-w", "%{http_code} %{size_download}", url],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if result.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 1000:
        with open(tmp, "rb") as handle:
            head = handle.read(2)
        if head == b"\xff\xd8":
            os.replace(tmp, path)
            return sid, True
    if os.path.exists(tmp):
        try:
            os.remove(tmp)
        except OSError:
            pass
    return sid, False


def main():
    entries = json.load(open(CATALOG, encoding="utf-8"))
    print(f"covers target={len(entries)}", flush=True)
    successes = 0
    failures = []
    index = 0
    while index < len(entries):
        batch = entries[index:index + 100]
        index += 100
        with concurrent.futures.ThreadPoolExecutor(max_workers=16) as executor:
            for sid, ok in executor.map(download, batch):
                if ok:
                    successes += 1
                else:
                    failures.append(sid)
        print(f"covers progress={min(index, len(entries))}/{len(entries)} success={successes} failures={len(failures)}", flush=True)
    print(f"DONE covers={successes} failures={len(failures)}", flush=True)
    if failures:
        print("FAILED_IDS=" + ",".join(failures[:50]), flush=True)


if __name__ == "__main__":
    main()
