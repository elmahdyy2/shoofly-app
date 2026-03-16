'use client';

import { Globe, Mail, Phone, Heart } from 'lucide-react';
import { useLanguage } from '@/i18n/config';

export function Footer() {
  const { t, language } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t bg-gradient-to-r from-orange-50 to-red-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Copyright */}
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-sm">ش</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{t('common.appName')}</span>
              <span className="text-xs text-muted-foreground">© {currentYear} {language === 'ar' ? 'جميع الحقوق محفوظة' : 'All rights reserved'}</span>
            </div>
          </div>

          {/* Made with love */}
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>{language === 'ar' ? 'صنع بـ' : 'Made with'}</span>
            <Heart className="h-4 w-4 text-red-500 fill-red-500 mx-0.5" />
            <span>{language === 'ar' ? 'في مصر' : 'in Egypt'}</span>
          </div>

          {/* Social Links */}
          <div className="flex items-center gap-4">
            <a href="#" className="text-muted-foreground hover:text-orange-600 transition-colors" aria-label="Website">
              <Globe className="h-4 w-4" />
            </a>
            <a href="#" className="text-muted-foreground hover:text-orange-600 transition-colors" aria-label="Email">
              <Mail className="h-4 w-4" />
            </a>
            <a href="#" className="text-muted-foreground hover:text-orange-600 transition-colors" aria-label="Phone">
              <Phone className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
