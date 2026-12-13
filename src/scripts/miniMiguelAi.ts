import {
  answerQuestion,
  getTopicExtras,
  type BotReply,
  type MiniMiguelMood,
} from '../data/miniMiguelKnowledge';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export type AiSource = 'cloud-free' | 'local';

export interface AiResponse {
  reply: BotReply;
  source: AiSource;
  provider?: string;
}

const DEFAULT_LIVE_ENDPOINT = 'https://mq-portfolio-ai.maqzdev.workers.dev';
const VALID_MOODS = new Set<MiniMiguelMood>(['idle', 'wave', 'happy', 'thinking', 'coding']);

let resolvedEndpointCache: string | null = null;

function isLocalDevHost(): boolean {
  const host = window.location.hostname;
  return host === '127.0.0.1' || host === 'localhost';
}

function getOverrideEndpoint(): string {
  const win = window as unknown as {
    __MQ_AI_URL__?: string;
    __MINI_MIGUEL_AI_URL__?: string;
  };
  const fromWindow = win.__MQ_AI_URL__ || win.__MINI_MIGUEL_AI_URL__;
  if (typeof fromWindow === 'string' && fromWindow.trim()) return fromWindow.trim();

  try {
    const stored =
      localStorage.getItem('mq-ai-endpoint') || localStorage.getItem('mm-ai-endpoint');
    if (stored?.trim()) return stored.trim();
  } catch {
    // Ignore storage errors
  }
  return '';
}

function getMetaEndpoint(): string {
  const meta =
    document.querySelector<HTMLMetaElement>('meta[name="mq-ai-endpoint"]') ||
    document.querySelector<HTMLMetaElement>('meta[name="mini-miguel-ai"]');
  if (meta?.content?.trim()) return meta.content.trim();
  return DEFAULT_LIVE_ENDPOINT;
}

function toHealthUrl(endpoint: string): string {
  if (endpoint === '/__mq-ai') return '/__mq-ai';
  try {
    const url = new URL(endpoint, window.location.origin);
    if (url.pathname === '/' || url.pathname === '') {
      url.pathname = '/health';
    } else if (url.pathname.endsWith('/api/chat')) {
      url.pathname = url.pathname.replace(/\/api\/chat$/, '/api/health');
    } else if (!url.pathname.endsWith('/health')) {
      url.pathname = `${url.pathname.replace(/\/$/, '')}/health`;
    }
    return url.toString();
  } catch {
    return endpoint;
  }
}

async function checkHealth(
  endpoint: string,
  timeoutMs = 3500,
): Promise<{ configured: boolean; provider?: string }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(toHealthUrl(endpoint), {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) return { configured: false };
    const data = (await res.json()) as { configured?: boolean; provider?: string };
    return { configured: Boolean(data?.configured), provider: data?.provider };
  } catch {
    return { configured: false };
  } finally {
    window.clearTimeout(timeout);
  }
}

function getActiveEndpoint(): string {
  const override = getOverrideEndpoint();
  if (override) return override;
  if (resolvedEndpointCache) return resolvedEndpointCache;
  return getMetaEndpoint();
}

function parseMood(raw: unknown, fallback: MiniMiguelMood): MiniMiguelMood {
  return typeof raw === 'string' && VALID_MOODS.has(raw as MiniMiguelMood)
    ? (raw as MiniMiguelMood)
    : fallback;
}

export async function probeAiEndpoint(): Promise<{ configured: boolean; provider?: string }> {
  const override = getOverrideEndpoint();
  if (override) {
    const check = await checkHealth(override);
    resolvedEndpointCache = override;
    return check.configured ? check : { configured: true };
  }

  if (isLocalDevHost()) {
    const localCheck = await checkHealth('/__mq-ai', 1500);
    if (localCheck.configured) {
      resolvedEndpointCache = '/__mq-ai';
      return localCheck;
    }
  }

  const liveEndpoint = getMetaEndpoint();
  if (liveEndpoint) {
    const liveCheck = await checkHealth(liveEndpoint, 4000);
    if (liveCheck.configured) {
      resolvedEndpointCache = liveEndpoint;
      return liveCheck;
    }
  }

  return { configured: false };
}

async function askLiveAiEndpoint(
  endpoint: string,
  query: string,
  en: boolean,
  history: ChatTurn[],
): Promise<{ reply: BotReply; provider?: string } | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: query,
        lang: en ? 'en' : 'es',
        history: history.slice(-6),
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      fallback?: boolean;
      text?: string;
      mood?: string;
      topic?: string;
      provider?: string;
    };
    if (data?.fallback || !data?.text || typeof data.text !== 'string') return null;
    const extras = getTopicExtras(data.topic, en);
    return {
      provider: data.provider,
      reply: {
        id: data.topic || 'ai-reply',
        mood: parseMood(data.mood, 'happy'),
        text: data.text.trim().slice(0, 560),
        links: extras.links,
        followUps: extras.followUps,
      },
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function resolveMiniMiguelReply(
  query: string,
  en: boolean,
  history: ChatTurn[],
): Promise<AiResponse> {
  const endpoint = getActiveEndpoint();
  if (endpoint) {
    const live = await askLiveAiEndpoint(endpoint, query, en, history);
    if (live) {
      return { reply: live.reply, source: 'cloud-free', provider: live.provider };
    }
  }

  return { reply: answerQuestion(query, en), source: 'local' };
}
