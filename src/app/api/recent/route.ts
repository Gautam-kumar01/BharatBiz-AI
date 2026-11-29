import { NextResponse } from 'next/server';
import { listAllReports, toPublicProjection } from '@/lib/store';

export async function GET() {
  const reports = await listAllReports();
  const recent = reports.slice(0, 4).map((r) => {
    const pub = toPublicProjection(r);
    return {
      tracking_code: pub.tracking_code,
      category: pub.category,
      coarse_locality: pub.coarse_locality,
      status: pub.status,
      updated_at: pub.updated_at,
    };
  });
  return NextResponse.json({ recent });
}
