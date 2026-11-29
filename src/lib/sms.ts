export interface SmsDispatchResult {
  requested: boolean;
  delivered: boolean;
  mode: 'twilio' | 'fast2sms' | 'simulated_demo' | 'none';
  masked_phone?: string;
  preview_message?: string;
  message_sid?: string;
  error_hint?: string;
  sent_at?: string;
}

export function maskIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '******';
  return `+91 ******${digits.slice(-4)}`;
}

function normalizeTwilioFromNumber(raw?: string): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(digits)) return undefined;
  return `+${digits}`;
}

function normalizeMessagingServiceSid(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !/^MG[0-9a-fA-F]{32}$/i.test(trimmed)) return undefined;
  return trimmed;
}

export function isTwilioConfigured(): boolean {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = normalizeTwilioFromNumber(process.env.TWILIO_FROM_NUMBER);
  const messagingServiceSid = normalizeMessagingServiceSid(
    process.env.TWILIO_MESSAGING_SERVICE_SID
  );
  return Boolean(sid && token && (from || messagingServiceSid));
}

export function getSmsProviderMode(): 'twilio' | 'fast2sms' | 'simulated-demo-fallback' {
  if (isTwilioConfigured()) return 'twilio';
  if (process.env.FAST2SMS_API_KEY?.trim()) return 'fast2sms';
  return 'simulated-demo-fallback';
}

export async function sendTwilioSms(params: {
  toE164: string;
  body: string;
}): Promise<{ ok: boolean; sid?: string; errorHint?: string }> {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = normalizeTwilioFromNumber(process.env.TWILIO_FROM_NUMBER);
  const messagingServiceSid = normalizeMessagingServiceSid(
    process.env.TWILIO_MESSAGING_SERVICE_SID
  );

  if (!twilioSid || !twilioToken || (!twilioFrom && !messagingServiceSid)) {
    return {
      ok: false,
      errorHint:
        'Twilio is not fully configured in .env (need TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and a valid E.164 TWILIO_FROM_NUMBER or MG... TWILIO_MESSAGING_SERVICE_SID).',
    };
  }

  const form = new URLSearchParams({
    To: params.toE164,
    Body: params.body,
  });

  if (twilioFrom) {
    form.set('From', twilioFrom);
  } else if (messagingServiceSid) {
    form.set('MessagingServiceSid', messagingServiceSid);
  }

  const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        twilioSid
      )}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );

    const data = (await res.json().catch(() => null)) as {
      sid?: string;
      code?: number;
      message?: string;
    } | null;

    if (res.ok && data?.sid) {
      return { ok: true, sid: data.sid };
    }

    const codeLabel = data?.code ? ` (Twilio error ${data.code})` : '';
    const detail = data?.message || `HTTP ${res.status}`;
    console.error(`[Twilio SMS] Delivery failed${codeLabel}: ${detail}`);
    return {
      ok: false,
      errorHint: `Twilio SMS failed${codeLabel}: ${detail}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error calling Twilio API';
    console.error('[Twilio SMS] Request exception:', msg);
    return { ok: false, errorHint: `Twilio SMS request error: ${msg}` };
  }
}

export async function sendSmsConfirmation(params: {
  phone?: string;
  trackingCode: string;
  localityName: string;
  lang: 'en' | 'hi';
  baseUrl?: string;
}): Promise<SmsDispatchResult> {
  const { phone, trackingCode, localityName, lang, baseUrl } = params;
  if (!phone) {
    return { requested: false, delivered: false, mode: 'none' };
  }

  const cleanDigits = phone.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
    return { requested: false, delivered: false, mode: 'none' };
  }

  const masked = maskIndianPhone(cleanDigits);
  const resolvedBaseUrl =
    baseUrl?.replace(/\/$/, '') ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
    '';
  const trackUrl = resolvedBaseUrl
    ? `${resolvedBaseUrl}/track/${trackingCode}`
    : `/track/${trackingCode}`;

  const message =
    lang === 'hi'
      ? `BharatBiz AI (Indore): आपकी शिकायत (${localityName}) दर्ज हो गई है। ट्रैकिंग कोड: ${trackingCode}। स्थिति देखें: ${trackUrl}`
      : `BharatBiz AI (Indore): Your civic report (${localityName}) is registered. Tracking Code: ${trackingCode}. Track status: ${trackUrl}`;

  let lastErrorHint: string | undefined;

  // Option 1: Twilio SMS API (primary when configured in .env)
  if (isTwilioConfigured()) {
    const twilioRes = await sendTwilioSms({
      toE164: `+91${cleanDigits}`,
      body: message,
    });
    if (twilioRes.ok) {
      return {
        requested: true,
        delivered: true,
        mode: 'twilio',
        masked_phone: masked,
        preview_message: message,
        message_sid: twilioRes.sid,
        sent_at: new Date().toISOString(),
      };
    }
    lastErrorHint = twilioRes.errorHint;
  }

  // Option 2: Fast2SMS (fallback if configured in .env)
  const fast2smsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2smsKey) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          message,
          language: lang === 'hi' ? 'unicode' : 'english',
          numbers: cleanDigits,
        }),
      });
      if (res.ok) {
        return {
          requested: true,
          delivered: true,
          mode: 'fast2sms',
          masked_phone: masked,
          preview_message: message,
          sent_at: new Date().toISOString(),
        };
      }
      lastErrorHint = `Fast2SMS returned HTTP ${res.status}`;
    } catch {
      lastErrorHint = 'Fast2SMS request failed.';
    }
  }

  // Honest simulated demo SMS preview when no SMS gateway key is configured or delivery failed
  return {
    requested: true,
    delivered: false,
    mode: 'simulated_demo',
    masked_phone: masked,
    preview_message: message,
    error_hint:
      lastErrorHint ||
      'TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER (or TWILIO_MESSAGING_SERVICE_SID) are not set in .env.',
    sent_at: new Date().toISOString(),
  };
}
