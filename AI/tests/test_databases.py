import pytest
import asyncio
from unittest.mock import AsyncMock, patch, MagicMock
import httpx

from tools.databases import FDADrugAPI, RxNormAPI, PubMedAPI, http_get_json


class TestHttpGetJson:
    """Test the http_get_json utility function"""

    @pytest.mark.asyncio
    async def test_successful_request(self):
        """Test successful HTTP request"""
        mock_response = {"status": "success", "data": "test"}

        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = MagicMock()
            mock_response_obj.request.url = "https://test.com"
            mock_response_obj.status_code = 200
            mock_response_obj.json.return_value = mock_response
            mock_response_obj.raise_for_status.return_value = None

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            result = await http_get_json("https://test.com", params={"q": "test"})

            assert result == mock_response
            mock_client.return_value.__aenter__.return_value.get.assert_called_once()

    @pytest.mark.asyncio
    async def test_http_error_handling(self):
        """Test HTTP error handling"""
        with patch('httpx.AsyncClient') as mock_client:
            mock_response_obj = MagicMock()
            mock_response_obj.raise_for_status.side_effect = httpx.HTTPStatusError(
                "404 Not Found", request=MagicMock(), response=MagicMock()
            )

            mock_client.return_value.__aenter__.return_value.get = AsyncMock(return_value=mock_response_obj)

            with pytest.raises(httpx.HTTPStatusError):
                await http_get_json("https://test.com")

    @pytest.mark.asyncio
    async def test_timeout_parameter(self):
        """Test timeout parameter is passed correctly"""
        with patch('httpx.AsyncClient') as mock_client:
            mock_get = AsyncMock()
            mock_get.request.url = "https://test.com"
            mock_get.status_code = 200
            mock_get.json.return_value = {}
            mock_get.raise_for_status.return_value = None

            mock_client.return_value.__aenter__.return_value.get = mock_get

            await http_get_json("https://test.com", timeout=60)

            mock_get.assert_called_once_with("https://test.com", params={}, timeout=60)

    @pytest.mark.asyncio
    async def test_empty_params(self):
        """Test with empty parameters"""
        with patch('httpx.AsyncClient') as mock_client:
            mock_get = AsyncMock()
            mock_get.request.url = "https://test.com"
            mock_get.status_code = 200
            mock_get.json.return_value = {}
            mock_get.raise_for_status.return_value = None

            mock_client.return_value.__aenter__.return_value.get = mock_get

            await http_get_json("https://test.com")

            mock_get.assert_called_once_with("https://test.com", params={}, timeout=30)


class TestFDADrugAPI:
    """Test FDA Drug API wrapper"""

    @pytest.fixture
    def fda_api(self):
        return FDADrugAPI()

    @pytest.mark.asyncio
    async def test_search_label_default(self, fda_api):
        """Test label search (default type)"""
        mock_response = {
            "results": [
                {
                    "openfda": {"brand_name": ["Aspirin"], "generic_name": ["acetylsalicylic acid"]},
                    "indications_and_usage": ["Pain relief"]
                }
            ]
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await fda_api.search("Aspirin")

            assert result == mock_response
            mock_http.assert_called_once()

            # Check the URL and params
            call_args = mock_http.call_args
            assert "drug/label.json" in call_args[0][0]
            assert "Aspirin" in call_args[1]["params"]["search"]

    @pytest.mark.asyncio
    async def test_search_adverse_events(self, fda_api):
        """Test adverse events search"""
        mock_response = {"results": [{"serious": "1", "patient": {}}]}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await fda_api.search("Aspirin", search_type="adverse")

            assert result == mock_response
            call_args = mock_http.call_args
            assert "drug/event.json" in call_args[0][0]

    @pytest.mark.asyncio
    async def test_search_ndc(self, fda_api):
        """Test NDC (National Drug Code) search"""
        mock_response = {"results": [{"product_ndc": "12345-678-90"}]}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await fda_api.search("Aspirin", search_type="ndc")

            assert result == mock_response
            call_args = mock_http.call_args
            assert "drug/ndc.json" in call_args[0][0]

    @pytest.mark.asyncio
    async def test_search_404_handling(self, fda_api):
        """Test 404 error handling returns empty results"""
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            # Create a proper HTTPStatusError with response
            mock_response = MagicMock()
            mock_response.status_code = 404
            error = httpx.HTTPStatusError("404 Not Found", request=MagicMock(), response=mock_response)
            mock_http.side_effect = error

            result = await fda_api.search("NonexistentDrug")

            assert result == {"results": []}

    @pytest.mark.asyncio
    async def test_search_other_http_errors(self, fda_api):
        """Test that non-404 HTTP errors are re-raised"""
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_response = MagicMock()
            mock_response.status_code = 500
            error = httpx.HTTPStatusError("500 Server Error", request=MagicMock(), response=mock_response)
            mock_http.side_effect = error

            with pytest.raises(httpx.HTTPStatusError):
                await fda_api.search("Aspirin")

    @pytest.mark.asyncio
    async def test_search_invalid_type_fallback(self, fda_api):
        """Test invalid search type falls back to label"""
        mock_response = {"results": []}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await fda_api.search("Aspirin", search_type="invalid_type")

            call_args = mock_http.call_args
            assert "drug/label.json" in call_args[0][0]  # Should fall back to label

    @pytest.mark.asyncio
    async def test_search_params_format(self, fda_api):
        """Test that search parameters are formatted correctly"""
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = {"results": []}

            await fda_api.search("Test Drug Name")

            call_args = mock_http.call_args
            params = call_args[1]["params"]

            assert "Test Drug Name" in params["search"]
            assert "openfda.brand_name" in params["search"]
            assert "openfda.generic_name" in params["search"]
            assert params["limit"] == 10


class TestRxNormAPI:
    """Test RxNorm API wrapper"""

    @pytest.fixture
    def rxnorm_api(self):
        return RxNormAPI()

    @pytest.mark.asyncio
    async def test_rxcui_success(self, rxnorm_api):
        """Test successful RXCUI lookup"""
        mock_response = {
            "idGroup": {
                "rxnormId": ["12345"]
            }
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await rxnorm_api.rxcui("Aspirin")

            assert result == mock_response
            call_args = mock_http.call_args
            assert "rxcui.json" in call_args[0][0]
            assert call_args[1]["params"]["name"] == "Aspirin"

    @pytest.mark.asyncio
    async def test_related_success_first_endpoint(self, rxnorm_api):
        """Test successful related lookup with first endpoint"""
        mock_response = {"relatedGroup": {"conceptGroup": []}}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = mock_response

            result = await rxnorm_api.related("12345")

            assert result == mock_response
            mock_http.assert_called_once()
            call_args = mock_http.call_args
            assert "rxcui/12345/related.json" in call_args[0][0]

    @pytest.mark.asyncio
    async def test_related_fallback_endpoints(self, rxnorm_api):
        """Test related lookup falls back to other endpoints on failure"""
        mock_response = {"properties": {"rxcui": "12345"}}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            # First two calls fail, third succeeds
            mock_http.side_effect = [
                Exception("First endpoint failed"),
                Exception("Second endpoint failed"),
                mock_response
            ]

            result = await rxnorm_api.related("12345")

            assert result == mock_response
            assert mock_http.call_count == 3

    @pytest.mark.asyncio
    async def test_related_all_endpoints_fail(self, rxnorm_api):
        """Test related lookup when all endpoints fail"""
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = Exception("All endpoints failed")

            result = await rxnorm_api.related("12345")

            assert result == {}
            assert mock_http.call_count == 3


class TestPubMedAPI:
    """Test PubMed API wrapper"""

    @pytest.fixture
    def pubmed_api(self):
        return PubMedAPI()

    @pytest.mark.asyncio
    async def test_search_summary_success(self, pubmed_api):
        """Test successful PubMed search and summary"""
        search_response = {
            "esearchresult": {
                "idlist": ["12345", "67890"],
                "count": "2"
            }
        }
        summary_response = {
            "result": {
                "12345": {"title": "Study 1", "authors": []},
                "67890": {"title": "Study 2", "authors": []}
            }
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = [search_response, summary_response]

            result = await pubmed_api.search_summary("cardiovascular disease", max_results=5)

            assert result == summary_response
            assert mock_http.call_count == 2

            # Check search call
            search_call = mock_http.call_args_list[0]
            assert "esearch.fcgi" in search_call[0][0]
            search_params = search_call[1]["params"]
            assert search_params["term"] == "cardiovascular disease"
            assert search_params["retmax"] == 5
            assert search_params["db"] == "pubmed"

    @pytest.mark.asyncio
    async def test_search_summary_no_results(self, pubmed_api):
        """Test PubMed search with no results"""
        search_response = {
            "esearchresult": {
                "idlist": [],
                "count": "0"
            }
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = search_response

            result = await pubmed_api.search_summary("nonexistent topic")

            assert result == {"count": 0, "articles": {}, "pmids": []}
            assert mock_http.call_count == 1  # Only search call, no summary call

    @pytest.mark.asyncio
    async def test_search_summary_invalid_search_response(self, pubmed_api):
        """Test PubMed search with invalid response structure"""
        search_response = {"invalid": "response"}

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.return_value = search_response

            result = await pubmed_api.search_summary("test query")

            assert result == {"count": 0, "articles": {}, "pmids": []}

    @pytest.mark.asyncio
    async def test_search_summary_default_max_results(self, pubmed_api):
        """Test that default max_results is applied correctly"""
        search_response = {
            "esearchresult": {
                "idlist": ["12345"],
                "count": "1"
            }
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = [search_response, {}]

            await pubmed_api.search_summary("test")

            search_call = mock_http.call_args_list[0]
            search_params = search_call[1]["params"]
            assert search_params["retmax"] == 5  # Default value

    @pytest.mark.asyncio
    async def test_search_summary_custom_max_results(self, pubmed_api):
        """Test custom max_results parameter"""
        search_response = {
            "esearchresult": {
                "idlist": ["12345"],
                "count": "1"
            }
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = [search_response, {}]

            await pubmed_api.search_summary("test", max_results=10)

            search_call = mock_http.call_args_list[0]
            search_params = search_call[1]["params"]
            assert search_params["retmax"] == 10

    @pytest.mark.asyncio
    async def test_search_summary_error_handling(self, pubmed_api):
        """Test error handling in search_summary"""
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = Exception("Network error")

            # Should re-raise the exception
            with pytest.raises(Exception):
                await pubmed_api.search_summary("test query")


class TestIntegration:
    """Integration tests for database APIs"""

    @pytest.mark.asyncio
    async def test_fda_rxnorm_integration_flow(self):
        """Test a typical FDA -> RxNorm integration flow"""
        fda = FDADrugAPI()
        rxnorm = RxNormAPI()

        # Mock FDA response with generic name
        fda_response = {
            "results": [
                {"openfda": {"generic_name": ["acetaminophen"]}}
            ]
        }

        # Mock RxNorm response for the generic name
        rxnorm_response = {
            "idGroup": {"rxnormId": ["161"]}
        }

        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_http.side_effect = [fda_response, rxnorm_response]

            # Get drug info from FDA
            fda_result = await fda.search("Tylenol")

            # Extract generic name and get RxCUI
            generic_name = fda_result["results"][0]["openfda"]["generic_name"][0]
            rxnorm_result = await rxnorm.rxcui(generic_name)

            assert generic_name == "acetaminophen"
            assert rxnorm_result["idGroup"]["rxnormId"][0] == "161"

    @pytest.mark.asyncio
    async def test_error_resilience_chain(self):
        """Test that APIs handle errors gracefully in a chain"""
        fda = FDADrugAPI()
        pubmed = PubMedAPI()

        # FDA fails with 404, PubMed succeeds
        with patch('tools.databases.http_get_json', new_callable=AsyncMock) as mock_http:
            mock_response = MagicMock()
            mock_response.status_code = 404
            fda_error = httpx.HTTPStatusError("404", request=MagicMock(), response=mock_response)

            pubmed_response = {"esearchresult": {"idlist": ["123"], "count": "1"}}

            mock_http.side_effect = [fda_error, pubmed_response, {}]

            # FDA search fails but returns empty results
            fda_result = await fda.search("UnknownDrug")
            assert fda_result == {"results": []}

            # PubMed search succeeds
            pubmed_result = await pubmed.search_summary("UnknownDrug")
            assert pubmed_result == {}


if __name__ == "__main__":
    pytest.main([__file__, "-v"])