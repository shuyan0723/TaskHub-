import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / ".local" / "import" / "catalog.json"
MAPPING_PATH = Path(__file__).with_name("description_map_zh.json")


def main():
    if not CATALOG_PATH.exists():
        raise SystemExit(f"Catalog not found: {CATALOG_PATH}")

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    mapping = json.loads(MAPPING_PATH.read_text(encoding="utf-8"))
    applied = 0
    for entry in catalog:
        description = mapping.get(str(entry.get("sourceId")))
        if description:
            entry["description"] = description
            applied += 1

    CATALOG_PATH.write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(
        f"catalog ready: {len(catalog)} entries, "
        f"{applied} Chinese descriptions applied",
        flush=True,
    )


if __name__ == "__main__":
    main()
