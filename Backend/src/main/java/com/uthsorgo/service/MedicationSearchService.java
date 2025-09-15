package com.uthsorgo.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

@Service
@RequiredArgsConstructor
public class MedicationSearchService {

    private static final String AI_BASE_URL = "https://uthsorgo-ai.onrender.com";

    private final RestTemplate restTemplate = new RestTemplate();

    public String search(String query, Integer limit) {
        String url = UriComponentsBuilder.fromHttpUrl(AI_BASE_URL + "/meds/search")
                .queryParam("q", query)
                .queryParam("limit", limit != null ? limit : 20)
                .toUriString();
        try {
            ResponseEntity<String> res = restTemplate.getForEntity(url, String.class);
            return res.getBody();
        } catch (RestClientException e) {
            throw new IllegalStateException("Failed to search medications", e);
        }
    }

    public String alpha(String letter, Integer limit) {
        String url = UriComponentsBuilder.fromHttpUrl(AI_BASE_URL + "/meds/alpha")
                .queryParam("letter", letter)
                .queryParam("limit", limit != null ? limit : 100)
                .toUriString();
        try {
            ResponseEntity<String> res = restTemplate.getForEntity(url, String.class);
            return res.getBody();
        } catch (RestClientException e) {
            throw new IllegalStateException("Failed to query alpha medications", e);
        }
    }

    public String alphabet(Integer perLetterLimit) {
        String url = UriComponentsBuilder.fromHttpUrl(AI_BASE_URL + "/meds/alphabet")
                .queryParam("per_letter_limit", perLetterLimit != null ? perLetterLimit : 100)
                .toUriString();
        try {
            ResponseEntity<String> res = restTemplate.getForEntity(url, String.class);
            return res.getBody();
        } catch (RestClientException e) {
            throw new IllegalStateException("Failed to fetch alphabet buckets", e);
        }
    }
}
