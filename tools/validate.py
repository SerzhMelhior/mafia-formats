#!/usr/bin/env python3
"""Validate the knowledge base against the JSON schemas."""
from __future__ import annotations

import json
import sys
from pathlib import Path

try:
    import yaml
    import jsonschema
except ImportError as exc:
    print(f"missing dependency: {exc}", file=sys.stderr)
    print("pip install pyyaml jsonschema", file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "schema"


def load_yaml(path: Path):
    with path.open("r", encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def load_schema(name: str):
    with (SCHEMA / name).open("r", encoding="utf-8") as fh:
        return json.load(fh)


def check(schema, data, path: Path, errors: list[str]):
    try:
        jsonschema.validate(data, schema)
    except jsonschema.ValidationError as exc:
        errors.append(f"{path}: {exc.message}")


def main() -> int:
    errors: list[str] = []
    ids: dict[str, Path] = {}

    format_schema = load_schema("format.schema.json")
    class_schema = load_schema("class.schema.json")
    function_schema = load_schema("function.schema.json")

    for path in sorted((ROOT / "formats").glob("*/format.yaml")):
        data = load_yaml(path)
        check(format_schema, data, path, errors)
        if isinstance(data, dict) and "id" in data:
            if data["id"] in ids:
                errors.append(f"{path}: duplicate id {data['id']} (also {ids[data['id']]})")
            ids[data["id"]] = path

    for path in sorted((ROOT / "binary").rglob("classes/*.yaml")):
        data = load_yaml(path)
        check(class_schema, data, path, errors)
        if isinstance(data, dict) and "id" in data:
            if data["id"] in ids:
                errors.append(f"{path}: duplicate id {data['id']} (also {ids[data['id']]})")
            ids[data["id"]] = path

    for path in sorted((ROOT / "binary").rglob("functions/*.yaml")):
        data = load_yaml(path)
        check(function_schema, data, path, errors)
        if isinstance(data, dict) and "id" in data:
            if data["id"] in ids:
                errors.append(f"{path}: duplicate id {data['id']} (also {ids[data['id']]})")
            ids[data["id"]] = path

    if errors:
        print("validation failed:")
        for err in errors:
            print("  " + err)
        return 1

    print(f"ok: {len(ids)} ids validated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
