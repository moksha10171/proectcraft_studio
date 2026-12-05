"""Shared provider selection for chat, agent turns and structured generation."""

import os
from urllib.parse import urlsplit

DEFAULT_MODELS = {
    "gemini": "gemini-flash-latest",
    "groq": "openai/gpt-oss-120b",
    "openai": "gpt-5.4-mini",
    "anthropic": "claude-haiku-5-5",
}


def resolve_endpoint(config: dict) -> tuple[str, str, str | None]:
    """Provider, key and base URL for an explicitly chosen provider.

    Only a custom provider may choose where requests go. Hosted providers always use their official
    address, so a request can never redirect a key configured on the server.
    """
    provider = config.get("provider")
    if provider not in {"gemini", "groq", "openai", "anthropic", "custom"}:
        raise ValueError("Unsupported AI provider")
    key = (config.get("apiKey") or "").strip()
    if provider == "custom":
        base_url = (config.get("baseUrl") or "").strip().rstrip("/")
        parsed = urlsplit(base_url)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Custom provider requires an HTTP(S) base URL without credentials")
        return provider, key, base_url
    key = key or os.environ.get(f"{provider.upper()}_API_KEY", "").strip()
    if not key:
        raise ValueError(f"No API key. Enter one in the provider settings, or set {provider.upper()}_API_KEY on the server.")
    return provider, key, None


def resolve_provider(config: dict | None = None) -> tuple[str, str, str, str | None]:
    """Honor an explicit provider, including keyless local servers; else use env."""
    config = config or {}
    if config.get("provider"):
        provider, key, base_url = resolve_endpoint(config)
        model = (config.get("model") or os.environ.get(f"{provider.upper()}_MODEL") or DEFAULT_MODELS.get(provider, "")).strip()
        if not model:
            raise ValueError("Choose a model in the assistant's AI provider settings")
        return provider, key, model, base_url
    for candidate in ("gemini", "groq"):
        if os.environ.get(f"{candidate.upper()}_API_KEY", "").strip():
            return resolve_provider({"provider": candidate})
    raise ValueError("No AI model is configured. Add one in the assistant's AI provider settings (gear icon), or set GEMINI_API_KEY or GROQ_API_KEY on the server.")
