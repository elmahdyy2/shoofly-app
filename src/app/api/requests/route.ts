import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus } from '@prisma/client';

// Generate unique request number
function generateRequestNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `REQ-${timestamp}-${random}`;
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Get matching vendors within radius
async function findMatchingVendors(
  categoryId: string,
  clientLat: number,
  clientLon: number,
  initialRadius: number = 5.0,
  minVendors: number = 3,
  maxRadius: number = 50.0,
  stepSize: number = 5.0
): Promise<{ vendorIds: string[]; finalRadius: number }> {
  // Get all vendors registered for this category
  const vendorsInCategory = await db.vendorCategory.findMany({
    where: { categoryId },
    include: {
      vendor: {
        where: {
          isActive: true,
          latitude: { not: null },
          longitude: { not: null },
        },
      },
    },
  });

  // Filter by distance and expand radius if needed
  let currentRadius = initialRadius;
  let matchingVendors: string[] = [];

  while (currentRadius <= maxRadius) {
    matchingVendors = vendorsInCategory
      .filter(vc => {
        if (!vc.vendor.latitude || !vc.vendor.longitude) return false;
        const distance = calculateDistance(
          clientLat, clientLon,
          vc.vendor.latitude, vc.vendor.longitude
        );
        return distance <= currentRadius;
      })
      .map(vc => vc.vendorId);

    if (matchingVendors.length >= minVendors) {
      break;
    }

    currentRadius += stepSize;
  }

  return {
    vendorIds: matchingVendors,
    finalRadius: currentRadius,
  };
}

// GET - List requests
export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;
    const userRole = request.nextUrl.searchParams.get('role');
    const status = request.nextUrl.searchParams.get('status');

    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    let whereClause: Record<string, unknown> = {};

    // Filter based on role
    if (user.role === 'CLIENT') {
      whereClause.clientId = userId;
    } else if (user.role === 'VENDOR') {
      // Vendors see requests that are open for bidding and match their categories
      const vendorCategories = await db.vendorCategory.findMany({
        where: { vendorId: userId },
        select: { categoryId: true },
      });
      const categoryIds = vendorCategories.map(vc => vc.categoryId);

      whereClause = {
        status: RequestStatus.OPEN_FOR_BIDDING,
        categoryId: { in: categoryIds },
      };
    } else if (user.role === 'ADMIN') {
      // Admins see all requests
      if (status) {
        whereClause.status = status as RequestStatus;
      }
    }

    const requests = await db.request.findMany({
      where: whereClause,
      include: {
        category: true,
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        bids: {
          include: {
            vendor: {
              select: {
                id: true,
                name: true,
                shopName: true,
                rating: true,
                totalReviews: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Get requests error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create new request
export async function POST(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;
    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, description, categoryId, images, latitude, longitude, address } = body;

    if (!categoryId || !latitude || !longitude) {
      return NextResponse.json(
        { error: 'Missing required fields: categoryId, latitude, longitude' },
        { status: 400 }
      );
    }

    // Handle images - support multiple images as JSON array
    let imagesStr = '[]';
    if (Array.isArray(images)) {
      imagesStr = JSON.stringify(images.filter(Boolean));
    } else if (typeof images === 'string' && images) {
      imagesStr = JSON.stringify([images]);
    }

    // Create request
    const newRequest = await db.request.create({
      data: {
        requestNumber: generateRequestNumber(),
        clientId: userId,
        title,
        description,
        categoryId,
        images: imagesStr,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        address,
        status: RequestStatus.PENDING_ADMIN_REVISION,
        deliveryPhone: body.deliveryPhone,
        deliveryNotes: body.deliveryNotes,
      },
      include: {
        category: true,
        client: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: 'Request created successfully',
      request: newRequest,
    });
  } catch (error) {
    console.error('Create request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
