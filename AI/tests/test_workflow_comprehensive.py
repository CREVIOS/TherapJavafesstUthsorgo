import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock, patch
from types import SimpleNamespace
import json

from workflow.medical_workflow import MedicalWorkflow
from models import TriageResponse, WebLink, QueryType


class MockLLM:
    """Mock LLM for comprehensive testing"""

    def __init__(self, responses=None):
        self.responses = responses or []
        self.calls = []
        self.current_index = 0

    async def ainvoke(self, messages):
        self.calls.append(messages)
        if self.current_index < len(self.responses):
            response = self.responses[self.current_index]
            self.current_index += 1
            return SimpleNamespace(content=response)
        return SimpleNamespace(content="")


@pytest.fixture
def mock_llm():
    return MockLLM()


@pytest.fixture
def workflow(mock_llm):
    return MedicalWorkflow(mock_llm)


class TestMedicalWorkflowParsing:
    """Test JSON parsing functionality"""

    def test_parse_json_safely_valid_json(self, workflow):
        """Test parsing valid JSON"""
        test_json = '{"department": "Cardiology", "reason": "chest pain"}'
        result = workflow._parse_json_safely(test_json)
        assert result == {"department": "Cardiology", "reason": "chest pain"}

    def test_parse_json_safely_fenced_json(self, workflow):
        """Test parsing JSON in fenced code blocks"""
        test_json = '''```json
        {"department": "Emergency Medicine", "reason": "severe symptoms"}
        ```'''
        result = workflow._parse_json_safely(test_json)
        assert result == {"department": "Emergency Medicine", "reason": "severe symptoms"}

    def test_parse_json_safely_fenced_without_lang(self, workflow):
        """Test parsing fenced code without language specified"""
        test_json = '''```
        {"department": "Neurology", "reason": "neurological symptoms"}
        ```'''
        result = workflow._parse_json_safely(test_json)
        assert result == {"department": "Neurology", "reason": "neurological symptoms"}

    def test_parse_json_safely_embedded_json(self, workflow):
        """Test parsing JSON embedded in text"""
        test_json = 'Some text before {"department": "Orthopedics", "reason": "joint pain"} some text after'
        result = workflow._parse_json_safely(test_json)
        assert result == {"department": "Orthopedics", "reason": "joint pain"}

    def test_parse_json_safely_invalid_json(self, workflow):
        """Test handling invalid JSON"""
        result = workflow._parse_json_safely("invalid json")
        assert result is None

    def test_parse_json_safely_empty_input(self, workflow):
        """Test handling empty input"""
        result = workflow._parse_json_safely("")
        assert result is None

        result = workflow._parse_json_safely(None)
        assert result is None

    def test_parse_json_safely_complex_json(self, workflow):
        """Test parsing complex nested JSON"""
        complex_json = '''```json
        {
            "department": "Cardiology",
            "reason": "cardiac symptoms",
            "severity": "high",
            "symptoms": ["chest pain", "shortness of breath"],
            "metadata": {
                "confidence": 0.85,
                "source": "rule-based"
            }
        }
        ```'''
        result = workflow._parse_json_safely(complex_json)
        assert result["department"] == "Cardiology"
        assert result["symptoms"] == ["chest pain", "shortness of breath"]
        assert result["metadata"]["confidence"] == 0.85


class TestRuleBasedDepartment:
    """Test rule-based department classification"""

    def test_emergency_symptoms_prioritized(self, workflow):
        """Test that emergency symptoms are prioritized"""
        symptoms = [
            "severe chest pain and difficulty breathing",
            "loss of consciousness after falling",
            "uncontrolled bleeding from wound",
            "sudden weakness on one side",
            "suspected stroke symptoms"
        ]

        for symptom in symptoms:
            result = workflow._rule_based_department(symptom)
            assert result == "Emergency Medicine"

    def test_cardiology_symptoms(self, workflow):
        """Test cardiology-specific symptoms"""
        symptoms = [
            "chest pain and palpitations",
            "angina and shortness of breath",
            "heart palpitations with dizziness"
        ]

        for symptom in symptoms:
            result = workflow._rule_based_department(symptom)
            assert result == "Cardiology"

    def test_neurology_symptoms(self, workflow):
        """Test neurology-specific symptoms"""
        symptoms = [
            "severe headache with numbness",
            "seizure and confusion",
            "weakness on one side with slurred speech"
        ]

        for symptom in symptoms:
            result = workflow._rule_based_department(symptom)
            assert result == "Neurology"

    def test_multiple_keyword_matching(self, workflow):
        """Test that multiple keywords from same department trigger classification"""
        symptom = "joint pain and back pain from recent injury"
        result = workflow._rule_based_department(symptom)
        assert result == "Orthopedics"

    def test_case_insensitive_matching(self, workflow):
        """Test that matching is case insensitive"""
        symptoms = [
            "SEVERE CHEST PAIN",
            "Chest Pain and PALPITATIONS",
            "joint PAIN and swelling"
        ]

        results = [workflow._rule_based_department(symptom) for symptom in symptoms]
        assert "Emergency Medicine" in results
        assert "Cardiology" in results
        assert "Orthopedics" in results

    def test_no_matching_symptoms(self, workflow):
        """Test handling of symptoms that don't match any department"""
        symptom = "feeling generally unwell"
        result = workflow._rule_based_department(symptom)
        assert result is None

    def test_pediatric_symptoms(self, workflow):
        """Test pediatric-specific routing"""
        symptoms = [
            "child has fever and cough",
            "toddler won't eat",
            "infant seems lethargic"
        ]

        for symptom in symptoms:
            result = workflow._rule_based_department(symptom)
            assert result == "Pediatrics"

    def test_specialty_departments(self, workflow):
        """Test various specialty departments"""
        test_cases = [
            ("eye pain and blurry vision", "Ophthalmology"),
            ("ear pain and hearing loss", "Otolaryngology (ENT)"),
            ("rash and itching all over", "Dermatology"),
            ("diabetes management needed", "Endocrinology"),
            ("kidney pain and blood in urine", "Nephrology"),
            ("depression and anxiety symptoms", "Psychiatry")
        ]

        for symptom, expected_dept in test_cases:
            result = workflow._rule_based_department(symptom)
            assert result == expected_dept


class TestLLMDepartment:
    """Test LLM-based department classification"""

    @pytest.mark.asyncio
    async def test_llm_department_valid_response(self, workflow):
        """Test LLM department classification with valid response"""
        workflow.llm.responses = ['{"department": "Pulmonology", "reason": "respiratory symptoms"}']

        result = await workflow._llm_department("persistent cough and wheezing")
        assert result == "Pulmonology"
        assert len(workflow.llm.calls) == 1

    @pytest.mark.asyncio
    async def test_llm_department_invalid_department(self, workflow):
        """Test LLM department classification with invalid department"""
        workflow.llm.responses = ['{"department": "InvalidDepartment", "reason": "unknown"}']

        result = await workflow._llm_department("some symptoms")
        assert result is None

    @pytest.mark.asyncio
    async def test_llm_department_invalid_json(self, workflow):
        """Test LLM department classification with invalid JSON"""
        workflow.llm.responses = ['invalid json response']

        result = await workflow._llm_department("some symptoms")
        assert result is None

    @pytest.mark.asyncio
    async def test_llm_department_exception_handling(self, workflow):
        """Test exception handling in LLM department classification"""
        workflow.llm = AsyncMock(side_effect=Exception("LLM error"))

        result = await workflow._llm_department("some symptoms")
        assert result is None

    @pytest.mark.asyncio
    async def test_llm_department_fenced_json_response(self, workflow):
        """Test LLM department with fenced JSON response"""
        workflow.llm.responses = ['''```json
        {"department": "Gastroenterology", "reason": "digestive issues"}
        ```''']

        result = await workflow._llm_department("abdominal pain and nausea")
        assert result == "Gastroenterology"


class TestTriageDepartment:
    """Test complete triage department workflow"""

    @pytest.mark.asyncio
    async def test_triage_emergency_bypass_llm(self, workflow):
        """Test that emergency symptoms bypass LLM classification"""
        workflow.llm.responses = [
            '{"first_aid": "Call 911 immediately", "links": [{"title": "Emergency Care", "url": "https://example.com"}]}'
        ]

        result = await workflow.triage_department("severe chest pain and loss of consciousness")

        assert result.department == "Emergency Medicine"
        assert "Call 911" in result.first_aid or "emergency" in result.first_aid.lower()
        # Should only call LLM for first aid, not department classification
        assert len(workflow.llm.calls) == 1

    @pytest.mark.asyncio
    async def test_triage_rule_based_classification(self, workflow):
        """Test rule-based classification without LLM fallback"""
        workflow.llm.responses = [
            '{"first_aid": "Monitor symptoms and rest", "links": [{"title": "Heart Health", "url": "https://mayoclinic.org"}]}'
        ]

        result = await workflow.triage_department("chest pain and palpitations")

        assert result.department == "Cardiology"
        assert len(workflow.llm.calls) == 1  # Only for first aid

    @pytest.mark.asyncio
    async def test_triage_llm_fallback(self, workflow):
        """Test LLM fallback for general symptoms"""
        workflow.llm.responses = [
            '{"department": "Rheumatology", "reason": "joint issues"}',
            '{"first_aid": "Apply ice and rest", "links": [{"title": "Joint Care", "url": "https://arthritis.org"}]}'
        ]

        result = await workflow.triage_department("general fatigue and mild aches")

        assert result.department == "Rheumatology"
        assert len(workflow.llm.calls) == 2  # Department + first aid

    @pytest.mark.asyncio
    async def test_triage_default_general_medicine(self, workflow):
        """Test fallback to General Medicine when LLM fails"""
        workflow.llm.responses = [
            'invalid json for department',
            '{"first_aid": "See your primary care doctor", "links": []}'
        ]

        result = await workflow.triage_department("feeling unwell")

        assert result.department == "General Medicine"
        assert len(workflow.llm.calls) == 2

    @pytest.mark.asyncio
    async def test_triage_first_aid_parsing(self, workflow):
        """Test first aid response parsing"""
        workflow.llm.responses = [
            '''{"first_aid": "1. Rest immediately\\n2. Take prescribed medication\\n3. Monitor symptoms\\n4. Seek help if worsening",
               "links": [
                   {"title": "Mayo Clinic", "url": "https://mayoclinic.org"},
                   {"title": "WebMD", "url": "https://webmd.com"}
               ]}'''
        ]

        result = await workflow.triage_department("chest pain")

        assert "Rest immediately" in result.first_aid
        assert len(result.links) == 2
        assert any("Mayo Clinic" in link.title for link in result.links)

    @pytest.mark.asyncio
    async def test_triage_link_deduplication(self, workflow):
        """Test that duplicate links are removed"""
        workflow.llm.responses = [
            '''{"first_aid": "Rest and monitor",
               "links": [
                   {"title": "Mayo Clinic", "url": "https://mayoclinic.org"},
                   {"title": "Mayo Clinic Duplicate", "url": "https://mayoclinic.org"},
                   {"title": "WebMD", "url": "https://webmd.com"}
               ]}'''
        ]

        result = await workflow.triage_department("symptoms")

        # Should deduplicate by URL
        urls = [str(link.url) for link in result.links]
        assert len(set(urls)) == len(urls)  # No duplicate URLs

    @pytest.mark.asyncio
    async def test_triage_default_first_aid(self, workflow):
        """Test default first aid when LLM fails"""
        workflow.llm.responses = ['invalid json response']

        result = await workflow.triage_department("symptoms")

        assert "Rest, monitor symptoms" in result.first_aid
        assert "emergency department" in result.first_aid

    @pytest.mark.asyncio
    async def test_triage_link_limit(self, workflow):
        """Test that links are limited to 3"""
        workflow.llm.responses = [
            '''{"first_aid": "Follow medical advice",
               "links": [
                   {"title": "Link 1", "url": "https://link1.com"},
                   {"title": "Link 2", "url": "https://link2.com"},
                   {"title": "Link 3", "url": "https://link3.com"},
                   {"title": "Link 4", "url": "https://link4.com"},
                   {"title": "Link 5", "url": "https://link5.com"}
               ]}'''
        ]

        result = await workflow.triage_department("symptoms")

        assert len(result.links) <= 3


class TestWorkflowInitialization:
    """Test workflow initialization and setup"""

    def test_workflow_initialization(self, mock_llm):
        """Test that workflow initializes correctly"""
        workflow = MedicalWorkflow(mock_llm)

        assert workflow.llm == mock_llm
        assert hasattr(workflow, 'fda')
        assert hasattr(workflow, 'rxnorm')
        assert hasattr(workflow, 'pubmed')
        assert hasattr(workflow, '_dept_rules')
        assert len(workflow._dept_rules) > 0

    def test_department_rules_structure(self, workflow):
        """Test that department rules are properly structured"""
        for dept, keywords in workflow._dept_rules:
            assert isinstance(dept, str)
            assert len(dept) > 0
            assert isinstance(keywords, list)
            assert len(keywords) > 0
            assert all(isinstance(keyword, str) for keyword in keywords)

    def test_emergency_department_first(self, workflow):
        """Test that Emergency Medicine is first in rules (highest priority)"""
        first_dept, _ = workflow._dept_rules[0]
        assert first_dept == "Emergency Medicine"


class TestEdgeCases:
    """Test edge cases and error conditions"""

    @pytest.mark.asyncio
    async def test_empty_symptoms(self, workflow):
        """Test handling of empty symptoms"""
        workflow.llm.responses = [
            '{"first_aid": "Consult healthcare provider", "links": []}'
        ]

        result = await workflow.triage_department("")
        assert result.department  # Should still return a department

    @pytest.mark.asyncio
    async def test_very_long_symptoms(self, workflow):
        """Test handling of very long symptom descriptions"""
        long_symptoms = "pain " * 1000  # Very long symptom list
        workflow.llm.responses = [
            '{"first_aid": "Seek medical attention", "links": []}'
        ]

        result = await workflow.triage_department(long_symptoms)
        assert result.department
        assert result.first_aid

    @pytest.mark.asyncio
    async def test_special_characters_in_symptoms(self, workflow):
        """Test handling of special characters"""
        symptoms = "chest pain!!! @#$% severe pain & shortness of breath"
        workflow.llm.responses = [
            '{"first_aid": "Emergency care needed", "links": []}'
        ]

        result = await workflow.triage_department(symptoms)
        assert result.department == "Emergency Medicine"  # Should still detect emergency

    @pytest.mark.asyncio
    async def test_non_english_symptoms(self, workflow):
        """Test handling of non-English text"""
        symptoms = "dolor de pecho severo"  # Spanish for severe chest pain
        workflow.llm.responses = [
            '{"first_aid": "Seek immediate care", "links": []}'
        ]

        result = await workflow.triage_department(symptoms)
        assert result.department  # Should still return something

    def test_malformed_links_handling(self, workflow):
        """Test handling of malformed links in responses"""
        links_data = [
            {"title": "Valid Link", "url": "https://valid.com"},
            {"title": None, "url": "https://no-title.com"},
            {"url": "https://no-title-key.com"},
            {"title": "No URL"},
            {"title": "", "url": ""},
            None
        ]

        valid_links = []
        for link_data in links_data:
            try:
                if link_data and link_data.get("url"):
                    valid_links.append(WebLink(title=link_data.get("title"), url=link_data["url"]))
            except Exception:
                continue

        # Should only have valid links
        assert len(valid_links) >= 1


if __name__ == "__main__":
    pytest.main([__file__, "-v"])