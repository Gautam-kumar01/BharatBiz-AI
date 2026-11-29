import { NextResponse } from 'next/server';
import { getSmsProviderMode } from '@/lib/sms';
import { isNeonConfigured } from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'bharatbiz-ai-prototype',
    database_mode: isNeonConfigured() ? 'neon-postgresql' : 'local-json-fallback',
    ai_provider_mode: process.env.GEMINI_API_KEY
      ? 'external-with-deterministic-fallback'
      : 'deterministic-rules-fallback',
    sms_provider_mode: getSmsProviderMode(),
    timestamp: new Date().toISOString(),
  });
}
