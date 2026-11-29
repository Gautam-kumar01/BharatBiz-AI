'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';

export default function TrackLookupPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    router.push(`/track/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
      <div className="rounded-3xl border border-[#FDE68A] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">{t.track.title}</h1>
          <p className="mt-1 text-sm text-[#57534E]">{t.track.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="tracking-code-input" className="sr-only">
            Tracking code
          </label>
          <input
            id="tracking-code-input"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t.track.placeholder}
            className="flex-1 rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] px-4 py-3 font-mono text-sm uppercase text-[#1C1917]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-6 py-3 text-sm font-bold text-white hover:from-[#C2410C] hover:to-[#D97706] cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t.track.searchBtn}</span>
          </button>
        </form>

        <div className="border-t border-[#E7DFD1] pt-4 space-y-2">
          <p className="text-xs font-semibold text-[#57534E]">{t.track.sampleCodesTitle}</p>
          <div className="flex flex-wrap gap-2">
            {['BBZ-4821-XK92', 'BBZ-7390-MP44', 'BBZ-9152-LT18', 'BBZ-6204-RW77'].map(
              (sample) => (
                <Link
                  key={sample}
                  href={`/track/${sample}`}
                  className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 font-mono text-xs font-bold text-[#92400E] hover:border-[#EA580C]"
                >
                  {sample}
                </Link>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
