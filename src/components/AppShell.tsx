'use client';

import React, { Suspense, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Lock, PhoneCall, ShieldCheck } from 'lucide-react';
import { COPY } from '@/lib/i18n';
import { LanguageProvider, useLanguage } from './LanguageContext';
import { SiteHeader } from './SiteHeader';

const emptySubscribe = () => () => {};

function SiteFooter() {
  const { lang: rawLang } = useLanguage();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const lang = mounted ? rawLang : 'en';
  const t = COPY[lang];

  return (
    <footer className="border-t border-[#FDE68A] bg-[#1C1917] text-stone-200 px-4 py-10 text-xs">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0C0A09] p-1 ring-2 ring-[#F59E0B]">
                <img
                  src="/bharatbiz-logo.png"
                  alt="BharatBiz AI Logo"
                  className="h-full w-full object-contain"
                />
              </span>
              <div>
                <div className="text-sm font-bold text-white">{t.brand}</div>
                <div className="text-[11px] text-[#FBBF24]">{t.brandTag}</div>
              </div>
            </div>
            <p className="text-stone-400 leading-relaxed">
              {lang === 'hi'
                ? 'BUILD 2036 प्रोटोटाइप: इंदौर के नागरिकों के लिए बहुभाषी, गोपनीयता-केंद्रित सड़क समस्या रिपोर्टिंग और मानव-सत्यापित ट्रैकिंग प्रणाली।'
                : 'BUILD 2036 Prototype: A privacy-aware, multilingual issue-to-action loop for Indore residents with AI-assisted triage and human-confirmed routing.'}
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
              {lang === 'hi' ? 'त्वरित लिंक' : 'Platform Links'}
            </h3>
            <ul className="space-y-1.5">
              <li>
                <Link href="/" className="hover:text-[#FBBF24] transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/report" className="hover:text-[#FBBF24] transition-colors">
                  {t.nav.report}
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#FBBF24] transition-colors">
                  {t.nav.track}
                </Link>
              </li>
              <li>
                <Link href="/overview" className="hover:text-[#FBBF24] transition-colors">
                  {t.nav.overview}
                </Link>
              </li>
              <li>
                <Link href="/impact" className="hover:text-[#FBBF24] transition-colors">
                  {lang === 'hi' ? 'प्रभाव और आर्किटेक्चर' : 'Impact & Architecture'}
                </Link>
              </li>
              <li>
                <Link href="/operator" className="hover:text-[#FBBF24] transition-colors">
                  {t.nav.operator}
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories & Tech */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
              {lang === 'hi' ? 'समर्थित श्रेणियां और तकनीक' : 'Scope & Architecture'}
            </h3>
            <ul className="space-y-1.5 text-stone-300">
              <li>• Road Damage &amp; Potholes</li>
              <li>• Waste &amp; Sanitation</li>
              <li>• Streetlight &amp; Public Lighting</li>
              <li className="pt-1 text-stone-400">
                Stack: Next.js 16 · Neon PostgreSQL · Gemini Vision + Rules Fallback
              </li>
            </ul>
          </div>

          {/* Privacy, Emergency & Legal */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
              {lang === 'hi' ? 'गोपनीयता एवं आपात सूचना' : 'Trust & Boundaries'}
            </h3>
            <div className="space-y-2 text-stone-300">
              <p className="flex items-start gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? 'सार्वजनिक ट्रैकर पर सटीक GPS, फ़ोन नंबर और स्टाफ नोट्स कभी नहीं दिखाए जाते।'
                    : 'Public tracker hides exact GPS, phone numbers, uploaded photos, and staff notes.'}
                </span>
              </p>
              <p className="flex items-start gap-1.5">
                <PhoneCall className="h-3.5 w-3.5 text-[#FB923C] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? 'आपात स्थिति (आग, दुर्घटना, करंट) के लिए 112 पर कॉल करें।'
                    : 'Not for life-safety emergencies. Dial 112 for immediate emergency help.'}
                </span>
              </p>
              <p className="flex items-start gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#FBBF24] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? 'सिम्युलेटेड डेमो विभाग — आधिकारिक इंदौर नगर निगम सेवा नहीं।'
                    : 'Simulated demo departments only — not an official Indore Municipal Corporation service.'}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-stone-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-stone-400">
          <p>© 2026 BharatBiz AI · BUILD 2036 Hackathon Prototype (Indore, MP)</p>
          <p>
            DPDP-aligned privacy-by-default prototype · Synthetic &amp; demo records only
          </p>
        </div>
      </div>
    </footer>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <Suspense fallback={<div className="h-16 border-b border-[#E7DFD1] bg-[#FAF8F3]" />}>
        <SiteHeader />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </LanguageProvider>
  );
}
