import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus } from '@prisma/client';
import { notifyNewBid, notifyRequestDispatched } from '@/lib/fcm/service';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// POST - Dispatch request to matching vendors (Admin only)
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

    // Get platform settings
    let settings = await db.platformSettings.findFirst();
    if (!settings) {
      settings = await db.platformSettings.create({
        data: {},
      });
    }

    const initialRadius = settings.initialSearchRadius;
    const minVendors = settings.minVendorMatchCount;
    const maxRadius = settings.maxSearchRadius;
    const stepSize = settings.radiusExpansionStep;

    // Get all vendors registered for this category with active status and location
    const vendorsInCategory = await db.vendorCategory.findMany({
      where: { 
        categoryId: requestItem.categoryId,
        vendor: {
          isActive: true,
          latitude: { not: null },
          longitude: { not: null },
        },
      },
      include: {
        vendor: true,
      },
    });

    // Filter by distance and expand radius if needed
    let currentRadius = initialRadius;
    let matchingVendors: { id: string; distance: number; name: string; shopName: string | null }[] = [];

    while (currentRadius <= maxRadius) {
      matchingVendors = vendorsInCategory
        .filter(vc => {
          if (!vc.vendor.latitude || !vc.vendor.longitude) return false;
          const distance = calculateDistance(
            requestItem.latitude, requestItem.longitude,
            vc.vendor.latitude, vc.vendor.longitude
          );
          return distance <= currentRadius;
        })
        .map(vc => ({
          id: vc.vendorId,
          distance: calculateDistance(
            requestItem.latitude, requestItem.longitude,
            vc.vendor.latitude!,
            vc.vendor.longitude!
          ),
          name: vc.vendor.name || '',
          shopName: vc.vendor.shopName,
        }));

      if (matchingVendors.length >= minVendors) {
        break;
      }

      currentRadius += stepSize;
    }

    // Update request status and matched vendor count
    const updated = await db.request.update({
      where: { id },
      data: {
        status: RequestStatus.OPEN_FOR_BIDDING,
        matchedVendorCount: matchingVendors.length,
        searchRadius: currentRadius,
      },
    });

    // Create notifications for matched vendors
    const notifications = matchingVendors.map(vendor => ({
      userId: vendor.id,
      title: 'New Bidding Opportunity',
      message: `New request in ${requestItem.category.name} category near you`,
      type: 'NEW_REQUEST',
      entityId: requestItem.id,
      entityType: 'REQUEST',
    }));

    if (notifications.length > 0) {
      await db.notification.createMany({ data: notifications });
    }

    // Send FCM push notifications to matched vendors
    for (const vendor of matchingVendors) {
      try {
        await notifyNewBid(vendor.id, requestItem.requestNumber);
      } catch (fcmError) {
        console.error('[FCM] Error notifying vendor:', vendor.id, fcmError);
      }
    }

    // Notify client that their request has been dispatched
    try {
      await notifyRequestDispatched(requestItem.clientId, matchingVendors.length, requestItem.requestNumber);
    } catch (fcmError) {
      console.error('[FCM] Error notifying client:', fcmError);
    }

    return NextResponse.json({
      message: 'Request dispatched successfully',
      request: updated,
      matchedVendors: matchingVendors,
      searchRadius: currentRadius,
    });
  } catch (error) {
    console.error('Dispatch request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
