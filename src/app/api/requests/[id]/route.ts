import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus } from '@prisma/client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - Get single request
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

    const requestItem = await db.request.findUnique({
      where: { id },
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
          orderBy: { submittedAt: 'desc' },
        },
        deliveredBy: {
          select: {
            id: true,
            name: true,
            shopName: true,
          },
        },
      },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Check access permissions
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Clients can only see their own requests
    if (user.role === 'CLIENT' && requestItem.clientId !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Vendors can only see requests that are open for bidding or where they have bids
    if (user.role === 'VENDOR') {
      const hasBid = requestItem.bids.some(b => b.vendorId === userId);
      if (requestItem.status !== RequestStatus.OPEN_FOR_BIDDING && !hasBid) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
      // Hide client info from vendors
      requestItem.client = { id: '', name: 'Client', email: '', phone: '' };
    }

    return NextResponse.json({ request: requestItem });
  } catch (error) {
    console.error('Get request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update request (accept/reject for admin, cancel for client)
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
    const { status, adminNotes } = body;

    const requestItem = await db.request.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Admin can update status
    if (user.role === 'ADMIN') {
      const updated = await db.request.update({
        where: { id },
        data: {
          status: status as RequestStatus,
          adminNotes,
        },
      });
      return NextResponse.json({ request: updated });
    }

    // Client can cancel their own requests
    if (user.role === 'CLIENT' && requestItem.clientId === userId) {
      if (status === 'CLOSED_CANCELLED') {
        const updated = await db.request.update({
          where: { id },
          data: { status: RequestStatus.CLOSED_CANCELLED },
        });
        return NextResponse.json({ request: updated });
      }
    }

    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  } catch (error) {
    console.error('Update request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
