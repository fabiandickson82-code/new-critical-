import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

export const PRIMARY_AI_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_AI_MODEL = 'gemini-3.1-flash-lite';
const AI_REQUEST_TIMEOUT_MS = 12_000;
const AI_RETRY_BASE_DELAY_MS = 450;

interface FirebaseClientConfig {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<FirebaseClientConfig>;
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId is missing or unconfigured in firebase-applet-config.json.');
  }
  return parsed.projectId;
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
const adminAuth = getAuth(adminApp);

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  sw: 'Kiswahili (Swahili)',
  fr: 'French',
};

/**
 * In-memory sliding-window rate limiter keyed by verified user UID (or IP pre-auth).
 */
export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  consume(key: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const cutoff = now - this.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, active);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    active.push(now);
    this.buckets.set(key, active);

    if (this.buckets.size > 2000) {
      for (const [bucketKey, timestamps] of this.buckets.entries()) {
        const recent = timestamps.filter((ts) => ts > cutoff);
        if (recent.length === 0) {
          this.buckets.delete(bucketKey);
        } else {
          this.buckets.set(bucketKey, recent);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSec: 0,
    };
  }
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('AI_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Ensures Gemini chat history starts with 'user', alternates strictly
 * ('user' -> 'model'), and ends with 'model' prior to sendMessage().
 */
export function normalizeChatHistory(rawHistory: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(rawHistory)) return [];

  const filtered: ChatHistoryTurn[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as { role?: unknown; text?: unknown };
    if (
      (candidate.role !== 'user' && candidate.role !== 'model') ||
      typeof candidate.text !== 'string'
    ) {
      continue;
    }
    const text = candidate.text.trim().slice(0, 1500);
    if (!text) continue;

    if (filtered.length === 0 && candidate.role !== 'user') {
      continue;
    }

    const last = filtered[filtered.length - 1];
    if (last && last.role === candidate.role) {
      // Skip duplicate adjacent roles rather than breaking Gemini turn alternation
      continue;
    }

    filtered.push({ role: candidate.role, text });
  }

  // History passed to ai.chats.create must end on a 'model' turn before sendMessage()
  if (filtered.length > 0 && filtered[filtered.length - 1].role === 'user') {
    filtered.pop();
  }

  return filtered.slice(-10);
}

export function buildAiSystemInstruction(targetLangCode: string, contextCity: string): string {
  const safeLang = LANGUAGE_NAMES[targetLangCode] || 'English';
  const safeCity = contextCity.trim().slice(0, 80) || 'Dar es Salaam';
  return [
    `You are CRITICAL Assistant, the built-in AI helper inside CRITICAL — an African Super App starting in Tanzania and expanding across East Africa.`,
    `You MUST respond in ${safeLang} unless the user explicitly asks you in their message to reply in English, Kiswahili, or French.`,
    `User location context: ${safeCity}, East Africa.`,
    `Help users with local commerce pricing (TZS / KES / USD), English/Kiswahili/French translation, East African business tips, digital services guidance (mobile money, electricity tokens, transit), and finding creators or communities on CRITICAL.`,
    `Preserve proper names and brand names accurately. Keep answers concise, practical, respectful, and under 180 words unless detailed steps are requested.`,
  ].join(' ');
}

export interface ValidatedAiChatPayload {
  message: string;
  language: string;
  contextCity: string;
  history: ChatHistoryTurn[];
}

/**
 * Validate untrusted API input once at the boundary and return only normalized values.
 * Unknown properties are ignored for backwards compatibility with existing clients.
 */
export function validateAiChatPayload(input: unknown):
  | { ok: true; value: ValidatedAiChatPayload }
  | { ok: false; errorCode: 'AI_INVALID_MESSAGE' | 'AI_INVALID_LANGUAGE' | 'AI_INVALID_HISTORY' | 'AI_INVALID_CONTEXT' } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errorCode: 'AI_INVALID_MESSAGE' };
  }

  const body = input as Record<string, unknown>;
  if (
    typeof body.message !== 'string' ||
    body.message.trim().length === 0 ||
    body.message.trim().length > 2000
  ) {
    return { ok: false, errorCode: 'AI_INVALID_MESSAGE' };
  }

  const requestedLanguage = body.responseLanguage ?? body.language ?? 'en';
  if (
    typeof requestedLanguage !== 'string' ||
    !Object.prototype.hasOwnProperty.call(LANGUAGE_NAMES, requestedLanguage)
  ) {
    return { ok: false, errorCode: 'AI_INVALID_LANGUAGE' };
  }

  if (body.contextCity !== undefined && body.contextCity !== null && typeof body.contextCity !== 'string') {
    return { ok: false, errorCode: 'AI_INVALID_CONTEXT' };
  }

  if (body.history !== undefined && body.history !== null) {
    if (!Array.isArray(body.history) || body.history.length > 40) {
      return { ok: false, errorCode: 'AI_INVALID_HISTORY' };
    }
    for (const turn of body.history) {
      if (
        !turn ||
        typeof turn !== 'object' ||
        Array.isArray(turn) ||
        !['user', 'model'].includes(String((turn as Record<string, unknown>).role)) ||
        typeof (turn as Record<string, unknown>).text !== 'string'
      ) {
        return { ok: false, errorCode: 'AI_INVALID_HISTORY' };
      }
    }
  }

  return {
    ok: true,
    value: {
      message: body.message.trim(),
      language: requestedLanguage,
      contextCity: typeof body.contextCity === 'string' && body.contextCity.trim()
        ? body.contextCity.trim().slice(0, 80)
        : 'Dar es Salaam',
      history: normalizeChatHistory(body.history ?? []),
    },
  };
}

export interface ClassifiedAiError {
  httpStatus: number;
  errorCode:
    | 'AI_KEY_MISSING'
    | 'AI_KEY_INVALID'
    | 'AI_QUOTA_EXCEEDED'
    | 'AI_PROVIDER_ERROR'
    | 'AI_UNREACHABLE';
  error: string;
  providerStatus?: number;
}

export function isTransientAiError(err: unknown): boolean {
  const anyErr = err as { status?: unknown; message?: unknown } | null;
  const status = typeof anyErr?.status === 'number' ? anyErr.status : undefined;
  const msg = typeof anyErr?.message === 'string' ? anyErr.message : '';
  const lower = msg.toLowerCase();

  if (msg === 'AI_KEY_MISSING') return false;
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) {
    return false;
  }

  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }

  return (
    msg === 'AI_TIMEOUT' ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('high demand') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed')
  );
}

export function classifyGeminiError(err: unknown): ClassifiedAiError {
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown } | null;
  const msg = typeof anyErr?.message === 'string' ? anyErr.message : '';
  const lower = msg.toLowerCase();
  const status = typeof anyErr?.status === 'number' ? anyErr.status : undefined;

  if (msg === 'AI_KEY_MISSING') {
    return {
      httpStatus: 503,
      errorCode: 'AI_KEY_MISSING',
      error: 'AI Assistant requires GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied')
  ) {
    return {
      httpStatus: 503,
      errorCode: 'AI_KEY_INVALID',
      error: 'The configured AI service key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      providerStatus: status,
    };
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      httpStatus: 429,
      errorCode: 'AI_QUOTA_EXCEEDED',
      error: 'AI provider quota has been reached right now. Please try again later.',
      providerStatus: status,
    };
  }

  if (
    status === 503 ||
    status === 504 ||
    msg === 'AI_TIMEOUT' ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed') ||
    lower.includes('network')
  ) {
    return {
      httpStatus: 503,
      errorCode: 'AI_UNREACHABLE',
      error: 'Unable to reach CRITICAL AI right now. Please try again in a moment.',
      providerStatus: status,
    };
  }

  if (status && status >= 400 && status < 600) {
    return {
      httpStatus: 502,
      errorCode: 'AI_PROVIDER_ERROR',
      error: 'The AI service could not complete this request. Please try again.',
      providerStatus: status,
    };
  }

  return {
    httpStatus: 503,
    errorCode: 'AI_UNREACHABLE',
    error: 'Unable to reach CRITICAL AI right now. Please try again in a moment.',
    providerStatus: status,
  };
}

export interface ServerDependencies {
  verifyIdToken?: (token: string) => Promise<{ uid: string; email?: string; email_verified?: boolean }>;
  generateAiReply?: (params: {
    model: string;
    systemInstruction: string;
    history: ChatHistoryTurn[];
    message: string;
  }) => Promise<string | undefined>;
  isConfigured?: () => boolean;
  sleep?: (ms: number) => Promise<void>;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function defaultGenerateAiReply(params: {
  model: string;
  systemInstruction: string;
  history: ChatHistoryTurn[];
  message: string;
}): Promise<string | undefined> {
  const ai = getGeminiClient();
  const chat = ai.chats.create({
    model: params.model,
    config: {
      systemInstruction: params.systemInstruction,
      ...(params.model === PRIMARY_AI_MODEL
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    },
    ...(params.history.length > 0
      ? {
          history: params.history.map((turn) => ({
            role: turn.role,
            parts: [{ text: turn.text }],
          })),
        }
      : {}),
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), AI_REQUEST_TIMEOUT_MS);
    timer.unref?.();
  });

  const response = await Promise.race([
    chat.sendMessage({ message: params.message }),
    timeoutPromise,
  ]);

  return response.text?.trim();
}

export function createExpressApp(deps: ServerDependencies = {}) {
  const verifyToken = deps.verifyIdToken ?? ((token: string) => adminAuth.verifyIdToken(token));
  const generateReply = deps.generateAiReply ?? defaultGenerateAiReply;
  const checkAiConfigured = deps.isConfigured ?? isGeminiConfigured;
  const waitMs = deps.sleep ?? defaultSleep;

  const preAuthIpLimiter = new SlidingWindowLimiter(60, 60_000);
  const aiUserBurstLimiter = new SlidingWindowLimiter(5, 30_000);
  const aiUserWindowLimiter = new SlidingWindowLimiter(20, 10 * 60_000);

  async function requireFirebaseAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const ipLimit = preAuthIpLimiter.consume(getClientIp(req));
    if (!ipLimit.allowed) {
      res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
      res.status(429).json({
        errorCode: 'AI_RATE_LIMITED',
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        errorCode: 'AUTH_REQUIRED',
        error: 'Authentication required. Please sign in to continue.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      res.status(401).json({
        errorCode: 'AUTH_INVALID_TOKEN',
        error: 'Invalid or expired authentication token.',
      });
      return;
    }

    try {
      const decoded = await verifyToken(token);
      if (decoded.email_verified !== true) {
        res.status(403).json({
          errorCode: 'AUTH_EMAIL_UNVERIFIED',
          error: 'A verified email account is required.',
        });
        return;
      }

      // Derive authenticated identity strictly from the verified Firebase token
      req.authUser = {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email : null,
        emailVerified: true,
      };
      next();
    } catch {
      res.status(401).json({
        errorCode: 'AUTH_INVALID_TOKEN',
        error: 'Invalid or expired authentication token.',
      });
    }
  }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'critical-super-app',
      aiConfigured: checkAiConfigured(),
      authConfigured: Boolean(firebaseProjectId),
    });
  });

  app.get('/api/auth/session', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      uid: req.authUser!.uid,
      emailVerified: req.authUser!.emailVerified,
    });
  });

  app.post('/api/ai/chat', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.uid;

    const burst = aiUserBurstLimiter.consume(uid);
    if (!burst.allowed) {
      res.setHeader('Retry-After', String(burst.retryAfterSec));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        errorCode: 'AI_RATE_LIMITED',
        error: 'Too many AI requests. Please wait a moment before sending another message.',
      });
      return;
    }

    const windowQuota = aiUserWindowLimiter.consume(uid);
    res.setHeader('X-RateLimit-Remaining', String(windowQuota.remaining));
    if (!windowQuota.allowed) {
      res.setHeader('Retry-After', String(windowQuota.retryAfterSec));
      res.status(429).json({
        errorCode: 'AI_RATE_LIMITED',
        error: 'Rate limit reached. Please wait a few minutes before sending more requests.',
      });
      return;
    }

    try {
      const validation = validateAiChatPayload(req.body);
      if (!validation.ok) {
        const messages: Record<typeof validation.errorCode, string> = {
          AI_INVALID_MESSAGE: 'Please provide a valid message between 1 and 2000 characters.',
          AI_INVALID_LANGUAGE: 'Supported response languages are English, Kiswahili, and French.',
          AI_INVALID_HISTORY: 'Chat history must contain at most 40 valid user/model turns.',
          AI_INVALID_CONTEXT: 'The city context must be a text value.',
        };
        res.status(400).json({
          errorCode: validation.errorCode,
          error: messages[validation.errorCode],
        });
        return;
      }

      const { message, language: rawTargetLang, contextCity: safeCity, history: safeHistory } = validation.value;
      const systemInstruction = buildAiSystemInstruction(rawTargetLang, safeCity);

      const runWithRetry = async (model: string): Promise<string | undefined> => {
        try {
          return await generateReply({
            model,
            systemInstruction,
            history: safeHistory,
            message: message.trim(),
          });
        } catch (firstErr) {
          const isTimeout = firstErr instanceof Error && firstErr.message === 'AI_TIMEOUT';
          if (isTransientAiError(firstErr) && !isTimeout) {
            await waitMs(AI_RETRY_BASE_DELAY_MS);
            return await generateReply({
              model,
              systemInstruction,
              history: safeHistory,
              message: message.trim(),
            });
          }
          throw firstErr;
        }
      };

      let reply: string | undefined;
      try {
        reply = await runWithRetry(PRIMARY_AI_MODEL);
      } catch (primaryErr) {
        const primaryStatus = (primaryErr as { status?: unknown } | null)?.status;
        if (primaryStatus === 404 || isTransientAiError(primaryErr)) {
          console.warn(
            'CRITICAL AI primary model fallback',
            JSON.stringify({
              fromModel: PRIMARY_AI_MODEL,
              toModel: FALLBACK_AI_MODEL,
              providerStatus: typeof primaryStatus === 'number' ? primaryStatus : null,
            }),
          );
          reply = await runWithRetry(FALLBACK_AI_MODEL);
        } else {
          throw primaryErr;
        }
      }

      if (!reply) {
        res.status(502).json({
          errorCode: 'AI_EMPTY_RESPONSE',
          error: 'The AI assistant returned an empty response.',
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(
        'CRITICAL AI chat error',
        JSON.stringify({
          uid,
          errorCode: classified.errorCode,
          providerStatus: classified.providerStatus ?? null,
        }),
      );

      res.status(classified.httpStatus).json({
        errorCode: classified.errorCode,
        error: classified.error,
      });
    }
  });

  // Safe JSON parse & unhandled route error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server request error:', err instanceof Error ? err.message : 'unknown');
    res.status(400).json({
      errorCode: 'GENERIC_ERROR',
      error: 'Unable to process this request.',
    });
  });

  return app;
}

export async function startServer() {
  const app = createExpressApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CRITICAL server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer().catch((err) => {
    console.error('Failed to start CRITICAL server:', err);
    process.exit(1);
  });
}
