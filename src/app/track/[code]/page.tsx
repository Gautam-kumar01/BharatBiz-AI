'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  Printer,
  Share2,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';
import { StatusBadge } from '@/components/StatusBadge';
import { ISSUE_CATEGORIES, STATUS_META } from '@/lib/constants';
import { PublicTrackingProjection, TicketStatus } from '@/lib/types';

const PIPELINE_STAGES: TicketStatus[] = [
  'received',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
];

function TrackCaseDetailInner() {
  const { lang, t } = useLanguage();
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code || '').toUpperCase();

  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<PublicTrackingProjection | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<'yes' | 'no' | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const handleShareCase = async () => {
    const shareUrl = `${window.location.origin}/track/${record?.tracking_code || code}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `BharatBiz AI Case ${record?.tracking_code || code}`,
          text: `Track Indore civic report ${record?.tracking_code || code}`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(`/api/track/${encodeURIComponent(code)}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          if (active) setNotFound(true);
          return;
        }
        const data = await res.json();
        if (active) setRecord(data.case);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (code) load();
    return () => {
      active = false;
    };
  }, [code]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#57534E]">
        Loading public tracking record...
      </div>
    );
  }

  if (notFound || !record) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-4">
        <div className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4">
          <h1 className="text-xl font-bold text-[#1C1917]">{t.track.title}</h1>
          <p className="text-sm text-[#57534E]">{t.track.notFound}</p>
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to tracking lookup</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentOrder = STATUS_META[record.status].stepOrder;
  const isBranchState =
    record.status === 'needs_more_information' ||
    record.status === 'unable_to_proceed';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/track"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.nav.track}</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareCase}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>
              {shareCopied
                ? lang === 'hi'
                  ? 'लिंक कॉपी हुआ!'
                  : 'Link Copied!'
                : lang === 'hi'
                ? 'लिंक शेयर करें'
                : 'Share Link'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>{lang === 'hi' ? 'रसीद प्रिंट करें' : 'Print Receipt'}</span>
          </button>
          <StatusBadge status={record.status} lang={lang} />
        </div>
      </div>

      {/* Privacy boundary notice */}
      <div className="rounded-xl border border-[#1B4332]/25 bg-[#EDF5F0] px-4 py-3 text-xs text-[#1B4332] flex items-start gap-2">
        <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.track.publicBoundaryNote}</span>
      </div>

      {/* Case summary */}
      <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFD1] pb-3">
          <div>
            <div className="text-xs text-[#57534E]">{t.confirm.codeLabel}</div>
            <h1 className="font-mono text-2xl font-bold text-[#1C1917]">
              {record.tracking_code}
            </h1>
          </div>
          {record.is_demo_record && (
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
              Sample Demo Record
            </span>
          )}
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-semibold text-[#57534E]">{t.track.category}</dt>
            <dd className="font-semibold text-[#1C1917]">
              {lang === 'hi'
                ? ISSUE_CATEGORIES[record.category].label_hi
                : ISSUE_CATEGORIES[record.category].label_en}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#57534E]">{t.track.coarseLocation}</dt>
            <dd className="font-semibold text-[#1C1917]">
              {record.coarse_locality}
              {record.landmark ? ` (${record.landmark})` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#57534E]">{t.track.department}</dt>
            <dd className="font-semibold text-[#1C1917]">
              {record.assigned_department_label || 'Pending operator assignment'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#57534E]">{t.track.priority}</dt>
            <dd className="font-semibold text-[#1C1917]">{record.priority_label}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 space-y-1">
          <div className="text-xs font-semibold text-[#57534E]">{t.track.submittedDesc}</div>
          <p className="text-sm text-[#1C1917]">{record.description}</p>
        </div>

        {record.resolution_note && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.track.resolutionNote}</span>
              </div>
              <p className="text-sm text-emerald-950">{record.resolution_note}</p>
            </div>

            {record.status === 'resolved' && (
              <div className="border-t border-emerald-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-900">
                  {lang === 'hi'
                    ? 'क्या इस समस्या का समाधान संतोषजनक रहा?'
                    : 'Was this resolution clear & accurate?'}
                </span>
                {feedbackSent ? (
                  <span className="font-bold text-[#1B4332]">
                    {feedbackSent === 'yes'
                      ? 'Thank you for confirming (demo feedback recorded).'
                      : 'Flagged for operator follow-up review (demo).'}
                  </span>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFeedbackSent('yes')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] px-3 py-1 font-semibold text-white cursor-pointer"
                    >
                      <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                      <span>Yes, resolved</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedbackSent('no')}
                      className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-1 font-semibold text-amber-950 cursor-pointer"
                    >
                      Needs re-check
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Full 5-Stage Progress Roadmap (Completed Ticks + Active + Pending) */}
      <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1C1917]">
              {lang === 'hi' ? 'प्रगति चरण (लाइव रोडमैप)' : 'Case Progress Roadmap'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {lang === 'hi'
                ? 'जैसे-जैसे ऑपरेटर आपका केस आगे बढ़ाएगा, प्रत्येक चरण पर हरा टिक (✓) लगता जाएगा।'
                : 'Each stage ticks off automatically as the human operator verifies and progresses your case.'}
            </p>
          </div>
          <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E] border border-[#FCD34D]">
            {lang === 'hi'
              ? `चरण ${currentOrder} / 5`
              : `Step ${currentOrder} of 5`}
          </span>
        </div>

        {isBranchState && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-center gap-2">
            {record.status === 'unable_to_proceed' ? (
              <XCircle className="h-4 w-4 text-rose-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-[#EA580C] shrink-0" aria-hidden="true" />
            )}
            <span>
              <strong className="mr-1">
                {lang === 'hi'
                  ? STATUS_META[record.status].label_hi
                  : STATUS_META[record.status].label_en}:
              </strong>
              {record.status_timeline[record.status_timeline.length - 1]?.resident_message}
            </span>
          </div>
        )}

        <ol className="space-y-3">
          {PIPELINE_STAGES.map((stage, idx) => {
            const meta = STATUS_META[stage];
            const matchingEvents = record.status_timeline.filter(
              (e) => e.next_state === stage
            );
            const latestEvent = matchingEvents[matchingEvents.length - 1];
            const isCompleted =
              record.status === 'resolved'
                ? true
                : !isBranchState && meta.stepOrder < currentOrder;
            const isCurrent = !isBranchState && record.status === stage && stage !== 'resolved';
            const isPending = !isCompleted && !isCurrent;

            return (
              <li
                key={stage}
                className={`rounded-xl border p-4 transition-all ${
                  isCompleted
                    ? 'border-emerald-300 bg-emerald-50/60'
                    : isCurrent
                    ? 'border-[#EA580C] bg-[#FFFBEB] shadow-xs'
                    : 'border-[#E7DFD1] bg-[#FAF8F3]/70 opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Tick / Active / Pending Icon */}
                  <div className="mt-0.5 shrink-0">
                    {isCompleted ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B4332] text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : isCurrent ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-white ring-4 ring-[#FDE68A]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#D6CEBF] bg-white text-[#78716C]">
                        <Circle className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1C1917]">
                        {idx + 1}. {lang === 'hi' ? meta.label_hi : meta.label_en}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isCompleted
                            ? 'bg-emerald-100 text-[#1B4332]'
                            : isCurrent
                            ? 'bg-[#FFEDD5] text-[#C2410C]'
                            : 'bg-stone-200/80 text-[#57534E]'
                        }`}
                      >
                        {isCompleted
                          ? lang === 'hi'
                            ? 'पूर्ण ✓'
                            : 'Completed ✓'
                          : isCurrent
                          ? lang === 'hi'
                            ? 'वर्तमान चरण'
                            : 'In Progress'
                          : lang === 'hi'
                          ? 'लंबित (Pending)'
                          : 'Pending'}
                      </span>
                    </div>

                    {latestEvent ? (
                      <div className="mt-1 space-y-0.5">
                        <p className="text-xs text-[#1C1917]">{latestEvent.resident_message}</p>
                        <time className="block text-[11px] text-[#57534E]">
                          {new Date(latestEvent.timestamp).toLocaleString('en-IN')}
                        </time>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-[#78716C]">
                        {isPending
                          ? lang === 'hi'
                            ? 'अगले ऑपरेटर अपडेट की प्रतीक्षा है।'
                            : 'Waiting for operator action at this stage.'
                          : ''}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Detailed Audit Log */}
      <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-[#1C1917]">{t.track.timelineTitle}</h2>
        <ol className="space-y-4">
          {record.status_timeline.map((evt) => (
            <li
              key={evt.id}
              className="relative pl-6 border-l-2 border-[#FDE68A] pb-1 last:pb-0"
            >
              <span className="absolute -left-[9px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#EA580C] text-white">
                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1C1917]">
                  {lang === 'hi'
                    ? STATUS_META[evt.next_state].label_hi
                    : STATUS_META[evt.next_state].label_en}
                </span>
                <time className="text-[11px] text-[#57534E]">
                  {new Date(evt.timestamp).toLocaleString('en-IN')}
                </time>
              </div>
              <p className="mt-1 text-sm text-[#57534E]">{evt.resident_message}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function TrackCaseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#57534E]">
          Loading public tracking record...
        </div>
      }
    >
      <TrackCaseDetailInner />
    </Suspense>
  );
}
