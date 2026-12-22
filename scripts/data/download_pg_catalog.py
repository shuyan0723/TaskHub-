import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / ".local" / "import"
TARGET = BASE / "pg_catalog.csv"
URL = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv"
MIN_SIZE = 1_000_000


def main():
    BASE.mkdir(parents=True, exist_ok=True)
    if TARGET.exists() and TARGET.stat().st_size > MIN_SIZE:
        print(f"pg_catalog.csv already exists: {TARGET}", flush=True)
        return
    curl = "curl.exe" if shutil.which("curl.exe") else "curl"
    tmp = TARGET.with_suffix(".csv.part")
    for attempt in range(1, 4):
        result = subprocess.run(
            [
                curl, "-s", "-L", "--max-time", "300", "--retry", "2",
                "--retry-delay", "3", "-o", str(tmp),
                "-w", "%{http_code} %{size_download}", URL,
            ],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        if result.returncode == 0 and tmp.exists() and tmp.stat().st_size > MIN_SIZE:
            os.replace(tmp, TARGET)
            print(f"downloaded pg_catalog.csv ({TARGET.stat().st_size} bytes)", flush=True)
            return
        print(
            f"download pg_catalog attempt {attempt} failed: "
            f"rc={result.returncode} status={result.stdout.strip()}",
            flush=True,
        )
        try:
            tmp.unlink()
        except FileNotFoundError:
            pass
    raise SystemExit("Cannot download pg_catalog.csv")


if __name__ == "__main__":
    main()
