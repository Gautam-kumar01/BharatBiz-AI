export interface SmsDispatchResult {
  requested: boolean;
  delivered: boolean;
  mode: 'fast2sms' | 'twilio' | 'simulated_demo' | 'none';
  masked_phone?: string;
  preview_message?: string;
  sent_at?: string;
}

export function maskIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '******';
  return `+91 ******${digits.slice(-4)}`;
}

export async function sendSmsConfirmation(params: {
  phone?: string;
  trackingCode: string;
  localityName: string;
  lang: 'en' | 'hi';
}): Promise<SmsDispatchResult> {
  const { phone, trackingCode, localityName, lang } = params;
  if (!phone) {
    return { requested: false, delivered: false, mode: 'none' };
  }

  const cleanDigits = phone.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
    return { requested: false, delivered: false, mode: 'none' };
  }

  const masked = maskIndianPhone(cleanDigits);
  const message =
    lang === 'hi'
      ? `BharatBiz AI (Indore): आपकी शिकायत (${localityName}) दर्ज हो गई है। ट्रैकिंग कोड: ${trackingCode}। स्थिति देखने के लिए /track/${trackingCode} खोलें।`
      : `BharatBiz AI (Indore): Your civic report (${localityName}) is registered. Tracking Code: ${trackingCode}. Track status at /track/${trackingCode}`;

  // Option 1: Fast2SMS (if configured in .env)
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
    } catch {
      // fall through to simulated preview
    }
  }

  // Option 2: Twilio (if configured in .env)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const form = new URLSearchParams({
        To: `+91${cleanDigits}`,
        From: twilioFrom,
        Body: message,
      });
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
      if (res.ok) {
        return {
          requested: true,
          delivered: true,
          mode: 'twilio',
          masked_phone: masked,
          preview_message: message,
          sent_at: new Date().toISOString(),
        };
      }
    } catch {
      // fall through to simulated preview
    }
  }

  // Honest simulated demo SMS preview when no SMS gateway key is configured
  return {
    requested: true,
    delivered: false,
    mode: 'simulated_demo',
    masked_phone: masked,
    preview_message: message,
    sent_at: new Date().toISOString(),
  };
}
