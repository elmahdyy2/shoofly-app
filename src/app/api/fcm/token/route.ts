import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST - Register or update FCM token for the current user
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
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { error: 'FCM token is required' },
        { status: 400 }
      );
    }

    // Update user's FCM token
    await db.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });

    return NextResponse.json({
      success: true,
      message: 'FCM token registered successfully',
    });
  } catch (error) {
    console.error('Register FCM token error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Remove FCM token (logout)
export async function DELETE(request: NextRequest) {
  try {
    const userId = request.cookies.get('shoofly_user_id')?.value;

    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Remove user's FCM token
    await db.user.update({
      where: { id: userId },
      data: { fcmToken: null },
    });

    return NextResponse.json({
      success: true,
      message: 'FCM token removed successfully',
    });
  } catch (error) {
    console.error('Remove FCM token error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
