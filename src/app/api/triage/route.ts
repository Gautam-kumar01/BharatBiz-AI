import { NextResponse } from 'next/server';
import {
  INDORE_LOCALITIES,
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
} from '@/lib/constants';
import {
  checkRateLimit,
  getClientIp,
  sanitizePlainText,
  validateGenuineDescription,
} from '@/lib/security';
import { listAllReports } from '@/lib/store';
import { runTriageAdapter } from '@/lib/triage';
import { IssueCategory } from '@/lib/types';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`triage:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many triage requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const description = sanitizePlainText(body.description, MAX_DESCRIPTION_LENGTH);
  if (description.length < MIN_DESCRIPTION_LENGTH) {
    return NextResponse.json(
      {
        error: `Please provide at least ${MIN_DESCRIPTION_LENGTH} characters so triage can analyze the issue.`,
      },
      { status: 400 }
    );
  }

  const genuineCheck = validateGenuineDescription(description);
  if (!genuineCheck.valid) {
    return NextResponse.json(
      { error: genuineCheck.reason || 'Please enter a genuine description.' },
      { status: 400 }
    );
  }

  const localityId = sanitizePlainText(body.locality_id, 64) || 'vijay_nagar';
  const validLocality = INDORE_LOCALITIES.some((l) => l.id === localityId)
    ? localityId
    : 'vijay_nagar';

  const landmark = sanitizePlainText(body.landmark, 160);
  const rawCat = sanitizePlainText(body.selected_category, 32);
  const selectedCategory: IssueCategory | 'auto' =
    rawCat === 'road_damage' || rawCat === 'waste_sanitation' || rawCat === 'streetlight'
      ? rawCat
      : 'auto';

  const hasPhoto = Boolean(body.has_photo);
  const forceFallback = Boolean(body.force_fallback);

  const existingReports = await listAllReports();
  const result = await runTriageAdapter({
    description,
    selectedCategory,
    localityId: validLocality,
    landmark,
    hasPhoto,
    existingReports,
    forceFallback,
  });

  return NextResponse.json({
    suggestion: result.suggestion,
    duplicates: result.duplicates,
  });
}
