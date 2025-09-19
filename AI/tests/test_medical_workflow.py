import asyncio
from types import SimpleNamespace

from workflow.medical_workflow import MedicalWorkflow


class DummyLLM:
    """Minimal async LLM stub that returns canned responses per call."""

    def __init__(self, responses):
        self._responses = list(responses)
        self.calls = []

    async def ainvoke(self, messages):
        self.calls.append(messages)
        if not self._responses:
            return SimpleNamespace(content="")
        return SimpleNamespace(content=self._responses.pop(0))


def test_parse_json_safely_handles_fenced_blocks():
    workflow = MedicalWorkflow(DummyLLM([]))
    payload = """
    ```json
    {"value": 42, "notes": "ok"}
    ```
    """

    parsed = workflow._parse_json_safely(payload)

    assert parsed == {"value": 42, "notes": "ok"}


def test_rule_based_department_prioritises_emergency_cases():
    workflow = MedicalWorkflow(DummyLLM([]))

    department = workflow._rule_based_department("Patient reports severe chest pain and loss of consciousness")

    assert department == "Emergency Medicine"


def test_triage_department_uses_llm_fallback_when_needed():
    llm = DummyLLM([
        "{\"department\": \"Cardiology\", \"reason\": \"likely cardiac\"}",
        "{\"first_aid\": \"Call emergency services\", \"links\": [{\"title\": \"NHS\", \"url\": \"https://www.nhs.uk\"}]}"
    ])
    workflow = MedicalWorkflow(llm)

    result = asyncio.run(workflow.triage_department("Persistent fatigue and mild chest discomfort"))

    assert result.department == "Cardiology"
    assert result.first_aid == "Call emergency services"
    assert result.links and str(result.links[0].url) == "https://www.nhs.uk/"
    assert len(llm.calls) == 2
