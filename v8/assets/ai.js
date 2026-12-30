/* NEXUS V9 · AI 外脑：本地规则 + 可配置 OpenAI 兼容接口 */
(function () {
  'use strict';

  const CFG_KEY = 'nexus.ai.config.v8';
  const CHAT_KEY = 'nexus.ai.chats.v8';
  const ZHIPU_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
  const LOCAL_PROXY = 'http://127.0.0.1:8767/api/ai';
  const WELCOME = '本地引擎已就绪。你可以直接问一个具体问题，或从右侧的 Prompt 兵工厂选一个模板。\n\n智谱 GLM 已接入站内服务端代理，Key 不会出现在浏览器；需要真实模型时，选择「智谱 GLM · 站内代理」再发送即可。';

  const PROXY_TIMEOUT_MS = 5000;

  const state = { chats: [], currentId: null, busy: false, cfg: null, controller: null, abortReason: '', lastRequest: null, proxyReady: null, proxyConfigured: null, proxyPromise: null };
  let settingsRelease = null;

  function $(id) { return document.getElementById(id); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function nowLabel() { return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }); }
  function defaultProxyEndpoint() {
    if (location.protocol === 'file:') return LOCAL_PROXY;
    if (/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)) return LOCAL_PROXY;
    return './api/ai';
  }

  function b64Encode(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }
  function b64Decode(text) {
    try {
      const binary = atob(text);
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) { return ''; }
  }

  function defaultConfig() {
    return { provider: 'zhipu', endpoint: ZHIPU_ENDPOINT, model: 'glm-4-flash', key: '', proxyEndpoint: defaultProxyEndpoint() };
  }
  function loadConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return defaultConfig();
      const parsed = JSON.parse(raw);
      return {
        provider: parsed.provider === 'custom' ? 'custom' : 'zhipu',
        endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint : ZHIPU_ENDPOINT,
        model: typeof parsed.model === 'string' ? parsed.model : 'glm-4-flash',
        key: parsed.key ? b64Decode(parsed.key) : '',
        proxyEndpoint: parsed.provider === 'custom' && typeof parsed.proxyEndpoint === 'string' && parsed.proxyEndpoint ? parsed.proxyEndpoint : defaultProxyEndpoint()
      };
    } catch (e) { return defaultConfig(); }
  }
  function saveConfig(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify({
        provider: cfg.provider,
        endpoint: cfg.endpoint,
        model: cfg.model,
        proxyEndpoint: cfg.proxyEndpoint || defaultProxyEndpoint(),
        key: cfg.provider === 'custom' && cfg.key ? b64Encode(cfg.key) : ''
      }));
      return true;
    } catch (e) { return false; }
  }

  function loadChats() {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(s => s && Array.isArray(s.messages)).slice(0, 12);
    } catch (e) { return []; }
  }
  function persistChats() {
    if (state.currentId) {
      const current = state.chats.find(s => s.id === state.currentId);
      if (current) {
        current.title = titleOf(current);
        current.time = nowLabel();
        current.updatedAt = Date.now();
        // 每个会话只留最近 24 条消息：这是容量策略，但过去是静默截断，
        // 用户长对话后以为历史还在。第一次截断时明确告知一次。
        if (current.messages.length > 24) {
          const dropped = current.messages.length - 24;
          if (!current.truncNoticed) {
            current.truncNoticed = true;
            window.Nexus && window.Nexus.toast('较长对话只保留最近 24 条消息，更早的 ' + dropped + ' 条已丢弃；需要留档请先导出。', '', 3800);
          }
        }
        current.messages = current.messages.slice(-24);
      }
    }
    state.chats = state.chats.slice(0, 12);
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(state.chats)); } catch (e) {}
  }
  function titleOf(session) {
    const firstUser = session.messages.find(m => m.role === 'user' && m.content.trim());
    if (!firstUser) return '新对话';
    const text = firstUser.content.replace(/\s+/g, ' ').trim();
    return text.length > 22 ? text.slice(0, 22) + '…' : text;
  }

  function newSession(activate) {
    const session = {
      id: uid(),
      title: '新对话',
      time: nowLabel(),
      updatedAt: Date.now(),
      messages: [{ role: 'assistant', content: WELCOME, local: true }]
    };
    state.chats.unshift(session);
    if (activate !== false) state.currentId = session.id;
    return session;
  }
  function getCurrent() {
    let current = state.chats.find(s => s.id === state.currentId);
    if (!current) {
      current = state.chats[0] || newSession(true);
      state.currentId = current.id;
    }
    return current;
  }

  function setStatus(text, kind) {
    const status = $('aiStatus');
    if (!status) return;
    const label = status.querySelector('span');
    if (label) label.textContent = text;
    status.classList.remove('ok', 'warn');
    if (kind === 'ok') status.classList.add('ok');
    if (kind === 'warn') status.classList.add('warn');
  }

  function isLocalRuntime() {
    return location.protocol === 'file:' || /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
  }

  function proxyUnavailableReply() {
    return isLocalRuntime()
      ? '本地 AI 代理没有启动。请在项目根目录运行 python server/ai_proxy.py，再回到本页重试；也可以先用「本地规则」模式。'
      : '线上 AI 代理不可达或尚未部署。请确认 Netlify 已部署 /api/ai 函数，并在环境变量里配置 ZHIPU_API_KEY。';
  }

  function proxyNoKeyReply() {
    return 'AI 代理已启动，但服务端还没有配置 ZHIPU_API_KEY。本地请把它写入 server/.env.local 后重启代理；线上请在 Netlify 环境变量里配置后重新部署。';
  }

  function applyProxyStatus(result) {
    const model = $('aiModel');
    if (!model || model.value !== 'zhipu') return;
    if (result && result.ready && result.configured) {
      setStatus('智谱 GLM · 站内代理', 'ok');
    } else if (result && result.ready) {
      setStatus('智谱 GLM · 代理未配置 Key', 'warn');
    } else {
      setStatus('智谱 GLM · 代理未启动', 'warn');
    }
  }

  // 只读探活：确定本地代理 / Netlify Function 是否可达。GET 不会消耗模型额度。
  function probeProxy(force) {
    if (!force && state.proxyPromise) return state.proxyPromise;
    const endpoint = defaultProxyEndpoint();
    const controller = new AbortController();
    const timer = setTimeout(() => {
      try { controller.abort('timeout'); } catch (e) {}
    }, PROXY_TIMEOUT_MS);
    state.proxyPromise = fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    }).then(async response => {
      let data = null;
      try { data = await response.json(); } catch (e) {}
      if (!response.ok) {
        const error = new Error('HTTP ' + response.status);
        error.status = response.status;
        throw error;
      }
      if (!data || !data.ok) throw new Error('代理返回异常');
      state.proxyReady = true;
      state.proxyConfigured = Boolean(data.configured);
      return { ready: true, configured: Boolean(data.configured) };
    }).catch(error => {
      state.proxyReady = false;
      state.proxyConfigured = null;
      return { ready: false, configured: null, error: error && error.message ? error.message : '网络错误' };
    }).finally(() => {
      clearTimeout(timer);
      state.proxyPromise = null;
    });
    return state.proxyPromise;
  }

  function ensureProxyReady() {
    if (state.proxyReady === true) {
      return Promise.resolve({ ready: true, configured: Boolean(state.proxyConfigured) });
    }
    return probeProxy(true);
  }

  function localReply(text) {
    const q = text.toLowerCase();
    if (/你好|hello|hi|在吗/.test(q)) {
      return '我在。当前是 NEXUS 本地规则引擎，不联网、不调用外部模型，因此适合做结构化思考和第一步拆解。\n\n你可以把问题说得更具体：目标是什么、已尝试过什么、卡在哪一步。';
    }
    if (/小红书|文案|种草|爆款/.test(q)) {
      return '给你一个可直接套用的结构：\n\n1）标题：用「具体场景 + 反差结果」制造好奇，例如「我把 3 个工具塞进一个网页后，效率反而变高了」。\n2）开头：先写读者正在经历的痛点，不要先自我介绍。\n3）正文：3 个可执行步骤，每步给一个细节或数字。\n4）结尾：一句轻量提问，引导评论，不要硬求关注。\n5）标签：3 个大词 + 2 个精准词，别堆 20 个。\n\n把产品名、目标人群和真实使用场景填进去，我可以继续帮你改成完整版本。';
    }
    if (/报错|错误|代码|debug|bug|异常|堆栈/.test(q)) {
      return '按这个顺序排查，通常比反复改代码更快：\n\n1）先读完整报错：第一个错误行、文件、行号、调用栈最上面一帧。\n2）做最小复现：把无关逻辑删掉，确认问题是数据、环境还是代码。\n3）检查边界：空值、undefined、数组越界、异步时序、编码与路径。\n4）再看依赖：版本、锁文件、环境变量、浏览器缓存。\n5）最后才改实现，并保留一条能复现的测试。\n\n把报错原文和最小代码片段贴出来，我可以给更具体的排查清单。';
    }
    if (/翻译|translate|英文|english/.test(q)) {
      return '翻译时先定三件事：受众、语气、术语。\n\n- 技术文档：保留 API、Promise、cache 等术语原词，优先准确。\n- 对外沟通：先直译出信息，再按英文习惯重写句子，不要逐字硬翻。\n- 中文长句：拆成主谓宾清晰的两到三句，避免一个句子套三个从句。\n\n把待翻译的原文贴进来，并说明给谁看，我可以按对应语域处理。';
    }
    if (/总结|摘要|提炼|长文|文章/.test(q)) {
      return '长文摘要建议分三层，不要只给一段泛泛的概述：\n\n1）一句话结论：作者最想让你相信什么。\n2）3–5 个支撑点：每个点带一个事实、数字或案例。\n3）反方与边界：作者没有说、但值得警惕的地方。\n\n如果原文超过 2000 字，先按小标题切块，再合并重复观点；这样不容易漏掉关键论据。';
    }
    if (/简历|面试|项目经历|求职/.test(q)) {
      return '简历项目描述用「动作 + 方法 + 结果」三件事，避免只写职责。\n\n模板：为解决【问题】，采用【方法/技术】，把【指标】从【旧值】提升到【新值】。\n\n例：为降低首屏等待，把图片改为按需加载并加缓存，使首屏时间从 3.2s 降到 1.4s。\n\n没有数字时，用范围、频率或对比对象替代，但不要编造。';
    }
    if (/决策|选择|要不要|风险|收益/.test(q)) {
      return '把决策拆成四个格子：\n\n- 收益：做对了能拿到什么，多久能验证。\n- 代价：时间、金钱、机会成本、维护成本。\n- 可逆性：做错了能不能低成本退回。\n- 最坏情况：如果失败，损失是否可承受。\n\n优先做「可逆、能快速验证」的那一步；不可逆且代价高的决定，先找一个小规模试验，而不是一次性押注。';
    }
    if (/命名|名字|品牌/.test(q)) {
      return '命名先定三个约束：目标用户、想要的调性、不能碰的雷区。\n\n然后按三条线各出 5 个：\n1）功能线：名字直接说明用途，适合工具型产品。\n2）意象线：用一个具体画面或动词，适合内容型产品。\n3）造词线：两个短词拼接，注意可读性和商标风险。\n\n最后用「读一遍、听一遍、拼一遍」筛：好不好念、会不会听错、域名/商标是否已被占。';
    }
    return '我先给你一个不依赖模型的思考框架：\n\n1）把目标写成一句可验证的话：谁，在什么场景下，拿到什么结果。\n2）列出已知事实与假设，假设要标出来，别混在一起。\n3）找最小可执行的一步，今天就能开始。\n4）设定一个验证信号：什么情况下算有效，什么情况下该停。\n\n如果你愿意补充背景，我可以把这个问题拆得更具体。当前是本地规则答复，没有调用外部模型。';
  }

  function addMessage(role, content, extra) {
    const session = getCurrent();
    const message = Object.assign({ role: role, content: content, time: nowLabel() }, extra || {});
    session.messages.push(message);
    persistChats();
    renderChat();
    renderHistory();
    return message;
  }

  function renderChat() {
    const log = $('chatLog');
    if (!log) return;
    const session = getCurrent();
    log.innerHTML = '';
    session.messages.forEach(msg => {
      const row = document.createElement('div');
      row.className = 'msg-row ' + (msg.role === 'user' ? 'me' : 'ai');
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble' + (msg.local ? ' local' : '') + (msg.error ? ' error' : '');
      bubble.textContent = msg.content;
      const meta = document.createElement('span');
      meta.className = 'msg-time';
      meta.textContent = (msg.local ? 'LOCAL · ' : '') + (msg.time || '');
      row.appendChild(bubble);
      row.appendChild(meta);
      if (msg.role !== 'user' && msg.content && !msg.pending && !msg.error) {
        const actions = document.createElement('div');
        actions.className = 'msg-actions';
        const save = document.createElement('button');
        save.type = 'button';
        save.className = 'msg-action';
        save.textContent = '存为便签';
        save.addEventListener('click', () => {
          if (!window.Nexus || !window.Nexus.memoAdd) return;
          const item = window.Nexus.memoAdd({
            text: msg.content,
            tags: ['AI', '外脑'],
            source: 'ai',
            sourcePage: 'ai.html',
            sourceTitle: 'AI 外脑回答'
          });
          window.Nexus.toast(item ? '已存为便签。' : '保存失败，可能存储已满。', item ? 'ok' : 'error');
        });
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'msg-action';
        copy.textContent = '复制';
        copy.addEventListener('click', () => {
          if (window.Nexus && window.Nexus.copyText) {
            window.Nexus.copyText(msg.content).then(ok => {
              window.Nexus.toast(ok ? '回答已复制。' : '复制失败。', ok ? 'ok' : 'error');
            });
          }
        });
        actions.appendChild(save);
        actions.appendChild(copy);
        row.appendChild(actions);
      }
      log.appendChild(row);
    });
    log.scrollTop = log.scrollHeight;
  }

  function renderHistory() {
    const list = $('historyList');
    if (!list) return;
    list.innerHTML = '';
    state.chats.forEach(session => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item' + (session.id === state.currentId ? ' active' : '');
      const title = document.createElement('b');
      title.textContent = session.title || titleOf(session);
      const time = document.createElement('span');
      time.textContent = session.time || '';
      btn.appendChild(title);
      btn.appendChild(time);
      btn.addEventListener('click', () => {
        if (state.busy) return;
        state.currentId = session.id;
        renderChat();
        renderHistory();
      });
      list.appendChild(btn);
    });
  }

  function appendPlaceholder() {
    const session = getCurrent();
    const message = { role: 'assistant', content: '正在请求模型…', time: nowLabel(), pending: true };
    session.messages.push(message);
    renderChat();
    return message;
  }

  // 流式输出时只更新最后一条气泡，不重建整段对话，减少移动端 DOM 抖动。
  function updateStreamingBubble(message, content) {
    message.content = content;
    const log = $('chatLog');
    const row = log && log.lastElementChild;
    const bubble = row && row.querySelector('.chat-bubble');
    if (!bubble) { renderChat(); return; }
    bubble.textContent = content;
    log.scrollTop = log.scrollHeight;
  }
  function updatePlaceholder(message, content, extra) {
    message.content = content;
    message.pending = false;
    if (extra) Object.assign(message, extra);
    renderChat();
    persistChats();
  }

  function setBusy(value, canStop) {
    state.busy = value;
    const send = $('aiSend');
    if (send) { send.disabled = value; send.textContent = value ? '请求中…' : '发送'; }
    const stop = $('aiStop');
    if (stop) stop.disabled = !(value && canStop);
  }

  function endpointError(endpoint) {
    let url;
    try { url = new URL(endpoint); } catch (e) { return '接口地址必须是 http:// 或 https:// 开头的合法 URL。'; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '接口地址必须是 http:// 或 https:// 开头的合法 URL。';
    if (location.protocol === 'https:' && url.protocol === 'http:') return '当前页面是 HTTPS，浏览器会拦截 http:// 接口（混合内容）。请改用该服务的 HTTPS 地址。';
    return '';
  }

  function validateEndpoint(endpoint) {
    return !endpointError(endpoint);
  }

  async function requestModel(prompt, cfg, onDelta) {
    const isProxy = cfg.provider === 'zhipu';
    // 智谱模式只允许同源 /api/ai，避免旧配置把对话发到任意地址。
    const target = isProxy ? defaultProxyEndpoint() : cfg.endpoint;
    if (!isProxy) {
      const bad = endpointError(cfg.endpoint);
      if (bad) throw new Error(bad);
      if (!cfg.key) throw new Error('尚未配置 API Key。');
      if (location.protocol === 'https:' && target.indexOf('http://') === 0) throw new Error('当前页面是 HTTPS，不能请求 http:// 代理。');
    }
    const session = getCurrent();
    const history = session.messages
      .filter(m => !m.pending && m.role !== 'system')
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content }));
    const body = {
      model: cfg.model || 'glm-4-flash',
      messages: [{ role: 'system', content: '你是 NEXUS 的 AI 外脑。回答要具体、可执行，先给结论再给步骤；不确定时明确说不确定，不编造事实。用中文回答。' }].concat(history),
      stream: !isProxy,
      temperature: 0.6
    };
    // 统一使用 AbortController：既支持用户主动停止，也能在没有 AbortSignal.timeout 的环境里超时。
    if (state.controller) state.controller.abort('superseded');
    const controller = new AbortController();
    state.controller = controller;
    state.abortReason = '';
    const timer = setTimeout(() => {
      state.abortReason = 'timeout';
      try { controller.abort('timeout'); } catch (e) {}
    }, 60000);
    let response;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (!isProxy) headers.Authorization = 'Bearer ' + cfg.key;
      response = await fetch(target, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } catch (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') {
        throw new Error(state.abortReason === 'timeout' ? '请求超过 60 秒未完成，已自动中止。' : '已停止本次请求。');
      }
      throw e;
    }
    try {
      if (!response.ok) {
        let detail = '';
        try {
          detail = (await response.text())
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 160);
        } catch (e) {}
        const httpError = new Error('HTTP ' + response.status + (detail ? '：' + detail : ''));
        httpError.status = response.status;
        throw httpError;
      }      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!response.body || !contentType.includes('text/event-stream')) {
        const data = await response.json();
        const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) throw new Error('接口返回中没有找到 choices[0].message.content。');
        onDelta(content);
        return content;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let full = '';
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const json = JSON.parse(data);
            const delta = json.choices && json.choices[0] && (json.choices[0].delta ? json.choices[0].delta.content : '');
            if (delta) { full += delta; onDelta(delta, full); }
          } catch (e) { /* 忽略不完整的心跳行 */ }
        }
      }
      if (!full.trim()) throw new Error('流式响应为空，可能是接口不支持 stream 或返回格式不同。');
      return full;
    } finally {
      clearTimeout(timer);
      if (state.controller === controller) state.controller = null;
    }
  }

  function stopRequest() {
    if (!state.busy) return;
    if (!state.controller) {
      window.Nexus && window.Nexus.toast('本地规则回复很快，不需要停止。', 'ok');
      return;
    }
    state.abortReason = 'user';
    try { state.controller.abort('user'); } catch (e) {}
    setStatus('正在停止…', 'warn');
  }

  function explainError(err) {
    const status = err && err.status;
    const raw = err && err.message ? err.message : '';
    if (status === 401 || status === 403) return '密钥无效或无权限（HTTP ' + status + '）。请检查 API Key、模型权限和账户余额。';
    if (status === 404) return '接口地址不存在（HTTP 404）。智谱模式请确认站点已部署 /api/ai 代理；自定义模式请检查 Endpoint 是否包含完整路径。';
    if (status === 429) return '请求过于频繁或额度用尽（HTTP 429）。稍后再试，或换一个模型/Key。';
    if (status === 400 || status === 422) return '请求参数被拒绝（HTTP ' + status + '）。请检查模型名、消息格式或内容长度。';
    if (status === 503) return '站点 AI 代理未配置或暂时不可用（HTTP 503）。本地请确认 server/ai_proxy.py 已启动；线上请检查 Netlify 的 ZHIPU_API_KEY。';
    if (status && status >= 500) return '模型服务端错误（HTTP ' + status + '）。稍后重试；持续失败可切到本地规则。';
    if (/Failed to fetch|NetworkError|Load failed|CORS/i.test(raw)) {
      return '网络或跨域失败。请检查 Endpoint 是否 HTTPS、是否允许浏览器跨域，以及本机网络/代理。';
    }
    if (/mixed content|insecure/i.test(raw)) return '当前页面为 HTTP，浏览器拦截了 HTTPS 接口（混合内容）。请通过 HTTPS 或 localhost 打开本站。';
    if (/JSON|Unexpected token|Unexpected end/i.test(raw)) return '接口返回不是预期 JSON。请确认 Endpoint 是兼容 OpenAI Chat Completions 的地址。';
    if (/timeout|超过 60 秒|超时/i.test(raw)) return '请求超过 60 秒未完成，已自动中止。可重试或缩短问题。';
    return raw || '网络或未知错误';
  }

  async function send(retryText, isRetry) {
    if (state.busy) return;
    const input = $('aiInput');
    const text = String(retryText || input.value || '').trim();
    if (!text) { input.focus(); return; }
    if (isRetry) {
      const session = getCurrent();
      const last = session.messages[session.messages.length - 1];
      if (last && last.error) { session.messages.pop(); renderChat(); }
    } else {
      input.value = '';
      addMessage('user', text);
    }
    const retryBtn = $('aiRetry');
    if (retryBtn) retryBtn.hidden = true;
    const mode = $('aiModel').value;
    state.lastRequest = { text: text, mode: mode };
    const saved = loadConfig();
    const cfg = Object.assign({}, saved, { provider: mode === 'zhipu' ? 'zhipu' : (mode === 'custom' ? 'custom' : saved.provider) });
    if (mode === 'local') {
      setBusy(true, false);
      setStatus('本地规则 · 思考中', 'ok');
      setTimeout(() => {
        addMessage('assistant', localReply(text), { local: true });
        setBusy(false);
        setStatus('本地引擎', 'ok');
        if (window.Nexus) window.Nexus.addExp(4, 'AI 对话');
        if (window.Nexus) window.Nexus.unlock('ai', true);
      }, 700);
      return;
    }
    if (mode === 'custom' && !cfg.key) {
      addMessage('assistant', '自定义接口还没有配置 API Key。请点击右上角「API 设置」填入接口地址、模型名和密钥；也可以直接切换到智谱站内代理。', { local: true });
      openSettings();
      return;
    }
    if (mode === 'zhipu') {
      const proxy = await ensureProxyReady();
      if (!proxy.ready) {
        addMessage('assistant', proxyUnavailableReply(), { local: true });
        applyProxyStatus(proxy);
        return;
      }
      if (!proxy.configured) {
        addMessage('assistant', proxyNoKeyReply(), { local: true });
        applyProxyStatus(proxy);
        return;
      }
    }
    if (window.Nexus) window.Nexus.unlock('ai', true);
    setBusy(true, true);
    setStatus(mode === 'zhipu' ? '智谱 GLM · 代理请求中' : '自定义接口 · 请求中', 'warn');
    const placeholder = appendPlaceholder();
    try {
      await requestModel(text, cfg, (delta, full) => {
        const content = full || delta;
        updateStreamingBubble(placeholder, content);
      });
      placeholder.pending = false;
      window.Nexus && window.Nexus.settleExp('AI 对话', 4, { key: 'ai:remote:' + new Date().toISOString().slice(0, 10), dailyLimit: 3, silent: true });
      persistChats();
      renderChat();
      setStatus(mode === 'zhipu' ? '智谱 GLM · 已连接' : '自定义接口 · 已连接', 'ok');
    } catch (err) {
      const timedOut = state.abortReason === 'timeout';
      const stopped = !timedOut && ((err && err.name === 'AbortError') || state.abortReason === 'user');
      const reason = stopped ? '已停止本次请求。' : timedOut ? '请求超过 60 秒未完成，已自动中止。' : explainError(err);
      placeholder.pending = false;
      if (stopped) {
        placeholder.content = (placeholder.content && placeholder.content !== '正在请求模型…' ? placeholder.content + '\n\n' : '') + '[已停止]';
        placeholder.error = false;
        placeholder.local = false;
        setStatus('已停止 · 可重试', 'warn');
        const retry = $('aiRetry');
        if (retry) retry.hidden = false;
      } else {
        const fallback = localReply(text);
        placeholder.content = '接口调用失败，以下是本地答复：\n\n' + fallback + '\n\n—\n失败原因：' + reason;
        placeholder.error = true;
        placeholder.local = true;
        setStatus('接口失败 · 已降级本地', 'warn');
        const retry = $('aiRetry');
        if (retry) retry.hidden = false;
      }
      persistChats();
      renderChat();
    } finally {
      setBusy(false);
      state.abortReason = '';
    }
  }

  function syncSettingsFields() {
    const provider = $('cfgProvider').value === 'custom' ? 'custom' : 'zhipu';
    const custom = $('customFields');
    const note = $('zhipuConfigNote');
    if (custom) custom.hidden = provider !== 'custom';
    if (note) note.hidden = provider === 'custom';
    if (provider === 'zhipu') {
      if ($('cfgEndpoint')) $('cfgEndpoint').value = ZHIPU_ENDPOINT;
      if ($('cfgModel') && !$('cfgModel').value) $('cfgModel').value = 'glm-4-flash';
    }
  }
  function openSettings() {
    const cfg = loadConfig();
    $('cfgProvider').value = cfg.provider;
    $('cfgEndpoint').value = cfg.endpoint;
    $('cfgModel').value = cfg.model;
    $('cfgKey').value = '';
    $('cfgKey').placeholder = cfg.key ? '已保存（留空表示不修改）' : '只在本机，不推荐';
    syncSettingsFields();
    $('settingsOverlay').hidden = false;
    if (settingsRelease) { settingsRelease(); settingsRelease = null; }
    settingsRelease = window.Nexus ? window.Nexus.trapFocus($('settingsOverlay').querySelector('.modal')) : null;
  }
  function closeSettings() {
    $('settingsOverlay').hidden = true;
    if (settingsRelease) { settingsRelease(); settingsRelease = null; }
  }

  function saveSettings() {
    const provider = $('cfgProvider').value === 'custom' ? 'custom' : 'zhipu';
    const model = $('cfgModel').value.trim() || 'glm-4-flash';
    const old = loadConfig();
    let endpoint = ZHIPU_ENDPOINT;
    let key = '';
    if (provider === 'custom') {
      endpoint = $('cfgEndpoint').value.trim();
      if (!endpoint) { window.Nexus && window.Nexus.toast('请填写自定义接口地址', 'error'); return; }
      const endpointProblem = endpointError(endpoint);
      if (endpointProblem) { window.Nexus && window.Nexus.toast(endpointProblem, 'error', 3600); return; }
      const keyInput = $('cfgKey').value.trim();
      key = keyInput || old.key;
      if (!key) { window.Nexus && window.Nexus.toast('自定义模式必须填写 API Key', 'error'); return; }
    }
    const ok = saveConfig({
      provider: provider,
      endpoint: endpoint,
      model: model,
      key: key,
      proxyEndpoint: provider === 'zhipu' ? defaultProxyEndpoint() : (old.proxyEndpoint || defaultProxyEndpoint())
    });
    if (!ok) {
      window.Nexus && window.Nexus.toast('本地存储写入失败，可能被隐私模式限制。', 'error');
      return;
    }
    $('aiModel').value = provider;
    if (provider === 'zhipu') {
      setStatus('智谱 GLM · 检测中…', 'warn');
      probeProxy(true).then(applyProxyStatus);
    } else {
      setStatus('自定义接口 · 已配置', 'ok');
    }
    closeSettings();
    window.Nexus && window.Nexus.toast(provider === 'zhipu' ? '已切换到站内代理，浏览器不保存智谱 Key。' : '自定义配置已保存到本机。', 'ok');
  }

  async function testProxy() {
    const button = $('testProxy');
    if (button) { button.disabled = true; button.textContent = '测试中…'; }
    try {
      const result = await probeProxy(true);
      applyProxyStatus(result);
      if (result.ready && result.configured) {
        window.Nexus && window.Nexus.toast('代理已就绪，服务端已配置 Key。', 'ok', 3600);
      } else if (result.ready) {
        window.Nexus && window.Nexus.toast('代理可达，但服务端还没有配置 ZHIPU_API_KEY。', 'warn', 3600);
      } else {
        window.Nexus && window.Nexus.toast('代理不可达：' + (result.error || '网络错误') + '。' + proxyUnavailableReply(), 'error', 4200);
      }
    } finally {
      if (button) { button.disabled = false; button.textContent = '测试代理'; }
    }
  }

  function clearKey() {
    const old = loadConfig();
    if (old.provider !== 'custom') {
      window.Nexus && window.Nexus.toast('智谱模式不在浏览器保存 Key，无需清除。', 'ok');
      return;
    }
    saveConfig({ provider: old.provider, endpoint: old.endpoint, model: old.model, key: '', proxyEndpoint: old.proxyEndpoint });
    $('cfgKey').value = '';
    $('cfgKey').placeholder = '只在本机，不推荐';
    setStatus('自定义接口 · 未配置 Key', 'warn');
    window.Nexus && window.Nexus.toast('已清除本机自定义 Key。', 'ok');
  }

  function memoContext(limit, todayOnly) {
    if (!window.Nexus || !window.Nexus.memoList) return '';
    let list = window.Nexus.memoList().slice();
    if (todayOnly) {
      const today = new Date().toDateString();
      list = list.filter(m => new Date(Number(m.createdAt) || 0).toDateString() === today);
    }
    list = list.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).slice(0, limit || 8);
    if (!list.length) return '';
    return list.map((m, i) => {
      const d = new Date(Number(m.createdAt) || Date.now());
      return (i + 1) + '. [' + d.toLocaleDateString('zh-CN') + '] ' + String(m.text || '').replace(/\s+/g, ' ').slice(0, 500);
    }).join('\n');
  }

  function flowPrompt(kind) {
    if (kind === 'summary') {
      const ctx = memoContext(8, false);
      return '请把下面这些便签总结成 5 个要点，并给出一句最重要的结论。不要编造便签里没有的信息。\n\n--- 最近便签 ---\n' + (ctx || '（暂时没有便签；请先告诉我你想总结什么。）');
    }
    if (kind === 'review') {
      const ctx = memoContext(20, true);
      return '请基于下面今天的便签，做一次简短复盘：1) 今天推进了什么；2) 卡在哪里；3) 明天最小第一步。不要空泛鼓励。\n\n--- 今天的便签 ---\n' + (ctx || '（今天还没有便签；请先告诉我今天做了什么。）');
    }
    if (kind === 'explain') {
      return '请解释下面这段工具结果或报错。按「现象 / 可能原因 / 最小修复步骤 / 如何验证」回答；如果信息不足，先列出你需要我补充什么。\n\n--- 内容 ---\n';
    }
    if (kind === 'plan') {
      return '请把下面内容变成行动清单：每项包含动作、产出、预计时间、依赖；先给一个 3 步的最小版本。\n\n--- 内容 ---\n';
    }
    if (kind === 'code') {
      return '我在写代码时遇到这个报错，请按「现象 / 可能原因 / 最小修复步骤 / 验证」排查。先不要重写整个项目。\n\n--- 报错与相关代码 ---\n';
    }
    if (kind === 'thesis') {
      return '请帮我搭一个论文提纲：研究问题、背景、方法、数据/证据、预期结果、限制。用层级列表，不要编造文献。\n\n--- 主题 ---\n';
    }
    return '';
  }

  function applyFlow(kind) {
    const input = $('aiInput');
    if (!input) return;
    input.value = flowPrompt(kind);
    input.focus();
    input.scrollTop = 0;
    if (kind === 'summary' || kind === 'review') {
      const empty = !memoContext(kind === 'summary' ? 1 : 1, kind === 'review');
      window.Nexus && window.Nexus.toast(empty ? '已填入工作流；今天还没有便签，可先补一句。' : '已把最近便签带进输入框，发送前可删改。', empty ? 'warn' : 'ok', 3600);
    } else {
      window.Nexus && window.Nexus.toast('已填入工作流模板，补充内容后发送。', 'ok');
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    state.cfg = loadConfig();
    state.chats = loadChats();
    if (!state.chats.length) newSession(true); else state.currentId = state.chats[0].id;
    renderChat();
    renderHistory();

    const model = $('aiModel');
    const saved = loadConfig();
    // 旧版曾把智谱 Key 存进 localStorage；现在统一清除，改走服务端代理。
    if (saved.provider === 'zhipu' && saved.key) {
      saveConfig({ provider: 'zhipu', endpoint: ZHIPU_ENDPOINT, model: saved.model, key: '', proxyEndpoint: defaultProxyEndpoint() });
      window.Nexus && window.Nexus.toast('已移除浏览器内旧的智谱 Key，改用站内代理。', 'ok', 3600);
    }
    if (saved.provider === 'zhipu') {
      model.value = 'zhipu';
      // 不在页面加载时探测 127.0.0.1:8767；发送前由 ensureProxyReady() 预检。
      setStatus(navigator.onLine ? '智谱 GLM · 发送时检测' : '离线 · 发送时检测代理', navigator.onLine ? '' : 'warn');
    } else if (saved.key) {
      model.value = 'custom';
      setStatus('自定义接口 · 已配置', 'ok');
    } else {
      model.value = 'local';
      setStatus('本地引擎', '');
    }

    $('aiForm').addEventListener('submit', e => { e.preventDefault(); send(); });
    $('aiInput').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
    });
    const stopBtn = $('aiStop');
    if (stopBtn) stopBtn.addEventListener('click', stopRequest);
    const retryBtn = $('aiRetry');
    if (retryBtn) retryBtn.addEventListener('click', () => {
      if (!state.lastRequest) return;
      send(state.lastRequest.text, true);
    });
    $('newChat').addEventListener('click', () => {
      if (state.busy) return;
      persistChats();
      newSession(true);
      persistChats();
      renderChat();
      renderHistory();
      $('aiInput').focus();
    });
    $('clearHistory').addEventListener('click', () => {
      if (state.busy) return;
      try { localStorage.removeItem(CHAT_KEY); } catch (e) {}
      state.chats = [];
      newSession(true);
      persistChats();
      renderChat();
      renderHistory();
      window.Nexus && window.Nexus.toast('本地对话历史已清空。', 'ok');
    });
    model.addEventListener('change', () => {
      const cfg = loadConfig();
      if (model.value === 'local') {
        setStatus('本地引擎', '');
      } else if (model.value === 'zhipu') {
        setStatus('智谱 GLM · 检测中…', 'warn');
        probeProxy(true).then(applyProxyStatus);
      } else {
        setStatus(cfg.key ? '自定义接口 · 已配置' : '自定义接口 · 未配置 Key', cfg.key ? 'ok' : 'warn');
      }
    });
    window.addEventListener('offline', () => {
      if ($('aiModel') && $('aiModel').value === 'zhipu') setStatus('离线 · 发送时检测代理', 'warn');
    });
    window.addEventListener('online', () => {
      if ($('aiModel') && $('aiModel').value === 'zhipu') setStatus('智谱 GLM · 发送时检测', '');
    });
    document.querySelectorAll('.prompt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $('aiInput').value = btn.dataset.prompt || '';
        $('aiInput').focus();
        window.Nexus && window.Nexus.toast('已填入提示词，补充细节后发送。', 'ok');
      });
    });
    document.querySelectorAll('[data-flow]').forEach(btn => {
      btn.addEventListener('click', () => applyFlow(btn.dataset.flow || ''));
    });
    $('openSettings').addEventListener('click', openSettings);
    $('closeSettings').addEventListener('click', closeSettings);
    $('cancelSettings').addEventListener('click', closeSettings);
    $('saveSettings').addEventListener('click', saveSettings);
    $('testProxy').addEventListener('click', testProxy);
    $('clearSettings').addEventListener('click', clearKey);
    $('cfgProvider').addEventListener('change', () => {
      syncSettingsFields();
    });
    $('settingsOverlay').addEventListener('click', e => { if (e.target === $('settingsOverlay')) closeSettings(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSettings(); });

    const params = new URLSearchParams(location.search);
    const ask = params.get('ask');
    if (ask) {
      $('aiInput').value = ask;
      $('aiInput').focus();
    }
    window.addEventListener('nexus:explain', e => {
      if (e.detail && e.detail.text) {
        $('aiInput').value = e.detail.text;
        $('aiInput').focus();
        window.Nexus && window.Nexus.toast('已把选中的内容带到 AI 外脑。', 'ok');
      }
    });
  });
})();
