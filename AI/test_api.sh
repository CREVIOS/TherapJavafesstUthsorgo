#!/bin/bash

# Medical AI Microservice API Test Script
# Make sure the server is running: python main.py

BASE_URL="http://localhost:8000"

echo "🔬 Testing Medical AI Microservice API Endpoints"
echo "================================================="

# Test 1: Basic symptom query
echo -e "\n1️⃣  Testing Basic Symptom Query (Chest Pain)"
echo "----------------------------------------------"
curl -X POST "$BASE_URL/query" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "chest pain and shortness of breath",
    "query_type": "symptom_to_drug",
    "patient_age": 45,
    "patient_gender": "male"
  }' | jq '.'

echo -e "\n\n"

# Test 2: Drug information lookup
echo "2️⃣  Testing Drug Information Lookup (Aspirin Side Effects)"
echo "-----------------------------------------------------------"
curl -X POST "$BASE_URL/query" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "side effects of aspirin",
    "query_type": "side_effects",
    "current_medications": ["lisinopril"]
  }' | jq '.'

echo -e "\n\n"

# Test 3: Drug interaction check
echo "3️⃣  Testing Drug Interaction Check (Warfarin + Amoxicillin)"
echo "------------------------------------------------------------"
curl -X POST "$BASE_URL/query" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "interaction between warfarin and amoxicillin",
    "query_type": "drug_interactions"
  }' | jq '.'

echo -e "\n\n"

# Test 4: Health check
echo "4️⃣  Testing Health Check Endpoint"
echo "----------------------------------"
curl -X GET "$BASE_URL/health" | jq '.'

echo -e "\n\n"

# Test 5: Root endpoint
echo "5️⃣  Testing Root Endpoint"
echo "-------------------------"
curl -X GET "$BASE_URL/" | jq '.'

echo -e "\n\n"

# Test 6: Tools test endpoint
echo "6️⃣  Testing Tools Test Endpoint"
echo "-------------------------------"
curl -X GET "$BASE_URL/tools/test" | jq '.'

echo -e "\n\n"

# Test 7: Stream processing (this will show real-time streaming)
echo "7️⃣  Testing Stream Processing (Type 2 Diabetes Treatment)"
echo "----------------------------------------------------------"
echo "Note: This will stream responses in real-time..."
curl -X POST "$BASE_URL/query/stream" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "treatment for type 2 diabetes",
    "include_web_search": true
  }'

echo -e "\n\n🎉 API Testing Complete!"
