import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, UserRole, TransactionType, TransactionStatus } from '@prisma/client';

// GET - Get admin dashboard stats
export async function GET(request: NextRequest) {
  try {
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

    // Get counts
    const [
      totalClients,
      totalVendors,
      totalRequests,
      pendingRequests,
      openForBiddingRequests,
      inDeliveryRequests,
      completedRequests,
      totalRevenue,
    ] = await Promise.all([
      db.user.count({ where: { role: UserRole.CLIENT, isActive: true } }),
      db.user.count({ where: { role: UserRole.VENDOR, isActive: true } }),
      db.request.count(),
      db.request.count({ where: { status: RequestStatus.PENDING_ADMIN_REVISION } }),
      db.request.count({ where: { status: RequestStatus.OPEN_FOR_BIDDING } }),
      db.request.count({ where: { status: RequestStatus.ORDER_PAID_PENDING_DELIVERY } }),
      db.request.count({ where: { status: RequestStatus.CLOSED_SUCCESS } }),
      db.transaction.aggregate({
        where: {
          type: TransactionType.ADMIN_COMMISSION,
          status: TransactionStatus.COMPLETED,
        },
        _sum: { amount: true },
      }),
    ]);

    // Get recent requests
    const recentRequests = await db.request.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        client: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Get recent transactions
    const recentTransactions = await db.transaction.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
        request: {
          select: { id: true, requestNumber: true },
        },
      },
    });

    return NextResponse.json({
      stats: {
        totalClients,
        totalVendors,
        totalRequests,
        pendingRequests,
        openForBiddingRequests,
        inDeliveryRequests,
        completedRequests,
        totalRevenue: totalRevenue._sum.amount || 0,
      },
      recentRequests,
      recentTransactions,
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
