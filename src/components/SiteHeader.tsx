'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe, Menu, ShieldAlert, X } from 'lucide-react';
import { COPY } from '@/lib/i18n';
import { useLanguage } from './LanguageContext';

const emptySubscribe = () => () => {};

export function SiteHeader() {
  const { lang, setLang } = useLanguage();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeLang = mounted ? lang : 'en';
  const t = COPY[activeLang];

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/report', label: t.nav.report },
    { href: '/track', label: t.nav.track },
    { href: '/overview', label: t.nav.overview },
    { href: '/impact', label: activeLang === 'hi' ? 'प्रभाव और रोडमैप' : 'Impact & Tech' },
    { href: '/operator', label: t.nav.operator },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7DFD1] bg-[#FAF8F3]/95 backdrop-blur">
      {/* Honest prototype & synthetic-data disclosure banner in warm amber-orange */}
      <div className="bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#D97706] text-white px-3 py-1.5 text-xs font-medium">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 text-center">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FEF08A]" aria-hidden="true" />
          <span>{t.demoBanner}</span>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          {/* Circular Logo */}
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1C1917] ring-2 ring-[#F59E0B] shadow-sm group-hover:ring-[#EA580C] transition-all">
            <img
              src="/bharatbiz-logo.png"
              alt="BharatBiz AI Logo"
              className="h-full w-full object-cover scale-110"
            />
          </span>
          <span className="flex flex-col min-w-0">
            <span className="truncate text-base font-bold tracking-tight text-[#1C1917]">
              {t.brand}
            </span>
            <span className="truncate text-[11px] font-medium text-[#B45309]">
              {t.brandTag}
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white shadow-xs'
                    : 'text-[#1C1917] hover:bg-[#FEF3C7]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(activeLang === 'en' ? 'hi' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/60 bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer transition-colors"
            aria-label={activeLang === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
          >
            <Globe className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>{activeLang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-xl border border-[#E7DFD1] bg-white p-2 text-[#1C1917]"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E7DFD1] bg-white px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  active
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white'
                    : 'text-[#1C1917] hover:bg-[#FEF3C7]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
