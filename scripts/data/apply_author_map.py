import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / ".local" / "import" / "catalog.json"
MAPPING_PATH = Path(__file__).with_name("author_map_zh.json")
REMOVED_SOURCE_IDS = {"54567"}


def main():
    if not CATALOG_PATH.exists():
        raise SystemExit(f"Catalog not found: {CATALOG_PATH}")

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    mapping = json.loads(MAPPING_PATH.read_text(encoding="utf-8"))
    before = len(catalog)
    catalog = [
        entry for entry in catalog
        if str(entry.get("sourceId")) not in REMOVED_SOURCE_IDS
    ]

    changed = 0
    for entry in catalog:
        if not str(entry.get("language", "")).startswith("zh"):
            continue
        authors = []
        for author in entry.get("authors", []):
            mapped = mapping.get(author, author)
            if mapped != author:
                changed += 1
            authors.append(mapped)
        entry["authors"] = authors

    CATALOG_PATH.write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(
        f"catalog ready: {before} -> {len(catalog)} entries, "
        f"{changed} author mappings applied",
        flush=True,
    )


if __name__ == "__main__":
    main()
