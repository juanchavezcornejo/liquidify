"""Validate the JSON Schema subset used by the bundled report schema.

Not a general JSON Schema implementation. Reject unsupported assertion keywords
so extending the schema cannot silently weaken validation.
"""
import re

KEYWORDS = {"$schema", "$id", "title", "description", "type", "properties", "required",
            "additionalProperties", "items", "minItems", "minLength", "pattern", "enum", "const"}


def check(value, schema, path="$"):
    errors = []
    unknown = set(schema) - KEYWORDS
    if unknown:
        return [f"Unsupported schema keywords at {path}: {sorted(unknown)}"]
    if "const" in schema and (value != schema["const"] or type(value) != type(schema["const"])):
        errors.append(f"{path}: incorrect constant")
    if "enum" in schema and value not in schema["enum"]:
        errors.append(f"{path}: invalid enum value")
    types = schema.get("type", [])
    types = [types] if isinstance(types, str) else types
    matches = {"null": value is None, "string": isinstance(value, str), "boolean": type(value) is bool,
               "integer": type(value) is int, "number": type(value) in (int, float),
               "array": isinstance(value, list), "object": isinstance(value, dict)}
    if types and not any(matches.get(t, False) for t in types):
        return errors + [f"{path}: expected {types}"]
    if isinstance(value, str):
        if len(value.strip()) < schema.get("minLength", 0):
            errors.append(f"{path}: empty string")
        if "pattern" in schema and not re.search(schema["pattern"], value):
            errors.append(f"{path}: pattern mismatch")
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            errors.append(f"{path}: too few items")
        for i, item in enumerate(value):
            errors += check(item, schema.get("items", {}), f"{path}[{i}]")
    if isinstance(value, dict):
        for name in schema.get("required", []):
            if name not in value:
                errors.append(f"{path}.{name}: required")
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for name in value.keys() - props.keys():
                errors.append(f"{path}.{name}: unknown property")
        for name in value.keys() & props.keys():
            errors += check(value[name], props[name], f"{path}.{name}")
    return errors
