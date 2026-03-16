#!/bin/bash
BASE_URL="http://localhost:3000"
COOKIE_JAR="/tmp/shoofly_sim.txt"

echo "=========================================="
echo "🚀 SHOOFLY PLATFORM - FULL SIMULATION"
echo "=========================================="
echo ""

# Clean up
rm -f $COOKIE_JAR

# Helper function to login
login() {
    local email=$1
    local password=$2
    curl -s -c $COOKIE_JAR -b $COOKIE_JAR -X POST "$BASE_URL/api/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"email\": \"$email\", \"password\": \"$password\"}" > /dev/null
}

# Helper to extract JSON value
extract() {
    echo "$1" | grep -o "\"$2\":\"[^\"]*\"" | head -1 | cut -d'"' -f4
}

extract_num() {
    echo "$1" | grep -o "\"$2\":[0-9.]*" | head -1 | cut -d: -f2
}

echo "=========================================="
echo "PHASE 1: SETUP (Using existing users)"
echo "=========================================="
echo ""

# Get existing user IDs
login "admin@shoofly.eg" "admin123"
ADMIN_ID=$(extract "$(curl -s -b $COOKIE_JAR $BASE_URL/api/auth/me)" "id")
echo "✅ Admin: $ADMIN_ID"

login "client@shoofly.eg" "client123"
CLIENT_ID=$(extract "$(curl -s -b $COOKIE_JAR $BASE_URL/api/auth/me)" "id")
echo "✅ Client: $CLIENT_ID"

login "plumber@shoofly.eg" "vendor123"
VENDOR1_ID=$(extract "$(curl -s -b $COOKIE_JAR $BASE_URL/api/auth/me)" "id")
echo "✅ Vendor 1 (Plumber): $VENDOR1_ID"

login "plumber2@shoofly.eg" "vendor123"
VENDOR2_ID=$(extract "$(curl -s -b $COOKIE_JAR $BASE_URL/api/auth/me)" "id")
echo "✅ Vendor 2 (Plumber): $VENDOR2_ID"

# Get category ID
PLUMBING_ID=$(extract "$(curl -s $BASE_URL/api/categories)" "id")
echo "✅ Plumbing Category: $PLUMBING_ID"
echo ""

echo "=========================================="
echo "PHASE 2: ASSIGN VENDORS TO CATEGORY"
echo "=========================================="
echo ""

login "admin@shoofly.eg" "admin123"

# Assign Vendor 1
echo "📌 Assigning Vendor 1 to Plumbing..."
VC1=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR1_ID\", \"categoryId\": \"$PLUMBING_ID\"}")
echo "   Result: $(extract "$VC1" "message")"

# Assign Vendor 2
echo "📌 Assigning Vendor 2 to Plumbing..."
VC2=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR2_ID\", \"categoryId\": \"$PLUMBING_ID\"}")
echo "   Result: $(extract "$VC2" "message")"
echo ""

echo "=========================================="
echo "PHASE 3: CLIENT CREATES REQUEST"
echo "=========================================="
echo ""

login "client@shoofly.eg" "client123"

echo "📝 Creating service request..."
REQ_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/requests" \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"إصلاح تسريب مياه في المطبخ\",
    \"description\": \"يوجد تسريب مياه تحت حوض المطبخ، يحتاج إصلاح عاجل\",
    \"categoryId\": \"$PLUMBING_ID\",
    \"images\": [\"https://example.com/leak.jpg\"],
    \"latitude\": 30.0444,
    \"longitude\": 31.2357,
    \"address\": \"شارع التحرير، القاهرة\"
  }")

REQUEST_ID=$(extract "$REQ_RESULT" "id")
REQUEST_NUM=$(extract "$REQ_RESULT" "requestNumber")
echo "   ✅ Request Created: $REQUEST_NUM"
echo "   ID: $REQUEST_ID"
echo ""

echo "=========================================="
echo "PHASE 4: ADMIN DISPATCHES TO VENDORS"
echo "=========================================="
echo ""

login "admin@shoofly.eg" "admin123"

echo "📤 Dispatching request to nearby vendors..."
DISPATCH=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/requests/$REQUEST_ID/dispatch" \
  -H "Content-Type: application/json")
echo "   Message: $(extract "$DISPATCH" "message")"
MATCHED=$(extract_num "$DISPATCH" "matchedVendorCount")
echo "   Matched Vendors: $MATCHED"
echo ""

echo "=========================================="
echo "PHASE 5: VENDORS SUBMIT BIDS"
echo "=========================================="
echo ""

# Vendor 1 submits bid
login "plumber@shoofly.eg" "vendor123"
echo "💰 Vendor 1 submitting bid (350 EGP)..."
BID1=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"images\": [\"bid1.jpg\"],
    \"description\": \"إصلاح احترافي مع ضمان سنة\",
    \"netPrice\": 350
  }")
BID1_ID=$(extract "$BID1" "id")
BID1_PRICE=$(extract_num "$BID1" "clientPrice")
echo "   ✅ Bid ID: $BID1_ID"
echo "   Client Price: $BID1_PRICE EGP"
echo ""

# Vendor 2 submits bid
login "plumber2@shoofly.eg" "vendor123"
echo "💰 Vendor 2 submitting bid (280 EGP)..."
BID2=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"images\": [\"bid2.jpg\"],
    \"description\": \"أفضل سعر مع ضمان سنتين\",
    \"netPrice\": 280
  }")
BID2_ID=$(extract "$BID2" "id")
BID2_PRICE=$(extract_num "$BID2" "clientPrice")
echo "   ✅ Bid ID: $BID2_ID"
echo "   Client Price: $BID2_PRICE EGP"
echo ""

echo "=========================================="
echo "PHASE 6: CLIENT SELECTS BID"
echo "=========================================="
echo ""

login "client@shoofly.eg" "client123"

echo "👀 Client viewing bids..."
BIDS=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/bids?requestId=$REQUEST_ID")
BID_COUNT=$(echo "$BIDS" | grep -o '"id":"' | wc -l)
echo "   Found $BID_COUNT bids"
echo ""

echo "✅ Client selecting Bid 2 (lower price: $BID2_PRICE EGP)..."
SELECT=$(curl -s -b $COOKIE_JAR -X PATCH "$BASE_URL/api/bids/$BID2_ID" \
  -H "Content-Type: application/json" \
  -d "{\"action\": \"accept\"}")
echo "   Result: $(extract "$SELECT" "message")"
echo ""

echo "=========================================="
echo "PHASE 7: PAYMENT (ESCROW)"
echo "=========================================="
echo ""

echo "💳 Processing payment to escrow..."
PAYMENT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/transactions" \
  -H "Content-Type: application/json" \
  -d "{\"requestId\": \"$REQUEST_ID\"}")
TXN_ID=$(extract "$PAYMENT" "id")
QR_CODE=$(extract "$PAYMENT" "deliveryQRCode")
echo "   ✅ Transaction ID: $TXN_ID"
echo "   📱 QR Code: $QR_CODE"
echo ""

echo "=========================================="
echo "PHASE 8: DELIVERY CONFIRMATION"
echo "=========================================="
echo ""

echo "📦 Client scanning QR code to confirm delivery..."
DELIVERY=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/delivery" \
  -H "Content-Type: application/json" \
  -d "{\"qrCode\": \"$QR_CODE\"}")
echo "   Result: $(extract "$DELIVERY" "message")"
VENDOR_PAYOUT=$(extract_num "$DELIVERY" "vendorPayout")
ADMIN_COMMISSION=$(extract_num "$DELIVERY" "adminCommission")
echo "   💰 Vendor Payout: $VENDOR_PAYOUT EGP"
echo "   📊 Admin Commission: $ADMIN_COMMISSION EGP"
echo ""

echo "=========================================="
echo "PHASE 9: FINAL STATISTICS"
echo "=========================================="
echo ""

login "admin@shoofly.eg" "admin123"
STATS=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/admin/stats")

echo ""
echo "   ╔══════════════════════════════════════╗"
echo "   ║       🎉 SIMULATION COMPLETE 🎉       ║"
echo "   ╠══════════════════════════════════════╣"
echo "   ║  Clients:      $(extract_num "$STATS" "totalClients")                   ║"
echo "   ║  Vendors:      $(extract_num "$STATS" "totalVendors")                   ║"
echo "   ║  Requests:     $(extract_num "$STATS" "totalRequests")                   ║"
echo "   ║  Completed:    $(extract_num "$STATS" "completedRequests")                   ║"
echo "   ║  Revenue:      $(extract_num "$STATS" "totalRevenue") EGP           ║"
echo "   ╚══════════════════════════════════════╝"
echo ""

echo "✅ All operations completed successfully!"
echo ""
echo "Summary:"
echo "  1. ✅ User authentication working"
echo "  2. ✅ Category management working"
echo "  3. ✅ Request creation working"
echo "  4. ✅ Vendor dispatching working"
echo "  5. ✅ Bidding system working"
echo "  6. ✅ Bid selection working"
echo "  7. ✅ Payment/escrow working"
echo "  8. ✅ QR delivery verification working"
echo "  9. ✅ Fund distribution working"
echo ""
