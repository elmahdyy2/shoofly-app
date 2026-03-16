#!/bin/bash
BASE_URL="http://localhost:3000"

# IDs from previous run
ADMIN_ID="cmmtt3gla000archi74c89etc"
CLIENT_ID="cmmtt3gm8000brchiqoy0uctr"
VENDOR1_ID="cmmtt3gn5000crchie11cldxr"
VENDOR2_ID="cmmtt3go2000drchiqbr4ugkj"
PLUMBING_CAT_ID="cmmtt3goy000erchi8a18a5cw"
ELECTRICAL_CAT_ID="cmmtt3gpk000frchirzokbyq2"

echo "=========================================="
echo "📋 SHOOFLY SIMULATION - PART 2"
echo "=========================================="
echo ""

# 7. Assign Vendor Categories
echo "7️⃣  Assigning Vendor Categories..."
curl -s -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR1_ID\", \"categoryId\": \"$PLUMBING_CAT_ID\"}"
echo ""

curl -s -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR2_ID\", \"categoryId\": \"$ELECTRICAL_CAT_ID\"}"
echo ""
echo ""

# 8. Client Creates Request
echo "8️⃣  Client Creating Service Request..."
REQUEST_RESPONSE=$(curl -s -X POST "$BASE_URL/api/requests" \
  -H "Content-Type: application/json" \
  -d "{
    \"clientId\": \"$CLIENT_ID\",
    \"title\": \"إصلاح تسريب مياه في المطبخ\",
    \"description\": \"يوجد تسريب مياه تحت حوض المطبخ، يحتاج إصلاح عاجل. المشكلة في المواسير القديمة وتحتاج تغيير.\",
    \"categoryId\": \"$PLUMBING_CAT_ID\",
    \"latitude\": 30.0444,
    \"longitude\": 31.2357,
    \"address\": \"شارع التحرير، وسط البلد، القاهرة\"
  }")
echo "Request: $REQUEST_RESPONSE"
REQUEST_ID=$(echo $REQUEST_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""
echo "Request ID: $REQUEST_ID"
echo ""

# 9. Get Available Requests for Vendor
echo "9️⃣  Fetching Available Requests for Vendor..."
curl -s "$BASE_URL/api/requests/available/$VENDOR1_ID" | head -c 500
echo "..."
echo ""

# 10. Vendor 1 Submits Bid
echo "🔟 Vendor 1 (Plumber) Submitting Bid..."
BID1_RESPONSE=$(curl -s -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"vendorId\": \"$VENDOR1_ID\",
    \"price\": 350,
    \"description\": \"سأقوم بفحص التسريب وتغيير المواسير التالفة. الضمان سنة كاملة على الأعمال. متاح اليوم بعد الظهر.\",
    \"estimatedDuration\": \"2-3 ساعات\"
  }")
echo "Bid 1: $BID1_RESPONSE"
BID1_ID=$(echo $BID1_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""
echo "Bid 1 ID: $BID1_ID"
echo ""

# 11. Vendor 2 Submits Bid (for comparison)
echo "1️⃣1️⃣  Vendor 2 (also interested) Submitting Bid..."
BID2_RESPONSE=$(curl -s -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"vendorId\": \"$VENDOR2_ID\",
    \"price\": 450,
    \"description\": \"يمكنني إصلاح التسريب مع صيانة شاملة للسباكة. خبرة 20 سنة في المجال.\",
    \"estimatedDuration\": \"1-2 ساعة\"
  }")
echo "Bid 2: $BID2_RESPONSE"
BID2_ID=$(echo $BID2_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""
echo "Bid 2 ID: $BID2_ID"
echo ""

# 12. Get Bids for Request
echo "1️⃣2️⃣  Fetching All Bids for Request..."
curl -s "$BASE_URL/api/bids?requestId=$REQUEST_ID" | head -c 800
echo "..."
echo ""

echo "=========================================="
echo "✅ Part 2 Complete!"
echo "Request ID: $REQUEST_ID"
echo "Bid 1 ID: $BID1_ID"
echo "Bid 2 ID: $BID2_ID"
echo "=========================================="
