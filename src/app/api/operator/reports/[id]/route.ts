import { NextResponse } from 'next/server';
import { ALLOWED_TRANSITIONS, DEMO_DEPARTMENTS } from '@/lib/constants';
import { getAuthenticatedOperator, sanitizePlainText } from '@/lib/security';
import { findReportById, updateReportRecord } from '@/lib/store';
import {
  DemoDepartmentId,
  IssueCategory,
  PriorityLevel,
  TicketStatus,
} from '@/lib/types';

const ALLOWED_CATEGORIES: IssueCategory[] = [
  'road_damage',
  'waste_sanitation',
  'streetlight',
];
const ALLOWED_PRIORITIES: PriorityLevel[] = [
  'standard',
  'elevated',
  'urgent_safety',
];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const operator = await getAuthenticatedOperator();
  if (!operator) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await findReportById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
  }

  if (
    operator.role !== 'admin' &&
    operator.assigned_locality_id !== 'all' &&
    existing.location.locality_id !== operator.assigned_locality_id
  ) {
    return NextResponse.json(
      { error: 'Access denied: this report belongs to another area.' },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  // Enforce role-specific permissions on the server
  if (operator.role === 'inspector') {
    const tryingMutation =
      (typeof body.next_status === 'string' && body.next_status !== existing.status) ||
      (typeof body.category === 'string' && body.category !== existing.category) ||
      (typeof body.priority === 'string' && body.priority !== existing.priority) ||
      Boolean(body.assigned_department);
    if (tryingMutation) {
      return NextResponse.json(
        {
          error:
            'Area Inspector role can only add staff inspection notes and cannot change ticket status or routing.',
        },
        { status: 403 }
      );
    }
  }

  if (operator.role === 'field_operator' && typeof body.next_status === 'string') {
    if (
      body.next_status === 'unable_to_proceed' ||
      existing.status === 'resolved' ||
      existing.status === 'unable_to_proceed'
    ) {
      return NextResponse.json(
        {
          error:
            'Field Operator role cannot reject cases or reopen closed tickets. Escalate to Municipal Head or Admin.',
        },
        { status: 403 }
      );
    }
  }

  // Validate state transition if next_status is provided
  let nextStatus: TicketStatus | undefined;
  if (typeof body.next_status === 'string' && body.next_status !== existing.status) {
    const candidate = body.next_status as TicketStatus;
    const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(candidate)) {
      return NextResponse.json(
        {
          error: `Illegal status transition from "${existing.status}" to "${candidate}".`,
        },
        { status: 400 }
      );
    }
    if (candidate === 'unable_to_proceed') {
      const reason = sanitizePlainText(body.resident_message, 300);
      if (reason.length < 5) {
        return NextResponse.json(
          { error: 'A resident-visible reason is required to mark Unable to proceed.' },
          { status: 400 }
        );
      }
    }
    nextStatus = candidate;
  }

  const updatedCategory =
    typeof body.category === 'string' &&
    ALLOWED_CATEGORIES.includes(body.category as IssueCategory)
      ? (body.category as IssueCategory)
      : existing.category;

  const updatedPriority =
    typeof body.priority === 'string' &&
    ALLOWED_PRIORITIES.includes(body.priority as PriorityLevel)
      ? (body.priority as PriorityLevel)
      : existing.priority;

  const updatedDepartment =
    typeof body.assigned_department === 'string' &&
    body.assigned_department in DEMO_DEPARTMENTS
      ? (body.assigned_department as DemoDepartmentId)
      : existing.assigned_department;

  const residentMessage = sanitizePlainText(body.resident_message, 300);
  const internalNoteText = sanitizePlainText(body.internal_note, 400);
  const resolutionNote = sanitizePlainText(body.resolution_note, 300);

  // Duplicate candidate decision
  const dupCandidateId = sanitizePlainText(body.duplicate_candidate_id, 64);
  const dupDecision: 'linked' | 'dismissed' | undefined =
    body.duplicate_decision === 'linked' || body.duplicate_decision === 'dismissed'
      ? body.duplicate_decision
      : undefined;

  const now = new Date().toISOString();

  const updated = await updateReportRecord(
    id,
    (current) => {
      const nextEvents = [...current.status_events];
      if (nextStatus) {
        nextEvents.push({
          id: `evt-${Date.now()}`,
          previous_state: current.status,
          next_state: nextStatus,
          actor_id: operator.id,
          actor_role: 'operator',
          resident_message:
            residentMessage || `Status updated to ${nextStatus.replace(/_/g, ' ')}.`,
          timestamp: now,
        });
      } else if (residentMessage) {
        nextEvents.push({
          id: `evt-${Date.now()}`,
          previous_state: current.status,
          next_state: current.status,
          actor_id: operator.id,
          actor_role: 'operator',
          resident_message: residentMessage,
          timestamp: now,
        });
      }

      const nextNotes = [...current.internal_notes];
      if (internalNoteText) {
        nextNotes.unshift({
          id: `note-${Date.now()}`,
          author_id: operator.id,
          author_name: operator.name,
          text: internalNoteText,
          created_at: now,
        });
      }

      const nextDuplicates = current.possible_duplicates.map((d) =>
        d.candidate_id === dupCandidateId && dupDecision
          ? {
              ...d,
              decision_state: dupDecision,
              reviewer_id: operator.id,
              reviewed_at: now,
            }
          : d
      );

      return {
        ...current,
        category: updatedCategory,
        priority: updatedPriority,
        assigned_department: updatedDepartment,
        status: nextStatus || current.status,
        resolution_note: resolutionNote || current.resolution_note,
        status_events: nextEvents,
        internal_notes: nextNotes,
        possible_duplicates: nextDuplicates,
        updated_at: now,
      };
    },
    {
      action: nextStatus ? `STATUS_${nextStatus.toUpperCase()}` : 'OPERATOR_UPDATE',
      actor_id: operator.id,
      actor_role: 'operator',
      target_id: existing.id,
      outcome: 'success',
    }
  );

  return NextResponse.json({ report: updated });
}
