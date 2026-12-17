"""The AI filename prompt follows the configured canonical language."""

import asyncio
from types import SimpleNamespace

from asclepius.pipeline import organizer


class _FakeLLM:
    def __init__(self):
        self.prompt = ""

    async def _generate(self, prompt, **_):
        self.prompt = prompt
        return "esami-del-sangue"


def _run(language):
    llm = _FakeLLM()
    cfg = SimpleNamespace(llm=SimpleNamespace(canonical_language=language))
    import asclepius.config as config

    original = config.get_config
    config.get_config = lambda: cfg
    try:
        slug = asyncio.run(organizer.generate_ai_filename(llm, {"doc_type": "lab_test"}))
    finally:
        config.get_config = original
    return slug, llm.prompt


def test_prompt_asks_for_canonical_language():
    slug, prompt = _run("Italian")
    assert slug == "esami-del-sangue"
    assert "lowercase Italian words" in prompt


def test_prompt_defaults_to_english():
    _, prompt = _run(None)
    assert "lowercase English words" in prompt
