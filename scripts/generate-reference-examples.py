"""Snapshot code examples from the canonical hb-sdk Markdown Reference."""

import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src" / "api-catalog.json"
OUT = ROOT / "src" / "reference-examples.json"
existing = json.loads(OUT.read_text()) if OUT.exists() else {}


def extract(item):
    path = urlparse(item["docs"]).path.removeprefix("/hb_sdk/reference/").removesuffix(".html")
    url = f"https://docs.xiaoheihe.cn/hb_sdk/llms/reference/{path}.md"
    response = subprocess.run(
        ["curl", "-fsSL", "--retry", "2", "--max-time", "15", url],
        capture_output=True,
        text=True,
    )
    if response.returncode:
        return item["id"], existing.get(item["id"])
    section = re.search(r"^## 示例\s*\n(.*?)(?=^## |\Z)", response.stdout, re.M | re.S)
    if not section:
        return item["id"], None
    code = re.search(r"```(?:ts|tsx|js|javascript|typescript)?\n(.*?)\n```", section.group(1), re.S)
    return item["id"], code.group(1).strip() if code else None


catalog = json.loads(CATALOG.read_text())
with ThreadPoolExecutor(max_workers=8) as pool:
    entries = dict(pool.map(extract, catalog))
examples = {item["id"]: entries[item["id"]] for item in catalog if entries[item["id"]]}
OUT.write_text(json.dumps(examples, ensure_ascii=False, indent=2) + "\n")
print(f"Wrote {len(examples)} official code examples to {OUT}")
