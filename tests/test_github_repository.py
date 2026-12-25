from core.github_repository import build_repository_context, _valid_repository_identifier

def test_repository_context_is_empty_without_repository(monkeypatch):
    monkeypatch.delenv("GITHUB_REPOSITORY", raising=False)
    assert build_repository_context() == ""

def test_repository_context_rejects_invalid_repository_identifier():
    for identifier in ("../private", "./repo", "owner/..", "owner/.", "owner/repo/extra", "https://github.com/owner/repo"):
        result = build_repository_context(repository=identifier)
        assert "invalid repository identifier" in result

def test_repository_identifier_accepts_normal_github_names():
    assert _valid_repository_identifier("thefourceprinciples/Lumen")
    assert _valid_repository_identifier("owner/repo.name")
    assert _valid_repository_identifier("owner/repo_name")

def test_repository_context_reports_api_failure(monkeypatch):
    import httpx
    def fail(*args, **kwargs):
        raise httpx.ConnectError("offline")
    monkeypatch.setattr(httpx, "get", fail)
    result = build_repository_context(repository="owner/repo")
    assert "GITHUB CONTEXT UNAVAILABLE" in result
