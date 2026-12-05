"""Ask a provider which models it offers, so model names never have to be guessed."""

import httpx

from app.agent.providers import resolve_endpoint

OPENAI_BASES = {"openai": "https://api.openai.com/v1", "groq": "https://api.groq.com/openai/v1"}
# Hosted catalogs also list speech, image and embedding models, which cannot run the assistant.
NOT_CHAT = ("whisper", "tts", "embed", "dall-e", "image", "audio", "moderation", "transcribe", "realtime", "guard", "sora")
LIMIT = 300


class ModelListError(Exception):
    """The provider could not be asked or gave an unusable answer."""


def _request(provider: str, key: str, base_url: str | None) -> tuple[str, dict]:
    if provider == "gemini":
        return "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000", {"x-goog-api-key": key}
    if provider == "anthropic":
        return "https://api.anthropic.com/v1/models?limit=1000", {"x-api-key": key, "anthropic-version": "2023-06-01"}
    return f"{base_url or OPENAI_BASES[provider]}/models", {"Authorization": f"Bearer {key}"} if key else {}


def parse_models(provider: str, payload: dict) -> list[str]:
    if provider == "gemini":
        names = [item["name"].removeprefix("models/") for item in payload["models"]
                 if "generateContent" in item.get("supportedGenerationMethods", [])]
    else:
        items = payload["data"]
        if provider in OPENAI_BASES:  # Newest first; the others already arrive in a meaningful order.
            items = sorted(items, key=lambda item: item.get("created") or 0, reverse=True)
        names = [item["id"] for item in items]
    if provider in {"gemini", "openai", "groq"}:
        names = [name for name in names if not any(word in name.lower() for word in NOT_CHAT)]
    return list(dict.fromkeys(name for name in names if isinstance(name, str) and 0 < len(name) <= 200))[:LIMIT]


async def list_models(config: dict) -> list[str]:
    provider, key, base_url = resolve_endpoint(config)
    url, headers = _request(provider, key, base_url)
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(url, headers=headers)
    except httpx.HTTPError as error:
        raise ModelListError("Could not reach the provider. Check the address and your connection.") from error
    if response.status_code in {401, 403}:
        raise ModelListError("The provider rejected the API key.")
    if response.status_code != 200:
        raise ModelListError(f"The provider answered with HTTP {response.status_code}.")
    try:
        return parse_models(provider, response.json())
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        raise ModelListError("The provider's model list was not in the expected format.") from error
