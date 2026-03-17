'use client';

import { useState } from 'react';

interface FCMStatus {
  isSupported: boolean;
  isPermissionGranted: boolean;
  token: string | null;
  isLoading: boolean;
}

// Get initial FCM support state
function getInitialFCMState(): FCMStatus {
  if (typeof window === 'undefined') {
    return {
      isSupported: false,
      isPermissionGranted: false,
      token: null,
      isLoading: true,
    };
  }
  
  const isSupported = 'Notification' in window && 
    'serviceWorker' in navigator && 
    'PushManager' in window;
  
  return {
    isSupported,
    isPermissionGranted: isSupported ? Notification.permission === 'granted' : false,
    token: null,
    isLoading: false,
  };
}

export function useFCM() {
  const [status, setStatus] = useState<FCMStatus>(getInitialFCMState);

  const requestPermission = async (): Promise<boolean> => {
    if (!status.isSupported) {
      console.log('Push notifications not supported');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      const granted = permission === 'granted';
      
      setStatus(prev => ({
        ...prev,
        isPermissionGranted: granted,
      }));

      return granted;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  };

  const registerToken = async (token: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/fcm/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (response.ok) {
        setStatus(prev => ({ ...prev, token }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error registering FCM token:', error);
      return false;
    }
  };

  const unregisterToken = async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/fcm/token', {
        method: 'DELETE',
      });

      if (response.ok) {
        setStatus(prev => ({ ...prev, token: null }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error unregistering FCM token:', error);
      return false;
    }
  };

  const subscribe = async (): Promise<string | null> => {
    if (!status.isSupported) {
      return null;
    }

    // Request permission if not granted
    if (!status.isPermissionGranted) {
      const granted = await requestPermission();
      if (!granted) {
        return null;
      }
    }

    try {
      // Generate a mock token for development
      // In production, you'd get this from Firebase SDK: getToken(messaging, { vapidKey })
      const mockToken = `mock_fcm_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      
      const success = await registerToken(mockToken);
      
      if (success) {
        return mockToken;
      }
      return null;
    } catch (error) {
      console.error('Error subscribing to notifications:', error);
      return null;
    }
  };

  const showLocalNotification = (title: string, body: string, data?: Record<string, string>) => {
    if (!status.isSupported || !status.isPermissionGranted) {
      console.log('Cannot show notification: not supported or permission not granted');
      return;
    }

    const notification = new Notification(title, {
      body,
      icon: '/logo.svg',
      badge: '/logo.svg',
      data,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      // Handle notification click - could navigate to relevant page
      if (data?.type && data?.entityId) {
        window.location.href = `/notification/${data.entityId}`;
      }
    };
  };

  return {
    ...status,
    requestPermission,
    registerToken,
    unregisterToken,
    subscribe,
    showLocalNotification,
  };
}
