import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, TransactionType, TransactionStatus, BidStatus } from '@prisma/client';

// Generate unique transaction number
function generateTransactionNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

// POST - Confirm delivery via QR code scan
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
    const { qrCode } = body;

    if (!qrCode) {
      return NextResponse.json(
        { error: 'QR code is required' },
        { status: 400 }
      );
    }

    // Find request by QR code
    const requestItem = await db.request.findFirst({
      where: { deliveryQRCode: qrCode },
      include: {
        client: true,
        deliveredBy: true,
        bids: {
          where: { status: BidStatus.ACCEPTED_BY_CLIENT },
        },
      },
    });

    if (!requestItem) {
      return NextResponse.json(
        { error: 'Invalid QR code' },
        { status: 404 }
      );
    }

    // Only the client who placed the order can scan the QR code
    if (requestItem.clientId !== userId) {
      return NextResponse.json(
        { error: 'Only the client who placed the order can confirm delivery' },
        { status: 403 }
      );
    }

    if (requestItem.status !== RequestStatus.ORDER_PAID_PENDING_DELIVERY) {
      return NextResponse.json(
        { error: 'Order is not in delivery status' },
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

    // Get vendor
    const vendor = requestItem.deliveredBy;
    if (!vendor) {
      return NextResponse.json(
        { error: 'Vendor not found' },
        { status: 404 }
      );
    }

    // Start transaction for fund release
    const vendorNetPrice = requestItem.vendorNetPrice || acceptedBid.netPrice;
    const adminCommission = requestItem.adminCommission || ((requestItem.finalPrice || 0) - vendorNetPrice);

    // Create vendor payout transaction
    const vendorTransaction = await db.transaction.create({
      data: {
        transactionNumber: generateTransactionNumber(),
        userId: vendor.id,
        requestId: requestItem.id,
        type: TransactionType.VENDOR_PAYOUT,
        status: TransactionStatus.COMPLETED,
        amount: vendorNetPrice,
        fromUserId: 'PLATFORM',
        toUserId: vendor.id,
        description: `Payout for completed order ${requestItem.requestNumber}`,
        processedAt: new Date(),
      },
    });

    // Update vendor wallet balance
    await db.user.update({
      where: { id: vendor.id },
      data: {
        walletBalance: { increment: vendorNetPrice },
      },
    });

    // Get admin user (first admin found)
    const admin = await db.user.findFirst({
      where: { role: 'ADMIN' },
    });

    if (admin && adminCommission > 0) {
      // Create admin commission transaction
      await db.transaction.create({
        data: {
          transactionNumber: generateTransactionNumber(),
          userId: admin.id,
          requestId: requestItem.id,
          type: TransactionType.ADMIN_COMMISSION,
          status: TransactionStatus.COMPLETED,
          amount: adminCommission,
          fromUserId: 'PLATFORM',
          toUserId: admin.id,
          description: `Commission from order ${requestItem.requestNumber}`,
          processedAt: new Date(),
        },
      });

      // Update admin wallet balance
      await db.user.update({
        where: { id: admin.id },
        data: {
          walletBalance: { increment: adminCommission },
        },
      });
    }

    // Update request status
    const updatedRequest = await db.request.update({
      where: { id: requestItem.id },
      data: {
        status: RequestStatus.CLOSED_SUCCESS,
        deliveryVerifiedAt: new Date(),
      },
    });

    // Update vendor rating (simple increment for now)
    await db.user.update({
      where: { id: vendor.id },
      data: {
        totalReviews: { increment: 1 },
      },
    });

    // Create notifications
    await db.notification.createMany({
      data: [
        {
          userId: requestItem.clientId,
          title: 'Delivery Confirmed',
          message: `Your order ${requestItem.requestNumber} has been delivered successfully!`,
          type: 'DELIVERY_COMPLETE',
          entityId: requestItem.id,
          entityType: 'REQUEST',
        },
        {
          userId: vendor.id,
          title: 'Delivery Confirmed',
          message: `Delivery for order ${requestItem.requestNumber} confirmed! ${vendorNetPrice} EGP has been added to your wallet.`,
          type: 'DELIVERY_COMPLETE',
          entityId: requestItem.id,
          entityType: 'REQUEST',
        },
      ],
    });

    return NextResponse.json({
      message: 'Delivery confirmed successfully',
      request: updatedRequest,
      vendorPayout: vendorNetPrice,
      adminCommission,
    });
  } catch (error) {
    console.error('Delivery confirmation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
