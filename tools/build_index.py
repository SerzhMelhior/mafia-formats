#!/usr/bin/env python3
"""Build index/mafia_formats.db from the YAML knowledge base."""
from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

try:
    import yaml
except ImportError as exc:
    print(f"missing dependency: {exc}", file=sys.stderr)
    print("pip install pyyaml", file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "index" / "mafia_formats.db"


def load(path: Path):
    with path.open("r", encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def main() -> int:
    DB.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB)
    cur = db.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS formats (
            id TEXT PRIMARY KEY, name TEXT, status TEXT, spec TEXT, bt TEXT, path TEXT
        );
        CREATE TABLE IF NOT EXISTS classes (
            id TEXT PRIMARY KEY, name TEXT, size TEXT, vtable TEXT, path TEXT
        );
        CREATE TABLE IF NOT EXISTS functions (
            id TEXT PRIMARY KEY, name TEXT, address TEXT, end TEXT, signature TEXT, path TEXT
        );
        CREATE TABLE IF NOT EXISTS fields (
            class_id TEXT, name TEXT, offset TEXT, type TEXT, description TEXT
        );
        DELETE FROM formats;
        DELETE FROM classes;
        DELETE FROM functions;
        DELETE FROM fields;
        """
    )

    for path in sorted((ROOT / "formats").glob("*/format.yaml")):
        data = load(path)
        cur.execute(
            "INSERT OR REPLACE INTO formats VALUES (?,?,?,?,?,?)",
            (data.get("id"), data.get("name"), data.get("status"), data.get("spec"), data.get("bt"), str(path.relative_to(ROOT))),
        )

    for path in sorted((ROOT / "binary").rglob("classes/*.yaml")):
        data = load(path)
        cur.execute(
            "INSERT OR REPLACE INTO classes VALUES (?,?,?,?,?)",
            (data.get("id"), data.get("name"), str(data.get("size")), str(data.get("vtable")), str(path.relative_to(ROOT))),
        )
        for field in data.get("fields") or []:
            cur.execute(
                "INSERT INTO fields VALUES (?,?,?,?,?)",
                (data.get("id"), field.get("name"), str(field.get("offset")), field.get("type"), field.get("description")),
            )

    for path in sorted((ROOT / "binary").rglob("functions/*.yaml")):
        data = load(path)
        cur.execute(
            "INSERT OR REPLACE INTO functions VALUES (?,?,?,?,?,?)",
            (data.get("id"), data.get("name"), str(data.get("address")), str(data.get("end")), data.get("signature"), str(path.relative_to(ROOT))),
        )

    db.commit()
    db.close()
    print(f"wrote {DB}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
