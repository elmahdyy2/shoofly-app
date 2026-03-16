import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { BidStatus, RequestStatus } from '@prisma/client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - Get single bid
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const userId = request.cookies.get('shoofly_user_id')?.value;

    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const bid = await db.bid.findUnique({
      where: { id },
      include: {
        request: {
          include: {
            category: true,
            client: {
              select: {
                id: true,
                name: true,
              },
            },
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
    });

    if (!bid) {
      return NextResponse.json(
        { error: 'Bid not found' },
        { status: 404 }
      );
    }

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check access
    if (user.role === 'VENDOR' && bid.vendorId !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    if (user.role === 'CLIENT' && bid.request.clientId !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // For clients, hide vendor details
    if (user.role === 'CLIENT') {
      bid.vendor = {
        id: '',
        name: 'Vendor',
        shopName: null,
        rating: bid.vendor.rating,
        totalReviews: bid.vendor.totalReviews,
      };
    }

    return NextResponse.json({ bid });
  } catch (error) {
    console.error('Get bid error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH - Alias for PUT (common REST pattern)
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return PUT(request, { params });
}

// PUT - Update bid (admin markup, or client acceptance)
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const userId = request.cookies.get('shoofly_user_id')?.value;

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

    const body = await request.json();
    const { status, markupPercent, adminNotes, action } = body;

    // Handle action parameter (alias for status)
    const actualStatus = action === 'accept' ? 'ACCEPTED_BY_CLIENT' : status;

    const bid = await db.bid.findUnique({
      where: { id },
      include: { request: true },
    });

    if (!bid) {
      return NextResponse.json(
        { error: 'Bid not found' },
        { status: 404 }
      );
    }

    // Admin can update markup and select/reject bids
    if (user.role === 'ADMIN') {
      const updateData: Record<string, unknown> = {
        status: status as BidStatus,
        adminNotes,
        adminMarkedUp: true,
      };

      if (markupPercent !== undefined) {
        updateData.markupPercent = parseFloat(markupPercent);
        updateData.clientPrice = bid.netPrice * (1 + parseFloat(markupPercent) / 100);
      }

      const updated = await db.bid.update({
        where: { id },
        data: updateData,
      });

      return NextResponse.json({ bid: updated });
    }

    // Client can accept a bid
    if (user.role === 'CLIENT' && bid.request.clientId === userId) {
      if (actualStatus === 'ACCEPTED_BY_CLIENT') {
        // Update bid status
        const updated = await db.bid.update({
          where: { id },
          data: { status: BidStatus.ACCEPTED_BY_CLIENT },
        });

        // Update request with selected bid
        const updatedRequest = await db.request.update({
          where: { id: bid.requestId },
          data: {
            selectedBidId: id,
            finalPrice: bid.clientPrice,
            vendorNetPrice: bid.netPrice,
            adminCommission: bid.clientPrice - bid.netPrice,
            status: RequestStatus.OFFERS_FORWARDED,
          },
        });

        // Reject other bids
        await db.bid.updateMany({
          where: {
            requestId: bid.requestId,
            id: { not: id },
            status: BidStatus.PENDING,
          },
          data: { status: BidStatus.REJECTED },
        });

        return NextResponse.json({ bid: updated, request: updatedRequest });
      }
    }

    // Vendor can withdraw their bid
    if (user.role === 'VENDOR' && bid.vendorId === userId) {
      if (actualStatus === 'WITHDRAWN') {
        const updated = await db.bid.update({
          where: { id },
          data: {
            status: BidStatus.WITHDRAWN,
            withdrawnAt: new Date(),
          },
        });
        return NextResponse.json({ bid: updated });
      }
    }

    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  } catch (error) {
    console.error('Update bid error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
