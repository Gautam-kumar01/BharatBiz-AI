import { NextResponse } from 'next/server';
import { ISSUE_CATEGORIES } from '@/lib/constants';
import {
  checkRateLimit,
  getClientIp,
  sanitizePlainText,
  validateImageDataUrl,
} from '@/lib/security';
import { IssueCategory } from '@/lib/types';

interface VisualStats {
  lightLowSatRatio?: number;
  darkRatio?: number;
  avgBrightness?: number;
  edgeScore?: number;
}

const SUSPICIOUS_DOC_FILENAMES = [
  'lic',
  'aadhar',
  'aadhaar',
  'pan',
  'passport',
  'invoice',
  'receipt',
  'bill',
  'document',
  'doc',
  'certificate',
  'marksheet',
  'resume',
  'cv',
  'screenshot',
  'selfie',
  'portrait',
  'idcard',
  'policy',
];

function runDeterministicPhotoCheck(params: {
  selectedCategory: IssueCategory | 'auto';
  fileName: string;
  stats: VisualStats;
}) {
  const { selectedCategory, fileName, stats } = params;
  const lowerName = fileName.toLowerCase();
  const matchedKeyword = SUSPICIOUS_DOC_FILENAMES.find((kw) => lowerName.includes(kw));

  const lightLowSat = typeof stats.lightLowSatRatio === 'number' ? stats.lightLowSatRatio : 0;
  const darkRatio = typeof stats.darkRatio === 'number' ? stats.darkRatio : 0;
  const edgeScore = typeof stats.edgeScore === 'number' ? stats.edgeScore : 20;

  const catLabel =
    selectedCategory === 'auto'
      ? 'a street-level civic issue'
      : ISSUE_CATEGORIES[selectedCategory].label_en;

  if (matchedKeyword) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: `Possible personal document / non-civic file ("${matchedKeyword}")`,
      reason: `This file appears to be a document or unrelated image rather than ${catLabel}. Please remove it and upload a genuine outdoor photo of the issue.`,
      provider: 'deterministic-image-guard-v1',
    };
  }

  // Paper documents, forms (e.g., LIC policy), receipts, and text screenshots have >52% bright low-saturation pixels
  if (lightLowSat > 0.52) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: 'Paper document, form, or bright flat surface',
      reason: `AI Photo Check: This image looks like a paper document, receipt, or bright indoor surface—not an outdoor ${catLabel} photo. Please remove it and re-upload a clear street photo.`,
      provider: 'deterministic-image-guard-v1',
    };
  }

  // Uniform blank/solid image
  if (edgeScore < 4) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: 'Blank or unreadable flat image',
      reason: `This image appears blank or too uniform to verify ${catLabel}. Please upload a clear photo of the issue.`,
      provider: 'deterministic-image-guard-v1',
    };
  }

  // Streetlight check: if user selected streetlight, pure daytime bright white/washed image without contrast is suspicious, already caught above; darkRatio is fine
  if (selectedCategory === 'road_damage' && darkRatio > 0.85) {
    return {
      matches_category: false,
      is_document_or_irrelevant: false,
      detected_subject: 'Too dark to see road surface',
      reason:
        'The image is too dark to verify Road Damage. Please upload a clearer photo where the road/pothole is visible.',
      provider: 'deterministic-image-guard-v1',
    };
  }

  return {
    matches_category: true,
    is_document_or_irrelevant: false,
    detected_subject: `Outdoor scene consistent with ${catLabel} check`,
    reason: `Photo passed automated check for ${catLabel}. A human operator will still review it.`,
    provider: 'deterministic-image-guard-v1',
  };
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`verify_photo:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many photo verification requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const imgCheck = validateImageDataUrl(body.photo_data_url);
  if (!imgCheck.valid || !imgCheck.mime) {
    return NextResponse.json(
      { error: imgCheck.error || 'Invalid image.' },
      { status: 400 }
    );
  }

  const rawCat = sanitizePlainText(body.selected_category, 32);
  const selectedCategory: IssueCategory | 'auto' =
    rawCat === 'road_damage' || rawCat === 'waste_sanitation' || rawCat === 'streetlight'
      ? rawCat
      : 'auto';

  const fileName = sanitizePlainText(body.file_name, 120);
  const stats = (body.visual_stats && typeof body.visual_stats === 'object'
    ? body.visual_stats
    : {}) as VisualStats;

  const fallbackResult = runDeterministicPhotoCheck({
    selectedCategory,
    fileName,
    stats,
  });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(fallbackResult);
  }

  // Live Gemini Vision relevance check when GEMINI_API_KEY is configured
  try {
    const dataUrl = body.photo_data_url as string;
    const base64Data = dataUrl.split(',')[1];
    const targetDesc =
      selectedCategory === 'auto'
        ? 'one of: road damage/potholes, overflowing waste/sanitation/drain, or broken/dark streetlight'
        : ISSUE_CATEGORIES[selectedCategory].label_en;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a strict civic issue photo validator for Indore, India. Check whether this image genuinely shows "${targetDesc}". Set matches_category to true ONLY if the photo clearly shows that specific civic issue outdoors. Reject personal documents (IDs, LIC/insurance papers, bills, screenshots), selfies, indoor objects, random objects, or photos of a different issue category. Return ONLY valid JSON with keys: matches_category (boolean), is_document_or_irrelevant (boolean), detected_subject (short string), reason (one clear sentence telling the resident why it passed or asking them to re-upload a relevant photo).`,
                },
                {
                  inlineData: {
                    mimeType: imgCheck.mime,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            maxOutputTokens: 200,
          },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) return NextResponse.json(fallbackResult);
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return NextResponse.json(fallbackResult);

    const parsed = JSON.parse(rawText);
    if (typeof parsed.matches_category !== 'boolean') {
      return NextResponse.json(fallbackResult);
    }

    return NextResponse.json({
      matches_category: parsed.matches_category,
      is_document_or_irrelevant: Boolean(parsed.is_document_or_irrelevant),
      detected_subject: sanitizePlainText(parsed.detected_subject, 100) || 'Image analyzed',
      reason:
        sanitizePlainText(parsed.reason, 240) ||
        (parsed.matches_category
          ? 'Photo matches the selected civic category.'
          : 'Photo does not match the selected category. Please upload a relevant photo.'),
      provider: 'gemini-flash-latest-vision',
    });
  } catch {
    return NextResponse.json(fallbackResult);
  }
}
