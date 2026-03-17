import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { TransactionType, TransactionStatus } from '@prisma/client';

// Generate unique transaction number
function generateTransactionNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

// GET - Get wallet balance and transactions
export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;

    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        walletBalance: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get recent wallet transactions
    const transactions = await db.transaction.findMany({
      where: {
        userId,
        type: { in: [TransactionType.ESCROW_DEPOSIT, TransactionType.VENDOR_PAYOUT, TransactionType.REFUND] },
      },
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
      take: 20,
    });

    return NextResponse.json({
      wallet: {
        balance: user.walletBalance,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      transactions,
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Top up wallet (simulate payment)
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
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { amount, paymentMethod = 'MOBILE_MONEY' } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    // Minimum top-up is 50 EGP
    if (amount < 50) {
      return NextResponse.json(
        { error: 'Minimum top-up amount is 50 EGP' },
        { status: 400 }
      );
    }

    // Maximum top-up is 50,000 EGP
    if (amount > 50000) {
      return NextResponse.json(
        { error: 'Maximum top-up amount is 50,000 EGP' },
        { status: 400 }
      );
    }

    // Create transaction record
    const transaction = await db.transaction.create({
      data: {
        transactionNumber: generateTransactionNumber(),
        userId,
        type: TransactionType.ESCROW_DEPOSIT,
        status: TransactionStatus.COMPLETED,
        amount,
        paymentMethod,
        description: `Wallet top-up via ${paymentMethod}`,
        processedAt: new Date(),
      },
    });

    // Update user's wallet balance
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        walletBalance: {
          increment: amount,
        },
      },
    });

    // Create notification
    await db.notification.create({
      data: {
        userId,
        title: 'Wallet Top-Up Successful',
        message: `Your wallet has been credited with ${amount.toFixed(2)} EGP`,
        type: 'WALLET_TOPUP',
        entityId: transaction.id,
        entityType: 'TRANSACTION',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Wallet topped up successfully',
      transaction,
      newBalance: updatedUser.walletBalance,
    });
  } catch (error) {
    console.error('Top-up wallet error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
