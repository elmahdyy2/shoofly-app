'use client';

import { useEffect, useState } from 'react';
import { useAuthStore, useUIStore, User, REQUEST_STATUS_COLORS } from '@/store';
import { useLanguage } from '@/i18n/config';
import { Header } from '@/components/shared/Header';
import { Sidebar } from '@/components/shared/Sidebar';
import { Footer } from '@/components/shared/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Package, ShoppingBag, Users, TrendingUp, Clock, CheckCircle, XCircle, 
  Plus, Upload, MapPin, DollarSign, Star, Eye, Send, QrCode, Camera,
  Truck, Wallet, BarChart3, AlertCircle, Bell, Settings, LogOut,
  FileText, Globe, ChevronLeft, ChevronRight, Search, Filter,
  Calendar, Phone, Mail, HomeIcon, Store, UserCircle, Moon, Sun,
  Languages, CreditCard, Gift, Award, Target, Zap, Shield, PackageCheck
} from 'lucide-react';
import { toast } from 'sonner';

// Helper function to safely parse bid images
function getBidImage(images: string): string {
  if (!images) return '';
  
  // If it starts with '[' try to parse as JSON array
  if (images.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : '';
    } catch {
      return images;
    }
  }
  
  // Otherwise return as-is (plain URL or data URL)
  return images;
}

// Helper function to safely parse images from JSON
function getRequestImages(images: string): string[] {
  if (!images) return [];
  
  // If it starts with '[' try to parse as JSON array
  if (images.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  
  // Otherwise return as single-item array
  return images ? [images] : [];
}

// Types
interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

interface RequestItem {
  id: string;
  requestNumber: string;
  title: string | null;
  description: string | null;
  images: string;
  status: string;
  latitude: number;
  longitude: number;
  address: string | null;
  createdAt: string;
  category: Category;
  matchedVendorCount: number;
  searchRadius: number;
  finalPrice: number | null;
  deliveryQRCode: string | null;
  bids?: Bid[];
  client?: { id: string; name: string; email: string };
}

interface Bid {
  id: string;
  bidNumber: string;
  images: string;
  description: string | null;
  netPrice: number;
  clientPrice: number;
  markupPercent: number;
  vendorRating: number;
  status: string;
  submittedAt: string;
  vendor: { 
    id: string; 
    name: string; 
    shopName: string | null; 
    rating: number; 
    totalReviews: number;
  };
  request?: RequestItem;
}

interface Transaction {
  id: string;
  transactionNumber: string;
  type: string;
  status: string;
  amount: number;
  description: string | null;
  createdAt: string;
  request?: { id: string; requestNumber: string };
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

// Language Switcher Component
function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
      className="gap-2"
    >
      <Globe className="h-4 w-4" />
      <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
    </Button>
  );
}

// Quick Role Switcher Component for Testing
function QuickRoleSwitcher() {
  const { setUser } = useAuthStore();
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [switching, setSwitching] = useState(false);

  const switchRole = async (role: 'ADMIN' | 'VENDOR' | 'CLIENT') => {
    setSwitching(true);
    const credentials = {
      ADMIN: { email: 'admin@shoofly.com', password: 'admin123' },
      VENDOR: { email: 'vendor@shoofly.com', password: 'vendor123' },
      CLIENT: { email: 'client@shoofly.com', password: 'client123' },
    };

    try {
      // First logout
      await fetch('/api/auth/logout', { method: 'POST' });
      
      // Then login with new role
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials[role]),
      });

      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        toast.success(language === 'ar' ? `تم التبديل إلى ${role === 'ADMIN' ? 'المدير' : role === 'VENDOR' ? 'التاجر' : 'العميل'}` : `Switched to ${role}`);
        // Reset active tab
        useUIStore.getState().setActiveTab('dashboard');
      }
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 bg-card border rounded-xl shadow-lg p-2 flex flex-col gap-2">
      <p className="text-xs text-muted-foreground text-center px-2 font-medium">
        {language === 'ar' ? 'تبديل سريع' : 'Quick Switch'}
      </p>
      <div className="flex gap-1">
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-3 text-xs"
          onClick={() => switchRole('ADMIN')}
          disabled={switching}
        >
          <Shield className="h-3 w-3 me-1" />
          Admin
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-3 text-xs"
          onClick={() => switchRole('VENDOR')}
          disabled={switching}
        >
          <Store className="h-3 w-3 me-1" />
          Vendor
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-3 text-xs"
          onClick={() => switchRole('CLIENT')}
          disabled={switching}
        >
          <ShoppingBag className="h-3 w-3 me-1" />
          Client
        </Button>
      </div>
    </div>
  );
}

// Landing Page Component
function LandingPage({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  const { t } = useLanguage();
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-orange-50 via-white to-red-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">ش</span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-xl bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">{t('common.appName')}</span>
              <span className="text-xs text-muted-foreground">{t('common.tagline')}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button variant="ghost" onClick={onLogin}>{t('auth.signIn')}</Button>
            <Button className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700" onClick={onRegister}>
              {t('auth.createAccount')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-16 md:py-24 text-center">
          <div className="max-w-4xl mx-auto">
            <Badge className="mb-6 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 text-sm py-1 px-4">
              {t('landing.forPlatform')}
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              {t('landing.heroTitle')}{' '}
              <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                {t('landing.heroTitleHighlight')}
              </span>
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              {t('landing.heroSubtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-lg px-8 py-6" onClick={onRegister}>
                {t('landing.startAsClient')}
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6" onClick={onRegister}>
                {t('landing.startAsVendor')}
              </Button>
            </div>
          </div>
        </section>

        {/* Stats Banner */}
        <section className="bg-gradient-to-r from-orange-600 to-red-600 py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-white text-center">
              <div>
                <p className="text-4xl font-bold">500+</p>
                <p className="text-orange-100">{t('admin.totalVendors')}</p>
              </div>
              <div>
                <p className="text-4xl font-bold">10K+</p>
                <p className="text-orange-100">{t('admin.totalClients')}</p>
              </div>
              <div>
                <p className="text-4xl font-bold">25K+</p>
                <p className="text-orange-100">{t('admin.totalRequests')}</p>
              </div>
              <div>
                <p className="text-4xl font-bold">1M+</p>
                <p className="text-orange-100">{t('admin.totalRevenue')} (جنيه)</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center mb-12">{t('landing.featuresTitle')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="border-2 hover:border-orange-200 dark:hover:border-orange-800 transition-all hover:shadow-lg group">
              <CardHeader>
                <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <ShoppingBag className="h-7 w-7 text-blue-600" />
                </div>
                <CardTitle className="text-xl">{t('landing.forClients')}</CardTitle>
                <CardDescription className="text-base">{t('landing.forClientsDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.uploadImages')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.compareOffers')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.securePayment')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.qrDelivery')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-green-200 dark:hover:border-green-800 transition-all hover:shadow-lg group">
              <CardHeader>
                <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Store className="h-7 w-7 text-green-600" />
                </div>
                <CardTitle className="text-xl">{t('landing.forVendors')}</CardTitle>
                <CardDescription className="text-base">{t('landing.forVendorsDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.geoFenced')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.categorySpecialization')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.walletPayouts')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.buildReputation')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-purple-200 dark:hover:border-purple-800 transition-all hover:shadow-lg group">
              <CardHeader>
                <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Shield className="h-7 w-7 text-purple-600" />
                </div>
                <CardTitle className="text-xl">{t('landing.forPlatform')}</CardTitle>
                <CardDescription className="text-base">{t('landing.forPlatformDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.requestCuration')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.dynamicMarkup')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.escrowManagement')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <span>{t('landing.analytics')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-muted/30 py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">{t('landing.howItWorks')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { step: 1, title: t('landing.step1Title'), desc: t('landing.step1Desc'), icon: <Upload className="h-6 w-6" />, color: 'from-blue-500 to-blue-600' },
                { step: 2, title: t('landing.step2Title'), desc: t('landing.step2Desc'), icon: <MapPin className="h-6 w-6" />, color: 'from-green-500 to-green-600' },
                { step: 3, title: t('landing.step3Title'), desc: t('landing.step3Desc'), icon: <DollarSign className="h-6 w-6" />, color: 'from-orange-500 to-orange-600' },
                { step: 4, title: t('landing.step4Title'), desc: t('landing.step4Desc'), icon: <Truck className="h-6 w-6" />, color: 'from-purple-500 to-purple-600' },
              ].map((item, index) => (
                <div key={item.step} className="relative text-center">
                  <div className={`h-16 w-16 rounded-full bg-gradient-to-br ${item.color} flex items-center justify-center mx-auto mb-4 text-white shadow-lg`}>
                    {item.icon}
                  </div>
                  {index < 3 && (
                    <div className="hidden md:block absolute top-8 start-16 w-full h-0.5 bg-gradient-to-r from-gray-200 to-gray-300 -z-10" />
                  )}
                  <Badge variant="outline" className="mb-2">{t('common.next')} {item.step}</Badge>
                  <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 py-16">
          <Card className="bg-gradient-to-r from-orange-500 to-red-600 text-white border-0">
            <CardContent className="py-12 text-center">
              <h2 className="text-3xl font-bold mb-4">{t('auth.createAccount')}</h2>
              <p className="text-orange-100 mb-8 max-w-xl mx-auto">
                انضم إلى آلاف العملاء والتجار في مصر واحصل على أفضل العروض
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" variant="secondary" className="text-lg px-8" onClick={onRegister}>
                  {t('landing.startAsClient')}
                </Button>
                <Button size="lg" variant="outline" className="text-lg px-8 bg-white/10 border-white/30 hover:bg-white/20" onClick={onRegister}>
                  {t('landing.startAsVendor')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  );
}

// Auth Form Component
function AuthForm({ mode, onSwitch }: { mode: 'login' | 'register'; onSwitch: () => void }) {
  const { setUser } = useAuthStore();
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'CLIENT' | 'VENDOR'>('CLIENT');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => setCategories(data.categories || []))
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data: Record<string, string | string[]> = {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      name: formData.get('name') as string,
      role: selectedRole,
    };

    if (selectedRole === 'VENDOR') {
      data.shopName = formData.get('shopName') as string;
      data.shopDescription = formData.get('shopDescription') as string;
      data.phone = formData.get('phone') as string;
      data.categoryIds = selectedCategories;
    }

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Authentication failed');
      }

      setUser(result.user);
      toast.success(mode === 'login' ? t('auth.loginSuccess') : t('auth.registerSuccess'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('auth.loginError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">ش</span>
            </div>
          </div>
          <CardTitle className="text-2xl">{mode === 'login' ? t('auth.signIn') : t('auth.signUp')}</CardTitle>
          <CardDescription>
            {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name">{t('auth.fullName')}</Label>
                  <Input id="name" name="name" placeholder={language === 'ar' ? "أحمد محمد" : "John Doe"} required />
                </div>

                <div className="space-y-2">
                  <Label>{t('landing.forPlatform')}</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant={selectedRole === 'CLIENT' ? 'default' : 'outline'}
                      className={`h-16 flex-col gap-1 ${selectedRole === 'CLIENT' ? 'bg-gradient-to-r from-orange-500 to-red-600' : ''}`}
                      onClick={() => setSelectedRole('CLIENT')}
                    >
                      <ShoppingBag className="h-5 w-5" />
                      <span>{t('auth.imClient')}</span>
                    </Button>
                    <Button
                      type="button"
                      variant={selectedRole === 'VENDOR' ? 'default' : 'outline'}
                      className={`h-16 flex-col gap-1 ${selectedRole === 'VENDOR' ? 'bg-gradient-to-r from-orange-500 to-red-600' : ''}`}
                      onClick={() => setSelectedRole('VENDOR')}
                    >
                      <Store className="h-5 w-5" />
                      <span>{t('auth.imVendor')}</span>
                    </Button>
                  </div>
                </div>

                {selectedRole === 'VENDOR' && (
                  <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                    <div className="space-y-2">
                      <Label htmlFor="shopName">{language === 'ar' ? 'اسم المحل' : 'Shop Name'}</Label>
                      <Input id="shopName" name="shopName" placeholder={language === 'ar' ? "متجر الإلكترونيات" : "My Electronics Store"} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{t('auth.phone')}</Label>
                      <Input id="phone" name="phone" type="tel" placeholder="+20 123 456 7890" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shopDescription">{language === 'ar' ? 'وصف المحل' : 'Shop Description'}</Label>
                      <Textarea id="shopDescription" name="shopDescription" placeholder={language === 'ar' ? "أخبرنا عن متجرك..." : "Tell us about your shop..."} rows={2} />
                    </div>
                    <div className="space-y-2">
                      <Label>{language === 'ar' ? 'الفئات (اختر الكل المطبق)' : 'Categories (select all that apply)'}</Label>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                          <Badge
                            key={cat.id}
                            variant={selectedCategories.includes(cat.id) ? 'default' : 'outline'}
                            className={`cursor-pointer py-1.5 px-3 ${selectedCategories.includes(cat.id) ? 'bg-gradient-to-r from-orange-500 to-red-600' : ''}`}
                            onClick={() => {
                              setSelectedCategories(prev =>
                                prev.includes(cat.id)
                                  ? prev.filter(id => id !== cat.id)
                                  : [...prev, cat.id]
                              );
                            }}
                          >
                            {cat.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t('auth.email')}</Label>
              <Input id="email" name="email" type="email" placeholder="example@email.com" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('auth.password')}</Label>
              <Input id="password" name="password" type="password" placeholder="••••••••" required minLength={6} />
            </div>

            <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 h-11" disabled={loading}>
              {loading ? t('common.loading') : mode === 'login' ? t('auth.signIn') : t('auth.signUp')}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            <span className="text-muted-foreground">
              {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}
            </span>{' '}
            <Button variant="link" className="p-0 h-auto" onClick={onSwitch}>
              {mode === 'login' ? t('auth.signUp') : t('auth.signIn')}
            </Button>
          </div>

          {/* Demo accounts */}
          <div className="mt-6 pt-4 border-t">
            <p className="text-xs text-muted-foreground text-center mb-3">{t('auth.demoAccounts')} ({t('auth.clickToAutoFill')})</p>
            <div className="flex gap-2 justify-center flex-wrap">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  const form = document.querySelector('form') as HTMLFormElement;
                  (form.querySelector('[name="email"]') as HTMLInputElement).value = 'admin@shoofly.com';
                  (form.querySelector('[name="password"]') as HTMLInputElement).value = 'admin123';
                }}
              >
                Admin
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  const form = document.querySelector('form') as HTMLFormElement;
                  (form.querySelector('[name="email"]') as HTMLInputElement).value = 'client@shoofly.com';
                  (form.querySelector('[name="password"]') as HTMLInputElement).value = 'client123';
                }}
              >
                Client
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  const form = document.querySelector('form') as HTMLFormElement;
                  (form.querySelector('[name="email"]') as HTMLInputElement).value = 'vendor@shoofly.com';
                  (form.querySelector('[name="password"]') as HTMLInputElement).value = 'vendor123';
                }}
              >
                Vendor
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Shared Components
function TransactionHistory() {
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/transactions')
      .then(res => res.json())
      .then(data => {
        setTransactions(data.transactions || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{t('transaction.title')}</h2>

      {transactions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">{t('transaction.noTransactions')}</h3>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {transactions.map((txn) => (
            <Card key={txn.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-full flex items-center justify-center ${
                      txn.type.includes('PAYOUT') || txn.type.includes('COMMISSION') 
                        ? 'bg-green-100 dark:bg-green-900' 
                        : 'bg-orange-100 dark:bg-orange-900'
                    }`}>
                      {txn.type.includes('PAYOUT') || txn.type.includes('COMMISSION') ? (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      ) : (
                        <CreditCard className="h-6 w-6 text-orange-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{txn.transactionNumber}</p>
                      <p className="text-sm text-muted-foreground">{txn.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(txn.createdAt).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
                      </p>
                    </div>
                  </div>
                  <div className="text-end">
                    <p className={`font-bold text-lg ${txn.type.includes('PAYOUT') || txn.type.includes('COMMISSION') ? 'text-green-600' : 'text-orange-600'}`}>
                      {txn.amount.toFixed(2)} {t('common.currency')}
                    </p>
                    <Badge variant="outline">{t(`transaction.type.${txn.type}`)}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationCenter() {
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notifications')
      .then(res => res.json())
      .then(data => {
        setNotifications(data.notifications || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const markAsRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId: id }),
    });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  if (loading) return <div className="text-center py-8">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{t('notifications.title')}</h2>
        <Button variant="outline" size="sm" onClick={() => {
          fetch('/api/notifications', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ markAllRead: true }),
          });
          setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        }}>
          <CheckCircle className="h-4 w-4 me-2" />
          {t('notifications.markAllRead')}
        </Button>
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">{t('notifications.noNotifications')}</h3>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <Card key={notif.id} className={`${notif.isRead ? 'opacity-60' : 'border-orange-200 dark:border-orange-800'}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{notif.title}</p>
                      {!notif.isRead && <div className="h-2 w-2 rounded-full bg-orange-500" />}
                    </div>
                    <p className="text-sm text-muted-foreground">{notif.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(notif.createdAt).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <Button size="sm" variant="ghost" onClick={() => markAsRead(notif.id)}>
                      <CheckCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Request Detail Page Component - Full page for viewing request details with all information
interface RequestDetailPageProps {
  requestId: string;
  onBack: () => void;
  onRefresh: () => void;
}

function RequestDetailPage({ requestId, onBack, onRefresh }: RequestDetailPageProps) {
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [request, setRequest] = useState<RequestItem | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [timeline, setTimeline] = useState<{status: string; date: string; description: string}[]>([]);

  useEffect(() => {
    fetchRequestDetails();
  }, [requestId]);

  const fetchRequestDetails = async () => {
    setLoading(true);
    try {
      // Fetch request details
      const reqRes = await fetch('/api/requests');
      const reqData = await reqRes.json();
      const foundRequest = reqData.requests?.find((r: RequestItem) => r.id === requestId);
      
      if (foundRequest) {
        setRequest(foundRequest);
        
        // Fetch bids for this request
        const bidsRes = await fetch(`/api/bids?requestId=${requestId}`);
        const bidsData = await bidsRes.json();
        setBids(bidsData.bids || []);
        
        // Fetch transactions for this request
        const txnRes = await fetch('/api/transactions');
        const txnData = await txnRes.json();
        const relatedTxns = txnData.transactions?.filter((t: Transaction) => t.request?.id === requestId) || [];
        setTransactions(relatedTxns);
        
        // Build timeline
        buildTimeline(foundRequest, bidsData.bids || [], relatedTxns);
      }
    } catch (error) {
      console.error('Failed to fetch request details:', error);
    } finally {
      setLoading(false);
    }
  };

  const buildTimeline = (req: RequestItem, bidsList: Bid[], txns: Transaction[]) => {
    const events: {status: string; date: string; description: string}[] = [];
    
    // Request created
    events.push({
      status: 'CREATED',
      date: req.createdAt,
      description: language === 'ar' ? `تم إنشاء الطلب بواسطة ${req.client?.name || 'العميل'}` : `Request created by ${req.client?.name || 'Client'}`
    });
    
    // If dispatched
    if (req.matchedVendorCount > 0 && req.status !== 'PENDING_ADMIN_REVISION') {
      events.push({
        status: 'DISPATCHED',
        date: req.createdAt,
        description: language === 'ar' ? `تم إرسال الطلب إلى ${req.matchedVendorCount} تاجر` : `Dispatched to ${req.matchedVendorCount} vendors`
      });
    }
    
    // Bids received
    if (bidsList.length > 0) {
      const firstBid = bidsList.reduce((a, b) => new Date(a.submittedAt) < new Date(b.submittedAt) ? a : b);
      events.push({
        status: 'FIRST_BID',
        date: firstBid.submittedAt,
        description: language === 'ar' ? `تم استلام أول عرض` : `First bid received`
      });
      
      if (bidsList.length > 1) {
        events.push({
          status: 'BIDS_RECEIVED',
          date: bidsList[bidsList.length - 1].submittedAt,
          description: language === 'ar' ? `تم استلام ${bidsList.length} عروض` : `${bidsList.length} bids received`
        });
      }
    }
    
    // If accepted
    const acceptedBid = bidsList.find(b => b.status === 'ACCEPTED_BY_CLIENT');
    if (acceptedBid) {
      events.push({
        status: 'ACCEPTED',
        date: acceptedBid.submittedAt,
        description: language === 'ar' ? `قبل العميل العرض - ${acceptedBid.clientPrice} جنيه` : `Client accepted bid - ${acceptedBid.clientPrice} EGP`
      });
    }
    
    // Payment
    const escrowTxn = txns.find(t => t.type === 'ESCROW_DEPOSIT');
    if (escrowTxn) {
      events.push({
        status: 'PAID',
        date: escrowTxn.createdAt,
        description: language === 'ar' ? `تم الدفع - ${escrowTxn.amount} جنيه` : `Payment deposited - ${escrowTxn.amount} EGP`
      });
    }
    
    // Delivery
    if (req.status === 'CLOSED_SUCCESS') {
      const payoutTxn = txns.find(t => t.type === 'VENDOR_PAYOUT');
      if (payoutTxn) {
        events.push({
          status: 'DELIVERED',
          date: payoutTxn.createdAt,
          description: language === 'ar' ? `تم التسليم ودفع ${payoutTxn.amount} جنيه للتاجر` : `Delivered - Vendor paid ${payoutTxn.amount} EGP`
        });
      }
    }
    
    // Sort by date
    events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setTimeline(events);
  };

  const handleAction = async () => {
    if (!request) return;
    setProcessing(true);
    
    try {
      if (actionType === 'approve') {
        // Dispatch to vendors
        const res = await fetch(`/api/requests/${request.id}/dispatch`, { method: 'POST' });
        if (!res.ok) throw new Error('Failed to dispatch');
        toast.success(language === 'ar' ? 'تم قبول الطلب وإرساله للتجار!' : 'Request approved and dispatched to vendors!');
      } else {
        // Reject
        const res = await fetch(`/api/requests/${request.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'REJECTED', adminNotes }),
        });
        if (!res.ok) throw new Error('Failed to reject');
        toast.success(language === 'ar' ? 'تم رفض الطلب' : 'Request rejected');
      }
      setShowActionModal(false);
      onRefresh();
      onBack();
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setProcessing(false);
    }
  };

  const getStatusLabel = (status: string) => t(`request.status.${status}`);
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'CREATED': return <Package className="h-4 w-4" />;
      case 'DISPATCHED': return <Send className="h-4 w-4" />;
      case 'BIDS_RECEIVED': return <FileText className="h-4 w-4" />;
      case 'ACCEPTED': return <CheckCircle className="h-4 w-4" />;
      case 'PAID': return <CreditCard className="h-4 w-4" />;
      case 'DELIVERED': return <Truck className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ChevronRight className="h-4 w-4" />
            {language === 'ar' ? 'رجوع' : 'Back'}
          </Button>
        </div>
        <div className="text-center py-12">{t('common.loading')}</div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <div className="text-center py-12 text-muted-foreground">
          {language === 'ar' ? 'الطلب غير موجود' : 'Request not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ChevronRight className="h-4 w-4" />
            {language === 'ar' ? 'رجوع' : 'Back'}
          </Button>
          <div>
            <h2 className="text-2xl font-bold">{request.requestNumber}</h2>
            <p className="text-muted-foreground">{request.title || (language === 'ar' ? 'طلب جديد' : 'New Request')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={`${REQUEST_STATUS_COLORS[request.status]} text-white text-sm py-1 px-3`}>
            {getStatusLabel(request.status)}
          </Badge>
          {request.status === 'PENDING_ADMIN_REVISION' && (
            <>
              <Button
                variant="outline"
                className="text-red-600 border-red-300 hover:bg-red-50"
                onClick={() => {
                  setActionType('reject');
                  setShowActionModal(true);
                }}
              >
                <XCircle className="h-4 w-4 me-2" />
                {language === 'ar' ? 'رفض' : 'Reject'}
              </Button>
              <Button
                className="bg-gradient-to-r from-orange-500 to-red-600"
                onClick={() => {
                  setActionType('approve');
                  setShowActionModal(true);
                }}
              >
                <CheckCircle className="h-4 w-4 me-2" />
                {language === 'ar' ? 'قبول وإرسال' : 'Approve & Dispatch'}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Request Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Request Image */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5" />
                {language === 'ar' ? 'تفاصيل الطلب' : 'Request Details'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {request.images && (
                <div className="w-full h-64 rounded-lg overflow-hidden bg-muted">
                  <img src={request.images} alt="" className="w-full h-full object-cover" />
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'رقم الطلب' : 'Request Number'}</p>
                  <p className="font-medium">{request.requestNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'الفئة' : 'Category'}</p>
                  <p className="font-medium">{request.category.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'تاريخ الإنشاء' : 'Created At'}</p>
                  <p className="font-medium">{new Date(request.createdAt).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'نصف قطر البحث' : 'Search Radius'}</p>
                  <p className="font-medium">{request.searchRadius} km</p>
                </div>
              </div>
              
              {request.description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">{language === 'ar' ? 'الوصف' : 'Description'}</p>
                  <p className="bg-muted p-3 rounded-lg">{request.description}</p>
                </div>
              )}
              
              {request.address && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{request.address}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
                {language === 'ar' ? 'الجدول الزمني' : 'Timeline'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                {timeline.map((event, index) => (
                  <div key={index} className="flex gap-4 pb-6 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                        event.status === 'DELIVERED' ? 'bg-green-100 text-green-600' :
                        event.status === 'PAID' ? 'bg-blue-100 text-blue-600' :
                        event.status === 'ACCEPTED' ? 'bg-orange-100 text-orange-600' :
                        'bg-muted'
                      }`}>
                        {getStatusIcon(event.status)}
                      </div>
                      {index < timeline.length - 1 && (
                        <div className="w-0.5 h-full bg-muted absolute top-10 start-5" style={{ height: 'calc(100% - 40px)' }} />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="font-medium">{event.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(event.date).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Bids */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {language === 'ar' ? 'العروض المستلمة' : 'Received Bids'} ({bids.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {bids.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'ar' ? 'لم يتم استلام عروض بعد' : 'No bids received yet'}
                </div>
              ) : (
                <div className="space-y-4">
                  {bids.map((bid) => (
                    <div key={bid.id} className={`p-4 rounded-lg border-2 ${
                      bid.status === 'ACCEPTED_BY_CLIENT' ? 'border-green-500 bg-green-50 dark:bg-green-900/20' :
                      bid.status === 'REJECTED' ? 'border-red-300 bg-red-50 dark:bg-red-900/20 opacity-60' :
                      'border-muted'
                    }`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold">
                            {bid.vendor.name?.[0] || 'V'}
                          </div>
                          <div>
                            <p className="font-semibold">{bid.vendor.shopName || bid.vendor.name}</p>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                <span className="text-sm">{bid.vendorRating.toFixed(1)}</span>
                              </div>
                              <Badge variant="outline" className={`text-xs ${
                                bid.status === 'ACCEPTED_BY_CLIENT' ? 'text-green-600 border-green-300' :
                                bid.status === 'REJECTED' ? 'text-red-600 border-red-300' :
                                ''
                              }`}>
                                {bid.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="text-end">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">{language === 'ar' ? 'سعر التاجر' : 'Net Price'}</p>
                              <p className="font-bold">{bid.netPrice.toFixed(2)} {t('common.currency')}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">{language === 'ar' ? 'الهامش' : 'Markup'}</p>
                              <p className="font-bold">{bid.markupPercent}%</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">{language === 'ar' ? 'سعر العميل' : 'Client Price'}</p>
                              <p className="font-bold text-orange-600">{bid.clientPrice.toFixed(2)} {t('common.currency')}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {bid.description && (
                        <p className="mt-3 text-sm text-muted-foreground bg-muted/50 p-2 rounded">{bid.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Client Info & Financials */}
        <div className="space-y-6">
          {/* Client Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserCircle className="h-5 w-5" />
                {language === 'ar' ? 'بيانات العميل' : 'Client Information'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {request.client ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                      {request.client.name?.[0] || 'C'}
                    </div>
                    <div>
                      <p className="font-semibold text-lg">{request.client.name}</p>
                      <Badge variant="secondary">{language === 'ar' ? 'عميل' : 'Client'}</Badge>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{language === 'ar' ? 'البريد الإلكتروني' : 'Email'}</p>
                        <p className="text-sm">{request.client.email}</p>
                      </div>
                    </div>
                    
                    {request.address && (
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">{language === 'ar' ? 'العنوان' : 'Address'}</p>
                          <p className="text-sm">{request.address}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center text-muted-foreground py-4">
                  {language === 'ar' ? 'لا توجد بيانات عميل' : 'No client information'}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                {language === 'ar' ? 'الملخص المالي' : 'Financial Summary'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {request.finalPrice ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-muted p-3 rounded-lg text-center">
                      <p className="text-xs text-muted-foreground">{language === 'ar' ? 'السعر النهائي' : 'Final Price'}</p>
                      <p className="text-xl font-bold text-orange-600">{request.finalPrice.toFixed(2)}</p>
                    </div>
                    <div className="bg-muted p-3 rounded-lg text-center">
                      <p className="text-xs text-muted-foreground">{language === 'ar' ? 'صافي التاجر' : 'Vendor Net'}</p>
                      <p className="text-xl font-bold text-green-600">{request.vendorNetPrice?.toFixed(2) || '0.00'}</p>
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-orange-500 to-red-600 text-white p-4 rounded-lg text-center">
                    <p className="text-sm opacity-80">{language === 'ar' ? 'عمولة المنصة' : 'Platform Commission'}</p>
                    <p className="text-2xl font-bold">{request.adminCommission?.toFixed(2) || '0.00'} {t('common.currency')}</p>
                  </div>
                </>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  {language === 'ar' ? 'لم يتم تحديد السعر بعد' : 'Price not determined yet'}
                </div>
              )}
              
              {request.matchedVendorCount > 0 && (
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">{language === 'ar' ? 'التجار المتاحين' : 'Matched Vendors'}</span>
                  <span className="font-bold">{request.matchedVendorCount}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delivery Info */}
          {request.deliveryQRCode && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <QrCode className="h-5 w-5" />
                  {language === 'ar' ? 'معلومات التسليم' : 'Delivery Info'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted p-4 rounded-lg text-center">
                  <p className="text-xs text-muted-foreground mb-2">{language === 'ar' ? 'رمز QR للتسليم' : 'Delivery QR Code'}</p>
                  <p className="font-mono text-sm break-all">{request.deliveryQRCode}</p>
                </div>
                
                {request.deliveryVerifiedAt && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span>{language === 'ar' ? 'تم التسليم' : 'Delivered'}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Transactions */}
          {transactions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  {language === 'ar' ? 'المعاملات' : 'Transactions'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {transactions.map((txn) => (
                  <div key={txn.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{txn.type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-muted-foreground">{txn.transactionNumber}</p>
                    </div>
                    <div className="text-end">
                      <p className={`font-bold ${txn.type === 'VENDOR_PAYOUT' ? 'text-green-600' : txn.type === 'ADMIN_COMMISSION' ? 'text-orange-600' : 'text-blue-600'}`}>
                        {txn.amount.toFixed(2)}
                      </p>
                      <Badge variant="outline" className="text-xs">{txn.status}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Action Modal */}
      <Dialog open={showActionModal} onOpenChange={setShowActionModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {actionType === 'approve' ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  {language === 'ar' ? 'قبول الطلب' : 'Approve Request'}
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-600" />
                  {language === 'ar' ? 'رفض الطلب' : 'Reject Request'}
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' 
                ? (language === 'ar' ? 'سيتم إرسال الطلب للتجار المتاحين في المنطقة' : 'This will dispatch the request to available vendors in the area')
                : (language === 'ar' ? 'سيتم رفض الطلب وإشعار العميل' : 'This will reject the request and notify the client')
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm font-medium">{request.requestNumber}</p>
              <p className="text-sm text-muted-foreground">{request.title}</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="notes">{language === 'ar' ? 'ملاحظات (اختياري)' : 'Notes (optional)'}</Label>
              <Textarea
                id="notes"
                placeholder={language === 'ar' ? 'أضف ملاحظات...' : 'Add notes...'}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowActionModal(false)} disabled={processing}>
              {t('common.cancel')}
            </Button>
            <Button
              className={actionType === 'approve' ? 'bg-gradient-to-r from-orange-500 to-red-600' : 'bg-red-600 hover:bg-red-700'}
              onClick={handleAction}
              disabled={processing}
            >
              {processing ? t('common.loading') : actionType === 'approve' 
                ? (language === 'ar' ? 'قبول وإرسال للتجار' : 'Approve & Dispatch')
                : (language === 'ar' ? 'رفض الطلب' : 'Reject Request')
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Delivery Tracking View Component - Amazon-like delivery tracking timeline
interface TrackingStep {
  id: string;
  status: string;
  labelEn: string;
  labelAr: string;
  icon: string;
  timestamp?: string;
  completed: boolean;
  current: boolean;
}

interface DeliveryTrackingData {
  requestId: string;
  requestNumber: string;
  title: string | null;
  currentStatus: string;
  steps: TrackingStep[];
}

function DeliveryTrackingView({ requestId, onBack }: { requestId: string; onBack: () => void }) {
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [tracking, setTracking] = useState<DeliveryTrackingData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/delivery/tracking?requestId=${requestId}`)
      .then(res => res.json())
      .then(data => {
        setTracking(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [requestId]);

  const icons: Record<string, React.ComponentType<{ className?: string }>> = {
    Package: Package,
    Store: Store,
    PackageCheck: PackageCheck,
    Truck: Truck,
    MapPin: MapPin,
    CheckCircle: CheckCircle,
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <div className="text-center py-12">{t('common.loading')}</div>
      </div>
    );
  }

  if (!tracking) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">{language === 'ar' ? 'لا توجد بيانات تتبع متاحة' : 'No tracking data available'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <div>
          <h2 className="text-2xl font-bold">{language === 'ar' ? 'تتبع التوصيل' : 'Track Delivery'}</h2>
          <p className="text-sm text-muted-foreground">{tracking.requestNumber}</p>
        </div>
      </div>

      {/* Request Info Card */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-orange-100 to-red-100 dark:from-orange-900 dark:to-red-900 flex items-center justify-center">
              <Package className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <p className="font-semibold">{tracking.title || tracking.requestNumber}</p>
              <Badge className={`${REQUEST_STATUS_COLORS[tracking.currentStatus]} text-white mt-1`}>
                {t(`request.status.${tracking.currentStatus}`)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Truck className="h-5 w-5" />
            {language === 'ar' ? 'حالة التوصيل' : 'Delivery Status'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {tracking.steps.map((step, index) => {
              const IconComponent = icons[step.icon] || Package;
              const isLast = index === tracking.steps.length - 1;
              
              return (
                <div key={step.id} className="relative flex gap-4 pb-8">
                  {/* Timeline line */}
                  {!isLast && (
                    <div 
                      className={`absolute start-6 top-12 w-0.5 h-full ${
                        step.completed ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
                      }`} 
                    />
                  )}
                  
                  {/* Icon container */}
                  <div className="relative z-10 flex-shrink-0">
                    <div 
                      className={`h-12 w-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                        step.completed 
                          ? 'bg-green-500 text-white shadow-lg shadow-green-200 dark:shadow-green-900' 
                          : step.current 
                            ? 'bg-orange-500 text-white shadow-lg shadow-orange-200 dark:shadow-orange-900 animate-pulse' 
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                      }`}
                    >
                      {step.completed ? (
                        <CheckCircle className="h-6 w-6" />
                      ) : (
                        <IconComponent className="h-6 w-6" />
                      )}
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 pt-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`font-medium ${
                          step.completed ? 'text-green-700 dark:text-green-400' : 
                          step.current ? 'text-orange-700 dark:text-orange-400' : 
                          'text-gray-400'
                        }`}>
                          {language === 'ar' ? step.labelAr : step.labelEn}
                        </p>
                        {step.timestamp && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(step.timestamp).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
                          </p>
                        )}
                      </div>
                      {step.current && (
                        <Badge className="bg-orange-500 text-white animate-pulse">
                          {language === 'ar' ? 'الحالية' : 'Current'}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// User Detail Page Component - For viewing vendor/client details
interface UserDetailPageProps {
  userId: string;
  onBack: () => void;
}

function UserDetailPage({ userId, onBack }: UserDetailPageProps) {
  const { t } = useLanguage();
  const { language } = useLanguage();
  const [user, setUser] = useState<Record<string, unknown> | null>(null);
  const [statistics, setStatistics] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserDetails();
  }, [userId]);

  const fetchUserDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setStatistics(data.statistics || {});
      }
    } catch (error) {
      console.error('Failed to fetch user details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <div className="text-center py-12">{t('common.loading')}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronRight className="h-4 w-4" />
          {language === 'ar' ? 'رجوع' : 'Back'}
        </Button>
        <div className="text-center py-12 text-muted-foreground">
          {language === 'ar' ? 'المستخدم غير موجود' : 'User not found'}
        </div>
      </div>
    );
  }

  const isVendor = user.role === 'VENDOR';
  const isClient = user.role === 'CLIENT';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ChevronRight className="h-4 w-4" />
            {language === 'ar' ? 'رجوع' : 'Back'}
          </Button>
          <div className="flex items-center gap-3">
            <div className={`h-14 w-14 rounded-full flex items-center justify-center text-white font-bold text-xl ${
              isVendor ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
              isClient ? 'bg-gradient-to-br from-blue-500 to-purple-600' :
              'bg-gradient-to-br from-orange-500 to-red-600'
            }`}>
              {(user.name as string)?.[0] || 'U'}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{isVendor ? user.shopName : user.name}</h2>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{user.role as string}</Badge>
                {user.isActive ? (
                  <Badge className="bg-green-100 text-green-800">{language === 'ar' ? 'نشط' : 'Active'}</Badge>
                ) : (
                  <Badge variant="destructive">{language === 'ar' ? 'غير نشط' : 'Inactive'}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {isVendor && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statistics.totalBids as number || 0}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'إجمالي العروض' : 'Total Bids'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <Award className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statistics.wonBids as number || 0}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'عروض رابحة' : 'Won Bids'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                  <Wallet className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{(statistics.totalEarnings as number || 0).toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'الأرباح' : 'Earnings'} (جنيه)</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statistics.winRate as string || 0}%</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'معدل الفوز' : 'Win Rate'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {isClient && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statistics.totalRequests as number || 0}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'الطلبات' : 'Requests'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statistics.completedRequests as number || 0}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'مكتملة' : 'Completed'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                  <CreditCard className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{(statistics.totalSpent as number || 0).toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'المصروفات' : 'Spent'} (جنيه)</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
                  <Wallet className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{(user.walletBalance as number || 0).toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'المحفظة' : 'Wallet'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - User Info */}
        <div className="space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserCircle className="h-5 w-5" />
                {language === 'ar' ? 'معلومات الاتصال' : 'Contact Information'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'البريد الإلكتروني' : 'Email'}</p>
                  <p className="text-sm">{user.email as string}</p>
                </div>
              </div>
              {user.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">{language === 'ar' ? 'الهاتف' : 'Phone'}</p>
                    <p className="text-sm">{user.phone as string}</p>
                  </div>
                </div>
              )}
              {user.address && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">{language === 'ar' ? 'العنوان' : 'Address'}</p>
                    <p className="text-sm">{user.address as string}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'تاريخ التسجيل' : 'Joined'}</p>
                  <p className="text-sm">{new Date(user.createdAt as string).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Vendor Specific Info */}
          {isVendor && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Store className="h-5 w-5" />
                  {language === 'ar' ? 'معلومات المحل' : 'Shop Information'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  <span className="text-lg font-bold">{(user.rating as number)?.toFixed(1) || '0.0'}</span>
                  <span className="text-sm text-muted-foreground">({user.totalReviews as number || 0} {language === 'ar' ? 'تقييم' : 'reviews'})</span>
                </div>
                {user.shopDescription && (
                  <p className="text-sm text-muted-foreground">{user.shopDescription as string}</p>
                )}
                {(user.vendorCategories as Array<{ category: { name: string } }>)?.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">{language === 'ar' ? 'الفئات' : 'Categories'}</p>
                    <div className="flex flex-wrap gap-2">
                      {(user.vendorCategories as Array<{ category: { name: string } }>).map((vc, i) => (
                        <Badge key={i} variant="outline">{vc.category.name}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Wallet Balance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                {language === 'ar' ? 'المحفظة' : 'Wallet'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-4 bg-gradient-to-r from-orange-500 to-red-600 rounded-lg text-white">
                <p className="text-sm opacity-80">{language === 'ar' ? 'الرصيد الحالي' : 'Current Balance'}</p>
                <p className="text-3xl font-bold">{(user.walletBalance as number || 0).toFixed(2)} {t('common.currency')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Transactions & Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Transactions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                {language === 'ar' ? 'المعاملات' : 'Transactions'} ({((user.transactions as Array<unknown>) || []).length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {((user.transactions as Array<Record<string, unknown>>) || []).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {language === 'ar' ? 'لا توجد معاملات' : 'No transactions'}
                </div>
              ) : (
                <ScrollArea className="h-80">
                  <div className="space-y-3 pr-4">
                    {(user.transactions as Array<Record<string, unknown>>).map((txn) => (
                      <div key={txn.id as string} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                            (txn.type as string)?.includes('PAYOUT') ? 'bg-green-100 dark:bg-green-900' :
                            (txn.type as string)?.includes('COMMISSION') ? 'bg-orange-100 dark:bg-orange-900' :
                            'bg-blue-100 dark:bg-blue-900'
                          }`}>
                            {(txn.type as string)?.includes('PAYOUT') ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : (txn.type as string)?.includes('COMMISSION') ? (
                              <TrendingUp className="h-5 w-5 text-orange-600" />
                            ) : (
                              <CreditCard className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{(txn.type as string)?.replace(/_/g, ' ')}</p>
                            <p className="text-xs text-muted-foreground">{txn.transactionNumber as string}</p>
                          </div>
                        </div>
                        <div className="text-end">
                          <p className={`font-bold ${
                            (txn.type as string)?.includes('PAYOUT') ? 'text-green-600' :
                            (txn.type as string)?.includes('COMMISSION') ? 'text-orange-600' :
                            'text-blue-600'
                          }`}>
                            {(txn.amount as number)?.toFixed(2)}
                          </p>
                          <Badge variant="outline" className="text-xs">{txn.status as string}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>

          {/* Bids (for Vendor) */}
          {isVendor && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  {language === 'ar' ? 'العروض المقدمة' : 'Submitted Bids'} ({((user.bidsAsVendor as Array<unknown>) || []).length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {((user.bidsAsVendor as Array<Record<string, unknown>>) || []).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {language === 'ar' ? 'لا توجد عروض' : 'No bids'}
                  </div>
                ) : (
                  <ScrollArea className="h-64">
                    <div className="space-y-3 pr-4">
                      {(user.bidsAsVendor as Array<Record<string, unknown>>).map((bid) => (
                        <div key={bid.id as string} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{(bid.request as Record<string, unknown>)?.title as string || (bid.request as Record<string, unknown>)?.requestNumber as string}</p>
                            <p className="text-xs text-muted-foreground">{bid.bidNumber as string}</p>
                          </div>
                          <div className="text-end">
                            <p className="font-bold">{(bid.netPrice as number)?.toFixed(2)} {t('common.currency')}</p>
                            <Badge className={`${bid.status === 'ACCEPTED_BY_CLIENT' ? 'bg-green-500' : bid.status === 'REJECTED' ? 'bg-red-500' : ''} text-white text-xs`}>
                              {bid.status as string}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}

          {/* Requests (for Client) */}
          {isClient && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  {language === 'ar' ? 'الطلبات' : 'Requests'} ({((user.requestsAsClient as Array<unknown>) || []).length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {((user.requestsAsClient as Array<Record<string, unknown>>) || []).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {language === 'ar' ? 'لا توجد طلبات' : 'No requests'}
                  </div>
                ) : (
                  <ScrollArea className="h-64">
                    <div className="space-y-3 pr-4">
                      {(user.requestsAsClient as Array<Record<string, unknown>>).map((req) => (
                        <div key={req.id as string} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded overflow-hidden">
                              <img src={req.images as string} alt="" className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{req.title as string || req.requestNumber as string}</p>
                              <p className="text-xs text-muted-foreground">{(req.category as Record<string, unknown>)?.name as string}</p>
                            </div>
                          </div>
                          <div className="text-end">
                            {req.finalPrice && (
                              <p className="font-bold">{(req.finalPrice as number)?.toFixed(2)} {t('common.currency')}</p>
                            )}
                            <Badge className={`${REQUEST_STATUS_COLORS[req.status as string]} text-white text-xs`}>
                              {t(`request.status.${req.status as string}`)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// Placeholder components for enhanced dashboards - will be implemented in part 2
function ClientDashboard() {
  const { user } = useAuthStore();
  const { t } = useLanguage();
  const { language } = useLanguage();
  const { activeTab } = useUIStore();
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newRequestOpen, setNewRequestOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [requestImages, setRequestImages] = useState<string[]>([]);
  const [clientLocation, setClientLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [trackingRequestId, setTrackingRequestId] = useState<string | null>(null);

  // Helper functions for managing multiple images
  const addImage = () => {
    setRequestImages([...requestImages, '']);
  };

  const removeImage = (index: number) => {
    setRequestImages(requestImages.filter((_, i) => i !== index));
  };

  const updateImage = (index: number, value: string) => {
    const newImages = [...requestImages];
    newImages[index] = value;
    setRequestImages(newImages);
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setClientLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.error('Geolocation error:', err)
      );
    }

    fetch('/api/categories')
      .then(res => res.json())
      .then(data => setCategories(data.categories || []))
      .catch(console.error);

    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/requests');
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const filteredImages = requestImages.filter(Boolean);
    if (!clientLocation || !selectedCategory || filteredImages.length === 0) {
      toast.error(t('common.error'));
      return;
    }

    const formData = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          categoryId: selectedCategory,
          images: filteredImages,
          latitude: clientLocation.lat,
          longitude: clientLocation.lng,
        }),
      });

      if (!res.ok) throw new Error('Failed to create request');
      
      toast.success(t('client.requestSubmitted'));
      setNewRequestOpen(false);
      setRequestImages([]);
      fetchRequests();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const handleAcceptOffer = async (requestId: string, bidId: string) => {
    try {
      const res = await fetch(`/api/bids/${bidId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACCEPTED_BY_CLIENT' }),
      });

      if (!res.ok) throw new Error('Failed to accept offer');

      const paymentRes = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId }),
      });

      if (!paymentRes.ok) throw new Error('Payment failed');

      toast.success(t('client.paymentProcessed'));
      fetchRequests();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const handleConfirmDelivery = async (qrCode: string) => {
    try {
      const res = await fetch('/api/delivery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode }),
      });

      if (!res.ok) throw new Error('Failed to confirm delivery');

      toast.success(t('client.deliveryConfirmed'));
      fetchRequests();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const getStatusLabel = (status: string) => t(`request.status.${status}`);

  // Stats
  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'PENDING_ADMIN_REVISION').length,
    active: requests.filter(r => ['OPEN_FOR_BIDDING', 'BIDS_RECEIVED', 'OFFERS_FORWARDED'].includes(r.status)).length,
    completed: requests.filter(r => r.status === 'CLOSED_SUCCESS').length,
  };

  // Show tracking view if tracking is active
  if (trackingRequestId) {
    return (
      <DeliveryTrackingView 
        requestId={trackingRequestId} 
        onBack={() => setTrackingRequestId(null)} 
      />
    );
  }

  if (activeTab === 'requests') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('client.myRequests')}</h2>
          <Dialog open={newRequestOpen} onOpenChange={(open) => {
                setNewRequestOpen(open);
                if (open) setRequestImages(['']);
              }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-orange-500 to-red-600">
                <Plus className="h-4 w-4 me-2" /> {t('client.newRequest')}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{t('client.createRequest')}</DialogTitle>
                <DialogDescription>
                  {language === 'ar' ? 'ارفع صورة للمنتج الذي تبحث عنه' : 'Upload an image of what you are looking for'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRequest} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>{t('client.uploadImage')}</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addImage}>
                      <Plus className="h-4 w-4 me-1" /> {language === 'ar' ? 'إضافة صورة' : 'Add Image'}
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {requestImages.map((img, index) => (
                      <div key={index} className="flex gap-2">
                        <Input 
                          placeholder={t('client.uploadImagePlaceholder')} 
                          value={img}
                          onChange={(e) => updateImage(index, e.target.value)}
                          required={index === 0}
                          className="flex-1"
                        />
                        {requestImages.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon"
                            onClick={() => removeImage(index)}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                  {requestImages.length === 0 && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setRequestImages([''])} className="w-full">
                      <Plus className="h-4 w-4 me-1" /> {language === 'ar' ? 'إضافة صورة' : 'Add Image'}
                    </Button>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">{t('client.requestTitle')}</Label>
                  <Input id="title" name="title" placeholder={language === 'ar' ? "ماذا تبحث عن؟" : "What are you looking for?"} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">{t('client.requestDescription')}</Label>
                  <Textarea id="description" name="description" placeholder={language === 'ar' ? "أضف تفاصيل أكثر..." : "Add more details..."} rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>{t('client.selectCategory')}</Label>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('client.selectCategory')} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {clientLocation ? (
                  <Alert className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
                    <MapPin className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-700 dark:text-green-400">
                      {t('client.locationCaptured')}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{t('client.locationNotCaptured')}</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600">
                  {t('client.submitRequest')}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <Skeleton className="w-24 h-24 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-4 w-1/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : requests.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">{t('client.noRequests')}</h3>
              <p className="text-muted-foreground mb-4">{t('client.startFirstRequest')}</p>
              <Button onClick={() => setNewRequestOpen(true)} className="bg-gradient-to-r from-orange-500 to-red-600">
                <Plus className="h-4 w-4 me-2" /> {t('client.newRequest')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {requests.map((req) => (
              <Card key={req.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 md:w-32 md:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img src={getRequestImages(req.images)[0] || ''} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <h3 className="font-semibold text-lg">{req.title || `#${req.requestNumber}`}</h3>
                          <p className="text-sm text-muted-foreground">{req.category.name}</p>
                        </div>
                        <Badge className={`${REQUEST_STATUS_COLORS[req.status]} text-white shrink-0`}>
                          {getStatusLabel(req.status)}
                        </Badge>
                      </div>
                      {req.description && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{req.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(req.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                        </span>
                        {req.matchedVendorCount > 0 && (
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {req.matchedVendorCount} {language === 'ar' ? 'تاجر' : 'vendors'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Show offers if available */}
                  {req.status === 'OFFERS_FORWARDED' && req.bids && req.bids.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Gift className="h-4 w-4 text-orange-500" />
                        {t('client.availableOffers')} ({req.bids.filter(b => b.status === 'SELECTED' || b.status === 'ACCEPTED_BY_CLIENT').length})
                      </h4>
                      <div className="grid gap-3 md:grid-cols-2">
                        {req.bids.filter(b => b.status === 'SELECTED' || b.status === 'ACCEPTED_BY_CLIENT').map((bid) => (
                          <div key={bid.id} className="p-3 rounded-lg bg-muted/50 border">
                            <div className="flex items-start gap-3">
                              <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0">
                                <img src={getBidImage(bid.images)} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1">
                                  <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                  <span className="text-sm">{bid.vendorRating.toFixed(1)}</span>
                                </div>
                                <p className="font-bold text-lg text-orange-600">{bid.clientPrice.toFixed(2)} {t('common.currency')}</p>
                              </div>
                            </div>
                            {bid.status === 'SELECTED' && (
                              <Button 
                                size="sm"
                                className="w-full mt-3 bg-gradient-to-r from-orange-500 to-red-600"
                                onClick={() => handleAcceptOffer(req.id, bid.id)}
                              >
                                {t('client.acceptAndPay')}
                              </Button>
                            )}
                            {bid.status === 'ACCEPTED_BY_CLIENT' && req.deliveryQRCode && (
                              <Button 
                                size="sm"
                                variant="outline"
                                className="w-full mt-3"
                                onClick={() => handleConfirmDelivery(req.deliveryQRCode!)}
                              >
                                <QrCode className="h-4 w-4 me-2" /> {t('client.confirmDelivery')}
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Delivery QR Code and Tracking */}
                  {req.status === 'ORDER_PAID_PENDING_DELIVERY' && req.deliveryQRCode && (
                    <div className="mt-4 pt-4 border-t">
                      <Alert className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                        <Truck className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-blue-700 dark:text-blue-400">{t('client.orderInDelivery')}</span>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => setTrackingRequestId(req.id)}
                            >
                              <MapPin className="h-4 w-4 me-2" /> {language === 'ar' ? 'تتبع التوصيل' : 'Track Delivery'}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleConfirmDelivery(req.deliveryQRCode!)}
                            >
                              <QrCode className="h-4 w-4 me-2" /> {t('client.confirmDelivery')}
                            </Button>
                          </div>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {/* Track Delivery for completed orders */}
                  {req.status === 'CLOSED_SUCCESS' && (
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          <span className="text-sm font-medium">{language === 'ar' ? 'تم التسليم بنجاح' : 'Delivered Successfully'}</span>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setTrackingRequestId(req.id)}
                        >
                          <MapPin className="h-4 w-4 me-2" /> {language === 'ar' ? 'تتبع التوصيل' : 'Track Delivery'}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'transactions') {
    return <TransactionHistory />;
  }

  if (activeTab === 'notifications') {
    return <NotificationCenter />;
  }

  // Dashboard overview
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">{language === 'ar' ? `مرحباً، ${user?.name}!` : `Welcome back, ${user?.name}!`}</h2>
          <p className="text-muted-foreground">{language === 'ar' ? 'نظرة عامة على نشاطك' : 'Here\'s an overview of your activity'}</p>
        </div>
        <LanguageSwitcher />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 flex items-center justify-center">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">{t('client.totalRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-yellow-100 to-yellow-200 dark:from-yellow-900 dark:to-yellow-800 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">{t('client.pendingRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-muted-foreground">{t('client.activeRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-sm text-muted-foreground">{t('client.completedRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('admin.quickActions')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => setNewRequestOpen(true)}>
              <Plus className="h-5 w-5" />
              {t('client.newRequest')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('requests')}>
              <Eye className="h-5 w-5" />
              {t('client.myRequests')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('transactions')}>
              <Wallet className="h-5 w-5" />
              {t('client.wallet')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('notifications')}>
              <Bell className="h-5 w-5" />
              {t('common.notifications')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">{t('client.recentRequests')}</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => useUIStore.getState().setActiveTab('requests')}>
            {t('common.viewAll')}
          </Button>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{t('client.noRequests')}</div>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 5).map((req) => (
                <div key={req.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded overflow-hidden">
                      <img src={getRequestImages(req.images)[0] || ''} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-medium">{req.title || req.requestNumber}</p>
                      <p className="text-sm text-muted-foreground">{req.category.name}</p>
                    </div>
                  </div>
                  <Badge className={`${REQUEST_STATUS_COLORS[req.status]} text-white`}>
                    {getStatusLabel(req.status)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function VendorDashboard() {
  const { user } = useAuthStore();
  const { t } = useLanguage();
  const { language } = useLanguage();
  const { activeTab } = useUIStore();
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [myBids, setMyBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [bidDialogOpen, setBidDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [bidImages, setBidImages] = useState<string[]>([]);

  const addBidImage = () => { setBidImages([...bidImages, '']) };
  const removeBidImage = (index: number) => { setBidImages(bidImages.filter((_, i) => i !== index)) };
  const updateBidImage = (index: number, value: string) => { const newImages = [...bidImages]; newImages[index] = value; setBidImages(newImages); };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [reqRes, bidsRes] = await Promise.all([
        fetch('/api/requests'),
        fetch('/api/bids'),
      ]);
      const reqData = await reqRes.json();
      const bidsData = await bidsRes.json();
      setRequests(reqData.requests || []);
      setMyBids(bidsData.bids || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBid = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const filteredImages = bidImages.filter(Boolean);
    if (!selectedRequest || filteredImages.length === 0) {
      toast.error(t('common.error'));
      return;
    }

    const formData = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          images: filteredImages,
          description: formData.get('description'),
          netPrice: formData.get('netPrice'),
        }),
      });

      if (!res.ok) throw new Error('Failed to submit bid');

      toast.success(t('vendor.bidSubmitted'));
      setBidDialogOpen(false);
      setSelectedRequest(null);
      setBidImages([]);
      fetchData();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  // Stats
  const stats = {
    available: requests.filter(r => r.status === 'OPEN_FOR_BIDDING').length,
    bidSent: myBids.length,
    won: myBids.filter(b => b.status === 'ACCEPTED_BY_CLIENT').length,
    earnings: myBids
      .filter(b => b.status === 'ACCEPTED_BY_CLIENT')
      .reduce((sum, b) => sum + b.netPrice, 0),
  };

  const getStatusLabel = (status: string) => t(`request.status.${status}`);

  if (activeTab === 'browse') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('vendor.availableRequests')}</h2>
          <LanguageSwitcher />
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <Skeleton className="w-24 h-24 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : requests.filter(r => r.status === 'OPEN_FOR_BIDDING').length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">{language === 'ar' ? 'لا توجد طلبات متاحة' : 'No requests available'}</h3>
              <p className="text-muted-foreground">{language === 'ar' ? 'الطلبات الجديدة المطابقة لفئاتك ستظهر هنا' : 'New requests matching your categories will appear here'}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {requests.filter(r => r.status === 'OPEN_FOR_BIDDING').map((req) => (
              <Card key={req.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img src={req.images} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{req.title || `#${req.requestNumber}`}</h3>
                      <p className="text-sm text-muted-foreground">{req.category.name}</p>
                      <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>{t('vendor.radiusAway').replace('km', req.searchRadius + ' km')}</span>
                      </div>
                      <Button
                        size="sm"
                        className="mt-3 bg-gradient-to-r from-orange-500 to-red-600"
                        onClick={() => {
                          setSelectedRequest(req);
                          setBidImages(['']);
                          setBidDialogOpen(true);
                        }}
                      >
                        {t('vendor.submitBid')}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Bid Dialog */}
        <Dialog open={bidDialogOpen} onOpenChange={setBidDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t('vendor.submitYourBid')}</DialogTitle>
              <DialogDescription>
                {language === 'ar' ? 'قدم عرضك لهذا الطلب' : 'Provide your offer for this request'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitBid} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{t('vendor.yourProductImage')}</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addBidImage}>
                    + {language === 'ar' ? 'إضافة صورة' : 'Add Image'}
                  </Button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {bidImages.map((image, index) => (
                    <div key={index} className="flex gap-2">
                      <Input 
                        placeholder="https://example.com/your-product.jpg"
                        value={image}
                        onChange={(e) => updateBidImage(index, e.target.value)}
                        required={index === 0}
                        className="flex-1"
                      />
                      {bidImages.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeBidImage(index)}>
                          ×
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">{language === 'ar' ? 'الوصف' : 'Description'}</Label>
                <Textarea id="description" name="description" placeholder={t('vendor.describeProduct')} rows={2} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="netPrice">{t('vendor.yourPrice')} ({t('common.currency')})</Label>
                <Input id="netPrice" name="netPrice" type="number" step="0.01" placeholder="1000.00" required />
              </div>
              <Alert className="bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800">
                <AlertCircle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-700 dark:text-orange-400">
                  {t('vendor.feeNote')}
                </AlertDescription>
              </Alert>
              <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600">
                {t('vendor.submitYourBid')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (activeTab === 'my-bids') {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">{t('vendor.myBids')}</h2>

        {loading ? (
          <div className="text-center py-8">{t('common.loading')}</div>
        ) : myBids.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">{t('vendor.noBids')}</h3>
              <p className="text-muted-foreground mb-4">{t('vendor.browseToBid')}</p>
              <Button onClick={() => useUIStore.getState().setActiveTab('browse')} className="bg-gradient-to-r from-orange-500 to-red-600">
                {t('vendor.browseRequests')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {myBids.map((bid) => (
              <Card key={bid.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img src={getBidImage(bid.images)} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between flex-wrap gap-2">
                        <div>
                          <p className="font-semibold">{bid.request?.requestNumber || bid.bidNumber}</p>
                          <p className="text-sm text-muted-foreground">{bid.description || language === 'ar' ? 'بدون وصف' : 'No description'}</p>
                        </div>
                        <Badge variant={bid.status === 'ACCEPTED_BY_CLIENT' ? 'default' : bid.status === 'REJECTED' ? 'destructive' : 'secondary'} className="shrink-0">
                          {t(`bid.status.${bid.status}`)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-6 mt-3">
                        <div>
                          <p className="text-xs text-muted-foreground">{t('vendor.yourPrice')}</p>
                          <p className="font-bold">{bid.netPrice.toFixed(2)} {t('common.currency')}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{t('vendor.clientPrice')}</p>
                          <p className="font-bold text-orange-600">{bid.clientPrice.toFixed(2)} {t('common.currency')}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'transactions') {
    return <TransactionHistory />;
  }

  if (activeTab === 'notifications') {
    return <NotificationCenter />;
  }

  // Dashboard overview
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">{language === 'ar' ? `مرحباً، ${user?.shopName || user?.name}!` : `Welcome, ${user?.shopName || user?.name}!`}</h2>
          <p className="text-muted-foreground">{language === 'ar' ? 'لوحة تحكم التاجر' : 'Here\'s your vendor dashboard'}</p>
        </div>
        <LanguageSwitcher />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 flex items-center justify-center">
                <ShoppingBag className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.available}</p>
                <p className="text-sm text-muted-foreground">{t('vendor.availableRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 flex items-center justify-center">
                <Send className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.bidSent}</p>
                <p className="text-sm text-muted-foreground">{t('vendor.bidsSent')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 flex items-center justify-center">
                <Award className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.won}</p>
                <p className="text-sm text-muted-foreground">{t('vendor.ordersWon')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-900 dark:to-orange-800 flex items-center justify-center">
                <Wallet className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.earnings.toFixed(0)}</p>
                <p className="text-sm text-muted-foreground">{t('vendor.totalEarnings')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('admin.quickActions')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('browse')}>
              <ShoppingBag className="h-5 w-5" />
              {t('vendor.browseRequests')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('my-bids')}>
              <FileText className="h-5 w-5" />
              {t('vendor.myBids')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('transactions')}>
              <Wallet className="h-5 w-5" />
              {t('vendor.wallet')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Vendor Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('vendor.shopInfo')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white text-2xl font-bold">
              {user?.shopName?.[0] || user?.name?.[0] || 'V'}
            </div>
            <div>
              <h3 className="font-bold text-lg">{user?.shopName || user?.name}</h3>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                <span>{user?.rating?.toFixed(1) || '0.0'}</span>
                <span className="text-muted-foreground">({user?.totalReviews || 0} {t('vendor.reviews')})</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{user?.shopDescription || language === 'ar' ? 'لا يوجد وصف' : 'No description'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard() {
  const { user } = useAuthStore();
  const { t } = useLanguage();
  const { language } = useLanguage();
  const { activeTab } = useUIStore();
  const [stats, setStats] = useState({
    totalClients: 0,
    totalVendors: 0,
    totalRequests: 0,
    pendingRequests: 0,
    openForBiddingRequests: 0,
    inDeliveryRequests: 0,
    completedRequests: 0,
    totalRevenue: 0,
  });
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [bids, setBids] = useState<Bid[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [selectedRequestForBids, setSelectedRequestForBids] = useState<RequestItem | null>(null);
  const [selectedBidsToForward, setSelectedBidsToForward] = useState<string[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, reqRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/requests'),
      ]);
      const statsData = await statsRes.json();
      const reqData = await reqRes.json();

      setStats(statsData.stats || {
        totalClients: 0,
        totalVendors: 0,
        totalRequests: 0,
        pendingRequests: 0,
        openForBiddingRequests: 0,
        inDeliveryRequests: 0,
        completedRequests: 0,
        totalRevenue: 0,
      });
      setRequests(reqData.requests || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // Fetch users when users tab is active
  useEffect(() => {
    if (activeTab === 'users') {
      fetch('/api/admin/users')
        .then(res => res.json())
        .then(data => setUsers(data.users || []))
        .catch(console.error);
    }
  }, [activeTab]);

  // Fetch categories when categories tab is active
  useEffect(() => {
    if (activeTab === 'categories') {
      fetch('/api/categories')
        .then(res => res.json())
        .then(data => setCategories(data.categories || []))
        .catch(console.error);
    }
  }, [activeTab]);

  // If a request is selected, show the detail page
  if (selectedRequestId) {
    return (
      <RequestDetailPage 
        requestId={selectedRequestId} 
        onBack={() => setSelectedRequestId(null)}
        onRefresh={fetchData}
      />
    );
  }

  // If a user is selected, show the user detail page
  if (selectedUserId) {
    return (
      <UserDetailPage 
        userId={selectedUserId} 
        onBack={() => setSelectedUserId(null)}
      />
    );
  }

  const fetchBidsForRequest = async (requestId: string) => {
    try {
      const res = await fetch(`/api/bids?requestId=${requestId}`);
      const data = await res.json();
      setBids(data.bids || []);
    } catch (error) {
      console.error('Failed to fetch bids:', error);
    }
  };

  const handleDispatchRequest = async (requestId: string) => {
    try {
      const res = await fetch(`/api/requests/${requestId}/dispatch`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to dispatch');
      toast.success(language === 'ar' ? 'تم إرسال الطلب للتجار!' : 'Request dispatched to vendors!');
      fetchData();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const handleForwardOffers = async (requestId: string) => {
    if (selectedBidsToForward.length === 0) {
      toast.error(language === 'ar' ? 'اختر عرضاً واحداً على الأقل' : 'Please select at least one bid');
      return;
    }

    try {
      const res = await fetch(`/api/requests/${requestId}/forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bidIds: selectedBidsToForward }),
      });
      if (!res.ok) throw new Error('Failed to forward');
      toast.success(t('admin.offersForwarded'));
      setSelectedRequestForBids(null);
      setSelectedBidsToForward([]);
      fetchData();
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const handleUpdateBidMarkup = async (bidId: string, markupPercent: number) => {
    try {
      const res = await fetch(`/api/bids/${bidId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markupPercent, status: 'SELECTED' }),
      });
      if (!res.ok) throw new Error('Failed to update bid');
      toast.success(language === 'ar' ? 'تم تحديث الهامش!' : 'Markup updated!');
      if (selectedRequestForBids) {
        fetchBidsForRequest(selectedRequestForBids.id);
      }
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const handleCreateCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          description: formData.get('description'),
        }),
      });
      if (!res.ok) throw new Error('Failed to create category');
      toast.success(t('admin.categoryCreated'));
      setNewCategoryOpen(false);
      fetch('/api/categories')
        .then(res => res.json())
        .then(data => setCategories(data.categories || []));
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const getStatusLabel = (status: string) => t(`request.status.${status}`);

  if (activeTab === 'all-requests') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('admin.allRequests')}</h2>
          <LanguageSwitcher />
        </div>

        {loading ? (
          <div className="text-center py-8">{t('common.loading')}</div>
        ) : (
          <div className="grid gap-4">
            {requests.map((req) => (
              <Card key={req.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 md:w-32 md:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img src={req.images} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between flex-wrap gap-2">
                        <div>
                          <h3 className="font-semibold text-lg">{req.title || req.requestNumber}</h3>
                          <p className="text-sm text-muted-foreground">{req.category.name}</p>
                          {req.client && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <UserCircle className="h-3 w-3" />
                              {req.client.name}
                            </p>
                          )}
                        </div>
                        <Badge className={`${REQUEST_STATUS_COLORS[req.status]} text-white shrink-0`}>
                          {getStatusLabel(req.status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-4 flex-wrap">
                        {/* View Details Button - Always visible */}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedRequestId(req.id)}
                        >
                          <Eye className="h-4 w-4 me-2" />
                          {language === 'ar' ? 'عرض التفاصيل' : 'View Details'}
                        </Button>
                        {req.status === 'PENDING_ADMIN_REVISION' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                fetch(`/api/requests/${req.id}`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'REJECTED' }),
                                }).then(() => fetchData());
                              }}
                            >
                              <XCircle className="h-4 w-4 me-2" />
                              {t('common.reject')}
                            </Button>
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-orange-500 to-red-600"
                              onClick={() => handleDispatchRequest(req.id)}
                            >
                              <Send className="h-4 w-4 me-2" />
                              {t('admin.approveAndDispatch')}
                            </Button>
                          </>
                        )}
                        {req.status === 'BIDS_RECEIVED' && (
                          <Button
                            size="sm"
                            className="bg-gradient-to-r from-orange-500 to-red-600"
                            onClick={() => {
                              setSelectedRequestForBids(req);
                              fetchBidsForRequest(req.id);
                            }}
                          >
                            <Eye className="h-4 w-4 me-2" />
                            {t('admin.reviewBids')}
                          </Button>
                        )}
                        {req.matchedVendorCount > 0 && (
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {req.matchedVendorCount} {t('admin.vendorsNotified')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Bid Review Dialog */}
        <Dialog open={!!selectedRequestForBids} onOpenChange={() => setSelectedRequestForBids(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{language === 'ar' ? 'مراجعة العروض' : 'Review Bids'} - {selectedRequestForBids?.requestNumber}</DialogTitle>
              <DialogDescription>
                {t('admin.selectBidsToForward')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {bids.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">{language === 'ar' ? 'لا توجد عروض بعد' : 'No bids yet'}</div>
              ) : (
                bids.map((bid) => (
                  <Card key={bid.id} className={`${selectedBidsToForward.includes(bid.id) ? 'border-orange-500 ring-2 ring-orange-200' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <div className="w-20 h-20 rounded overflow-hidden bg-muted flex-shrink-0">
                          <img src={getBidImage(bid.images)} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-semibold">{bid.vendor.shopName || bid.vendor.name}</p>
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                <span className="text-sm">{bid.vendorRating.toFixed(1)}</span>
                              </div>
                            </div>
                            <input
                              type="checkbox"
                              checked={selectedBidsToForward.includes(bid.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedBidsToForward([...selectedBidsToForward, bid.id]);
                                } else {
                                  setSelectedBidsToForward(selectedBidsToForward.filter(id => id !== bid.id));
                                }
                              }}
                              className="h-5 w-5 accent-orange-500"
                            />
                          </div>
                          <div className="flex items-center gap-4 mt-2 flex-wrap">
                            <div>
                              <p className="text-xs text-muted-foreground">{t('vendor.yourPrice')}</p>
                              <p className="font-bold">{bid.netPrice.toFixed(2)} {t('common.currency')}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">{language === 'ar' ? 'الهامش %' : 'Markup %'}</p>
                              <Input
                                type="number"
                                defaultValue={bid.markupPercent}
                                className="w-20 h-8"
                                onBlur={(e) => handleUpdateBidMarkup(bid.id, parseFloat(e.target.value))}
                              />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">{t('vendor.clientPrice')}</p>
                              <p className="font-bold text-orange-600">{bid.clientPrice.toFixed(2)} {t('common.currency')}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setSelectedRequestForBids(null)}>{t('common.cancel')}</Button>
              <Button 
                className="bg-gradient-to-r from-orange-500 to-red-600"
                onClick={() => selectedRequestForBids && handleForwardOffers(selectedRequestForBids.id)}
              >
                {t('admin.forwardSelected')} ({selectedBidsToForward.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (activeTab === 'users') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('admin.users')}</h2>
          <LanguageSwitcher />
        </div>

        <div className="grid gap-4">
          {users.map((u) => (
            <Card 
              key={u.id} 
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedUserId(u.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`h-12 w-12 rounded-full flex items-center justify-center text-white font-bold ${
                      u.role === 'VENDOR' ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                      u.role === 'CLIENT' ? 'bg-gradient-to-br from-blue-500 to-purple-600' :
                      'bg-gradient-to-br from-orange-500 to-red-600'
                    }`}>
                      {u.name?.[0] || 'U'}
                    </div>
                    <div>
                      <p className="font-semibold">{u.role === 'VENDOR' ? u.shopName : u.name}</p>
                      <p className="text-sm text-muted-foreground">{u.email}</p>
                    </div>
                    <Badge variant={u.role === 'ADMIN' ? 'destructive' : u.role === 'VENDOR' ? 'default' : 'secondary'}>
                      {u.role}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    {u.role === 'VENDOR' && (
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                        <span className="text-sm">{u.rating?.toFixed(1) || '0.0'}</span>
                      </div>
                    )}
                    <Badge variant={u.isActive ? 'default' : 'destructive'}>
                      {u.isActive ? t('common.active') : t('common.inactive')}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedUserId(u.id); }}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'categories') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('admin.categories')}</h2>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Dialog open={newCategoryOpen} onOpenChange={setNewCategoryOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-orange-500 to-red-600">
                  <Plus className="h-4 w-4 me-2" /> {t('admin.addCategory')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('admin.addCategory')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateCategory} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t('admin.categoryName')}</Label>
                    <Input id="name" name="name" placeholder={language === 'ar' ? "الإلكترونيات" : "Electronics"} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">{t('admin.categoryDescription')}</Label>
                    <Textarea id="description" name="description" placeholder={language === 'ar' ? "وصف الفئة..." : "Category description..."} />
                  </div>
                  <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600">
                    {t('common.add')}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <h3 className="font-semibold">{cat.name}</h3>
                <p className="text-sm text-muted-foreground">{cat.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'transactions') {
    return <TransactionHistory />;
  }

  if (activeTab === 'analytics') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{t('admin.analytics')}</h2>
          <LanguageSwitcher />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <CardContent className="p-4">
              <p className="text-sm opacity-80">{t('admin.totalRevenue')}</p>
              <p className="text-3xl font-bold">{stats.totalRevenue.toFixed(2)} {t('common.currency')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{t('admin.completed')}</p>
              <p className="text-3xl font-bold">{stats.completedRequests}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{t('admin.totalVendors')}</p>
              <p className="text-3xl font-bold">{stats.totalVendors}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{t('admin.totalClients')}</p>
              <p className="text-3xl font-bold">{stats.totalClients}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (activeTab === 'notifications') {
    return <NotificationCenter />;
  }

  // Dashboard overview
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">{language === 'ar' ? 'لوحة تحكم المدير' : 'Admin Dashboard'}</h2>
          <p className="text-muted-foreground">{language === 'ar' ? 'نظرة عامة على المنصة' : 'Platform overview and management'}</p>
        </div>
        <LanguageSwitcher />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalClients}</p>
                <p className="text-sm text-muted-foreground">{t('admin.totalClients')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 flex items-center justify-center">
                <Store className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalVendors}</p>
                <p className="text-sm text-muted-foreground">{t('admin.totalVendors')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 flex items-center justify-center">
                <Package className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalRequests}</p>
                <p className="text-sm text-muted-foreground">{t('admin.totalRequests')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-900 dark:to-orange-800 flex items-center justify-center">
                <Wallet className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalRevenue.toFixed(0)}</p>
                <p className="text-sm text-muted-foreground">{t('admin.totalRevenue')} ({t('common.currency')})</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Request Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('admin.requestStatusOverview')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('admin.pendingReview')}</span>
                <span className="font-medium">{stats.pendingRequests}</span>
              </div>
              <Progress value={(stats.pendingRequests / stats.totalRequests) * 100 || 0} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('admin.openForBidding')}</span>
                <span className="font-medium">{stats.openForBiddingRequests}</span>
              </div>
              <Progress value={(stats.openForBiddingRequests / stats.totalRequests) * 100 || 0} className="h-2 [&>div]:bg-blue-500" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('admin.inDelivery')}</span>
                <span className="font-medium">{stats.inDeliveryRequests}</span>
              </div>
              <Progress value={(stats.inDeliveryRequests / stats.totalRequests) * 100 || 0} className="h-2 [&>div]:bg-cyan-500" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('admin.completed')}</span>
                <span className="font-medium">{stats.completedRequests}</span>
              </div>
              <Progress value={(stats.completedRequests / stats.totalRequests) * 100 || 0} className="h-2 [&>div]:bg-green-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('admin.quickActions')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('all-requests')}>
              <Package className="h-5 w-5" />
              {t('admin.manageRequests')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('users')}>
              <Users className="h-5 w-5" />
              {t('admin.manageUsers')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('categories')}>
              <Settings className="h-5 w-5" />
              {t('admin.manageCategories')}
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => useUIStore.getState().setActiveTab('analytics')}>
              <BarChart3 className="h-5 w-5" />
              {t('admin.analytics')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Main App Component
export default function Home() {
  const { user, isAuthenticated, setUser } = useAuthStore();
  const { activeTab } = useUIStore();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showAuth, setShowAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [setUser]);

  // Create demo accounts on first load
  useEffect(() => {
    const createDemoAccounts = async () => {
      const demoAccounts = [
        { email: 'admin@shoofly.com', password: 'admin123', name: 'مدير النظام', role: 'ADMIN' },
        { email: 'client@shoofly.com', password: 'client123', name: 'أحمد العميل', role: 'CLIENT' },
        { email: 'vendor@shoofly.com', password: 'vendor123', name: 'محمد التاجر', role: 'VENDOR', shopName: 'متجر الإلكترونيات', latitude: 30.0444, longitude: 31.2357 },
      ];

      for (const account of demoAccounts) {
        try {
          await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(account),
          });
        } catch {
          // Account may already exist
        }
      }

      // Create default categories
      const categories = [
        { name: language === 'ar' ? 'الإلكترونيات' : 'Electronics', description: language === 'ar' ? 'هواتف، لابتوب، أجهزة' : 'Phones, laptops, gadgets' },
        { name: language === 'ar' ? 'الأجهزة المنزلية' : 'Home Appliances', description: language === 'ar' ? 'أجهزة المطبخ، أجهزة المنزل' : 'Kitchen appliances, home devices' },
        { name: language === 'ar' ? 'الملابس' : 'Clothing', description: language === 'ar' ? 'موضة، ملابس، إكسسوارات' : 'Fashion, apparel, accessories' },
        { name: language === 'ar' ? 'الأثاث' : 'Furniture', description: language === 'ar' ? 'أثاث المنزل والمكتب' : 'Home and office furniture' },
        { name: language === 'ar' ? 'الرياضة' : 'Sports', description: language === 'ar' ? 'معدات رياضية' : 'Sports equipment and gear' },
      ];

      for (const cat of categories) {
        try {
          await fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cat),
          });
        } catch {
          // Category may already exist
        }
      }
    };

    createDemoAccounts();
  }, []);

  const { language } = useLanguage();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center animate-pulse">
            <span className="text-white font-bold text-2xl">ش</span>
          </div>
          <p className="text-muted-foreground">{language === 'ar' ? 'جاري التحميل...' : 'Loading...'}</p>
        </div>
      </div>
    );
  }

  // Show auth form
  if (showAuth && !isAuthenticated) {
    return (
      <AuthForm 
        mode={authMode} 
        onSwitch={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} 
      />
    );
  }

  // Show landing page if not authenticated
  if (!isAuthenticated) {
    return (
      <LandingPage 
        onLogin={() => {
          setAuthMode('login');
          setShowAuth(true);
        }}
        onRegister={() => {
          setAuthMode('register');
          setShowAuth(true);
        }}
      />
    );
  }

  // Show dashboard based on role
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {user?.role === 'CLIENT' && <ClientDashboard />}
          {user?.role === 'VENDOR' && <VendorDashboard />}
          {user?.role === 'ADMIN' && <AdminDashboard />}
        </main>
      </div>
      <Footer />
      <QuickRoleSwitcher />
    </div>
  );
}
