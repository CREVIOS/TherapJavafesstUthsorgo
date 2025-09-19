import pytest
import asyncio
from unittest.mock import AsyncMock, patch, MagicMock
import httpx

from tools.interactions import RxNavInteractions


def mock_httpx_response(json_data, status_code=200):
    """Helper function to create properly mocked httpx response"""
    mock_response = MagicMock()
    mock_response.json.return_value = json_data
    mock_response.status_code = status_code
    mock_response.raise_for_status.return_value = None
    return mock_response


class TestRxNavInteractions:
    """Test RxNav drug interactions API wrapper"""

    @pytest.fixture
    def rxnav(self):
        return RxNavInteractions()

    @pytest.mark.asyncio
    async def test_name_to_rxcui_success_list(self, rxnav):
        """Test successful name to RXCUI conversion with list response"""
        mock_response = {
            "idGroup": {
                "rxnormId": ["12345", "67890"]
            }
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.name_to_rxcui("aspirin")

            assert result == "12345"  # Should return first RXCUI
            mock_client.return_value.__aenter__.return_value.get.assert_called_once()

    @pytest.mark.asyncio
    async def test_name_to_rxcui_success_string(self, rxnav):
        """Test successful name to RXCUI conversion with string response"""
        mock_response = {
            "idGroup": {
                "rxnormId": "12345"
            }
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.name_to_rxcui("aspirin")

            assert result == "12345"

    @pytest.mark.asyncio
    async def test_name_to_rxcui_empty_response(self, rxnav):
        """Test name to RXCUI conversion with empty response"""
        mock_response = {
            "idGroup": {
                "rxnormId": []
            }
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.name_to_rxcui("nonexistent")

            assert result is None

    @pytest.mark.asyncio
    async def test_name_to_rxcui_missing_fields(self, rxnav):
        """Test name to RXCUI conversion with missing fields"""
        mock_response = {"idGroup": {}}

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.name_to_rxcui("test")

            assert result is None

    @pytest.mark.asyncio
    async def test_name_to_rxcui_malformed_response(self, rxnav):
        """Test name to RXCUI conversion with malformed response"""
        mock_response = {"invalid": "structure"}

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.name_to_rxcui("test")

            assert result is None

    @pytest.mark.asyncio
    async def test_name_to_rxcui_request_params(self, rxnav):
        """Test that correct parameters are sent in request"""
        mock_response = {"idGroup": {"rxnormId": ["12345"]}}

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            await rxnav.name_to_rxcui("test drug")

            mock_client.return_value.__aenter__.return_value.get.assert_called_once()
            call_args = mock_client.return_value.__aenter__.return_value.get.call_args
            assert "rxcui.json" in call_args[0][0]  # URL
            assert call_args[1]["params"]["name"] == "test drug"
            assert call_args[1]["timeout"] == 30

    @pytest.mark.asyncio
    async def test_interactions_for_rxcuis_success(self, rxnav):
        """Test successful interactions lookup for RXCUIs"""
        mock_response = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Increased risk of bleeding",
                                    "severity": "High",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug A"}},
                                        {"minConceptItem": {"name": "Drug B"}}
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await rxnav.interactions_for_rxcuis(["12345", "67890"])

            assert result == mock_response
            mock_client.return_value.__aenter__.return_value.get.assert_called_once()

    @pytest.mark.asyncio
    async def test_interactions_for_rxcuis_params(self, rxnav):
        """Test that RXCUIs are properly formatted in request"""
        mock_response = {"fullInteractionTypeGroup": []}

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = mock_httpx_response(mock_response)
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            await rxnav.interactions_for_rxcuis(["12345", "67890", "99999"])

            call_args = mock_client.return_value.__aenter__.return_value.get.call_args
            assert "interaction/list.json" in call_args[0][0]
            assert call_args[1]["params"]["rxcuis"] == "12345,67890,99999"

    @pytest.mark.asyncio
    async def test_interactions_for_names_success(self, rxnav):
        """Test interactions lookup for drug names"""
        # Mock RXCUI lookups
        rxcui_responses = [
            {"idGroup": {"rxnormId": ["12345"]}},
            {"idGroup": {"rxnormId": ["67890"]}}
        ]

        # Mock interactions response
        interactions_response = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Test interaction",
                                    "severity": "Moderate"
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses + [interactions_response]:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            result = await rxnav.interactions_for_names(["aspirin", "warfarin"])

            assert result == interactions_response
            assert mock_client.return_value.__aenter__.return_value.get.call_count == 3  # 2 RXCUI calls + 1 interactions call

    @pytest.mark.asyncio
    async def test_interactions_for_names_no_rxcuis_found(self, rxnav):
        """Test interactions lookup when no RXCUIs are found"""
        # Mock empty RXCUI responses
        rxcui_responses = [
            {"idGroup": {"rxnormId": []}},
            {"idGroup": {"rxnormId": []}}
        ]

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            result = await rxnav.interactions_for_names(["unknown1", "unknown2"])

            assert result == {"fullInteractionTypeGroup": []}
            assert mock_client.return_value.__aenter__.return_value.get.call_count == 2  # Only RXCUI calls, no interactions call

    @pytest.mark.asyncio
    async def test_interactions_for_names_partial_rxcuis(self, rxnav):
        """Test interactions lookup when only some RXCUIs are found"""
        rxcui_responses = [
            {"idGroup": {"rxnormId": ["12345"]}},  # Found
            {"idGroup": {"rxnormId": []}}  # Not found
        ]

        interactions_response = {"fullInteractionTypeGroup": []}

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses + [interactions_response]:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            result = await rxnav.interactions_for_names(["aspirin", "unknown"])

            assert result == interactions_response
            # Should still call interactions with the one RXCUI found
            interactions_call = mock_client.return_value.__aenter__.return_value.get.call_args_list[-1]
            assert interactions_call[1]["params"]["rxcuis"] == "12345"

    @pytest.mark.asyncio
    async def test_interactions_for_names_empty_list(self, rxnav):
        """Test interactions lookup with empty drug names list"""
        result = await rxnav.interactions_for_names([])

        assert result == {"fullInteractionTypeGroup": []}

    def test_normalize_complex_response(self, rxnav):
        """Test normalization of complex interaction response"""
        complex_response = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Increased bleeding risk",
                                    "severity": "High",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Aspirin"}},
                                        {"minConceptItem": {"name": "Warfarin"}}
                                    ],
                                    "sourceConceptItem": [
                                        {"name": "DrugBank", "url": "https://drugbank.ca"},
                                        {"name": "Clinical Study", "url": "https://study.com"}
                                    ]
                                },
                                {
                                    "description": "Reduced effectiveness",
                                    "severity": "Moderate",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug C"}},
                                        {"minConceptItem": {"name": "Drug D"}}
                                    ],
                                    "sourceConceptItem": []
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        result = rxnav.normalize(complex_response)

        assert len(result) == 2

        # First interaction
        interaction1 = result[0]
        assert interaction1["drug_a"] == "Aspirin"
        assert interaction1["drug_b"] == "Warfarin"
        assert interaction1["severity"] == "High"
        assert interaction1["description"] == "Increased bleeding risk"
        assert len(interaction1["sources"]) == 2
        assert interaction1["sources"][0]["title"] == "DrugBank"

        # Second interaction
        interaction2 = result[1]
        assert interaction2["drug_a"] == "Drug C"
        assert interaction2["drug_b"] == "Drug D"
        assert interaction2["severity"] == "Moderate"
        assert len(interaction2["sources"]) == 0

    def test_normalize_empty_response(self, rxnav):
        """Test normalization of empty response"""
        empty_response = {"fullInteractionTypeGroup": []}

        result = rxnav.normalize(empty_response)

        assert result == []

    def test_normalize_malformed_response(self, rxnav):
        """Test normalization of malformed response"""
        malformed_response = {"invalid": "structure"}

        result = rxnav.normalize(malformed_response)

        assert result == []

    def test_normalize_missing_interaction_concepts(self, rxnav):
        """Test normalization when interaction concepts are missing"""
        response_missing_concepts = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Test interaction",
                                    "severity": "High",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug A"}}
                                        # Missing second drug
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        result = rxnav.normalize(response_missing_concepts)

        # Should skip interactions without both drugs
        assert result == []

    def test_normalize_multiple_groups_and_types(self, rxnav):
        """Test normalization with multiple groups and types"""
        complex_response = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Interaction 1",
                                    "severity": "High",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug A"}},
                                        {"minConceptItem": {"name": "Drug B"}}
                                    ]
                                }
                            ]
                        },
                        {
                            "interactionPair": [
                                {
                                    "description": "Interaction 2",
                                    "severity": "Low",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug C"}},
                                        {"minConceptItem": {"name": "Drug D"}}
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "Interaction 3",
                                    "severity": "Moderate",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Drug E"}},
                                        {"minConceptItem": {"name": "Drug F"}}
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        result = rxnav.normalize(complex_response)

        assert len(result) == 3
        assert result[0]["description"] == "Interaction 1"
        assert result[1]["description"] == "Interaction 2"
        assert result[2]["description"] == "Interaction 3"

    @pytest.mark.asyncio
    async def test_http_timeout_handling(self, rxnav):
        """Test HTTP timeout handling"""
        with patch('httpx.AsyncClient') as mock_client:
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=httpx.TimeoutException("Request timed out"))

            with pytest.raises(httpx.TimeoutException):
                await rxnav.name_to_rxcui("test")

    @pytest.mark.asyncio
    async def test_http_error_handling(self, rxnav):
        """Test HTTP error handling"""
        with patch('httpx.AsyncClient') as mock_client:
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=httpx.HTTPStatusError(
                "500 Server Error", request=MagicMock(), response=MagicMock()
            ))

            with pytest.raises(httpx.HTTPStatusError):
                await rxnav.name_to_rxcui("test")


class TestIntegrationScenarios:
    """Test realistic integration scenarios"""

    @pytest.mark.asyncio
    async def test_typical_drug_interaction_check(self):
        """Test a typical drug interaction check workflow"""
        rxnav = RxNavInteractions()

        # Simulate finding RXCUIs for two drugs
        rxcui_responses = [
            {"idGroup": {"rxnormId": ["1191"]}},  # Aspirin
            {"idGroup": {"rxnormId": ["11289"]}}  # Warfarin
        ]

        # Simulate interaction response
        interactions_response = {
            "fullInteractionTypeGroup": [
                {
                    "fullInteractionType": [
                        {
                            "interactionPair": [
                                {
                                    "description": "The risk or severity of bleeding can be increased when Aspirin is combined with Warfarin.",
                                    "severity": "High",
                                    "interactionConcept": [
                                        {"minConceptItem": {"name": "Aspirin"}},
                                        {"minConceptItem": {"name": "Warfarin"}}
                                    ],
                                    "sourceConceptItem": [
                                        {"name": "DrugBank", "url": "https://www.drugbank.ca/"}
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses + [interactions_response]:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            # Test the full workflow
            result = await rxnav.interactions_for_names(["aspirin", "warfarin"])
            normalized = rxnav.normalize(result)

            assert len(normalized) == 1
            interaction = normalized[0]
            assert interaction["drug_a"] == "Aspirin"
            assert interaction["drug_b"] == "Warfarin"
            assert interaction["severity"] == "High"
            assert "bleeding" in interaction["description"].lower()
            assert len(interaction["sources"]) == 1

    @pytest.mark.asyncio
    async def test_no_interactions_found(self):
        """Test scenario where no interactions are found"""
        rxnav = RxNavInteractions()

        rxcui_responses = [
            {"idGroup": {"rxnormId": ["123"]}},
            {"idGroup": {"rxnormId": ["456"]}}
        ]

        # No interactions found
        interactions_response = {"fullInteractionTypeGroup": []}

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses + [interactions_response]:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            result = await rxnav.interactions_for_names(["drug1", "drug2"])
            normalized = rxnav.normalize(result)

            assert normalized == []

    @pytest.mark.asyncio
    async def test_mixed_success_failure_scenario(self):
        """Test scenario with mixed success and failure"""
        rxnav = RxNavInteractions()

        # First drug found, second not found, third found
        rxcui_responses = [
            {"idGroup": {"rxnormId": ["123"]}},
            {"idGroup": {"rxnormId": []}},  # Not found
            {"idGroup": {"rxnormId": ["789"]}}
        ]

        interactions_response = {"fullInteractionTypeGroup": []}

        with patch('httpx.AsyncClient') as mock_client:
            mock_responses = []
            for response_data in rxcui_responses + [interactions_response]:
                mock_responses.append(mock_httpx_response(response_data))

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=mock_responses)

            result = await rxnav.interactions_for_names(["found1", "notfound", "found2"])

            # Should still work with the found RXCUIs
            assert result == interactions_response

            # Check that interactions call was made with found RXCUIs only
            interactions_call = mock_client.return_value.__aenter__.return_value.get.call_args_list[-1]
            assert interactions_call[1]["params"]["rxcuis"] == "123,789"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])