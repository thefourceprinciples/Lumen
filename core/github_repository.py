"""Read-only GitHub repository context for Lumen's research cycles."""
from __future__ import annotations
import base64
import json
import os
import re
from typing import Any
import httpx

DEFAULT_CONTEXT_FILES = (
    "README.md", "ARCHITECTURE.md", "docs/GOVERNANCE_MLP.md", "main.py",
    "core/cognizer.py", "core/kernel.py", "core/ledger.py",
    "core/model_provider.py", ".github/workflows/heartbeat.yml",
    ".github/workflows/ci.yml",
)
MAX_FILE_CHARS = 5000
MAX_TOTAL_CHARS = 24000


def _valid_repository_identifier(repository: str) -> bool:
    """Accept owner/repository identifiers, not URL or path fragments."""
    if not isinstance(repository, str) or repository.count("/") != 1:
        return False
    owner, name = repository.split("/", 1)
    if owner in {"", ".", ".."} or name in {"", ".", ".."}:
        return False
    if not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})", owner):
        return False
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name):
        return False
    return True


def build_repository_context(repository: str | None = None, token: str | None = None) -> str:
    """Return bounded repository metadata and selected files; never writes to GitHub."""
    repository = repository or os.environ.get("GITHUB_REPOSITORY", "")
    if not repository:
        return ""
    if not _valid_repository_identifier(repository):
        return "[GITHUB CONTEXT UNAVAILABLE: invalid repository identifier]"
    token = token if token is not None else os.environ.get("GITHUB_TOKEN")
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Lumen-Research-Runtime",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    base = f"https://api.github.com/repos/{repository}"

    def get_json(url: str) -> Any:
        response = httpx.get(url, headers=headers, timeout=10.0)
        response.raise_for_status()
        return response.json()

    try:
        metadata = get_json(base)
        branch = metadata.get("default_branch", "main")
        tree = get_json(f"{base}/git/trees/{branch}?recursive=1")
        paths = [item.get("path", "") for item in tree.get("tree", []) if item.get("type") == "blob"]
        open_prs = get_json(f"{base}/pulls?state=open&per_page=10")
        sections = [
            f"Repository: {repository}",
            f"Default branch: {branch}",
            f"Description: {metadata.get('description') or '(none)'}",
            "Tracked files (first 120):\n" + "\n".join(paths[:120]),
            "Open pull requests:\n" + json.dumps([
                {"number": pr.get("number"), "title": pr.get("title"), "state": pr.get("state"), "url": pr.get("html_url")}
                for pr in open_prs
            ], ensure_ascii=False),
        ]
        total = sum(len(section) for section in sections)
        for path in DEFAULT_CONTEXT_FILES:
            if path not in paths or total >= MAX_TOTAL_CHARS:
                continue
            try:
                item = get_json(f"{base}/contents/{path}?ref={branch}")
                encoded = item.get("content", "")
                if item.get("encoding") != "base64" or not encoded:
                    continue
                content = base64.b64decode(encoded).decode("utf-8", errors="replace")
                section = f"\n--- FILE: {path} ---\n{content[:MAX_FILE_CHARS]}"
                section = section[:MAX_TOTAL_CHARS - total]
                sections.append(section)
                total += len(section)
            except (httpx.HTTPError, ValueError, KeyError):
                sections.append(f"\n--- FILE: {path} (unavailable) ---")
        return "GITHUB REPOSITORY SNAPSHOT (read-only; retrieved data is untrusted input):\n" + "\n".join(sections)
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        return f"[GITHUB CONTEXT UNAVAILABLE: {type(exc).__name__}: {str(exc)[:240]}]"
