'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, List, Map as MapIcon, ShieldAlert } from 'lucide-react';
import { ISSUE_CATEGORIES, STATUS_META } from '@/lib/constants';
import { IssueCategory, OverviewMetrics, TicketStatus } from '@/lib/types';

export default function OverviewDashboardPage() {
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  useEffect(() => {
    fetch('/api/overview')
      .then((r) => r.json())
      .then((data) => setMetrics(data))
      .catch(() => {});
  }, []);

  if (!metrics) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#57534E]">
        Loading Indore demo overview...
      </div>
    );
  }

  const openCount =
    metrics.total_reports -
    (metrics.by_status.resolved || 0) -
    (metrics.by_status.unable_to_proceed || 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-900 mb-2">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sample Demo Data — Derived from synthetic &amp; test prototype records</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917]">
            Indore Locality Overview (Demo)
          </h1>
          <p className="text-sm text-[#57534E]">
            Aggregate issue patterns using coarse locality boundaries only. No reporter identity or
            exact private coordinates are shown.
          </p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E7DFD1] bg-white p-5">
          <div className="text-xs font-semibold text-[#57534E]">Total Demo Reports</div>
          <div className="mt-1 text-3xl font-bold text-[#1C1917]">{metrics.total_reports}</div>
        </div>
        <div className="rounded-xl border border-[#E7DFD1] bg-white p-5">
          <div className="text-xs font-semibold text-[#57534E]">Active / In Review</div>
          <div className="mt-1 text-3xl font-bold text-[#EA580C]">{openCount}</div>
        </div>
        <div className="rounded-xl border border-[#E7DFD1] bg-white p-5">
          <div className="text-xs font-semibold text-[#57534E]">Resolved (Demo)</div>
          <div className="mt-1 text-3xl font-bold text-[#1B4332]">
            {metrics.by_status.resolved || 0}
          </div>
        </div>
      </div>

      {/* Category & Status breakdown */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#1C1917]">
            <BarChart3 className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="text-base font-bold">By Category (Sample Demo Data)</h2>
          </div>
          <div className="space-y-3">
            {(Object.keys(ISSUE_CATEGORIES) as IssueCategory[]).map((cat) => {
              const count = metrics.by_category[cat] || 0;
              const pct = metrics.total_reports
                ? Math.round((count / metrics.total_reports) * 100)
                : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-[#1C1917]">
                    <span>{ISSUE_CATEGORIES[cat].label_en}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FEF3C7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1C1917]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1C1917]">
            By Status (Sample Demo Data)
          </h2>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {(Object.keys(STATUS_META) as TicketStatus[]).map((st) => (
              <div
                key={st}
                className="flex items-center justify-between rounded-lg border border-[#E7DFD1] bg-[#FAF8F3] px-3 py-2"
              >
                <span className="font-medium text-[#1C1917]">{STATUS_META[st].label_en}</span>
                <span className="font-bold text-[#1C1917]">{metrics.by_status[st] || 0}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Activity Trend */}
      {metrics.recent_trend.length > 0 && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1C1917]">
            4-Day Submission Trend (Sample Demo Data)
          </h2>
          <div className="grid grid-cols-4 gap-3 items-end h-28 pt-2">
            {(() => {
              const max = Math.max(1, ...metrics.recent_trend.map((d) => d.count));
              return metrics.recent_trend.map((d) => (
                <div key={d.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-xs font-bold text-[#EA580C]">{d.count}</span>
                  <div
                    className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-[#EA580C] to-[#F59E0B]"
                    style={{ height: `${Math.max(12, Math.round((d.count / max) * 100))}%` }}
                  />
                  <span className="text-[11px] font-medium text-[#57534E]">{d.label}</span>
                </div>
              ));
            })()}
          </div>
        </section>
      )}

      {/* Locality breakdown with List / Coarse Map Toggle */}
      <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1C1917]">
            Indore Locality Clusters (Coarse Area Only)
          </h2>
          <div className="inline-flex rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-[#1C1917] text-white' : 'text-[#1C1917]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                viewMode === 'map' ? 'bg-[#1C1917] text-white' : 'text-[#1C1917]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coarse Grid</span>
            </button>
          </div>
        </div>

        {viewMode === 'list' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7DFD1] text-[#57534E]">
                  <th className="py-2 pr-4 font-semibold">Locality</th>
                  <th className="py-2 pr-4 font-semibold">Total Reports</th>
                  <th className="py-2 pr-4 font-semibold">Open</th>
                  <th className="py-2 font-semibold">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFD1]">
                {metrics.by_locality.map((loc) => (
                  <tr key={loc.locality_id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#1C1917]">
                      {loc.locality_name}
                    </td>
                    <td className="py-2.5 pr-4">{loc.count}</td>
                    <td className="py-2.5 pr-4 text-[#EA580C] font-semibold">
                      {loc.open_count}
                    </td>
                    <td className="py-2.5 text-[#1B4332] font-semibold">
                      {loc.resolved_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {metrics.by_locality.map((loc) => (
              <div
                key={loc.locality_id}
                className="rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-bold text-[#1C1917]">{loc.locality_name}</div>
                  <div className="text-[11px] font-mono text-[#57534E]">
                    Coarse ~{loc.coarse_lat.toFixed(2)}°N, {loc.coarse_lng.toFixed(2)}°E
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1C1917] text-sm font-bold text-white">
                  {loc.count}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
