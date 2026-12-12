import http from 'node:http';
import { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAiSystemInstruction,
  classifyGeminiError,
  createExpressApp,
  FALLBACK_AI_MODEL,
  normalizeChatHistory,
  validateAiChatPayload,
  PRIMARY_AI_MODEL,
  ServerDependencies,
} from './server';

let activeServer: http.Server | null = null;

async function startTestServer(deps: ServerDependencies = {}): Promise<string> {
  const app = createExpressApp(deps);
  activeServer = http.createServer(app);
  await new Promise<void>((resolve) => activeServer!.listen(0, '127.0.0.1', resolve));
  const addr = activeServer.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

afterEach(async () => {
  if (activeServer) {
    await new Promise<void>((resolve) => activeServer!.close(() => resolve()));
    activeServer = null;
  }
});

describe('CRITICAL AI Backend Pipeline (Local/Simulated Tests)', () => {
  it('normalizes chat history to strict user/model alternation', () => {
    const normalized = normalizeChatHistory([
      { role: 'model', text: 'leading model should drop' },
      { role: 'user', text: 'hello' },
      { role: 'user', text: 'duplicate user should drop' },
      { role: 'model', text: 'hi there' },
      { role: 'user', text: 'trailing failed user should drop' },
    ]);

    expect(normalized).toEqual([
      { role: 'user', text: 'hello' },
      { role: 'model', text: 'hi there' },
    ]);
  });

  it('validates and normalizes untrusted AI chat API payloads', () => {
    expect(validateAiChatPayload({ message: '  Habari  ', language: 'sw', contextCity: ' Mbeya ' })).toMatchObject({
      ok: true,
      value: { message: 'Habari', language: 'sw', contextCity: 'Mbeya', history: [] },
    });
    expect(validateAiChatPayload({ message: 'Hello', responseLanguage: 'xx' })).toMatchObject({
      ok: false,
      errorCode: 'AI_INVALID_LANGUAGE',
    });
    expect(validateAiChatPayload({ message: 'Hello', contextCity: { city: 'Mbeya' } })).toMatchObject({
      ok: false,
      errorCode: 'AI_INVALID_CONTEXT',
    });
    expect(validateAiChatPayload({ message: 'Hello', history: 'not-an-array' })).toMatchObject({
      ok: false,
      errorCode: 'AI_INVALID_HISTORY',
    });
    expect(validateAiChatPayload({
      message: 'Hello',
      history: Array.from({ length: 41 }, () => ({ role: 'user', text: 'hello' })),
    })).toMatchObject({ ok: false, errorCode: 'AI_INVALID_HISTORY' });
    expect(validateAiChatPayload({ message: '   ' })).toMatchObject({
      ok: false,
      errorCode: 'AI_INVALID_MESSAGE',
    });
  });

  it('builds system instructions for English, Kiswahili, and French', () => {
    expect(buildAiSystemInstruction('en', 'Dar es Salaam')).toContain('English');
    expect(buildAiSystemInstruction('sw', 'Arusha')).toContain('Kiswahili');
    expect(buildAiSystemInstruction('fr', 'Kigali')).toContain('French');
  });

  it('classifies Gemini error conditions safely without exposing secrets', () => {
    expect(classifyGeminiError(new Error('AI_KEY_MISSING')).errorCode).toBe('AI_KEY_MISSING');
    expect(classifyGeminiError({ status: 403, message: 'API_KEY_INVALID for AIzaFakeSecret' })).toMatchObject({
      httpStatus: 503,
      errorCode: 'AI_KEY_INVALID',
    });
    expect(classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED' })).toMatchObject({
      httpStatus: 429,
      errorCode: 'AI_QUOTA_EXCEEDED',
    });
    expect(classifyGeminiError(new Error('AI_TIMEOUT'))).toMatchObject({
      httpStatus: 503,
      errorCode: 'AI_UNREACHABLE',
    });
    expect(classifyGeminiError({ status: 500, message: 'Internal provider failure' })).toMatchObject({
      httpStatus: 502,
      errorCode: 'AI_PROVIDER_ERROR',
    });
    expect(classifyGeminiError({ status: 503, message: 'Service Unavailable' })).toMatchObject({
      httpStatus: 503,
      errorCode: 'AI_UNREACHABLE',
    });
  });

  it('rejects unauthenticated and forged-token requests via real Firebase verifyIdToken', async () => {
    const baseUrl = await startTestServer({ isConfigured: () => false });

    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthJson = await healthRes.json();
    expect(healthRes.status).toBe(200);
    expect(healthJson).toEqual({
      status: 'ok',
      service: 'critical-super-app',
      aiConfigured: false,
      authConfigured: true,
    });

    const unauthRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Habari' }),
    });
    expect(unauthRes.status).toBe(401);
    expect((await unauthRes.json()).errorCode).toBe('AUTH_REQUIRED');

    const forgedRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer forged.jwt.payload',
      },
      body: JSON.stringify({ message: 'Habari', uid: 'spoofed' }),
    });
    expect(forgedRes.status).toBe(401);
    expect((await forgedRes.json()).errorCode).toBe('AUTH_INVALID_TOKEN');
  });

  it('retries primary on 503 and falls back to fallback model when primary stays 503', async () => {
    const modelsTried: string[] = [];
    const baseUrl = await startTestServer({
      verifyIdToken: async () => ({ uid: 'u-503', email: 'u503@example.com', email_verified: true }),
      sleep: async () => {},
      generateAiReply: async ({ model }) => {
        modelsTried.push(model);
        if (model === PRIMARY_AI_MODEL) {
          const err = new Error('The model is currently experiencing high demand') as Error & { status?: number };
          err.status = 503;
          throw err;
        }
        return 'Recovered via fallback model';
      },
    });

    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid',
      },
      body: JSON.stringify({ message: 'Hello', responseLanguage: 'en' }),
    });

    expect(res.status).toBe(200);
    expect((await res.json()).reply).toBe('Recovered via fallback model');
    expect(modelsTried).toEqual([PRIMARY_AI_MODEL, PRIMARY_AI_MODEL, FALLBACK_AI_MODEL]);
  });

  it('enforces verified email, input validation, language forwarding, model fallback, and per-user rate limiting', async () => {
    const observedCalls: { model: string; systemInstruction: string; historyLen: number }[] = [];

    const baseUrl = await startTestServer({
      verifyIdToken: async (token) => {
        if (token === 'unverified') {
          return { uid: 'u-unverified', email: 'u@example.com', email_verified: false };
        }
        return { uid: 'u-verified', email: 'v@example.com', email_verified: true };
      },
      sleep: async () => {},
      generateAiReply: async ({ model, systemInstruction, history }) => {
        observedCalls.push({ model, systemInstruction, historyLen: history.length });
        if (model === PRIMARY_AI_MODEL) {
          const err = new Error('Model not found') as Error & { status?: number };
          err.status = 404;
          throw err;
        }
        return `Mock fallback response from ${model}`;
      },
    });

    // Unverified email rejected
    const unverifiedRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer unverified',
      },
      body: JSON.stringify({ message: 'Hello' }),
    });
    expect(unverifiedRes.status).toBe(403);
    expect((await unverifiedRes.json()).errorCode).toBe('AUTH_EMAIL_UNVERIFIED');

    // Empty input rejected
    const emptyRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer verified',
      },
      body: JSON.stringify({ message: '   ' }),
    });
    expect(emptyRes.status).toBe(400);
    expect((await emptyRes.json()).errorCode).toBe('AI_INVALID_MESSAGE');

    // Language forwarding + 404 fallback check (sw -> Kiswahili)
    const swRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer verified',
      },
      body: JSON.stringify({
        message: 'Habari za leo?',
        language: 'en',
        responseLanguage: 'sw',
        contextCity: 'Arusha',
        history: [{ role: 'user', text: 'orphaned turn' }],
      }),
    });
    expect(swRes.status).toBe(200);
    const swJson = await swRes.json();
    expect(swJson.reply).toContain(FALLBACK_AI_MODEL);
    expect(observedCalls[0].model).toBe(PRIMARY_AI_MODEL);
    expect(observedCalls[1].model).toBe(FALLBACK_AI_MODEL);
    expect(observedCalls[1].systemInstruction).toContain('Kiswahili');
    expect(observedCalls[1].historyLen).toBe(0);

    // Burst rate limit triggers after 5 requests in 30s (we already sent 2 for u-verified: empty + sw)
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`${baseUrl}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer verified',
        },
        body: JSON.stringify({ message: `Turn ${i}`, responseLanguage: 'fr' }),
      });
      expect(res.status).toBe(200);
    }

    const limitedRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer verified',
      },
      body: JSON.stringify({ message: 'Should be rate limited' }),
    });
    expect(limitedRes.status).toBe(429);
    expect((await limitedRes.json()).errorCode).toBe('AI_RATE_LIMITED');
  });
});
