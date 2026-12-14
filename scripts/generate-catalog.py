"""Snapshot the public runtime API index from the canonical hb-sdk Markdown docs."""

import html
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path


BASE = "https://docs.xiaoheihe.cn/hb_sdk/"
OUT = Path(__file__).resolve().parents[1] / "src" / "api-catalog.json"
existing_titles = {item["id"]: item["title"] for item in json.loads(OUT.read_text()) if item.get("title")} if OUT.exists() else {}


def fetch(path):
    response = subprocess.run(
        ["curl", "-fsSL", "--max-time", "20", BASE + path],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    if response.lstrip().lower().startswith(("<!doctype html", "<html")) or "# " not in response:
        raise ValueError(f"Invalid Markdown response: {path}")
    return response


index = fetch("llms.txt")
compatibility_doc = fetch("llms/reference/compatibility.md")
compatibility = {}
for api_id, platform, sdk_version, client_version, source in re.findall(
    r"^\| \[`([^`]+)`\]\([^)]*\) \| `([^`]+)` \| `([^`]+)` \| `[^`]+ >= ([^`]+)` \| ([^|]+) \|",
    compatibility_doc,
    flags=re.M,
):
    entry = compatibility.setdefault(api_id, {"sdk": sdk_version, "clients": {}})
    if entry["sdk"] != sdk_version:
        raise ValueError(f"Inconsistent SDK version for {api_id}")
    if source.strip() == "API 专属门槛":
        entry["clients"][platform] = client_version
section = index.split("## API Reference\n", 1)[1].split("\n## Guides", 1)[0]
items = []
for name, path, description in re.findall(
    r"^- \[([^]]+)\]\(\./(llms/reference/sdk/[^)]+\.md)\): (.+)$",
    section,
    flags=re.M,
):
    if path.endswith("/index.md") or name == "gameSaves":
        continue
    items.append((name, path, description))


def make_item(entry):
    name, path, description = entry
    content = fetch(path)
    signature_match = re.search(r'data-copy="([^"]+)"', content)
    permission_section = content.split("## 权限\n", 1)[1].split("\n## ", 1)[0]
    permissions = re.findall(r"^\| `([^`]+)` \|", permission_section, flags=re.M)
    platforms_match = re.search(r"^\| 支持平台 \| (.+?) \|$", content, flags=re.M)
    stability_match = re.search(r"^\| 稳定性 \| (.+?) \|$", content, flags=re.M)
    return {
        "id": name,
        "summary": description,
        "signature": html.unescape(signature_match.group(1)) if signature_match else "",
        "permissions": permissions,
        "platforms": re.findall(r"`([^`]+)`", platforms_match.group(1)) if platforms_match else [],
        "stability": stability_match.group(1) if stability_match else "待确认",
        "docs": BASE + path.removeprefix("llms/").removesuffix(".md") + ".html",
        "compatibility": compatibility[name],
    }


with ThreadPoolExecutor(max_workers=8) as pool:
    catalog = list(pool.map(make_item, items))

missing_titles = [item["id"] for item in catalog if item["id"] not in existing_titles]
if missing_titles:
    raise ValueError(f"请先为新增 API 编写面向功能的中文标题：{', '.join(missing_titles)}")
for item in catalog:
    item["title"] = existing_titles[item["id"]]

OUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
print(f"Wrote {len(catalog)} APIs to {OUT}")
