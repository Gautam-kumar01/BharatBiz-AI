'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  Globe2,
  Lock,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';

export default function ImpactAndArchitecturePage() {
  const { lang } = useLanguage();
  const [health, setHealth] = useState<{
    database_mode?: string;
    ai_provider_mode?: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/health', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const mpHubs = [
    {
      city: 'Indore (Active Prototype)',
      status: lang === 'hi' ? 'सक्रिय प्रोटोटाइप' : 'Active Prototype',
      focus: 'Clean urban infrastructure, potholes, waste & streetlighting (10 localities)',
      active: true,
    },
    {
      city: 'Ujjain',
      status: lang === 'hi' ? 'चरण 2 पायलट लक्ष्य' : 'Phase 2 Pilot Target',
      focus: 'High-footfall heritage & transit corridor sanitation + lighting',
      active: false,
    },
    {
      city: 'Bhopal',
      status: lang === 'hi' ? 'चरण 2 पायलट लक्ष्य' : 'Phase 2 Pilot Target',
      focus: 'Ward-level road maintenance & bilingual citizen feedback loop',
      active: false,
    },
    {
      city: 'Jabalpur & Gwalior',
      status: lang === 'hi' ? 'चरण 3 क्षेत्रीय विस्तार' : 'Phase 3 Regional Scale',
      focus: 'MSME market-lane cleanliness & verified municipal API integration',
      active: false,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-10">
      {/* Header */}
      <section className="rounded-3xl border border-[#FDE68A] bg-gradient-to-br from-white via-[#FFFDF7] to-[#FEF3C7]/70 p-6 sm:p-10 space-y-4 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3.5 py-1 text-xs font-bold text-[#92400E] border border-[#FCD34D]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
          <span>BUILD 2036 · The Rise of New India (Indore &amp; Madhya Pradesh)</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1C1917] tracking-tight">
          {lang === 'hi'
            ? 'सिस्टम आर्किटेक्चर, प्रभाव और मध्य प्रदेश विस्तार रोडमैप'
            : 'System Architecture, Impact Case & MP Regional Roadmap'}
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] max-w-3xl leading-relaxed">
          {lang === 'hi'
            ? 'BharatBiz AI इंदौर के नागरिकों, स्थानीय दुकानदारों (MSMEs) और नगर टीमों को एक पारदर्शी, मानव-सत्यापित समस्या-से-समाधान चक्र से जोड़ता है।'
            : 'Focused on Civic Governance & Clean Urban Infrastructure for Indore — connecting residents, neighborhood MSMEs, and civic reviewers through a verifiable, privacy-first AI-assisted loop.'}
        </p>

        {/* Live System Badges */}
        <div className="flex flex-wrap gap-2 pt-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5 text-[#1C1917]">
            <Database className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
            DB: {health?.database_mode || 'checking...'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5 text-[#1C1917]">
            <Cpu className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            AI: {health?.ai_provider_mode || 'checking...'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E7DFD1] px-3 py-1.5 text-[#1C1917]">
            <Lock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
            Public Projection: Zero PII / Zero Exact GPS
          </span>
        </div>
      </section>

      {/* Architecture Flow */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#1C1917]">
          {lang === 'hi' ? 'सत्यापित तकनीकी आर्किटेक्चर' : 'Verifiable End-to-End Architecture'}
        </h2>
        <div className="grid gap-4 md:grid-cols-4">
          {[
            {
              step: '01 · Resident Layer',
              title: 'Multilingual + Voice + Photo',
              desc: 'EN/HI/Hinglish input, Web Speech voice-to-text, gibberish guard, and Gemini Vision photo-category verification.',
            },
            {
              step: '02 · API & Security',
              title: 'Rate-Limited & Validated',
              desc: 'Magic-byte file checks, sliding-window rate limits, HMAC-signed HttpOnly operator cookies, and FSM transition enforcement.',
            },
            {
              step: '03 · AI + Fallback',
              title: 'Gemini Flash + Rules Engine',
              desc: 'Structured JSON triage + duplicate scoring with deterministic rules fallback so the loop never breaks offline.',
            },
            {
              step: '04 · Data & Tracking',
              title: 'Neon PostgreSQL + Public View',
              desc: 'Full records in Neon DB; public tracker uses allowlisted PublicTrackingProjection stripping staff notes & exact GPS.',
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl border border-[#E7DFD1] bg-white p-5 space-y-2 shadow-2xs"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                {card.step}
              </div>
              <h3 className="text-sm font-bold text-[#1C1917]">{card.title}</h3>
              <p className="text-xs text-[#57534E] leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Civic + MSME Matters in Indore */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#92400E]">
            <Store className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="text-lg font-bold">
              {lang === 'hi'
                ? 'स्थानीय व्यापार (MSME) और स्वच्छ शहर का जुड़ाव'
                : 'Connecting Clean Streets to Local MSME Growth'}
            </h2>
          </div>
          <p className="text-sm text-[#1C1917] leading-relaxed">
            Shopkeepers, coaching hubs, and market associations in Vijay Nagar, Rajwada, and
            Bhawarkuan lose footfall when access roads are damaged, waste bins overflow, or
            lanes stay dark. BharatBiz AI lets any resident or shopkeeper report an issue in
            under 90 seconds without creating an account.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#1B4332]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-bold">
              {lang === 'hi' ? 'प्रोटोटाइप लक्ष्य और ईमानदार सीमाएं' : 'Prototype Targets & Honest Boundaries'}
            </h2>
          </div>
          <ul className="space-y-1.5 text-xs text-[#57534E]">
            <li>• Report submission target: ≤ 90 seconds (validated end-to-end).</li>
            <li>• Operator triage &amp; routing target: ≤ 60 seconds with audit trail.</li>
            <li>• Automated CI/CD pipeline (`tsc`, `eslint`, `next build`, live API smoke test).</li>
            <li>• Simulated municipal departments only — ready for authorized IMC/city pilot integration.</li>
          </ul>
        </div>
      </section>

      {/* MP Regional Roadmap */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[#1C1917]">
            {lang === 'hi'
              ? 'इंदौर से मध्य प्रदेश के अन्य शहरों तक विस्तार'
              : 'Scaling from Indore Across Madhya Pradesh'}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {mpHubs.map((hub) => (
            <div
              key={hub.city}
              className={`rounded-2xl border p-5 space-y-2 ${
                hub.active
                  ? 'border-[#EA580C] bg-[#FFFBEB]'
                  : 'border-[#E7DFD1] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Building2
                  className={`h-4 w-4 ${hub.active ? 'text-[#EA580C]' : 'text-[#57534E]'}`}
                  aria-hidden="true"
                />
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    hub.active
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-stone-100 text-[#57534E]'
                  }`}
                >
                  {hub.status}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#1C1917]">{hub.city}</h3>
              <p className="text-xs text-[#57534E]">{hub.focus}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/report"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-5 py-3 text-sm font-bold text-white"
        >
          <span>Try the 90s Report Flow</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/operator"
          className="inline-flex items-center gap-2 rounded-xl border border-[#D97706] bg-white px-5 py-3 text-sm font-bold text-[#92400E]"
        >
          <span>Open Operator Console</span>
        </Link>
      </div>
    </div>
  );
}
