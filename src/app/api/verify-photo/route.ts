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
  lowSatMidRatio?: number;
  darkRatio?: number;
  avgBrightness?: number;
  edgeScore?: number;
}

const SUSPICIOUS_DOC_FILENAMES = [
  'lic',
  'aadhar',
  'aadhaar',
  'voter',
  'epic',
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
  'id_card',
  'policy',
];

function runDeterministicPhotoCheck(params: {
  selectedCategory: IssueCategory | 'auto';
  fileName: string;
  stats: VisualStats;
  aiUnavailableReason?: string;
}) {
  const { selectedCategory, fileName, stats, aiUnavailableReason } = params;
  const lowerName = fileName.toLowerCase();
  const matchedKeyword = SUSPICIOUS_DOC_FILENAMES.find((kw) => lowerName.includes(kw));

  const lightLowSat = typeof stats.lightLowSatRatio === 'number' ? stats.lightLowSatRatio : 0;
  const lowSatMid = typeof stats.lowSatMidRatio === 'number' ? stats.lowSatMidRatio : 0;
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
      reason: `This file appears to be a personal document or unrelated image rather than ${catLabel}. Please remove it and upload a genuine outdoor photo of the issue.`,
      provider: 'deterministic-image-guard-v2',
    };
  }

  // Paper documents / white forms have high bright low-sat ratio (>45%)
  if (lightLowSat > 0.45) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: 'Paper document, form, or bright flat surface',
      reason: `This image looks like a paper document or bright flat surface—not an outdoor ${catLabel} photo. Please remove it and re-upload a clear street photo.`,
      provider: 'deterministic-image-guard-v2',
    };
  }

  // Gray ID cards / flat indoor surfaces have high mid-gray low-sat AND low texture/edge variance
  if (lowSatMid > 0.65 && edgeScore < 14) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: 'Document, ID card, or flat indoor surface',
      reason: `This image looks like an ID card, paper document, or indoor flat surface—not an outdoor ${catLabel} photo. Please remove it and re-upload a clear street photo.`,
      provider: 'deterministic-image-guard-v2',
    };
  }

  if (edgeScore < 4) {
    return {
      matches_category: false,
      is_document_or_irrelevant: true,
      detected_subject: 'Blank or unreadable flat image',
      reason: `This image appears blank or too uniform to verify ${catLabel}. Please upload a clear photo of the issue.`,
      provider: 'deterministic-image-guard-v2',
    };
  }

  if (selectedCategory === 'road_damage' && darkRatio > 0.85) {
    return {
      matches_category: false,
      is_document_or_irrelevant: false,
      detected_subject: 'Too dark to see road surface',
      reason:
        'The image is too dark to verify Road Damage. Please upload a clearer photo where the road/pothole is visible.',
      provider: 'deterministic-image-guard-v2',
    };
  }

  // If AI Vision was unavailable (e.g., missing GEMINI_API_KEY on Vercel), do NOT falsely claim it passed AI verification
  if (aiUnavailableReason) {
    return {
      matches_category: false,
      is_document_or_irrelevant: false,
      detected_subject: 'AI Vision verification unavailable',
      reason: `Could not verify if this photo matches ${catLabel} (${aiUnavailableReason}). Please check GEMINI_API_KEY or try again.`,
      provider: 'deterministic-image-guard-v2',
    };
  }

  return {
    matches_category: true,
    is_document_or_irrelevant: false,
    detected_subject: `Outdoor scene consistent with ${catLabel} check`,
    reason: `Photo passed automated check for ${catLabel}. A human operator will still review it.`,
    provider: 'deterministic-image-guard-v2',
  };
}

async function callGeminiVision(
  apiKey: string,
  model: string,
  mime: string,
  base64Data: string,
  targetDesc: string
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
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
                  text: `You are a strict civic issue photo validator for Indore, India. Check whether this image genuinely shows "${targetDesc}". Set matches_category to true ONLY if the photo clearly shows that specific outdoor civic issue. Set matches_category to false for ANY personal document (Voter ID, Aadhaar, PAN, LIC paper, bill, certificate), selfie, face, screenshot, logo, indoor object, or a different issue category. Return ONLY raw JSON with keys: matches_category (boolean), is_document_or_irrelevant (boolean), detected_subject (short string), reason (one clear sentence explaining why it passed or asking the user to re-upload a genuine ${targetDesc} photo).`,
                },
                {
                  inlineData: {
                    mimeType: mime,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            maxOutputTokens: 400,
          },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false as const, reason: `Gemini HTTP ${res.status}` };
    }
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== 'string') {
      return { ok: false as const, reason: 'Empty Gemini response' };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed.matches_category !== 'boolean') {
      return { ok: false as const, reason: 'Invalid Gemini JSON schema' };
    }

    return {
      ok: true as const,
      result: {
        matches_category: parsed.matches_category,
        is_document_or_irrelevant: Boolean(parsed.is_document_or_irrelevant),
        detected_subject: sanitizePlainText(parsed.detected_subject, 100) || 'Image analyzed',
        reason:
          sanitizePlainText(parsed.reason, 240) ||
          (parsed.matches_category
            ? 'Photo matches the selected civic category.'
            : 'Photo does not match the selected category. Please upload a relevant photo.'),
        provider: `${model}-vision`,
      },
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false as const,
      reason: err instanceof Error ? err.message : 'Gemini request failed',
    };
  }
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

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      runDeterministicPhotoCheck({
        selectedCategory,
        fileName,
        stats,
        aiUnavailableReason: 'GEMINI_API_KEY not configured on server',
      })
    );
  }

  const dataUrl = body.photo_data_url as string;
  const base64Data = dataUrl.split(',')[1];
  const targetDesc =
    selectedCategory === 'auto'
      ? 'one of: road damage/potholes, overflowing waste/sanitation/drain, or broken/dark streetlight'
      : ISSUE_CATEGORIES[selectedCategory].label_en;

  // Try gemini-3.1-flash-lite-preview first (fast & reliable on Vercel), then gemini-flash-latest
  const primary = await callGeminiVision(
    apiKey,
    'gemini-3.1-flash-lite-preview',
    imgCheck.mime,
    base64Data,
    targetDesc
  );
  if (primary.ok) {
    return NextResponse.json(primary.result);
  }

  const secondary = await callGeminiVision(
    apiKey,
    'gemini-flash-latest',
    imgCheck.mime,
    base64Data,
    targetDesc
  );
  if (secondary.ok) {
    return NextResponse.json(secondary.result);
  }

  return NextResponse.json(
    runDeterministicPhotoCheck({
      selectedCategory,
      fileName,
      stats,
      aiUnavailableReason: primary.reason,
    })
  );
}
