#!/bin/bash
BASE_URL="http://localhost:3000"
echo "=========================================="
echo "🚀 SHOOFLY PLATFORM SIMULATION"
echo "=========================================="
echo ""

# 1. Register Admin
echo "1️⃣  Registering Admin User..."
ADMIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@shoofly.eg",
    "password": "admin123",
    "name": "أحمد محمد",
    "phone": "+201234567890",
    "role": "ADMIN"
  }')
echo "Admin: $ADMIN_RESPONSE"
ADMIN_ID=$(echo $ADMIN_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""

# 2. Register Client
echo "2️⃣  Registering Client User..."
CLIENT_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@shoofly.eg",
    "password": "client123",
    "name": "محمد علي",
    "phone": "+201111111111",
    "role": "CLIENT",
    "latitude": 30.0444,
    "longitude": 31.2357,
    "address": "القاهرة، مصر"
  }')
echo "Client: $CLIENT_RESPONSE"
CLIENT_ID=$(echo $CLIENT_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""

# 3. Register Vendor 1
echo "3️⃣  Registering Vendor 1 (Plumber)..."
VENDOR1_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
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
echo "Vendor 1: $VENDOR1_RESPONSE"
VENDOR1_ID=$(echo $VENDOR1_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""

# 4. Register Vendor 2
echo "4️⃣  Registering Vendor 2 (Electrician)..."
VENDOR2_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "electrician@shoofly.eg",
    "password": "vendor123",
    "name": "محمود الكهربائي",
    "phone": "+201333333333",
    "role": "VENDOR",
    "shopName": "محل محمود للكهرباء",
    "shopDescription": "صيانة وتركيب كهرباء منزلية",
    "latitude": 30.0450,
    "longitude": 31.2300,
    "address": "وسط البلد، القاهرة"
  }')
echo "Vendor 2: $VENDOR2_RESPONSE"
VENDOR2_ID=$(echo $VENDOR2_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""

# 5. Create Categories
echo "5️⃣  Creating Service Categories..."
CAT1=$(curl -s -X POST "$BASE_URL/api/categories" \
  -H "Content-Type: application/json" \
  -d '{"name": "سباكة", "slug": "plumbing", "description": "خدمات السباكة والصيانة"}')
echo "Category 1: $CAT1"

CAT2=$(curl -s -X POST "$BASE_URL/api/categories" \
  -H "Content-Type: application/json" \
  -d '{"name": "كهرباء", "slug": "electrical", "description": "خدمات الكهرباء والصيانة"}')
echo "Category 2: $CAT2"

CAT3=$(curl -s -X POST "$BASE_URL/api/categories" \
  -H "Content-Type: application/json" \
  -d '{"name": "تكييف", "slug": "hvac", "description": "تركيب وصيانة التكييف"}')
echo "Category 3: $CAT3"
echo ""

# Get Categories
echo "6️⃣  Fetching Categories..."
CATEGORIES=$(curl -s "$BASE_URL/api/categories")
echo "Categories: $CATEGORIES"
PLUMBING_ID=$(echo $CATEGORIES | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo ""

echo "=========================================="
echo "✅ Setup Complete!"
echo "Admin ID: $ADMIN_ID"
echo "Client ID: $CLIENT_ID"
echo "Vendor 1 ID: $VENDOR1_ID"
echo "Vendor 2 ID: $VENDOR2_ID"
echo "Plumbing Category ID: $PLUMBING_ID"
echo "=========================================="
