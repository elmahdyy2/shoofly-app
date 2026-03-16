#!/bin/bash
BASE_URL="http://localhost:3000"

echo "Testing API responses..."
echo ""

# Test login
echo "1. Login Test:"
RESULT=$(curl -s -c /tmp/cookies.txt -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@shoofly.eg", "password": "admin123"}')
echo "   $RESULT"

# Test me
echo ""
echo "2. Auth Me Test:"
ME=$(curl -s -b /tmp/cookies.txt "$BASE_URL/api/auth/me")
echo "   $ME"

# Test categories
echo ""
echo "3. Categories Test:"
CATS=$(curl -s -b /tmp/cookies.txt "$BASE_URL/api/categories")
echo "   Found: $(echo $CATS | grep -o '"id"' | wc -l) categories"

# Test create request
echo ""
echo "4. Create Request Test (needs client):"
# Login as client
curl -s -c /tmp/cookies.txt -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "client@shoofly.eg", "password": "client123"}' > /dev/null

# Get plumbing category ID
PLUMBING_ID=$(curl -s "$BASE_URL/api/categories" | grep -o '"id":"cmmtt3goy[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Plumbing ID: $PLUMBING_ID"

# Create request
REQ=$(curl -s -b /tmp/cookies.txt -X POST "$BASE_URL/api/requests" \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Test Request\",
    \"description\": \"Test\",
    \"categoryId\": \"$PLUMBING_ID\",
    \"images\": [\"test.jpg\"],
    \"latitude\": 30.0444,
    \"longitude\": 31.2357,
    \"address\": \"Cairo\"
  }")
echo "   $REQ"
