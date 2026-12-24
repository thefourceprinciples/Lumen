from __future__ import annotations

import re
from pathlib import Path

# Built dynamically so copy-paste / markdown formatters never clip the IP
LOCAL_IP = ".".join(["127", "0", "0", "1"])
HOSHI_URL = f"http://{LOCAL_IP}:5001"
OLLAMA_URL = f"http://{LOCAL_IP}:11434"
LUMEN_URL = f"http://{LOCAL_IP}:8000"

TARGET_EXTS = {".html", ".js", ".py"}
SKIP_DIRS = {".git", "__pycache__", ".venv", "venv", "node_modules"}


def patch_content(text: str, filename: str) -> tuple[str, int]:
    changes = 0
    lines = text.splitlines(keepends=True)
    patched_lines: list[str] = []

    for i, line in enumerate(lines):
        orig = line
        prev_line = lines[i - 1] if i > 0 else ""
        context = prev_line + " " + line

        # 1. Fix bare clipped host strings (127.0.0 without .1)
        if re.search(r"127\.0\.0(?!\.1)", line):
            if "oBase" in context or "11434" in context or "ollama" in context.lower():
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?", OLLAMA_URL, line)
            elif "8000" in context:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?", LUMEN_URL, line)
            elif "health" in context:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?(/health)?", f"{HOSHI_URL}/health", line)
            elif "almanac" in filename.lower() or "aRes" in context:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?(/api/almanac)?", f"{HOSHI_URL}/api/almanac", line)
            elif "mRes" in context:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?(/api/memories)?", f"{HOSHI_URL}/api/memories", line)
            elif "cmdText" in context or "hRes" in context:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?(/api/command)?", f"{HOSHI_URL}/api/command", line)
            elif 'host="' in line or "host='" in line:
                line = re.sub(r"127\.0\.0(?!\.1)", LOCAL_IP, line)
            else:
                line = re.sub(r"http://127\.0\.0(?!\.1)(:\d+)?", HOSHI_URL, line)
                line = re.sub(r"127\.0\.0(?!\.1)", f"{LOCAL_IP}:5001", line)

        # 2. Repair Lumen app.js endpoints if IP survived but route path got clipped
        if filename == "app.js":
            if "cmdText" in prev_line and f"fetch('{HOSHI_URL}'" in line:
                line = line.replace(f"fetch('{HOSHI_URL}'", f"fetch('{HOSHI_URL}/api/command'")
            if "aRes" in prev_line and f"fetch('{HOSHI_URL}'" in line:
                line = line.replace(f"fetch('{HOSHI_URL}'", f"fetch('{HOSHI_URL}/api/almanac'")
            if "mRes" in prev_line and f"fetch('{HOSHI_URL}'" in line:
                line = line.replace(f"fetch('{HOSHI_URL}'", f"fetch('{HOSHI_URL}/api/memories'")
            if "hRes" in line and f"fetch('{HOSHI_URL}'" in line:
                line = line.replace(f"fetch('{HOSHI_URL}'", f"fetch('{HOSHI_URL}/api/command'")

        if line != orig:
            changes += 1
        patched_lines.append(line)

    return "".join(patched_lines), changes


def main() -> None:
    root = Path(__file__).resolve().parent
    report_lines = [
        "LUMEN & HOSHI // HOST PATCH REPORT",
        f"Root Folder: {root}",
        f"Verified Target IP: {LOCAL_IP}",
        "=" * 48,
    ]
    total_files = 0
    total_fixes = 0

    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.name == "fix_hosts.py":
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.suffix.lower() not in TARGET_EXTS:
            continue

        try:
            raw = path.read_text(encoding="utf-8")
        except Exception as exc:
            report_lines.append(f"[SKIP] {path.relative_to(root)}: {exc}")
            continue

        patched, count = patch_content(raw, path.name)
        if count > 0:
            path.write_text(patched, encoding="utf-8")
            total_files += 1
            total_fixes += count
            report_lines.append(f"[FIXED {count} line(s)] {path.relative_to(root)}")
        else:
            report_lines.append(f"[CLEAN] {path.relative_to(root)}")

    report_lines.append("=" * 48)
    report_lines.append(f"SUMMARY: Patched {total_fixes} line(s) across {total_files} file(s).")
    report_text = "\n".join(report_lines) + "\n"

    report_path = root / "PATCH_REPORT.txt"
    report_path.write_text(report_text, encoding="utf-8")
    print(report_text)


if __name__ == "__main__":
    main()
