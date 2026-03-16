import { db } from '@/lib/db';
import { UserRole } from '@prisma/client';

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  avatar: string | null;
  shopName?: string | null;
  rating?: number;
  walletBalance?: number;
}

// Simple password hashing (in production, use bcrypt)
export async function hashPassword(password: string): Promise<string> {
  // Simple hash for demo - in production use bcrypt
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'shoofly_salt_2024');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  const hash = await hashPassword(password);
  return hash === hashedPassword;
}

export async function getUserByEmail(email: string) {
  return db.user.findUnique({
    where: { email },
    include: {
      vendorCategories: {
        include: {
          category: true,
        },
      },
    },
  });
}

export async function createUser(data: {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone?: string;
  shopName?: string;
  shopDescription?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
}) {
  const hashedPassword = await hashPassword(data.password);
  
  return db.user.create({
    data: {
      email: data.email,
      password: hashedPassword,
      name: data.name,
      role: data.role,
      phone: data.phone,
      shopName: data.shopName,
      shopDescription: data.shopDescription,
      latitude: data.latitude,
      longitude: data.longitude,
      address: data.address,
    },
  });
}

export function generateToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}
