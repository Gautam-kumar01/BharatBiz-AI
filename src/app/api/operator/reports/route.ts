import { NextResponse } from 'next/server';
import { getAuthenticatedOperator, sanitizePlainText } from '@/lib/security';
import { listAllReports } from '@/lib/store';

export async function GET(request: Request) {
  const operator = await getAuthenticatedOperator();
  if (!operator) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = sanitizePlainText(searchParams.get('status'), 32);
  const categoryFilter = sanitizePlainText(searchParams.get('category'), 32);
  const query = sanitizePlainText(searchParams.get('q'), 80).toLowerCase();

  let reports = await listAllReports();

  // Enforce area-level scope for area Municipal Heads / Operators
  if (operator.role !== 'admin' && operator.assigned_locality_id !== 'all') {
    reports = reports.filter(
      (r) => r.location.locality_id === operator.assigned_locality_id
    );
  }

  if (statusFilter && statusFilter !== 'all') {
    if (statusFilter === 'needs_review') {
      reports = reports.filter(
        (r) =>
          r.status === 'received' ||
          r.status === 'under_review' ||
          r.status === 'needs_more_information'
      );
    } else {
      reports = reports.filter((r) => r.status === statusFilter);
    }
  }

  if (categoryFilter && categoryFilter !== 'all') {
    reports = reports.filter((r) => r.category === categoryFilter);
  }

  if (query) {
    reports = reports.filter(
      (r) =>
        r.tracking_code.toLowerCase().includes(query) ||
        r.description.toLowerCase().includes(query) ||
        r.location.locality_name.toLowerCase().includes(query) ||
        (r.location.landmark || '').toLowerCase().includes(query)
    );
  }

  return NextResponse.json({ reports });
}
