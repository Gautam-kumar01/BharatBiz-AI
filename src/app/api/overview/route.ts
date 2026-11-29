import { NextResponse } from 'next/server';
import { computeOverviewMetrics } from '@/lib/store';

export async function GET() {
  const metrics = await computeOverviewMetrics();
  return NextResponse.json(metrics);
}
