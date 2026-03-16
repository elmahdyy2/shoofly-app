import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { UserRole } from '@prisma/client';

// GET - Get all users (Admin only)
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

    const role = request.nextUrl.searchParams.get('role') as UserRole | null;
    
    const whereClause: Record<string, unknown> = {};
    if (role && ['CLIENT', 'VENDOR', 'ADMIN'].includes(role)) {
      whereClause.role = role;
    }

    const users = await db.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        avatar: true,
        shopName: true,
        shopDescription: true,
        rating: true,
        totalReviews: true,
        latitude: true,
        longitude: true,
        address: true,
        walletBalance: true,
        isActive: true,
        createdAt: true,
        vendorCategories: {
          include: {
            category: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update user status (Admin only)
export async function PUT(request: NextRequest) {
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
    const { targetUserId, isActive } = body;

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'Target user ID is required' },
        { status: 400 }
      );
    }

    const updatedUser = await db.user.update({
      where: { id: targetUserId },
      data: { isActive },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
