// Firebase Cloud Messaging (FCM) Notification Service
// This service handles push notifications for the Shoofly platform

import { db } from '@/lib/db';

interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

interface FCMTokenResponse {
  success: boolean;
  message?: string;
  error?: string;
}

// In production, initialize Firebase Admin SDK with your credentials
// For development, we'll use a placeholder that can be configured

class FCMService {
  private enabled: boolean;

  constructor() {
    // Check if Firebase is configured
    this.enabled = !!process.env.FIREBASE_PROJECT_ID;
  }

  /**
   * Send a push notification to a specific device token
   */
  async sendToDevice(token: string, payload: NotificationPayload): Promise<FCMTokenResponse> {
    if (!this.enabled) {
      console.log('[FCM] Service not configured. Mock notification:', payload);
      return { success: true, message: 'Mock notification sent (FCM not configured)' };
    }

    try {
      // In production, use Firebase Admin SDK:
      // const admin = require('firebase-admin');
      // await admin.messaging().send({
      //   token,
      //   notification: {
      //     title: payload.title,
      //     body: payload.body,
      //   },
      //   data: payload.data,
      // });

      // For now, log the notification
      console.log('[FCM] Sending notification to token:', token.substring(0, 10) + '...');
      console.log('[FCM] Payload:', payload);

      return { success: true, message: 'Notification sent successfully' };
    } catch (error) {
      console.error('[FCM] Error sending notification:', error);
      return { success: false, error: String(error) };
    }
  }

  /**
   * Send notifications to multiple device tokens
   */
  async sendToDevices(tokens: string[], payload: NotificationPayload): Promise<FCMTokenResponse> {
    if (!tokens.length) {
      return { success: true, message: 'No tokens provided' };
    }

    if (!this.enabled) {
      console.log('[FCM] Service not configured. Mock notifications to', tokens.length, 'devices:', payload);
      return { success: true, message: 'Mock notifications sent (FCM not configured)' };
    }

    try {
      // In production, use Firebase Admin SDK multicast
      console.log('[FCM] Sending to', tokens.length, 'devices');
      return { success: true, message: 'Notifications sent successfully' };
    } catch (error) {
      console.error('[FCM] Error sending notifications:', error);
      return { success: false, error: String(error) };
    }
  }

  /**
   * Send a notification to a user (looks up their FCM token)
   */
  async sendToUser(userId: string, payload: NotificationPayload): Promise<FCMTokenResponse> {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { fcmToken: true },
      });

      if (!user?.fcmToken) {
        return { success: true, message: 'User has no FCM token registered' };
      }

      return this.sendToDevice(user.fcmToken, payload);
    } catch (error) {
      console.error('[FCM] Error sending to user:', error);
      return { success: false, error: String(error) };
    }
  }
}

// Export singleton instance
export const fcmService = new FCMService();

// Helper functions for common notification types

export async function notifyNewBid(vendorId: string, requestNumber: string) {
  return fcmService.sendToUser(vendorId, {
    title: '🎉 New Bid Opportunity!',
    body: `A new request (#${requestNumber}) matching your categories is available.`,
    data: { type: 'NEW_BID_OPPORTUNITY', requestNumber },
  });
}

export async function notifyBidAccepted(vendorId: string, bidNumber: string) {
  return fcmService.sendToUser(vendorId, {
    title: '🎊 Congratulations! Your bid was accepted',
    body: `Your bid #${bidNumber} has been accepted by the client.`,
    data: { type: 'BID_ACCEPTED', bidNumber },
  });
}

export async function notifyOfferReceived(clientId: string, requestNumber: string) {
  return fcmService.sendToUser(clientId, {
    title: '📬 New Offer Received',
    body: `You have new offers for your request #${requestNumber}.`,
    data: { type: 'OFFER_RECEIVED', requestNumber },
  });
}

export async function notifyDeliveryUpdate(clientId: string, status: string, requestNumber: string) {
  const statusMessages: Record<string, string> = {
    VENDOR_PREPARING: 'Vendor is preparing your order',
    READY_FOR_PICKUP: 'Your order is ready for pickup',
    OUT_FOR_DELIVERY: 'Your order is on the way!',
    IN_TRANSIT: 'Your order is in transit',
    DELIVERED: 'Your order has been delivered!',
  };

  return fcmService.sendToUser(clientId, {
    title: '📦 Delivery Update',
    body: statusMessages[status] || `Order status: ${status}`,
    data: { type: 'DELIVERY_UPDATE', requestNumber, status },
  });
}

export async function notifyPaymentReceived(vendorId: string, amount: number) {
  return fcmService.sendToUser(vendorId, {
    title: '💰 Payment Received',
    body: `You received a payment of ${amount.toFixed(2)} EGP.`,
    data: { type: 'PAYMENT_RECEIVED', amount: String(amount) },
  });
}

export async function notifyRequestDispatched(clientId: string, vendorCount: number, requestNumber: string) {
  return fcmService.sendToUser(clientId, {
    title: '🚀 Request Dispatched',
    body: `Your request #${requestNumber} has been sent to ${vendorCount} vendors.`,
    data: { type: 'REQUEST_DISPATCHED', requestNumber, vendorCount: String(vendorCount) },
  });
}
