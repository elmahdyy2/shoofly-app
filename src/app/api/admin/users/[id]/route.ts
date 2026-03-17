import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const userId = cookieStore.get('shoofly_user_id')?.value;

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if current user is admin
    const currentUser = await db.user.findUnique({
      where: { id: userId },
    });

    if (!currentUser || currentUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Fetch user details with all related data
    const user = await db.user.findUnique({
      where: { id },
      include: {
        vendorCategories: {
          include: {
            category: true,
          },
        },
        requestsAsClient: {
          include: {
            category: true,
            bids: {
              include: {
                vendor: {
                  select: {
                    id: true,
                    name: true,
                    shopName: true,
                    rating: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        bidsAsVendor: {
          include: {
            request: {
              include: {
                category: true,
                client: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
          take: 20,
        },
        transactions: {
          include: {
            request: {
              select: {
                id: true,
                requestNumber: true,
                title: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        notifications: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Calculate statistics based on role
    let statistics: Record<string, unknown> = {};

    if (user.role === 'VENDOR') {
      // Vendor statistics
      const allBids = await db.bid.findMany({
        where: { vendorId: id },
      });
      
      const wonBids = allBids.filter(b => b.status === 'ACCEPTED_BY_CLIENT');
      const totalEarnings = wonBids.reduce((sum, b) => sum + b.netPrice, 0);
      
      const allTransactions = await db.transaction.findMany({
        where: { 
          userId: id,
          type: 'VENDOR_PAYOUT',
          status: 'COMPLETED',
        },
      });
      const totalPayouts = allTransactions.reduce((sum, t) => sum + t.amount, 0);

      statistics = {
        totalBids: allBids.length,
        wonBids: wonBids.length,
        pendingBids: allBids.filter(b => b.status === 'SUBMITTED').length,
        rejectedBids: allBids.filter(b => b.status === 'REJECTED').length,
        totalEarnings,
        totalPayouts,
        walletBalance: user.walletBalance,
        avgBidPrice: allBids.length > 0 
          ? allBids.reduce((sum, b) => sum + b.netPrice, 0) / allBids.length 
          : 0,
        winRate: allBids.length > 0 
          ? ((wonBids.length / allBids.length) * 100).toFixed(1)
          : 0,
      };
    } else if (user.role === 'CLIENT') {
      // Client statistics
      const allRequests = await db.request.findMany({
        where: { clientId: id },
      });
      
      const completedRequests = allRequests.filter(r => r.status === 'CLOSED_SUCCESS');
      const totalSpent = completedRequests.reduce((sum, r) => sum + (r.finalPrice || 0), 0);

      statistics = {
        totalRequests: allRequests.length,
        pendingRequests: allRequests.filter(r => r.status === 'PENDING_ADMIN_REVISION').length,
        activeRequests: allRequests.filter(r => ['OPEN_FOR_BIDDING', 'BIDS_RECEIVED', 'OFFERS_FORWARDED'].includes(r.status)).length,
        completedRequests: completedRequests.length,
        totalSpent,
        walletBalance: user.walletBalance,
        avgRequestValue: completedRequests.length > 0
          ? totalSpent / completedRequests.length
          : 0,
      };
    }

    return NextResponse.json({
      user: {
        ...user,
        password: undefined, // Don't send password
      },
      statistics,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
