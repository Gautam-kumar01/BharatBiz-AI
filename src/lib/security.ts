import crypto from 'crypto';
import { cookies } from 'next/headers';
import { StaffRole } from './types';

const SESSION_COOKIE_NAME = 'bbz_op_session';
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'bharatbiz-hackathon-demo-secret-rotate-before-prod';
}

export interface AuthenticatedStaffUser {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  assigned_locality_id: string; // 'all' for admin or city-wide, or specific locality_id
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexKey, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): AuthenticatedStaffUser | null {
  const adminEmail = (process.env.ADMIN_EMAIL || 'gautamkr192007@gmail.com').trim().toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || 'Golakpur@9090';
  const cleanUser = username.trim().toLowerCase();

  if (cleanUser !== adminEmail) return null;
  const a = Buffer.from(adminPass);
  const b = Buffer.from(password);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return {
    id: 'admin-root',
    username: adminEmail,
    name: 'Gautam Kumar (Admin)',
    role: 'admin',
    assigned_locality_id: 'all',
  };
}

export function signOperatorSession(user: AuthenticatedStaffUser): string {
  const payload = JSON.stringify({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    assigned_locality_id: user.assigned_locality_id,
    exp: Date.now() + SESSION_TTL_MS,
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOperatorSessionToken(
  token: string | undefined
): AuthenticatedStaffUser | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      id: string;
      username: string;
      name: string;
      role: StaffRole;
      assigned_locality_id: string;
      exp: number;
    };
    if (
      !parsed.exp ||
      Date.now() > parsed.exp ||
      !['admin', 'municipal_head', 'field_operator', 'inspector'].includes(parsed.role)
    ) {
      return null;
    }
    return {
      id: parsed.id,
      username: parsed.username || parsed.id,
      name: parsed.name,
      role: parsed.role,
      assigned_locality_id: parsed.assigned_locality_id || 'all',
    };
  } catch {
    return null;
  }
}

export async function getAuthenticatedOperator(): Promise<AuthenticatedStaffUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyOperatorSessionToken(token);
}

export function getSessionCookieConfig(token: string, isHttps = false) {
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps || process.env.FORCE_SECURE_COOKIE === 'true',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function getClearSessionCookieConfig(isHttps = false) {
  return {
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps || process.env.FORCE_SECURE_COOKIE === 'true',
    path: '/',
    maxAge: 0,
  };
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateTrackingCode(): string {
  const bytes = crypto.randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += ALPHABET[bytes[i] % ALPHABET.length];
    part2 += ALPHABET[bytes[i + 4] % ALPHABET.length];
  }
  return `BBZ-${part1}-${part2}`;
}

export function hashTrackingCode(code: string): string {
  return crypto
    .createHash('sha256')
    .update(code.trim().toUpperCase())
    .digest('hex');
}

export function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Rejects obvious keyboard-mashing / gibberish (e.g. "yyyyyyyyyhhghgggkg")
 * while accepting genuine English, Hindi (Devanagari), and Hinglish descriptions.
 */
export function validateGenuineDescription(text: string): {
  valid: boolean;
  reason?: string;
} {
  const clean = text.trim();
  if (clean.length < 10) {
    return { valid: false, reason: 'Description is too short (minimum 10 characters).' };
  }
  if (/(.)\1{4,}/u.test(clean)) {
    return {
      valid: false,
      reason:
        'Please enter a genuine description of the civic issue (repeated characters detected).',
    };
  }
  const words = clean.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length < 3) {
    return {
      valid: false,
      reason:
        'Please describe the issue in at least 3 meaningful words (location/problem/impact).',
    };
  }
  const hasDevanagari = /[\u0900-\u097F]/.test(clean);
  if (!hasDevanagari) {
    const letters = clean.replace(/[^A-Za-z]/g, '');
    const vowels = clean.replace(/[^AEIOUaeiou]/g, '');
    if (letters.length >= 8 && vowels.length / letters.length < 0.16) {
      return {
        valid: false,
        reason:
          'Text appears to be unreadable or gibberish. Please write a clear description in English, Hindi, or Hinglish.',
      };
    }
  }
  return { valid: true };
}

export function validateImageDataUrl(dataUrl: unknown): {
  valid: boolean;
  mime?: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes?: number;
  error?: string;
} {
  if (typeof dataUrl !== 'string') {
    return { valid: false, error: 'Invalid image payload.' };
  }
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      valid: false,
      error: 'Unsupported image format. Only JPG, PNG, and WebP images are allowed.',
    };
  }
  const mime = match[1] as 'image/jpeg' | 'image/png' | 'image/webp';
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 2 * 1024 * 1024) {
    return { valid: false, error: 'Image must be between 1 byte and 2 MB.' };
  }

  const isJpeg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  const isWebp =
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mime === 'image/jpeg' && !isJpeg) ||
    (mime === 'image/png' && !isPng) ||
    (mime === 'image/webp' && !isWebp)
  ) {
    return {
      valid: false,
      error: 'File contents do not match the declared image type.',
    };
  }

  return { valid: true, mime, sizeBytes: buf.length };
}

const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > windowStart);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitBuckets.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateLimitBuckets.set(bucketKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'local-demo-client';
}
