'use client';

import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { STATUS_META } from '@/lib/constants';
import { TicketStatus } from '@/lib/types';
import { Lang } from '@/lib/i18n';

const STATUS_ICONS: Record<TicketStatus, React.ReactNode> = {
  received: <Inbox className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  under_review: <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  assigned: <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  in_progress: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  resolved: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  needs_more_information: (
    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
  ),
  unable_to_proceed: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
};

export function StatusBadge({
  status,
  lang = 'en',
}: {
  status: TicketStatus;
  lang?: Lang;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      {STATUS_ICONS[status]}
      <span>{lang === 'hi' ? meta.label_hi : meta.label_en}</span>
    </span>
  );
}
