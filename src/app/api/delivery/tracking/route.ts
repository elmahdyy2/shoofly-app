import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { DeliveryStatus, BidStatus } from '@prisma/client';
import { notifyDeliveryUpdate } from '@/lib/fcm/service';

// Delivery status flow with titles and descriptions
const DELIVERY_STEPS = [
  {
    status: 'ORDER_PLACED',
    titleEn: 'Order Placed',
    titleAr: 'تم استلام الطلب',
    descEn: 'Your order has been placed successfully',
    descAr: 'تم استلام طلبك بنجاح',
    icon: 'Package'
  },
  {
    status: 'VENDOR_PREPARING',
    titleEn: 'Vendor Preparing',
    titleAr: 'التاجر يحضر الطلب',
    descEn: 'The vendor is preparing your order',
    descAr: 'التاجر يقوم بتجهيز طلبك',
    icon: 'Store'
  },
  {
    status: 'READY_FOR_PICKUP',
    titleEn: 'Ready for Pickup',
    titleAr: 'جاهز للاستلام',
    descEn: 'Your order is ready for pickup',
    descAr: 'طلبك جاهز للاستلام',
    icon: 'PackageCheck'
  },
  {
    status: 'OUT_FOR_DELIVERY',
    titleEn: 'Out for Delivery',
    titleAr: 'في الطريق إليك',
    descEn: 'Your order is on its way',
    descAr: 'طلبك في الطريق إليك',
    icon: 'Truck'
  },
  {
    status: 'IN_TRANSIT',
    titleEn: 'In Transit',
    titleAr: 'قيد التوصيل',
    descEn: 'Your order is being delivered',
    descAr: 'طلبك قيد التوصيل',
    icon: 'MapPin'
  },
  {
    status: 'DELIVERED',
    titleEn: 'Delivered',
    titleAr: 'تم التوصيل',
    descEn: 'Your order has been delivered',
    descAr: 'تم توصيل طلبك بنجاح',
    icon: 'CheckCircle'
  }
];

// GET - Get delivery tracking for a request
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

    if (!requestId) {
      return NextResponse.json(
        { error: 'Request ID is required' },
        { status: 400 }
      );
    }

    // Get the request
    const req = await db.request.findUnique({
      where: { id: requestId },
      include: {
        client: true,
        deliveredBy: true,
        deliveryTracking: {
          orderBy: { timestamp: 'asc' }
        },
        bids: {
          where: { status: BidStatus.ACCEPTED_BY_CLIENT },
          include: {
            vendor: true
          }
        }
      }
    });

    if (!req) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Verify user has access (client, vendor, or admin)
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const isClient = req.clientId === userId;
    const isVendor = req.deliveredById === userId || req.bids.some(b => b.vendorId === userId);
    const isAdmin = user.role === 'ADMIN';

    if (!isClient && !isVendor && !isAdmin) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Build tracking timeline with all steps
    const trackingMap = new Map(req.deliveryTracking.map(t => [t.status, t]));
    
    // Find current status index
    const currentStatusIndex = req.deliveryTracking.length > 0 
      ? DELIVERY_STEPS.findIndex(s => s.status === req.deliveryTracking[req.deliveryTracking.length - 1].status)
      : -1;
    
    const steps = DELIVERY_STEPS.map((step, index) => {
      const tracking = trackingMap.get(step.status as DeliveryStatus);
      const isCompleted = !!tracking;
      const isCurrent = index === currentStatusIndex || (currentStatusIndex === -1 && index === 0);
      
      return {
        id: `${req.id}-${step.status}`,
        status: step.status,
        labelEn: step.titleEn,
        labelAr: step.titleAr,
        icon: step.icon,
        completed: isCompleted,
        current: isCurrent && !isCompleted,
        timestamp: tracking?.timestamp?.toISOString() || undefined,
      };
    });

    return NextResponse.json({
      requestId: req.id,
      requestNumber: req.requestNumber,
      title: req.title,
      currentStatus: req.status,
      steps,
    });
  } catch (error) {
    console.error('Get delivery tracking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Update delivery status (Vendor only)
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
    if (!user || (user.role !== 'VENDOR' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Vendor or Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { requestId, status, description, location } = body;

    if (!requestId || !status) {
      return NextResponse.json(
        { error: 'Missing required fields: requestId, status' },
        { status: 400 }
      );
    }

    // Verify request exists and belongs to this vendor
    const req = await db.request.findUnique({
      where: { id: requestId },
      include: {
        bids: {
          where: { status: BidStatus.ACCEPTED_BY_CLIENT }
        }
      }
    });

    if (!req) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Verify vendor is assigned to this order
    if (user.role === 'VENDOR') {
      const isAssignedVendor = req.deliveredById === userId || 
        req.bids.some(b => b.vendorId === userId);
      
      if (!isAssignedVendor) {
        return NextResponse.json(
          { error: 'You are not assigned to this order' },
          { status: 403 }
        );
      }
    }

    // Create tracking entry
    const tracking = await db.deliveryTracking.create({
      data: {
        requestId,
        status: status as DeliveryStatus,
        title: DELIVERY_STEPS.find(s => s.status === status)?.titleEn || status,
        description,
        location,
        updatedById: userId
      }
    });

    // Create notification for client
    const step = DELIVERY_STEPS.find(s => s.status === status);
    if (step) {
      await db.notification.create({
        data: {
          userId: req.clientId,
          title: step.titleAr,
          message: description || step.descAr,
          type: 'DELIVERY_UPDATE',
          entityId: req.id,
          entityType: 'REQUEST'
        }
      });

      // Send FCM push notification
      try {
        await notifyDeliveryUpdate(req.clientId, status, req.requestNumber);
      } catch (fcmError) {
        console.error('[FCM] Error notifying delivery update:', fcmError);
      }
    }

    return NextResponse.json({
      message: 'Delivery status updated',
      tracking
    });
  } catch (error) {
    console.error('Update delivery tracking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
