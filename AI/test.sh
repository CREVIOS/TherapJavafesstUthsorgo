#!/usr/bin/env bash
set -euo pipefail

BASE_URL=${BASE_URL:-http://localhost:8000}

echo "API smoke tests → ${BASE_URL}"

has_jq=true
if ! command -v jq >/dev/null 2>&1; then
  has_jq=false
  echo "Note: jq not found; printing raw JSON"
fi

pretty() {
  if $has_jq; then jq "$1"; else cat; fi
}

echo "\n1) /query symptom_to_drug"
curl -sS -X POST "$BASE_URL/query" \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "chest pain and shortness of breath",
    "query_type": "symptom_to_drug",
    "patient_age": 45,
    "patient_gender": "male"
  }' | pretty '{drugs: .drugs, links: .links}'

echo "\n2) /query side_effects"
curl -sS -X POST "$BASE_URL/query" \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "side effects of aspirin",
    "query_type": "side_effects",
    "current_medications": ["lisinopril"]
  }' | pretty '{drugs: .drugs, links: .links}'

echo "\n3) /query drug_interactions"
curl -sS -X POST "$BASE_URL/query" \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "interaction between warfarin and amoxicillin",
    "query_type": "drug_interactions"
  }' | pretty '{drugs: .drugs, links: .links}'

echo "\n4) /triage (stomach pain)"
curl -sS -X POST "$BASE_URL/triage" \
  -H 'Content-Type: application/json' \
  -d '{
    "symptoms": "stomach pain with vomiting"
  }' | pretty '{department, first_aid, links}'

echo "\n5) /health"
curl -sS "$BASE_URL/health" | pretty '.'

echo "\nDone."


