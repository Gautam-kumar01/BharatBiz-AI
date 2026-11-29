import { NextResponse } from 'next/server';
import {
  CONSENT_NOTICE_VERSION,
  INDORE_LOCALITIES,
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
} from '@/lib/constants';
import {
  checkRateLimit,
  generateTrackingCode,
  getClientIp,
  hashTrackingCode,
  sanitizePlainText,
  validateGenuineDescription,
  validateImageDataUrl,
} from '@/lib/security';
import { createReportRecord, listAllReports } from '@/lib/store';
import { sendSmsConfirmation } from '@/lib/sms';
import { findDuplicateCandidates } from '@/lib/triage';
import { IssueCategory, PriorityLevel, ReportRecord } from '@/lib/types';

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

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`create_report:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting another report.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (body.confirmed !== true) {
    return NextResponse.json(
      { error: 'Explicit user confirmation is required before creating a report.' },
      { status: 400 }
    );
  }

  const category = sanitizePlainText(body.category, 32) as IssueCategory;
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return NextResponse.json(
      { error: 'Please select one of the 3 supported civic issue categories.' },
      { status: 400 }
    );
  }

  const description = sanitizePlainText(body.description, MAX_DESCRIPTION_LENGTH);
  if (description.length < MIN_DESCRIPTION_LENGTH) {
    return NextResponse.json(
      {
        error: `Description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters.`,
      },
      { status: 400 }
    );
  }

  const genuineCheck = validateGenuineDescription(description);
  if (!genuineCheck.valid) {
    return NextResponse.json(
      { error: genuineCheck.reason || 'Please enter a valid description.' },
      { status: 400 }
    );
  }

  const localityId = sanitizePlainText(body.locality_id, 64);
  const locality = INDORE_LOCALITIES.find((l) => l.id === localityId);
  if (!locality) {
    return NextResponse.json(
      { error: 'Please select a valid Indore locality.' },
      { status: 400 }
    );
  }

  const landmark = sanitizePlainText(body.landmark, 160) || undefined;
  const preferredLanguage = body.preferred_language === 'hi' ? 'hi' : 'en';
  const aiSkipped = Boolean(body.ai_skipped);

  let attachment: ReportRecord['attachment'];
  if (body.photo_data_url) {
    const imgCheck = validateImageDataUrl(body.photo_data_url);
    if (!imgCheck.valid || !imgCheck.mime || !imgCheck.sizeBytes) {
      return NextResponse.json(
        { error: imgCheck.error || 'Invalid image upload.' },
        { status: 400 }
      );
    }
    attachment = {
      id: `att-${Date.now()}`,
      mime_type: imgCheck.mime,
      size_bytes: imgCheck.sizeBytes,
      data_url: body.photo_data_url as string,
      uploaded_at: new Date().toISOString(),
    };
  }

  // Optional exact coordinates (restricted to operator view only)
  let exactLat: number | undefined;
  let exactLng: number | undefined;
  let geolocationUsed = false;
  if (
    typeof body.exact_lat === 'number' &&
    typeof body.exact_lng === 'number' &&
    body.exact_lat >= 22.4 &&
    body.exact_lat <= 23.0 &&
    body.exact_lng >= 75.5 &&
    body.exact_lng <= 76.2
  ) {
    exactLat = Number(body.exact_lat.toFixed(6));
    exactLng = Number(body.exact_lng.toFixed(6));
    geolocationUsed = true;
  }

  // Priority can be suggested by AI or default to standard; server enforces allowed values
  const requestedPriority = sanitizePlainText(body.priority_suggestion, 32) as PriorityLevel;
  const priority: PriorityLevel = ALLOWED_PRIORITIES.includes(requestedPriority)
    ? requestedPriority
    : 'standard';

  const existingReports = await listAllReports();
  const possibleDuplicates = findDuplicateCandidates(
    description,
    category,
    locality.id,
    existingReports
  );

  // Sanitize optional triage suggestion snapshot if resident kept AI help
  let triageSuggestion: ReportRecord['triage_suggestion'];
  if (!aiSkipped && body.triage_suggestion && typeof body.triage_suggestion === 'object') {
    const ts = body.triage_suggestion as Record<string, unknown>;
    const sugCat = ALLOWED_CATEGORIES.includes(ts.category_suggestion as IssueCategory)
      ? (ts.category_suggestion as IssueCategory)
      : category;
    triageSuggestion = {
      category_suggestion: sugCat,
      summary_suggestion: sanitizePlainText(ts.summary_suggestion, 240) || description.slice(0, 140),
      translation_suggestion: sanitizePlainText(ts.translation_suggestion, 240) || undefined,
      missing_information: Array.isArray(ts.missing_information)
        ? ts.missing_information
            .map((m) => sanitizePlainText(m, 140))
            .filter(Boolean)
            .slice(0, 3)
        : [],
      priority_suggestion: priority,
      priority_rationale:
        sanitizePlainText(ts.priority_rationale, 180) || 'Triage priority suggestion.',
      duplicate_candidate_ids: possibleDuplicates.map((d) => d.candidate_id),
      language_detected:
        ts.language_detected === 'hi' ||
        ts.language_detected === 'hinglish' ||
        ts.language_detected === 'mixed'
          ? ts.language_detected
          : 'en',
      confidence:
        ts.confidence === 'high_match' ||
        ts.confidence === 'review_suggested' ||
        ts.confidence === 'uncertain'
          ? ts.confidence
          : 'review_suggested',
      provider: sanitizePlainText(ts.provider, 64) || 'deterministic-civic-rules-v1',
      fallback_used: Boolean(ts.fallback_used),
      created_at: new Date().toISOString(),
    };
  }

  const now = new Date().toISOString();
  const trackingCode = generateTrackingCode();

  // Optional 10-digit Indian mobile for SMS confirmation
  const rawPhone = sanitizePlainText(body.phone, 20).replace(/\D/g, '').slice(-10);
  if (body.phone && rawPhone.length > 0 && !/^[6-9]\d{9}$/.test(rawPhone)) {
    return NextResponse.json(
      { error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9) or leave it blank.' },
      { status: 400 }
    );
  }

  const smsNotification = await sendSmsConfirmation({
    phone: rawPhone || undefined,
    trackingCode,
    localityName: locality.name_en,
    lang: preferredLanguage,
    baseUrl: process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin,
  });

  // Security: status is always 'received' on creation; mass-assignment of status/department is ignored
  const newReport: ReportRecord = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tracking_code: trackingCode,
    tracking_code_hash: hashTrackingCode(trackingCode),
    category,
    description,
    preferred_language: preferredLanguage,
    location: {
      locality_id: locality.id,
      locality_name: locality.name_en,
      landmark,
      exact_lat: exactLat,
      exact_lng: exactLng,
      coarse_lat: locality.coarse_lat,
      coarse_lng: locality.coarse_lng,
      geolocation_used: geolocationUsed,
    },
    attachment,
    triage_suggestion: triageSuggestion,
    ai_skipped_by_user: aiSkipped,
    possible_duplicates: possibleDuplicates,
    status: 'received',
    priority,
    status_events: [
      {
        id: `evt-${Date.now()}`,
        previous_state: null,
        next_state: 'received',
        actor_id: 'resident-anon',
        actor_role: 'resident',
        resident_message:
          preferredLanguage === 'hi'
            ? 'रिपोर्ट प्राप्त हुई और मानव समीक्षा के लिए कतार में है।'
            : 'Report submitted and queued for human review.',
        timestamp: now,
      },
    ],
    internal_notes: [],
    reporter_phone_masked: smsNotification.masked_phone,
    consent_version: CONSENT_NOTICE_VERSION,
    is_seeded_demo: false,
    created_at: now,
    updated_at: now,
  };

  await createReportRecord(newReport);

  return NextResponse.json(
    {
      tracking_code: newReport.tracking_code,
      status: newReport.status,
      created_at: newReport.created_at,
      sms_notification: smsNotification,
    },
    { status: 201 }
  );
}
