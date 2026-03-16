import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - List all vendor-category associations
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

    const vendorCategories = await db.vendorCategory.findMany({
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            shopName: true,
            email: true,
          },
        },
        category: true,
      },
    });

    return NextResponse.json({ vendorCategories });
  } catch (error) {
    console.error('Get vendor categories error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Assign vendor to category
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
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { vendorId, categoryId } = body;

    if (!vendorId || !categoryId) {
      return NextResponse.json(
        { error: 'Missing required fields: vendorId, categoryId' },
        { status: 400 }
      );
    }

    // Check if already exists
    const existing = await db.vendorCategory.findFirst({
      where: { vendorId, categoryId },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Vendor already assigned to this category' },
        { status: 400 }
      );
    }

    const vendorCategory = await db.vendorCategory.create({
      data: { vendorId, categoryId },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            shopName: true,
          },
        },
        category: true,
      },
    });

    return NextResponse.json({
      message: 'Vendor assigned to category successfully',
      vendorCategory,
    });
  } catch (error) {
    console.error('Create vendor category error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
