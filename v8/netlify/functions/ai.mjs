/* NEXUS V8 · 智谱 GLM 服务端代理（Netlify Function）
 * 密钥只从 Netlify 环境变量 ZHIPU_API_KEY 读取，绝不下发到浏览器。
 * 部署：Netlify UI → Site settings → Environment variables → ZHIPU_API_KEY
 */
const DEFAULT_MODEL = 'glm-4-flash';
const MODELS = new Set(['glm-4-flash', 'glm-4.5-flash', 'glm-4.7-flash', 'glm-4']);
const DEFAULT_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const SYSTEM_PROMPT = '你是 NEXUS 的 AI 外脑。回答要具体、可执行，先给结论再给步骤；不确定时明确说不确定，不编造事实。用中文回答。';
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT = 20;
const rateBuckets = new Map();

function json(status, payload, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Origin'
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function originAllowed(req, origin) {
  if (!origin) return true;
  const ownOrigin = new URL(req.url).origin;
  if (origin === ownOrigin) return true;
  const list = String(process.env.AI_ALLOWED_ORIGINS || '')
    .split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean);
  return list.includes(origin.replace(/\/$/, ''));
}

function checkRate(ip) {
  const now = Date.now();
  const prev = (rateBuckets.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (prev.length >= RATE_LIMIT) {
    rateBuckets.set(ip, prev);
    return false;
  }
  prev.push(now);
  rateBuckets.set(ip, prev);
  return true;
}

function cleanMessages(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 12) throw new Error('messages 必须是 1–12 条');
  let total = 0;
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = String(item.role || '').trim();
    if (role !== 'user' && role !== 'assistant') continue;
    if (typeof item.content !== 'string') continue;
    const content = item.content.trim();
    if (!content || content.length > 4000) continue;
    total += content.length;
    if (total > 12000) throw new Error('对话内容过长');
    out.push({ role, content });
  }
  if (!out.length) throw new Error('没有有效消息');
  return [{ role: 'system', content: SYSTEM_PROMPT }].concat(out);
}

export default async function handler(req) {
  const origin = req.headers.get('origin') || '';

  if (req.method === 'OPTIONS') {
    if (!originAllowed(req, origin)) return json(403, { error: { message: 'origin not allowed' } });
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': origin || '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Vary': 'Origin'
      }
    });
  }

  if (req.method === 'GET') {
    return json(200, { ok: true, configured: Boolean(process.env.ZHIPU_API_KEY), model: DEFAULT_MODEL, mode: 'netlify' }, origin);
  }

  if (req.method !== 'POST') return json(405, { error: { message: 'method not allowed' } }, origin);
  if (!originAllowed(req, origin)) return json(403, { error: { message: 'origin not allowed' } }, origin);

  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('client-ip') || 'unknown').split(',')[0].trim();
  if (!checkRate(ip)) return json(429, { error: { message: '请求过于频繁，请稍后再试', code: 'rate_limit' } }, origin);

  const key = String(process.env.ZHIPU_API_KEY || '').trim();
  if (!key) return json(503, { error: { message: '服务端尚未配置 ZHIPU_API_KEY', code: 'no_key' } }, origin);

  let payload;
  try {
    const raw = await req.text();
    if (!raw || raw.length > 32 * 1024) throw new Error('请求体为空或过大');
    payload = JSON.parse(raw);
  } catch (e) {
    return json(400, { error: { message: '请求体不是合法 JSON', code: 'bad_json' } }, origin);
  }

  let messages;
  try {
    messages = cleanMessages(payload.messages);
  } catch (e) {
    return json(422, { error: { message: e.message, code: 'bad_request' } }, origin);
  }

  const model = MODELS.has(String(payload.model || '')) ? String(payload.model) : DEFAULT_MODEL;
  const temperature = Math.max(0, Math.min(1, Number(payload.temperature) || 0.6));
  const maxTokens = Math.max(256, Math.min(2048, parseInt(payload.max_tokens, 10) || 1024));
  const endpoint = String(process.env.ZHIPU_ENDPOINT || DEFAULT_ENDPOINT).trim() || DEFAULT_ENDPOINT;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': 'Bearer ' + key
      },
      body: JSON.stringify({ model, messages, stream: false, temperature, max_tokens: maxTokens }),
      signal: controller.signal
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      return json(upstream.status, { error: { message: '模型服务返回错误', code: 'upstream_http_' + upstream.status } }, origin);
    }
    let data;
    try { data = JSON.parse(text); } catch (e) {
      return json(502, { error: { message: '上游返回了非 JSON 内容', code: 'upstream_bad_json' } }, origin);
    }
    return json(200, data, origin);
  } catch (e) {
    return json(502, { error: { message: '无法连接模型服务', code: e && e.name === 'AbortError' ? 'timeout' : 'upstream_unreachable' } }, origin);
  } finally {
    clearTimeout(timer);
  }
}
