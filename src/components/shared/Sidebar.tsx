'use client';

import { useAuthStore, useUIStore } from '@/store';
import { useLanguage } from '@/i18n/config';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  Wallet,
  FileText,
  BarChart3,
  Bell,
  X,
  Tag,
  Store,
  Globe,
} from 'lucide-react';
import { UserRole } from '@prisma/client';

interface NavItem {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    id: 'dashboard',
    labelKey: 'common.dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    roles: ['CLIENT', 'VENDOR', 'ADMIN'],
  },
  {
    id: 'requests',
    labelKey: 'client.myRequests',
    icon: <Package className="h-5 w-5" />,
    roles: ['CLIENT'],
  },
  {
    id: 'browse',
    labelKey: 'vendor.browseRequests',
    icon: <ShoppingBag className="h-5 w-5" />,
    roles: ['VENDOR'],
  },
  {
    id: 'my-bids',
    labelKey: 'vendor.myBids',
    icon: <FileText className="h-5 w-5" />,
    roles: ['VENDOR'],
  },
  {
    id: 'all-requests',
    labelKey: 'admin.allRequests',
    icon: <Package className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    id: 'all-bids',
    labelKey: 'admin.allBids',
    icon: <FileText className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    id: 'users',
    labelKey: 'admin.users',
    icon: <Users className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    id: 'categories',
    labelKey: 'admin.categories',
    icon: <Tag className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    id: 'transactions',
    labelKey: 'common.transactions',
    icon: <Wallet className="h-5 w-5" />,
    roles: ['CLIENT', 'VENDOR', 'ADMIN'],
  },
  {
    id: 'analytics',
    labelKey: 'admin.analytics',
    icon: <BarChart3 className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    id: 'notifications',
    labelKey: 'common.notifications',
    icon: <Bell className="h-5 w-5" />,
    roles: ['CLIENT', 'VENDOR', 'ADMIN'],
  },
  {
    id: 'settings',
    labelKey: 'common.settings',
    icon: <Settings className="h-5 w-5" />,
    roles: ['CLIENT', 'VENDOR', 'ADMIN'],
  },
];

export function Sidebar() {
  const { user } = useAuthStore();
  const { activeTab, setActiveTab, sidebarOpen, setSidebarOpen } = useUIStore();
  const { t, language, setLanguage } = useLanguage();

  const filteredNavItems = navItems.filter(
    (item) => user && item.roles.includes(user.role as UserRole)
  );

  const mainNavItems = filteredNavItems.slice(0, -3);
  const accountNavItems = filteredNavItems.slice(-3);

  return (
    <>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 z-50 w-64 bg-background border-e transition-transform duration-300 md:translate-x-0 md:static md:z-0',
          sidebarOpen ? 'translate-x-0' : (language === 'ar' ? 'translate-x-full' : '-translate-x-full')
        )}
      >
        {/* Mobile Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b md:hidden">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-lg">ش</span>
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">{t('common.appName')}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* User Info Card - Desktop */}
        <div className="hidden md:block p-4 border-b">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 h-[calc(100vh-4rem)] md:h-[calc(100vh-4rem-5rem)]">
          <div className="p-3 space-y-1">
            {/* Main Navigation */}
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {language === 'ar' ? 'القائمة' : 'Menu'}
            </div>
            {mainNavItems.map((item) => (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'secondary' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3 h-11 rounded-lg',
                  activeTab === item.id && 'bg-gradient-to-r from-orange-500 to-red-600 text-white hover:from-orange-600 hover:to-red-700'
                )}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                {item.icon}
                <span className="font-medium">{t(item.labelKey)}</span>
              </Button>
            ))}

            <Separator className="my-3" />

            {/* Account Navigation */}
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {language === 'ar' ? 'الحساب' : 'Account'}
            </div>
            {accountNavItems.map((item) => (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'secondary' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3 h-11 rounded-lg',
                  activeTab === item.id && 'bg-gradient-to-r from-orange-500 to-red-600 text-white hover:from-orange-600 hover:to-red-700'
                )}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                {item.icon}
                <span className="font-medium">{t(item.labelKey)}</span>
              </Button>
            ))}

            <Separator className="my-3" />

            {/* Language Switcher */}
            <div className="px-3 py-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{t('common.language')}</span>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant={language === 'ar' ? 'default' : 'ghost'}
                    size="sm"
                    className={`h-7 px-2 text-xs ${language === 'ar' ? 'bg-gradient-to-r from-orange-500 to-red-600' : ''}`}
                    onClick={() => setLanguage('ar')}
                  >
                    عربي
                  </Button>
                  <Button
                    variant={language === 'en' ? 'default' : 'ghost'}
                    size="sm"
                    className={`h-7 px-2 text-xs ${language === 'en' ? 'bg-gradient-to-r from-orange-500 to-red-600' : ''}`}
                    onClick={() => setLanguage('en')}
                  >
                    EN
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="hidden md:block p-4 border-t">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
            {user?.role === 'VENDOR' ? (
              <Store className="h-5 w-5 text-orange-500" />
            ) : user?.role === 'ADMIN' ? (
              <Users className="h-5 w-5 text-orange-500" />
            ) : (
              <ShoppingBag className="h-5 w-5 text-orange-500" />
            )}
            <div className="flex-1">
              <p className="text-xs font-medium">
                {user?.role === 'VENDOR' ? (language === 'ar' ? 'لوحة التاجر' : 'Vendor Panel') :
                 user?.role === 'ADMIN' ? (language === 'ar' ? 'لوحة المدير' : 'Admin Panel') :
                 (language === 'ar' ? 'لوحة العميل' : 'Client Panel')}
              </p>
              <p className="text-xs text-muted-foreground">
                {language === 'ar' ? 'منصة شوفلي' : 'Shoofly Platform'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
