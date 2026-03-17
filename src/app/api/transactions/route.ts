import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { TransactionType, TransactionStatus, RequestStatus, BidStatus } from '@prisma/client';
import { notifyPaymentReceived, notifyOfferReceived } from '@/lib/fcm/service';

// Generate unique transaction number
function generateTransactionNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

// GET - Get transactions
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
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    let whereClause: Record<string, unknown> = {};

    // Clients and Vendors see only their own transactions
    if (user.role !== 'ADMIN') {
      whereClause.userId = userId;
    }

    const transactions = await db.transaction.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        request: {
          select: {
            id: true,
            requestNumber: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create escrow deposit (Client payment)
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
    if (!user || user.role !== 'CLIENT') {
      return NextResponse.json(
        { error: 'Client access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { requestId } = body;

    if (!requestId) {
      return NextResponse.json(
        { error: 'Request ID is required' },
        { status: 400 }
      );
    }

    // Get request with selected bid
    const requestItem = await db.request.findUnique({
      where: { id: requestId },
      include: {
        bids: {
          where: { status: BidStatus.ACCEPTED_BY_CLIENT },
        },
      },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    if (requestItem.clientId !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    if (requestItem.status !== RequestStatus.OFFERS_FORWARDED) {
      return NextResponse.json(
        { error: 'Request is not ready for payment' },
        { status: 400 }
      );
    }

    const acceptedBid = requestItem.bids[0];
    if (!acceptedBid) {
      return NextResponse.json(
        { error: 'No accepted bid found' },
        { status: 400 }
      );
    }

    // Check if client has enough balance
    const paymentAmount = requestItem.finalPrice || acceptedBid.clientPrice;
    
    if (user.walletBalance < paymentAmount) {
      return NextResponse.json(
        { error: 'Insufficient wallet balance. Please top up your wallet.' },
        { status: 400 }
      );
    }

    // Deduct from client's wallet
    await db.user.update({
      where: { id: userId },
      data: {
        walletBalance: {
          decrement: paymentAmount,
        },
      },
    });

    // Create escrow transaction
    const transaction = await db.transaction.create({
      data: {
        transactionNumber: generateTransactionNumber(),
        userId,
        requestId,
        type: TransactionType.ESCROW_DEPOSIT,
        status: TransactionStatus.COMPLETED,
        amount: paymentAmount,
        fromUserId: userId,
        description: `Escrow deposit for request ${requestItem.requestNumber}`,
        processedAt: new Date(),
      },
    });

    // Update request status
    const updatedRequest = await db.request.update({
      where: { id: requestId },
      data: {
        status: RequestStatus.ORDER_PAID_PENDING_DELIVERY,
        deliveredById: acceptedBid.vendorId,
        finalPrice: paymentAmount,
        vendorNetPrice: acceptedBid.netPrice,
        adminCommission: paymentAmount - acceptedBid.netPrice,
      },
    });

    // Generate delivery QR code
    const qrCode = `POD-${requestId}-${Date.now().toString(36)}`;
    await db.request.update({
      where: { id: requestId },
      data: { deliveryQRCode: qrCode },
    });

    // Notify vendor
    await db.notification.create({
      data: {
        userId: acceptedBid.vendorId,
        title: 'Offer Accepted!',
        message: `Your offer for request ${requestItem.requestNumber} has been accepted. Please prepare the item for delivery.`,
        type: 'BID_ACCEPTED',
        entityId: requestId,
        entityType: 'REQUEST',
      },
    });

    // Send FCM push notification to vendor
    try {
      await notifyPaymentReceived(acceptedBid.vendorId, paymentAmount);
    } catch (fcmError) {
      console.error('FCM notification error:', fcmError);
      // Don't fail the transaction if FCM fails
    }

    return NextResponse.json({
      message: 'Payment processed successfully',
      transaction,
      request: updatedRequest,
      deliveryQRCode: qrCode,
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
