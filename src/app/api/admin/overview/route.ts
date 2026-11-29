import { NextResponse } from 'next/server';
import { INDORE_LOCALITIES } from '@/lib/constants';
import { getAuthenticatedOperator } from '@/lib/security';
import {
  computeOverviewMetrics,
  listAuditEvents,
  listOperators,
} from '@/lib/store';

export async function GET() {
  const staff = await getAuthenticatedOperator();
  if (!staff) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (staff.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin privileges required for full system audit & overview.' },
      { status: 403 }
    );
  }

  const [metrics, operators, auditEvents] = await Promise.all([
    computeOverviewMetrics(),
    listOperators(),
    listAuditEvents(50),
  ]);

  const activeOps = operators.filter((o) => o.active);
  const revokedOps = operators.filter((o) => !o.active);

  const areaCoverage = INDORE_LOCALITIES.map((loc) => {
    const locMetrics = metrics.by_locality.find((l) => l.locality_id === loc.id);
    const assignedOps = activeOps.filter(
      (o) => o.assigned_locality_id === loc.id || o.assigned_locality_id === 'all'
    );
    return {
      locality_id: loc.id,
      locality_name: loc.name_en,
      zone_label: loc.zone_label,
      total_problems: locMetrics?.count || 0,
      open_problems: locMetrics?.open_count || 0,
      resolved_problems: locMetrics?.resolved_count || 0,
      assigned_operators: assignedOps.map((o) => ({
        id: o.id,
        name: o.name,
        username: o.username,
        role: o.role,
      })),
    };
  });

  return NextResponse.json({
    total_problems: metrics.total_reports,
    by_status: metrics.by_status,
    by_category: metrics.by_category,
    total_operators: operators.length,
    active_operators: activeOps.length,
    revoked_operators: revokedOps.length,
    area_coverage: areaCoverage,
    audit_events: auditEvents,
  });
}
