import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Generate unique bid number
function generateBidNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BID-${timestamp}-${random}`;
}

// GET - Get bids (for admin to review, or vendor to see their bids)
export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;
    const requestId = request.nextUrl.searchParams.get('requestId');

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

    if (user.role === 'VENDOR') {
      whereClause.vendorId = userId;
      if (requestId) {
        whereClause.requestId = requestId;
      }
    } else if (user.role === 'ADMIN') {
      if (requestId) {
        whereClause.requestId = requestId;
      }
    } else if (user.role === 'CLIENT') {
      // Clients can see bids for their own requests
      if (requestId) {
        // Verify the request belongs to this client
        const req = await db.request.findFirst({
          where: { id: requestId, clientId: userId },
        });
        if (!req) {
          return NextResponse.json(
            { error: 'Request not found' },
            { status: 404 }
          );
        }
        whereClause.requestId = requestId;
      } else {
        // Get all bids for all client's requests
        const clientRequests = await db.request.findMany({
          where: { clientId: userId },
          select: { id: true },
        });
        const requestIds = clientRequests.map(r => r.id);
        whereClause.requestId = { in: requestIds };
      }
    }

    const bids = await db.bid.findMany({
      where: whereClause,
      include: {
        request: {
          include: {
            category: true,
          },
        },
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
      orderBy: { submittedAt: 'desc' },
    });

    return NextResponse.json({ bids });
  } catch (error) {
    console.error('Get bids error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create new bid (Vendor only)
export async function POST(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;

    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'VENDOR') {
      return NextResponse.json(
        { error: 'Vendor access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { requestId, images, description, netPrice } = body;

    if (!requestId || !netPrice) {
      return NextResponse.json(
        { error: 'Missing required fields: requestId, netPrice' },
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

    // Check if request exists and is open for bidding
    const requestItem = await db.request.findUnique({
      where: { id: requestId },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Validate request is open for bidding
    if (requestItem.status !== 'OPEN_FOR_BIDDING') {
      return NextResponse.json(
        { error: 'This request is not open for bidding' },
        { status: 400 }
      );
    }

    // Check if vendor already bid on this request
    const existingBid = await db.bid.findFirst({
      where: { requestId, vendorId: userId },
    });

    if (existingBid) {
      return NextResponse.json(
        { error: 'You have already bid on this request' },
        { status: 400 }
      );
    }

    // Get platform settings for commission
    let settings = await db.platformSettings.findFirst();
    if (!settings) {
      settings = await db.platformSettings.create({ data: {} });
    }

    // Create bid
    const bid = await db.bid.create({
      data: {
        bidNumber: generateBidNumber(),
        requestId,
        vendorId: userId,
        images: imagesStr,
        description,
        netPrice: parseFloat(netPrice),
        markupPercent: settings.defaultCommissionPercent,
        clientPrice: parseFloat(netPrice) * (1 + settings.defaultCommissionPercent / 100),
        vendorRating: user.rating,
        status: 'PENDING',
      },
      include: {
        request: true,
        vendor: {
          select: {
            id: true,
            name: true,
            shopName: true,
            rating: true,
          },
        },
      },
    });

    // Update request status to BIDS_RECEIVED if this is the first bid
    const bidCount = await db.bid.count({ where: { requestId } });
    if (bidCount === 1) {
      await db.request.update({
        where: { id: requestId },
        data: { status: 'BIDS_RECEIVED' },
      });
    }

    // Get admin user for notification
    const adminUser = await db.user.findFirst({
      where: { role: 'ADMIN' },
    });

    // Notify admin about new bid
    if (adminUser) {
      await db.notification.create({
        data: {
          userId: adminUser.id,
          title: 'New Bid Received',
          message: `New bid received for request ${requestItem.requestNumber}`,
          type: 'NEW_BID',
          entityId: bid.id,
          entityType: 'BID',
        },
      });
    }

    return NextResponse.json({
      message: 'Bid submitted successfully',
      bid,
    });
  } catch (error) {
    console.error('Create bid error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
