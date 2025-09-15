package com.uthsorgo.controller;

import com.uthsorgo.service.MedicationSearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/medications/search")
@RequiredArgsConstructor
public class MedicationSearchController {

    private final MedicationSearchService service;

    @GetMapping(value = "/query", produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("permitAll()")
    public ResponseEntity<String> query(@RequestParam("q") String q,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(service.search(q, limit));
    }

    @GetMapping(value = "/alpha", produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("permitAll()")
    public ResponseEntity<String> alpha(@RequestParam("letter") String letter,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(service.alpha(letter, limit));
    }

    @GetMapping(value = "/alphabet", produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("permitAll()")
    public ResponseEntity<String> alphabet(
            @RequestParam(value = "per_letter_limit", required = false) Integer perLetterLimit) {
        return ResponseEntity.ok(service.alphabet(perLetterLimit));
    }
}
