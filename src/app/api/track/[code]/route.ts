import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, sanitizePlainText } from '@/lib/security';
import { findReportByTrackingCode, toPublicProjection } from '@/lib/store';

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`track:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many lookup requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const { code } = await context.params;
  const cleanCode = sanitizePlainText(code, 32).toUpperCase();

  if (!/^BBZ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cleanCode)) {
    return NextResponse.json(
      { error: 'Case not found.' },
      { status: 404 }
    );
  }

  const report = await findReportByTrackingCode(cleanCode);
  if (!report) {
    return NextResponse.json(
      { error: 'Case not found.' },
      { status: 404 }
    );
  }

  // Strictly return allowlisted public projection only
  return NextResponse.json({ case: toPublicProjection(report) });
}
