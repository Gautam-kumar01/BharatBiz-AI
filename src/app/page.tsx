'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Construction,
  FileCheck2,
  Lightbulb,
  Lock,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';
import { StatusBadge } from '@/components/StatusBadge';
import { ISSUE_CATEGORIES, INDORE_LOCALITIES } from '@/lib/constants';
import { IssueCategory, OverviewMetrics, TicketStatus } from '@/lib/types';

interface RecentItem {
  tracking_code: string;
  category: IssueCategory;
  coarse_locality: string;
  status: TicketStatus;
  updated_at: string;
}

export default function HomePage() {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [dbMode, setDbMode] = useState<string>('loading');
  const [quickCode, setQuickCode] = useState('');
  const [selectedLocId, setSelectedLocId] = useState('vijay_nagar');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const loadLive = () => {
      fetch('/api/recent', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.recent)) setRecent(d.recent);
        })
        .catch(() => {});

      fetch('/api/overview', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d && typeof d.total_reports === 'number') setMetrics(d);
        })
        .catch(() => {});

      fetch('/api/health', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.database_mode) setDbMode(d.database_mode);
        })
        .catch(() => {});
    };
    loadLive();
  }, []);

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickCode.trim().toUpperCase();
    if (!clean) return;
    router.push(`/track/${encodeURIComponent(clean)}`);
  };

  const categoryIcons = {
    road_damage: <Construction className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />,
    waste_sanitation: <Trash2 className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />,
    streetlight: <Lightbulb className="h-5 w-5 text-[#D97706]" aria-hidden="true" />,
  };

  const openCount = metrics
    ? metrics.total_reports -
      (metrics.by_status.resolved || 0) -
      (metrics.by_status.unable_to_proceed || 0)
    : 4;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-14">
      {/* Flagship Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#FDE68A] bg-gradient-to-br from-white via-[#FFFDF7] to-[#FEF3C7]/75 p-6 sm:p-10 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F59E0B]/15 blur-3xl"
        />
        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Copy & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FEF3C7] px-3.5 py-1.5 text-xs font-bold text-[#92400E] border border-[#FCD34D]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              <span>{t.landing.eyebrow}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-[#1C1917] leading-[1.12]">
              {t.landing.headline}
            </h1>

            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl">
              {t.landing.subhead}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/report"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:from-[#C2410C] hover:to-[#D97706] transition-all"
              >
                <span>{t.landing.ctaPrimary}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/operator"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D97706] bg-white px-6 py-3.5 text-sm font-bold text-[#92400E] hover:bg-[#FEF3C7]/60 transition-all"
              >
                <Users className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>{t.nav.operator}</span>
              </Link>
            </div>

            {/* Inline Quick Track Bar */}
            <form
              onSubmit={handleQuickTrack}
              className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-[#E7DFD1] bg-white/90 p-2 shadow-2xs max-w-lg"
            >
              <label htmlFor="hero-quick-track" className="sr-only">
                Quick track by code
              </label>
              <div className="relative flex-1">
                <Search
                  className="h-4 w-4 text-[#D97706] absolute left-3 top-3"
                  aria-hidden="true"
                />
                <input
                  id="hero-quick-track"
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'कोड से ट्रैक करें (जैसे BBZ-4821-XK92)'
                      : 'Quick track code (e.g. BBZ-4821-XK92)'
                  }
                  className="w-full rounded-xl bg-[#FAF8F3] pl-9 pr-3 py-2 text-xs font-mono uppercase text-[#1C1917] placeholder:normal-case placeholder:font-sans placeholder:text-[#78716C]"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-bold text-white hover:bg-[#292524] cursor-pointer transition-colors"
              >
                {t.track.searchBtn}
              </button>
            </form>

            {/* Capability Pills */}
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#1C1917]">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5">
                <Lock className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                {lang === 'hi' ? 'लॉगिन आवश्यक नहीं' : 'Anonymous by default'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5">
                <Mic className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                {lang === 'hi'
                  ? 'वॉइस + हिंग्लिश / हिन्दी'
                  : 'Voice + EN / HI / Hinglish'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                {lang === 'hi' ? 'AI ड्राफ्ट + मानव पुष्टि' : 'AI Draft + Human Decision'}
              </span>
            </div>
          </div>

          {/* Right 3D Interactive Brand & Live Neon Data Card */}
          <div className="lg:col-span-5 [perspective:1200px]">
            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
                const y = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
                setTilt({ x: y, y: x });
              }}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
              style={{
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              }}
              className="relative rounded-3xl bg-gradient-to-br from-[#292524] via-[#1C1917] to-[#0C0A09] p-6 text-white shadow-[0_24px_50px_-12px_rgba(234,88,12,0.35),0_12px_24px_-8px_rgba(28,25,23,0.6)] space-y-5 border border-[#F59E0B]/40 transition-transform duration-200 ease-out will-change-transform"
            >
              {/* 3D Top Rim Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#FBBF24] to-transparent"
              />

              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0C0A09] p-1.5 ring-3 ring-[#F59E0B] shadow-[0_8px_20px_rgba(245,158,11,0.35)]">
                  <img
                    src="/bharatbiz-logo.png"
                    alt="BharatBiz AI Logo"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-base font-extrabold text-white tracking-tight">
                    BharatBiz AI
                  </div>
                  <div className="text-xs font-medium text-[#FBBF24]">
                    {lang === 'hi'
                      ? 'इंदौर नागरिक समस्या-से-समाधान'
                      : 'Indore Issue-to-Action Loop'}
                  </div>
                  <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#EA580C]/25 border border-[#F59E0B]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDE68A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] animate-pulse" />
                    {dbMode === 'neon-postgresql'
                      ? 'Live Neon PostgreSQL'
                      : 'Live Prototype Metrics'}
                  </span>
                </div>
              </div>

              {/* 3D Floating Live Counters */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-gradient-to-b from-white/12 to-white/5 border border-white/15 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_14px_rgba(0,0,0,0.4)]">
                  <div className="text-xl font-extrabold text-white">
                    {metrics ? metrics.total_reports : '—'}
                  </div>
                  <div className="text-[10px] font-medium text-stone-300">
                    {lang === 'hi' ? 'कुल केस' : 'Total Cases'}
                  </div>
                </div>
                <div className="rounded-2xl bg-gradient-to-b from-[#F59E0B]/20 to-[#EA580C]/10 border border-[#F59E0B]/35 p-3 shadow-[inset_0_1px_0_rgba(253,230,138,0.25),0_6px_14px_rgba(0,0,0,0.4)]">
                  <div className="text-xl font-extrabold text-[#FBBF24]">
                    {metrics ? openCount : '—'}
                  </div>
                  <div className="text-[10px] font-medium text-amber-100">
                    {lang === 'hi' ? 'सक्रिय' : 'In Review'}
                  </div>
                </div>
                <div className="rounded-2xl bg-gradient-to-b from-emerald-500/20 to-emerald-900/10 border border-emerald-400/30 p-3 shadow-[inset_0_1px_0_rgba(167,243,208,0.2),0_6px_14px_rgba(0,0,0,0.4)]">
                  <div className="text-xl font-extrabold text-[#34D399]">
                    {metrics ? metrics.by_status.resolved || 0 : '—'}
                  </div>
                  <div className="text-[10px] font-medium text-emerald-100">
                    {lang === 'hi' ? 'समाधान' : 'Resolved'}
                  </div>
                </div>
              </div>

              {/* 4-Step Loop */}
              <div className="space-y-2 text-xs">
                {[
                  {
                    label:
                      lang === 'hi'
                        ? '1. नागरिक रिपोर्ट (90 सेकंड)'
                        : '1. Resident Report (Under 90s)',
                    badge: 'EN/HI',
                  },
                  {
                    label:
                      lang === 'hi'
                        ? '2. AI ट्रायज + फोटो सत्यापन'
                        : '2. AI Triage + Photo Check',
                    badge: 'Gemini',
                  },
                  {
                    label:
                      lang === 'hi'
                        ? '3. मानव ऑपरेटर पुष्टि व रूटिंग'
                        : '3. Human Operator Verification',
                    badge: 'Audited',
                  },
                  {
                    label:
                      lang === 'hi'
                        ? '4. सार्वजनिक ट्रैकिंग कोड'
                        : '4. Public Status Timeline',
                    badge: 'BBZ-ID',
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl bg-white/7 px-3 py-2 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  >
                    <span className="flex items-center gap-2 text-stone-100">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#FBBF24] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{row.label}</span>
                    </span>
                    <span className="rounded-md bg-[#EA580C]/35 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FDE68A]">
                      {row.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported P0 Categories */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="categories-heading" className="text-2xl font-bold text-[#1C1917]">
              {t.landing.categoriesTitle}
            </h2>
            <p className="text-sm text-[#57534E]">
              {lang === 'hi'
                ? 'सीधे रिपोर्ट शुरू करने के लिए किसी भी श्रेणी पर क्लिक करें।'
                : 'Select a civic issue category to start a structured report.'}
            </p>
          </div>
          <Link
            href="/report"
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            {lang === 'hi' ? 'AI से श्रेणी चुनवाएं →' : 'Not sure? Let AI classify →'}
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {Object.values(ISSUE_CATEGORIES).map((cat) => (
            <Link
              key={cat.id}
              href={`/report?category=${cat.id}`}
              className="group rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-3 shadow-2xs hover:border-[#EA580C] hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] group-hover:bg-[#FFEDD5] transition-colors">
                  {categoryIcons[cat.id]}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] opacity-80 group-hover:opacity-100">
                  <span>{lang === 'hi' ? 'रिपोर्ट करें' : 'Report'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#1C1917]">
                {lang === 'hi' ? cat.label_hi : cat.label_en}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {lang === 'hi' ? cat.desc_hi : cat.desc_en}
              </p>
              <p className="rounded-lg bg-[#FAF8F3] px-3 py-2 text-xs text-[#1B4332] font-medium border border-[#E7DFD1]">
                {lang === 'hi' ? cat.examples_hi : cat.examples_en}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Verifiable Hand-off Process */}
      <section aria-labelledby="how-heading" className="space-y-4">
        <h2 id="how-heading" className="text-2xl font-bold text-[#1C1917]">
          {t.landing.howTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.howSteps.map((step, idx) => (
            <div
              key={step.title}
              className="rounded-2xl border border-[#E7DFD1] bg-white p-5 space-y-2.5 shadow-2xs hover:border-[#F59E0B] transition-colors"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-xs font-extrabold text-white">
                0{idx + 1}
              </span>
              <h3 className="text-sm font-bold text-[#1C1917]">{step.title}</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Indore Community Pulse */}
      {recent.length > 0 && (
        <section aria-labelledby="pulse-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
              <h2 id="pulse-heading" className="text-2xl font-bold text-[#1C1917]">
                {lang === 'hi'
                  ? 'इंदौर लाइव पब्लिक अपडेट (सैंपल/डेमो)'
                  : 'Recent Indore Public Cases (Demo Feed)'}
              </h2>
            </div>
            <Link
              href="/overview"
              className="text-xs font-bold text-[#EA580C] hover:underline"
            >
              {lang === 'hi' ? 'पूरा क्षेत्रीय सारांश देखें →' : 'View full locality overview →'}
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((item) => (
              <Link
                key={item.tracking_code}
                href={`/track/${item.tracking_code}`}
                className="rounded-2xl border border-[#E7DFD1] bg-white p-4 space-y-2.5 hover:border-[#F59E0B] hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#1C1917]">
                    {item.tracking_code}
                  </span>
                  <StatusBadge status={item.status} lang={lang} />
                </div>
                <div className="text-xs font-bold text-[#92400E]">
                  {lang === 'hi'
                    ? ISSUE_CATEGORIES[item.category].label_hi
                    : ISSUE_CATEGORIES[item.category].label_en}
                </div>
                <div className="text-xs text-[#57534E]">{item.coarse_locality}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Indore Locality Quick-Explorer */}
      <section aria-labelledby="locality-explorer-heading" className="rounded-3xl border border-[#FDE68A] bg-white p-6 sm:p-8 space-y-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="locality-explorer-heading" className="text-xl font-bold text-[#1C1917]">
              {lang === 'hi'
                ? 'इंदौर क्षेत्र एक्सप्लोरर — अपना क्षेत्र चुनें'
                : 'Indore Locality Explorer'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {lang === 'hi'
                ? 'किसी भी क्षेत्र को चुनकर वहां के डेमो केस देखें या सीधे शिकायत दर्ज करें।'
                : 'Select any Indore locality to inspect demo counts or launch a pre-filled report.'}
            </p>
          </div>
          <Link
            href={`/report?locality=${selectedLocId}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-4 py-2 text-xs font-bold text-white hover:from-[#C2410C] hover:to-[#D97706]"
          >
            <span>
              {lang === 'hi' ? 'इस क्षेत्र में रिपोर्ट करें' : 'Report in selected locality'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {INDORE_LOCALITIES.map((loc) => {
            const locStats = metrics?.by_locality.find((l) => l.locality_id === loc.id);
            const active = selectedLocId === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocId(loc.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-[#EA580C] bg-[#FFFBEB] text-[#92400E] shadow-2xs'
                    : 'border-[#E7DFD1] bg-[#FAF8F3] text-[#1C1917] hover:border-[#F59E0B]'
                }`}
              >
                <span>{lang === 'hi' ? loc.name_hi : loc.name_en}</span>
                {locStats && (
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#EA580C] border border-[#FDE68A]">
                    {locStats.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {(() => {
          const chosen = INDORE_LOCALITIES.find((l) => l.id === selectedLocId);
          const stat = metrics?.by_locality.find((l) => l.locality_id === selectedLocId);
          if (!chosen) return null;
          return (
            <div className="rounded-2xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <div className="font-bold text-sm text-[#1C1917]">
                  {lang === 'hi' ? chosen.name_hi : chosen.name_en}{' '}
                  <span className="text-[#57534E] font-normal">({chosen.zone_label})</span>
                </div>
                <div className="text-[#57534E] mt-0.5 font-mono">
                  Coarse center: ~{chosen.coarse_lat}°N, {chosen.coarse_lng}°E (exact pins hidden)
                </div>
              </div>
              <div className="flex gap-4">
                <div className="text-center">
                  <div className="text-base font-extrabold text-[#1C1917]">
                    {stat?.count ?? 0}
                  </div>
                  <div className="text-[10px] text-[#57534E]">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-base font-extrabold text-[#EA580C]">
                    {stat?.open_count ?? 0}
                  </div>
                  <div className="text-[10px] text-[#57534E]">Open</div>
                </div>
                <div className="text-center">
                  <div className="text-base font-extrabold text-[#1B4332]">
                    {stat?.resolved_count ?? 0}
                  </div>
                  <div className="text-[10px] text-[#57534E]">Resolved</div>
                </div>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Privacy & Judge / Operator Hub */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#1B4332]">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-bold">{t.landing.privacyTitle}</h2>
          </div>
          <ul className="space-y-2 text-sm text-[#1C1917]">
            {t.landing.privacyPoints.map((pt) => (
              <li key={pt} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#EA580C] shrink-0" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 text-[#1C1917]">
            <FileCheck2 className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="text-lg font-bold">
              {lang === 'hi' ? 'सैंपल केस व ऑपरेटर डेमो' : 'Explore Seeded Demo & Operator Hub'}
            </h2>
          </div>
          <p className="text-sm text-[#57534E]">
            {lang === 'hi'
              ? 'सार्वजनिक ट्रैकर, क्षेत्रीय डैशबोर्ड या ऑपरेटर कंसोल देखने के लिए नीचे क्लिक करें।'
              : 'Inspect a seeded public status trail, explore coarse Indore analytics, or sign into the Operations Console.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {['BBZ-4821-XK92', 'BBZ-7390-MP44', 'BBZ-9152-LT18'].map((code) => (
              <Link
                key={code}
                href={`/track/${code}`}
                className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 font-mono text-xs font-bold text-[#92400E] hover:border-[#EA580C] hover:bg-[#FEF3C7] transition-colors"
              >
                {code}
              </Link>
            ))}
          </div>
          <div className="pt-1 flex flex-wrap gap-4 text-sm font-bold">
            <Link href="/overview" className="text-[#1B4332] hover:underline">
              {t.nav.overview} →
            </Link>
            <Link href="/operator" className="text-[#EA580C] hover:underline">
              {t.nav.operator} →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
