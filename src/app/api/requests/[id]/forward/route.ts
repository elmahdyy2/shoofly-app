import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, BidStatus } from '@prisma/client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST - Forward selected bids to client (Admin only)
export async function POST(request: NextRequest, { params }: RouteParams) {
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
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { bidIds } = body; // Array of bid IDs to forward

    if (!bidIds || bidIds.length === 0) {
      return NextResponse.json(
        { error: 'No bids selected to forward' },
        { status: 400 }
      );
    }

    // Get request
    const requestItem = await db.request.findUnique({
      where: { id },
      include: { client: true },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Mark selected bids as forwarded (change status to SELECTED)
    await db.bid.updateMany({
      where: {
        id: { in: bidIds },
        requestId: id,
      },
      data: { status: BidStatus.SELECTED },
    });

    // Reject other bids
    await db.bid.updateMany({
      where: {
        requestId: id,
        id: { notIn: bidIds },
        status: BidStatus.PENDING,
      },
      data: { status: BidStatus.REJECTED },
    });

    // Update request status
    const updated = await db.request.update({
      where: { id },
      data: { status: RequestStatus.OFFERS_FORWARDED },
    });

    // Create notification for client
    await db.notification.create({
      data: {
        userId: requestItem.clientId,
        title: 'Offers Received',
        message: `You have ${bidIds.length} offers for your request #${requestItem.requestNumber}`,
        type: 'OFFERS_RECEIVED',
        entityId: id,
        entityType: 'REQUEST',
      },
    });

    return NextResponse.json({
      message: 'Offers forwarded to client successfully',
      request: updated,
      forwardedBidCount: bidIds.length,
    });
  } catch (error) {
    console.error('Forward offers error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
