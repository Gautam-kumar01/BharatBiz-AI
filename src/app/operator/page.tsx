'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import {
  ALLOWED_TRANSITIONS,
  DEMO_DEPARTMENTS,
  INDORE_LOCALITIES,
  ISSUE_CATEGORIES,
  PRIORITY_LABELS,
  STAFF_ROLE_LABELS,
  STATUS_META,
} from '@/lib/constants';
import {
  AuditEvent,
  DemoDepartmentId,
  IssueCategory,
  PriorityLevel,
  ReportRecord,
  StaffRole,
  TicketStatus,
} from '@/lib/types';

interface OperatorInfo {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  assigned_locality_id: string;
}

interface ProvisionedOperator {
  id: string;
  username: string;
  name: string;
  role: 'municipal_head' | 'field_operator' | 'inspector';
  assigned_locality_id: string;
  active: boolean;
  created_by: string;
  created_at: string;
}

interface AdminOverviewData {
  total_problems: number;
  total_operators: number;
  active_operators: number;
  revoked_operators: number;
  area_coverage: Array<{
    locality_id: string;
    locality_name: string;
    zone_label: string;
    total_problems: number;
    open_problems: number;
    resolved_problems: number;
    assigned_operators: Array<{ id: string; name: string; username: string; role: string }>;
  }>;
  audit_events: AuditEvent[];
}

export default function OperatorConsolePage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [operator, setOperator] = useState<OperatorInfo | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [queueTab, setQueueTab] = useState<string>('needs_review');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingReports, setLoadingReports] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Action form state for selected ticket
  const [editCategory, setEditCategory] = useState<IssueCategory>('waste_sanitation');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('standard');
  const [editDept, setEditDept] = useState<DemoDepartmentId | ''>('');
  const [nextStatus, setNextStatus] = useState<TicketStatus | ''>('');
  const [residentMsg, setResidentMsg] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Admin Access Management & Audit state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAuditPanel, setShowAuditPanel] = useState(false);
  const [operatorsList, setOperatorsList] = useState<ProvisionedOperator[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewData | null>(null);
  const [newOpName, setNewOpName] = useState('');
  const [newOpUsername, setNewOpUsername] = useState('');
  const [newOpPassword, setNewOpPassword] = useState('');
  const [newOpRole, setNewOpRole] = useState<'municipal_head' | 'field_operator' | 'inspector'>(
    'municipal_head'
  );
  const [newOpLocality, setNewOpLocality] = useState('vijay_nagar');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [emailPreview, setEmailPreview] = useState<{
    sent: boolean;
    mode: string;
    to: string;
    subject: string;
    body: string;
    portal_url?: string;
    error_hint?: string;
  } | null>(null);
  const [adminSaving, setAdminSaving] = useState(false);

  // Forgot / Reset Password OTP state
  const [resetMode, setResetMode] = useState<'none' | 'request' | 'confirm'>('none');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  const fetchSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/operator/session');
      const data = await res.json();
      setOperator(data.authenticated ? data.operator : null);
    } catch {
      setOperator(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const selectReport = useCallback((rep: ReportRecord) => {
    setSelectedId(rep.id);
    setEditCategory(rep.category);
    setEditPriority(rep.priority);
    setEditDept(rep.assigned_department || '');
    setNextStatus('');
    setResidentMsg('');
    setInternalNote('');
    setResolutionNote(rep.resolution_note || '');
    setActionFeedback(null);
  }, []);

  const fetchReports = useCallback(async () => {
    if (!operator) return;
    setLoadingReports(true);
    try {
      const params = new URLSearchParams();
      if (queueTab) params.set('status', queueTab);
      if (categoryFilter) params.set('category', categoryFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const res = await fetch(`/api/operator/reports?${params.toString()}`);
      if (res.status === 401) {
        setOperator(null);
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data.reports) ? (data.reports as ReportRecord[]) : [];
      setReports(list);
      if (list.length > 0 && !list.some((r) => r.id === selectedId)) {
        selectReport(list[0]);
      }
    } finally {
      setLoadingReports(false);
    }
  }, [operator, queueTab, categoryFilter, searchQuery, selectedId, selectReport]);

  useEffect(() => {
    let active = true;
    fetch('/api/operator/session')
      .then((res) => res.json())
      .then((data) => {
        if (active) setOperator(data.authenticated ? data.operator : null);
      })
      .catch(() => {
        if (active) setOperator(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!operator) return;
    let active = true;
    const params = new URLSearchParams();
    if (queueTab) params.set('status', queueTab);
    if (categoryFilter) params.set('category', categoryFilter);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    fetch(`/api/operator/reports?${params.toString()}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setOperator(null);
          return;
        }
        const data = await res.json();
        if (!active) return;
        const list = Array.isArray(data.reports) ? (data.reports as ReportRecord[]) : [];
        setReports(list);
        if (list.length > 0 && !list.some((r) => r.id === selectedId)) {
          selectReport(list[0]);
        }
      })
      .finally(() => {
        if (active) setLoadingReports(false);
      });
    return () => {
      active = false;
    };
  }, [operator, queueTab, categoryFilter, searchQuery, selectedId, selectReport]);

  const fetchProvisionedOperators = useCallback(async () => {
    if (operator?.role !== 'admin') return;
    try {
      const [opsRes, ovRes] = await Promise.all([
        fetch('/api/admin/operators'),
        fetch('/api/admin/overview'),
      ]);
      if (opsRes.ok) {
        const data = await opsRes.json();
        setOperatorsList(Array.isArray(data.operators) ? data.operators : []);
      }
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        setAdminOverview(ovData);
      }
    } catch {
      // ignore
    }
  }, [operator?.role]);

  useEffect(() => {
    if (operator?.role !== 'admin') return;
    let active = true;
    Promise.all([fetch('/api/admin/operators'), fetch('/api/admin/overview')])
      .then(async ([opsRes, ovRes]) => {
        if (!active) return;
        if (opsRes.ok) {
          const data = await opsRes.json();
          if (active) setOperatorsList(Array.isArray(data.operators) ? data.operators : []);
        }
        if (ovRes.ok) {
          const ovData = await ovRes.json();
          if (active) setAdminOverview(ovData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [operator?.role]);

  const handleGrantOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setEmailPreview(null);
    setAdminSaving(true);
    try {
      const res = await fetch('/api/admin/operators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newOpName,
          username: newOpUsername,
          password: newOpPassword,
          role: newOpRole,
          assigned_locality_id: newOpLocality,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminMsg(data.error || 'Could not grant operator access.');
        return;
      }
      setNewOpName('');
      setNewOpUsername('');
      setNewOpPassword('');
      setAdminMsg(
        `Access granted to ${data.operator.name} (${STAFF_ROLE_LABELS[newOpRole].label}).`
      );
      if (data.email_notification) {
        setEmailPreview(data.email_notification);
      }
      await fetchProvisionedOperators();
    } catch {
      setAdminMsg('Network error while granting access.');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleToggleOperator = async (id: string, nextActive: boolean) => {
    setAdminMsg(null);
    try {
      const res = await fetch('/api/admin/operators', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, active: nextActive }),
      });
      if (res.ok) {
        await fetchProvisionedOperators();
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteOperator = async (id: string, name: string) => {
    setAdminMsg(null);
    try {
      const res = await fetch(`/api/admin/operators?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setAdminMsg(`Deleted operator "${name}" permanently.`);
        await fetchProvisionedOperators();
      }
    } catch {
      // ignore
    }
  };

  const selected = reports.find((r) => r.id === selectedId) || null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    setResetBusy(true);
    try {
      const res = await fetch('/api/operator/reset-password/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetMsg(data.error || 'Could not send OTP.');
        return;
      }
      setResetMsg(
        data.demo_otp_preview
          ? `${data.message} Demo OTP: ${data.demo_otp_preview}`
          : data.message
      );
      setResetMode('confirm');
    } catch {
      setResetMsg('Network error requesting OTP.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    setResetBusy(true);
    try {
      const res = await fetch('/api/operator/reset-password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: resetEmail,
          otp: resetOtp,
          new_password: resetNewPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetMsg(data.error || 'Invalid OTP.');
        return;
      }
      setResetMsg(data.message);
      setResetMode('none');
      setResetOtp('');
      setResetNewPass('');
      setUsername(resetEmail);
    } catch {
      setResetMsg('Network error resetting password.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch('/api/operator/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Sign-in failed.');
        return;
      }
      setOperator(data.operator);
    } catch {
      setLoginError('Network error during sign-in.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleExportAuditCsv = () => {
    if (!adminOverview || adminOverview.audit_events.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ['id', 'action', 'actor_id', 'actor_role', 'target_id', 'outcome', 'timestamp'].join(',');
    const rows = adminOverview.audit_events.map((ev) =>
      [
        esc(ev.id),
        esc(ev.action),
        esc(ev.actor_id),
        esc(ev.actor_role),
        esc(ev.target_id || ''),
        esc(ev.outcome),
        esc(ev.timestamp),
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bharatbiz-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await fetch('/api/operator/session', { method: 'DELETE' });
    setOperator(null);
    setReports([]);
    setSelectedId(null);
  };

  const handleExportCsv = () => {
    if (reports.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = [
      'tracking_code',
      'category',
      'locality',
      'status',
      'priority',
      'assigned_department',
      'created_at',
    ].join(',');
    const rows = reports.map((r) =>
      [
        esc(r.tracking_code),
        esc(r.category),
        esc(r.location.locality_name),
        esc(r.status),
        esc(r.priority),
        esc(r.assigned_department || 'unassigned'),
        esc(r.created_at),
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bharatbiz-demo-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveChanges = async (
    dupOverride?: { candidateId: string; decision: 'linked' | 'dismissed' }
  ) => {
    if (!selected) return;
    setSaving(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/operator/reports/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: editCategory,
          priority: editPriority,
          assigned_department: editDept || undefined,
          next_status: nextStatus || undefined,
          resident_message: residentMsg.trim() || undefined,
          internal_note: internalNote.trim() || undefined,
          resolution_note: resolutionNote.trim() || undefined,
          duplicate_candidate_id: dupOverride?.candidateId,
          duplicate_decision: dupOverride?.decision,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionFeedback(data.error || 'Failed to update ticket.');
        return;
      }
      setResidentMsg('');
      setInternalNote('');
      setNextStatus('');
      setActionFeedback('Saved and logged to audit trail.');
      await fetchReports();
    } catch {
      setActionFeedback('Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#57534E]">
        Checking operator session...
      </div>
    );
  }

  if (!operator) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-[#E7DFD1] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-2.5 text-[#1C1917]">
            <ShieldCheck className="h-6 w-6 text-[#EA580C]" aria-hidden="true" />
            <h1 className="text-xl font-bold">Admin &amp; Operator Console</h1>
          </div>
          <p className="text-xs text-[#57534E]">
            Restricted access. Only the Admin or Area Municipal Heads granted access by the
            Admin on the server can sign in.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="op-user" className="block text-xs font-bold text-[#1C1917] mb-1">
                Admin Email or Operator ID
              </label>
              <input
                id="op-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter authorized email or username"
                className="w-full rounded-xl border border-[#D6CEBF] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="op-pass" className="block text-xs font-bold text-[#1C1917] mb-1">
                Password
              </label>
              <input
                id="op-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D6CEBF] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] py-3 text-sm font-bold text-white hover:from-[#C2410C] hover:to-[#D97706] cursor-pointer"
            >
              {loggingIn ? 'Verifying...' : 'Sign in to Console'}
            </button>
          </form>

          <div className="border-t border-[#E7DFD1] pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setResetMode(resetMode === 'none' ? 'request' : 'none');
                  setResetMsg(null);
                }}
                className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                {resetMode === 'none'
                  ? 'Forgot / Reset Password via Email OTP?'
                  : 'Back to Sign In'}
              </button>
            </div>

            {resetMode === 'request' && (
              <form onSubmit={handleRequestOtp} className="space-y-2.5 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] p-3.5">
                <div className="text-xs font-bold text-[#92400E]">Step 1: Enter your Officer Email</div>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="officer@gmail.com"
                  className="w-full rounded-lg border border-[#D6CEBF] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full rounded-lg bg-[#EA580C] py-2 text-xs font-bold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  {resetBusy ? 'Sending OTP...' : 'Send 6-Digit OTP to Email'}
                </button>
              </form>
            )}

            {resetMode === 'confirm' && (
              <form onSubmit={handleConfirmOtp} className="space-y-2.5 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] p-3.5">
                <div className="text-xs font-bold text-[#92400E]">Step 2: Enter OTP &amp; New Password</div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  className="w-full rounded-lg border border-[#D6CEBF] bg-white px-3 py-2 text-xs font-mono"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full rounded-lg border border-[#D6CEBF] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full rounded-lg bg-[#1B4332] py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {resetBusy ? 'Verifying...' : 'Verify OTP & Reset Password'}
                </button>
              </form>
            )}

            {resetMsg && (
              <p aria-live="polite" className="text-xs font-semibold text-[#1B4332]">
                {resetMsg}
              </p>
            )}

            <div className="text-[11px] text-[#57534E] flex items-start gap-1.5">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#EA580C] mt-0.5" aria-hidden="true" />
              <span>
                Public users cannot self-register. Contact the system Admin to grant area-level
                municipal operator credentials.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allowedNextStates = selected ? ALLOWED_TRANSITIONS[selected.status] || [] : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFD1] bg-white px-5 py-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-[#1C1917]">
              {operator.role === 'admin' ? 'Admin Operations Console' : 'Area Operator Console'}
            </h1>
            <span className="rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#92400E]">
              {operator.role === 'admin'
                ? 'ADMIN · ALL AREAS'
                : `AREA: ${
                    operator.assigned_locality_id === 'all'
                      ? 'ALL INDORE'
                      : INDORE_LOCALITIES.find((l) => l.id === operator.assigned_locality_id)
                          ?.name_en || operator.assigned_locality_id
                  }`}
            </span>
          </div>
          <p className="text-xs text-[#57534E]">
            Signed in as <span className="font-semibold text-[#1C1917]">{operator.name}</span> (
            {operator.username})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {operator.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => setShowAdminPanel((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  showAdminPanel
                    ? 'border-[#EA580C] bg-[#EA580C] text-white'
                    : 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showAdminPanel ? 'Hide Access Manager' : 'Manage Area Operators'} (
                  {operatorsList.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowAuditPanel((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  showAuditPanel
                    ? 'border-[#1C1917] bg-[#1C1917] text-white'
                    : 'border-[#D6CEBF] bg-white text-[#1C1917] hover:bg-[#FAF8F3]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                <span>{showAuditPanel ? 'Hide Admin Audit' : 'Admin Audit & Coverage'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={reports.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B4332] bg-[#EDF5F0] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#DCECE2] disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV (P1)</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#EDE7DA] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Admin-Only Operator & Municipal Head Provisioning Panel */}
      {operator.role === 'admin' && showAdminPanel && (
        <section className="rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#92400E]">
            <UserPlus className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-[#1C1917]">
                Admin Access Control — Grant Area Municipal Head / Operator Access
              </h2>
              <p className="text-xs text-[#57534E]">
                Provisioned accounts are stored server-side with salted scrypt password hashes
                and scoped to their assigned Indore locality.
              </p>
            </div>
          </div>

          <form onSubmit={handleGrantOperator} className="grid gap-3 sm:grid-cols-6 items-end">
            <div>
              <label className="block text-[11px] font-bold text-[#1C1917] mb-1">
                Officer Name
              </label>
              <input
                type="text"
                required
                value={newOpName}
                onChange={(e) => setNewOpName(e.target.value)}
                placeholder="e.g., Rajesh Sharma"
                className="w-full rounded-lg border border-[#D6CEBF] bg-white px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1C1917] mb-1">
                Officer Email
              </label>
              <input
                type="email"
                required
                value={newOpUsername}
                onChange={(e) => setNewOpUsername(e.target.value)}
                placeholder="officer@gmail.com"
                className="w-full rounded-lg border border-[#D6CEBF] bg-white px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1C1917] mb-1">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newOpPassword}
                onChange={(e) => setNewOpPassword(e.target.value)}
                placeholder="Set password"
                className="w-full rounded-lg border border-[#D6CEBF] bg-white px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1C1917] mb-1">
                Assigned Role (Scoped)
              </label>
              <select
                value={newOpRole}
                onChange={(e) =>
                  setNewOpRole(
                    e.target.value as 'municipal_head' | 'field_operator' | 'inspector'
                  )
                }
                className="w-full rounded-lg border border-[#D6CEBF] bg-white px-2.5 py-2 text-xs"
              >
                <option value="municipal_head">Municipal Head</option>
                <option value="field_operator">Field Operator</option>
                <option value="inspector">Area Inspector (Notes Only)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1C1917] mb-1">
                Assigned Indore Area
              </label>
              <select
                value={newOpLocality}
                onChange={(e) => setNewOpLocality(e.target.value)}
                className="w-full rounded-lg border border-[#D6CEBF] bg-white px-2.5 py-2 text-xs"
              >
                <option value="all">All Indore Areas</option>
                {INDORE_LOCALITIES.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name_en}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={adminSaving}
              className="rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] cursor-pointer"
            >
              {adminSaving ? 'Granting...' : 'Grant & Email'}
            </button>
          </form>

          <p className="text-[11px] text-[#92400E] bg-white/80 rounded-lg px-3 py-2 border border-[#FDE68A]">
            <strong>Role Permission Preview:</strong> {STAFF_ROLE_LABELS[newOpRole].permissionsSummary}
          </p>

          {adminMsg && (
            <p aria-live="polite" className="text-xs font-semibold text-[#1B4332]">
              {adminMsg}
            </p>
          )}

          {emailPreview && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1B4332]">
                  {emailPreview.sent
                    ? `Assignment Email Sent to ${emailPreview.to}`
                    : `Simulated Email Notification Preview (to ${emailPreview.to})`}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] border border-emerald-200">
                  {emailPreview.mode}
                </span>
              </div>
              <div className="font-semibold text-[#1C1917]">Subject: {emailPreview.subject}</div>
              {emailPreview.error_hint && (
                <p className="rounded bg-amber-50 border border-amber-300 px-2.5 py-1.5 text-[11px] text-amber-950">
                  <strong>SMTP Note:</strong> {emailPreview.error_hint}
                </p>
              )}
              <pre className="whitespace-pre-wrap rounded-lg bg-white p-2.5 font-mono text-[11px] text-[#1C1917] border border-emerald-200">
                {emailPreview.body}
              </pre>
            </div>
          )}

          {operatorsList.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#E7DFD1] bg-white">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7DFD1] bg-[#FAF8F3] text-[#57534E]">
                    <th className="px-3 py-2 font-semibold">Officer</th>
                    <th className="px-3 py-2 font-semibold">Email / Username</th>
                    <th className="px-3 py-2 font-semibold">Role</th>
                    <th className="px-3 py-2 font-semibold">Assigned Area</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DFD1]">
                  {operatorsList.map((op) => (
                    <tr key={op.id}>
                      <td className="px-3 py-2 font-semibold text-[#1C1917]">{op.name}</td>
                      <td className="px-3 py-2 font-mono">{op.username}</td>
                      <td className="px-3 py-2 font-semibold text-[#92400E]">
                        {STAFF_ROLE_LABELS[op.role]?.label || op.role}
                      </td>
                      <td className="px-3 py-2">
                        {op.assigned_locality_id === 'all'
                          ? 'All Indore Areas'
                          : INDORE_LOCALITIES.find((l) => l.id === op.assigned_locality_id)
                              ?.name_en || op.assigned_locality_id}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            op.active
                              ? 'bg-emerald-100 text-[#1B4332]'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {op.active ? 'Active' : 'Revoked'}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleOperator(op.id, !op.active)}
                            className="rounded border border-[#D6CEBF] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#FAF8F3] cursor-pointer"
                          >
                            {op.active ? 'Revoke' : 'Re-enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOperator(op.id, op.name)}
                            className="rounded border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Admin-Only System Audit & Indore Area Coverage Panel */}
      {operator.role === 'admin' && showAuditPanel && adminOverview && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-5 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFD1] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#1C1917]">
                Admin System Audit &amp; Indore Area Coverage
              </h2>
              <p className="text-xs text-[#57534E]">
                Full visibility across all submitted problems, assigned area operators, and
                security audit events.
              </p>
            </div>
            <div className="flex gap-3 text-xs">
              <span className="rounded-lg bg-[#FFFBEB] border border-[#FCD34D] px-3 py-1.5 font-bold text-[#92400E]">
                Total Problems: {adminOverview.total_problems}
              </span>
              <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 font-bold text-[#1B4332]">
                Active Operators: {adminOverview.active_operators}
              </span>
              <span className="rounded-lg bg-stone-100 border border-stone-200 px-3 py-1.5 font-bold text-[#57534E]">
                Audit Events: {adminOverview.audit_events.length}
              </span>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1B4332] bg-[#EDF5F0] px-2.5 py-1.5 font-semibold text-[#1B4332] hover:bg-[#DCECE2] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Audit CSV</span>
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Area Coverage */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#EA580C]">
                Indore Area Coverage &amp; Problem Counts
              </h3>
              <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E7DFD1]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#FAF8F3] border-b border-[#E7DFD1] text-[#57534E]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Indore Area</th>
                      <th className="px-3 py-2 font-semibold">Issues</th>
                      <th className="px-3 py-2 font-semibold">Assigned Staff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DFD1]">
                    {adminOverview.area_coverage.map((area) => (
                      <tr key={area.locality_id}>
                        <td className="px-3 py-2 font-semibold text-[#1C1917]">
                          {area.locality_name}
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-bold">{area.total_problems}</span>{' '}
                          <span className="text-[#57534E]">
                            ({area.open_problems} open)
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {area.assigned_operators.length === 0 ? (
                            <span className="text-[#78716C]">Unassigned</span>
                          ) : (
                            area.assigned_operators.map((o) => `${o.name} (${o.role})`).join(', ')
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Security Audit Log */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#EA580C]">
                Recent Security &amp; State Audit Log
              </h3>
              <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E7DFD1] divide-y divide-[#E7DFD1]">
                {adminOverview.audit_events.map((ev) => (
                  <div key={ev.id} className="px-3 py-2 text-xs flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#1C1917]">{ev.action}</span>
                      <div className="text-[11px] text-[#57534E]">
                        Actor: {ev.actor_id} {ev.target_id ? `→ ${ev.target_id}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ev.outcome === 'success'
                            ? 'bg-emerald-100 text-[#1B4332]'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {ev.outcome}
                      </span>
                      <div className="text-[10px] text-[#78716C] mt-0.5">
                        {new Date(ev.timestamp).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Queue status tabs">
          {[
            { id: 'needs_review', label: 'Needs review' },
            { id: 'assigned', label: 'Assigned' },
            { id: 'in_progress', label: 'In progress' },
            { id: 'resolved', label: 'Resolved' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={queueTab === tab.id}
              onClick={() => setQueueTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                queueTab === tab.id
                  ? 'bg-[#1C1917] text-white'
                  : 'border border-[#E7DFD1] bg-white text-[#1C1917] hover:bg-[#FEF3C7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[#D6CEBF] bg-white px-3 py-1.5 text-xs text-[#1C1917]"
          >
            <option value="all">All categories</option>
            {Object.values(ISSUE_CATEGORIES).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label_en}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#57534E] absolute left-2.5 top-2.5"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search reports"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code or locality..."
              className="rounded-lg border border-[#D6CEBF] bg-white pl-8 pr-3 py-1.5 text-xs text-[#1C1917]"
            />
          </div>
        </div>
      </div>

      {/* Main split view */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Queue list */}
        <div className="lg:col-span-5 space-y-2.5">
          {loadingReports ? (
            <div className="rounded-xl border border-[#E7DFD1] bg-white p-6 text-xs text-[#57534E]">
              Loading queue...
            </div>
          ) : reports.length === 0 ? (
            <div className="rounded-xl border border-[#E7DFD1] bg-white p-6 text-xs text-[#57534E]">
              No reports match the current queue filter.
            </div>
          ) : (
            reports.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => selectReport(rep)}
                className={`w-full text-left rounded-xl border p-4 space-y-2 transition-colors cursor-pointer ${
                  selected?.id === rep.id
                    ? 'border-[#EA580C] bg-[#FFFBEB] shadow-sm'
                    : 'border-[#E7DFD1] bg-white hover:bg-[#FAF8F3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#1C1917]">
                    {rep.tracking_code}
                  </span>
                  <StatusBadge status={rep.status} />
                </div>
                <p className="text-xs font-semibold text-[#1B4332]">
                  {ISSUE_CATEGORIES[rep.category].label_en} · {rep.location.locality_name}
                </p>
                <p className="text-xs text-[#57534E] line-clamp-2">{rep.description}</p>
              </button>
            ))
          )}
        </div>

        {/* Detail drawer */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="rounded-2xl border border-[#E7DFD1] bg-white p-8 text-center text-sm text-[#57534E]">
              Select a report from the queue to inspect AI suggestions, review duplicates, and
              update status.
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFD1] pb-4">
                <div>
                  <div className="font-mono text-lg font-bold text-[#1C1917]">
                    {selected.tracking_code}
                  </div>
                  <div className="text-xs text-[#57534E]">
                    Created {new Date(selected.created_at).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <Link
                    href={`/track/${selected.tracking_code}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D6CEBF] px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF8F3]"
                  >
                    <span>Public view</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Resident original input */}
              <div className="space-y-2 rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-[#57534E]">
                  Resident Report (Original)
                </div>
                <p className="text-sm text-[#1C1917]">{selected.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534E] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                    {selected.location.locality_name}
                    {selected.location.landmark ? ` — ${selected.location.landmark}` : ''}
                  </span>
                  {selected.location.exact_lat && selected.location.exact_lng ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1B4332] border border-emerald-300">
                        Exact GPS: {selected.location.exact_lat}, {selected.location.exact_lng}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${selected.location.exact_lat},${selected.location.exact_lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-[#C2410C]"
                      >
                        <span>Open Exact Spot on Map</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] border border-[#E7DFD1]">
                      Coarse Area Pin: ~{selected.location.coarse_lat}, {selected.location.coarse_lng} (Resident did not share exact GPS)
                    </span>
                  )}
                </div>
                {selected.attachment && (
                  <div className="pt-2">
                    <p className="text-[11px] font-semibold text-[#1B4332] mb-1">
                      Staff-only attachment preview (hidden from public tracker):
                    </p>
                    <img
                      src={selected.attachment.data_url}
                      alt="Resident uploaded evidence"
                      className="max-h-44 rounded-lg border border-[#E7DFD1] object-cover"
                    />
                  </div>
                )}
              </div>

              {/* AI Suggestion inspection */}
              {selected.triage_suggestion && (
                <div className="rounded-xl border border-[#EA580C]/30 bg-[#FFFBEB] p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#EA580C]">AI Triage Suggestion</span>
                    <span className="text-[#57534E]">
                      {selected.triage_suggestion.provider} ·{' '}
                      {selected.triage_suggestion.confidence}
                    </span>
                  </div>
                  <p className="text-[#1C1917]">
                    {selected.triage_suggestion.summary_suggestion}
                  </p>
                  {selected.triage_suggestion.translation_suggestion && (
                    <p className="text-[#57534E]">
                      Translation hint: {selected.triage_suggestion.translation_suggestion}
                    </p>
                  )}
                </div>
              )}

              {/* Duplicate candidates */}
              {selected.possible_duplicates.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>Possible Duplicate Candidates (Human Decision Required)</span>
                  </div>
                  {selected.possible_duplicates.map((dup) => (
                    <div
                      key={dup.candidate_id}
                      className="rounded-lg border border-amber-200 bg-white p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-mono font-bold">{dup.candidate_code}</span> ·{' '}
                        <span>{Math.round(dup.similarity_score * 100)}%</span> ·{' '}
                        <span className="uppercase font-semibold">{dup.decision_state}</span>
                        <p className="text-[#57534E] mt-0.5">{dup.candidate_summary}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveChanges({
                              candidateId: dup.candidate_id,
                              decision: 'linked',
                            })
                          }
                          className="rounded border border-[#1B4332] px-2.5 py-1 font-semibold text-[#1B4332] hover:bg-[#EDF5F0] cursor-pointer"
                        >
                          Link
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveChanges({
                              candidateId: dup.candidate_id,
                              decision: 'dismissed',
                            })
                          }
                          className="rounded border border-[#D6CEBF] px-2.5 py-1 font-semibold text-[#57534E] hover:bg-[#FAF8F3] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Operator Routing & Status Controls */}
              <div className="space-y-4 border-t border-[#E7DFD1] pt-4">
                <h2 className="text-sm font-bold text-[#1C1917]">
                  Human Verification &amp; Routing
                </h2>

                {operator.role === 'inspector' && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
                    Area Inspector role: You can inspect GPS coordinates, photos, and add
                    Staff-Only Internal Notes. Status &amp; department changes are restricted to
                    Field Operators, Municipal Heads, or Admin.
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="op-cat"
                      className="block text-xs font-semibold text-[#57534E] mb-1"
                    >
                      Confirmed Category
                    </label>
                    <select
                      id="op-cat"
                      disabled={operator.role === 'inspector'}
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as IssueCategory)}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-2 text-xs disabled:opacity-60"
                    >
                      {Object.values(ISSUE_CATEGORIES).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="op-prio"
                      className="block text-xs font-semibold text-[#57534E] mb-1"
                    >
                      Confirmed Priority
                    </label>
                    <select
                      id="op-prio"
                      disabled={operator.role === 'inspector'}
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-2 text-xs disabled:opacity-60"
                    >
                      {(Object.keys(PRIORITY_LABELS) as PriorityLevel[]).map((p) => (
                        <option key={p} value={p}>
                          {PRIORITY_LABELS[p].en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="op-dept"
                      className="block text-xs font-semibold text-[#57534E] mb-1"
                    >
                      Assign Demo Department
                    </label>
                    <select
                      id="op-dept"
                      disabled={operator.role === 'inspector'}
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value as DemoDepartmentId | '')}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-2 text-xs disabled:opacity-60"
                    >
                      <option value="">Unassigned</option>
                      {Object.values(DEMO_DEPARTMENTS).map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="op-status"
                      className="block text-xs font-semibold text-[#57534E] mb-1"
                    >
                      Transition Status (FSM Validated)
                    </label>
                    <select
                      id="op-status"
                      disabled={operator.role === 'inspector'}
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as TicketStatus | '')}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-2 text-xs disabled:opacity-60"
                    >
                      <option value="">
                        Keep current ({STATUS_META[selected.status].label_en})
                      </option>
                      {allowedNextStates.map((st) => (
                        <option key={st} value={st}>
                          Move to → {STATUS_META[st].label_en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="op-res-msg"
                    className="block text-xs font-semibold text-[#57534E] mb-1"
                  >
                    Resident-Visible Update Message (shown on public tracker)
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {[
                      'Verified by civic desk; queued for demo team.',
                      'Assigned to Indore demo field crew for inspection.',
                      'Work in progress on site (demo simulation).',
                      'Issue resolved & verified in demo run.',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setResidentMsg(preset)}
                        className="rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    id="op-res-msg"
                    type="text"
                    maxLength={300}
                    value={residentMsg}
                    onChange={(e) => setResidentMsg(e.target.value)}
                    placeholder="e.g., Assigned to Sanitation (Demo) morning crew for clearance."
                    className="w-full rounded-lg border border-[#D6CEBF] bg-[#FAF8F3] p-2.5 text-xs"
                  />
                </div>

                {(nextStatus === 'resolved' || selected.status === 'resolved') && (
                  <div>
                    <label
                      htmlFor="op-closure"
                      className="block text-xs font-semibold text-[#1B4332] mb-1"
                    >
                      Public Resolution / Closure Evidence Note
                    </label>
                    <input
                      id="op-closure"
                      type="text"
                      maxLength={300}
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder="Describe verification or closure action..."
                      className="w-full rounded-lg border border-emerald-300 bg-emerald-50/40 p-2.5 text-xs"
                    />
                  </div>
                )}

                {/* Visually separated Staff-Only Internal Notes */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Staff-Only Internal Notes (Never exposed publicly)</span>
                  </div>
                  {selected.internal_notes.length > 0 && (
                    <ul className="space-y-1.5 text-xs text-stone-700">
                      {selected.internal_notes.map((n) => (
                        <li key={n.id} className="rounded bg-white p-2 border border-stone-200">
                          <span className="font-semibold">{n.author_name}: </span>
                          {n.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  <input
                    type="text"
                    aria-label="Add staff-only internal note"
                    maxLength={400}
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                    placeholder="Add internal staff note..."
                    className="w-full rounded-lg border border-stone-300 bg-white p-2 text-xs"
                  />
                </div>

                {actionFeedback && (
                  <p
                    aria-live="polite"
                    className="text-xs font-semibold text-[#1B4332]"
                  >
                    {actionFeedback}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveChanges()}
                    className="rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save & Log Audit Event'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
