import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UserRole = 'CLIENT' | 'VENDOR' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  avatar: string | null;
  phone?: string | null;
  shopName?: string | null;
  shopDescription?: string | null;
  rating?: number;
  totalReviews?: number;
  walletBalance?: number;
  vendorCategories?: string[];
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: () => {
        set({ user: null, isAuthenticated: false });
        fetch('/api/auth/logout', { method: 'POST' });
      },
    }),
    {
      name: 'shoofly-auth',
    }
  )
);

interface UIState {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  notifications: NotificationItem[];
  addNotification: (notification: NotificationItem) => void;
  removeNotification: (id: string) => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  imagePreview: string | null;
  setImagePreview: (url: string | null) => void;
  confirmDialog: ConfirmDialogState | null;
  setConfirmDialog: (state: ConfirmDialogState | null) => void;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'dashboard',
  setActiveTab: (tab) => set({ activeTab: tab }),
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  notifications: [],
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    })),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
  theme: 'system',
  setTheme: (theme) => set({ theme }),
  imagePreview: null,
  setImagePreview: (url) => set({ imagePreview: url }),
  confirmDialog: null,
  setConfirmDialog: (state) => set({ confirmDialog: state }),
}));

// Request status colors
export const REQUEST_STATUS_COLORS: Record<string, string> = {
  PENDING_ADMIN_REVISION: 'bg-yellow-500',
  OPEN_FOR_BIDDING: 'bg-blue-500',
  BIDS_RECEIVED: 'bg-purple-500',
  OFFERS_FORWARDED: 'bg-orange-500',
  ORDER_PAID_PENDING_DELIVERY: 'bg-cyan-500',
  CLOSED_SUCCESS: 'bg-green-500',
  CLOSED_CANCELLED: 'bg-red-500',
  REJECTED: 'bg-gray-500',
};
