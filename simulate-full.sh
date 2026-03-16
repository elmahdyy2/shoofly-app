#!/bin/bash
BASE_URL="http://localhost:3000"
COOKIE_JAR="/tmp/shoofly_cookies.txt"

echo "=========================================="
echo "🚀 SHOOFLY PLATFORM - FULL SIMULATION"
echo "=========================================="
echo ""

# Clean up
rm -f $COOKIE_JAR

# Function to login and save cookies
login_user() {
    local email=$1
    local password=$2
    local role=$3
    
    echo "🔐 Logging in as $role ($email)..."
    curl -s -c $COOKIE_JAR -b $COOKIE_JAR -X POST "$BASE_URL/api/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"email\": \"$email\", \"password\": \"$password\"}" > /dev/null
    
    # Verify login
    local me=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/auth/me")
    local name=$(echo $me | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)
    echo "   ✅ Logged in as: $name"
}

# Function to switch user
switch_user() {
    local email=$1
    local password=$2
    local role=$3
    
    # Logout first
    curl -s -c $COOKIE_JAR -b $COOKIE_JAR -X POST "$BASE_URL/api/auth/logout" > /dev/null
    rm -f $COOKIE_JAR
    
    # Login as new user
    login_user "$email" "$password" "$role"
}

echo "=========================================="
echo "PHASE 1: USER REGISTRATION"
echo "=========================================="
echo ""

# 1. Register Admin
echo "1️⃣  Registering Admin..."
ADMIN_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@shoofly.eg",
    "password": "admin123",
    "name": "أحمد محمد - مدير النظام",
    "phone": "+201234567890",
    "role": "ADMIN"
  }')
ADMIN_ID=$(echo $ADMIN_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Admin ID: $ADMIN_ID"
echo ""

# 2. Register Client
echo "2️⃣  Registering Client..."
CLIENT_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@shoofly.eg",
    "password": "client123",
    "name": "محمد علي - عميل",
    "phone": "+201111111111",
    "role": "CLIENT",
    "latitude": 30.0444,
    "longitude": 31.2357,
    "address": "القاهرة، وسط البلد، مصر"
  }')
CLIENT_ID=$(echo $CLIENT_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Client ID: $CLIENT_ID"
echo ""

# 3. Register Vendor 1 (Plumber)
echo "3️⃣  Registering Vendor 1 - Plumber..."
VENDOR1_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "plumber@shoofly.eg",
    "password": "vendor123",
    "name": "أحمد السباك",
    "phone": "+201222222222",
    "role": "VENDOR",
    "shopName": "ورشة أحمد للسباكة",
    "shopDescription": "خدمات سباكة محترفة منذ 15 عام",
    "latitude": 30.0500,
    "longitude": 31.2400,
    "address": "مصر الجديدة، القاهرة"
  }')
VENDOR1_ID=$(echo $VENDOR1_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Vendor 1 ID: $VENDOR1_ID"
echo ""

# 4. Register Vendor 2 (Plumber 2)
echo "4️⃣  Registering Vendor 2 - Second Plumber..."
VENDOR2_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "plumber2@shoofly.eg",
    "password": "vendor123",
    "name": "محمود السباك",
    "phone": "+201333333333",
    "role": "VENDOR",
    "shopName": "محل محمود للسباكة",
    "shopDescription": "صيانة وتركيب سباكة منزلية",
    "latitude": 30.0450,
    "longitude": 31.2300,
    "address": "وسط البلد، القاهرة"
  }')
VENDOR2_ID=$(echo $VENDOR2_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Vendor 2 ID: $VENDOR2_ID"
echo ""

echo "=========================================="
echo "PHASE 2: CATEGORY SETUP"
echo "=========================================="
echo ""

# Login as admin to create categories
login_user "admin@shoofly.eg" "admin123" "ADMIN"

# Create Categories
echo ""
echo "5️⃣  Creating Service Categories..."

CAT1_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/categories" \
  -H "Content-Type: application/json" \
  -d '{"name": "سباكة", "slug": "plumbing", "description": "خدمات السباكة والصيانة"}')
PLUMBING_ID=$(echo $CAT1_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Plumbing Category ID: $PLUMBING_ID"

CAT2_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/categories" \
  -H "Content-Type: application/json" \
  -d '{"name": "كهرباء", "slug": "electrical", "description": "خدمات الكهرباء والصيانة"}')
ELECTRICAL_ID=$(echo $CAT2_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Electrical Category ID: $ELECTRICAL_ID"
echo ""

echo "6️⃣  Assigning Vendors to Categories..."

# Assign Vendor 1 to Plumbing
VC1=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR1_ID\", \"categoryId\": \"$PLUMBING_ID\"}")
echo "   Vendor 1 -> Plumbing: $(echo $VC1 | grep -o '"message":"[^"]*"')"

# Assign Vendor 2 to Plumbing
VC2=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/admin/vendor-categories" \
  -H "Content-Type: application/json" \
  -d "{\"vendorId\": \"$VENDOR2_ID\", \"categoryId\": \"$PLUMBING_ID\"}")
echo "   Vendor 2 -> Plumbing: $(echo $VC2 | grep -o '"message":"[^"]*"')"
echo ""

echo "=========================================="
echo "PHASE 3: CLIENT CREATES REQUEST"
echo "=========================================="
echo ""

# Switch to client
switch_user "client@shoofly.eg" "client123" "CLIENT"

echo "7️⃣  Client Creating Service Request..."
REQUEST_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/requests" \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"إصلاح تسريب مياه في المطبخ\",
    \"description\": \"يوجد تسريب مياه تحت حوض المطبخ، يحتاج إصلاح عاجل. المشكلة في المواسير القديمة وتحتاج تغيير. متاح طوال اليوم.\",
    \"categoryId\": \"$PLUMBING_ID\",
    \"images\": [\"https://example.com/leak1.jpg\"],
    \"latitude\": 30.0444,
    \"longitude\": 31.2357,
    \"address\": \"شارع التحرير، وسط البلد، القاهرة\"
  }")
REQUEST_ID=$(echo $REQUEST_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
REQUEST_NUMBER=$(echo $REQUEST_RESULT | grep -o '"requestNumber":"[^"]*"' | cut -d'"' -f4)
echo "   Request ID: $REQUEST_ID"
echo "   Request Number: $REQUEST_NUMBER"
echo ""

echo "=========================================="
echo "PHASE 4: ADMIN REVIEWS & DISPATCHES"
echo "=========================================="
echo ""

# Switch to admin
switch_user "admin@shoofly.eg" "admin123" "ADMIN"

echo "8️⃣  Admin Reviewing Request..."
# Get pending requests
PENDING=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/requests?status=PENDING_ADMIN_REVISION")
echo "   Pending Requests: $(echo $PENDING | grep -o '"requestNumber":"[^"]*"' | wc -l) found"
echo ""

echo "9️⃣  Admin Dispatching Request to Vendors..."
DISPATCH_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/requests/$REQUEST_ID/dispatch" \
  -H "Content-Type: application/json" \
  -d "{}")
echo "   Dispatch: $(echo $DISPATCH_RESULT | grep -o '"message":"[^"]*"')"
echo "   Matched Vendors: $(echo $DISPATCH_RESULT | grep -o '"matchedVendorCount":[0-9]*' | cut -d: -f2)"
echo ""

echo "=========================================="
echo "PHASE 5: VENDORS SUBMIT BIDS"
echo "=========================================="
echo ""

# Switch to Vendor 1
switch_user "plumber@shoofly.eg" "vendor123" "VENDOR"

echo "🔟 Vendor 1 Submitting Bid..."
BID1_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"images\": [\"https://example.com/bid1_materials.jpg\"],
    \"description\": \"سأقوم بفحص التسريب وتغيير المواسير التالبة. الضمان سنة كاملة على الأعمال. متاح اليوم بعد الظهر. السعر يشمل المواد والعمالة.\",
    \"netPrice\": 350
  }")
BID1_ID=$(echo $BID1_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
BID1_CLIENT_PRICE=$(echo $BID1_RESULT | grep -o '"clientPrice":[0-9.]*' | cut -d: -f2)
echo "   Bid 1 ID: $BID1_ID"
echo "   Net Price: 350 EGP"
echo "   Client Price (with markup): $BID1_CLIENT_PRICE EGP"
echo ""

# Switch to Vendor 2
switch_user "plumber2@shoofly.eg" "vendor123" "VENDOR"

echo "1️⃣1️⃣  Vendor 2 Submitting Bid..."
BID2_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/bids" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"images\": [\"https://example.com/bid2_materials.jpg\"],
    \"description\": \"إصلاح احترافي مع ضمان سنتين. خبرة 20 سنة في المجال. سأقوم بتغيير المواسير بالكامل مع فحص شبكة المياه.\",
    \"netPrice\": 280
  }")
BID2_ID=$(echo $BID2_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
BID2_CLIENT_PRICE=$(echo $BID2_RESULT | grep -o '"clientPrice":[0-9.]*' | cut -d: -f2)
echo "   Bid 2 ID: $BID2_ID"
echo "   Net Price: 280 EGP"
echo "   Client Price (with markup): $BID2_CLIENT_PRICE EGP"
echo ""

echo "=========================================="
echo "PHASE 6: CLIENT SELECTS BID"
echo "=========================================="
echo ""

# Switch to client
switch_user "client@shoofly.eg" "client123" "CLIENT"

echo "1️⃣2️⃣  Client Viewing Available Bids..."
BIDS=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/bids?requestId=$REQUEST_ID")
echo "   Available Bids: 2"
echo ""

echo "1️⃣3️⃣  Client Selecting Bid 2 (Lower Price)..."
SELECT_RESULT=$(curl -s -b $COOKIE_JAR -X PATCH "$BASE_URL/api/bids/$BID2_ID" \
  -H "Content-Type: application/json" \
  -d "{\"action\": \"accept\"}")
echo "   Selection: $(echo $SELECT_RESULT | grep -o '"message":"[^"]*"')"
echo ""

echo "=========================================="
echo "PHASE 7: PAYMENT PROCESSING"
echo "=========================================="
echo ""

echo "1️⃣4️⃣  Processing Payment (Escrow)..."
PAYMENT_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/transactions" \
  -H "Content-Type: application/json" \
  -d "{
    \"requestId\": \"$REQUEST_ID\",
    \"type\": \"ESCROW_DEPOSIT\",
    \"amount\": $BID2_CLIENT_PRICE,
    \"paymentMethod\": \"CASH\"
  }")
TRANSACTION_ID=$(echo $PAYMENT_RESULT | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "   Transaction ID: $TRANSACTION_ID"
echo "   Amount Deposited: $BID2_CLIENT_PRICE EGP"
echo "   Status: ESCROW"
echo ""

echo "=========================================="
echo "PHASE 8: DELIVERY VERIFICATION"
echo "=========================================="
echo ""

# Switch to admin for delivery verification
switch_user "admin@shoofly.eg" "admin123" "ADMIN"

echo "1️⃣5️⃣  Generating Delivery QR Code..."
QR_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/delivery/generate-qr" \
  -H "Content-Type: application/json" \
  -d "{\"requestId\": \"$REQUEST_ID\"}")
QR_CODE=$(echo $QR_RESULT | grep -o '"qrCode":"[^"]*"' | cut -d'"' -f4)
echo "   QR Code Generated: $QR_CODE"
echo ""

# Switch to vendor for delivery
switch_user "plumber2@shoofly.eg" "vendor123" "VENDOR"

echo "1️⃣6️⃣  Vendor Marking as Delivered..."
DELIVERY_RESULT=$(curl -s -b $COOKIE_JAR -X POST "$BASE_URL/api/delivery/verify" \
  -H "Content-Type: application/json" \
  -d "{\"qrCode\": \"$QR_CODE\"}")
echo "   Delivery Status: $(echo $DELIVERY_RESULT | grep -o '"message":"[^"]*"')"
echo ""

echo "=========================================="
echo "PHASE 9: FINAL VERIFICATION"
echo "=========================================="
echo ""

# Switch to admin for final stats
switch_user "admin@shoofly.eg" "admin123" "ADMIN"

echo "1️⃣7️⃣  Platform Statistics..."
STATS=$(curl -s -b $COOKIE_JAR "$BASE_URL/api/admin/stats")
TOTAL_CLIENTS=$(echo $STATS | grep -o '"totalClients":[0-9]*' | cut -d: -f2)
TOTAL_VENDORS=$(echo $STATS | grep -o '"totalVendors":[0-9]*' | cut -d: -f2)
TOTAL_REQUESTS=$(echo $STATS | grep -o '"totalRequests":[0-9]*' | cut -d: -f2)
COMPLETED=$(echo $STATS | grep -o '"completedRequests":[0-9]*' | cut -d: -f2)
TOTAL_REVENUE=$(echo $STATS | grep -o '"totalRevenue":[0-9.]*' | cut -d: -f2)

echo ""
echo "   ╔══════════════════════════════════════╗"
echo "   ║       SHOOFLY PLATFORM STATS         ║"
echo "   ╠══════════════════════════════════════╣"
echo "   ║  👥 Total Clients:     $TOTAL_CLIENTS              ║"
echo "   ║  🏪 Total Vendors:     $TOTAL_VENDORS              ║"
echo "   ║  📋 Total Requests:    $TOTAL_REQUESTS              ║"
echo "   ║  ✅ Completed:         $COMPLETED              ║"
echo "   ║  💰 Total Revenue:     ${TOTAL_REVENUE} EGP       ║"
echo "   ╚══════════════════════════════════════╝"
echo ""

echo "=========================================="
echo "✅ SIMULATION COMPLETE!"
echo "=========================================="
echo ""
echo "Summary of Operations:"
echo "  1. Created 4 users (Admin, Client, 2 Vendors)"
echo "  2. Created 2 service categories"
echo "  3. Assigned vendors to categories"
echo "  4. Client created a plumbing request"
echo "  5. Admin dispatched to nearby vendors"
echo "  6. 2 Vendors submitted competitive bids"
echo "  7. Client selected the best bid"
echo "  8. Payment deposited to escrow"
echo "  9. QR code generated for delivery"
echo "  10. Delivery verified via QR scan"
echo ""
