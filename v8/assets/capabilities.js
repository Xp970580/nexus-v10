/* NEXUS · Capability map
   Static catalogue, local filtering, no network. */
(function () {
  'use strict';

  var CAPS = [
    { name: '能力中枢', cat: '系统', icon: '◎', desc: '把全部能力收进一张可搜索的地图。', href: 'capabilities.html', status: 'new', tags: '总览 导航 capability' },
    { name: '自动化工坊', cat: '自动化', icon: '⌘', desc: '生成可审查的 PowerShell 脚本：整理、备份、体检、扫描。', href: 'automation.html', status: 'new', tags: '脚本 powershell 自动化 备份 整理' },
    { name: '文件工坊', cat: '文件', icon: '▧', desc: '图片批量压缩、改尺寸、转 WebP；文件 SHA-256 指纹。', href: 'filelab.html', status: 'new', tags: '图片 压缩 改尺寸 webp 哈希 文件' },
    { name: '数据保险库', cat: '数据', icon: '▣', desc: '导出、导入、体检本机 NEXUS 数据；管理 PWA 缓存。', href: 'datavault.html', status: 'new', tags: '备份 导出 导入 缓存 数据' },
    { name: 'AI 外脑', cat: 'AI', icon: '◈', desc: '本地规则兜底；智谱 GLM 经站内代理；支持流式与停止。', href: 'ai.html', status: 'core', tags: 'ai 对话 智谱 glm 总结 翻译' },
    { name: 'AI 工作流', cat: 'AI', icon: '⇢', desc: '总结便签、复盘今日、解释工具结果、生成行动清单。', href: 'ai.html#flows', status: 'new', tags: 'ai 工作流 提示词 总结 复盘' },
    { name: 'Prompt 兵工厂', cat: 'AI', icon: '✦', desc: '摘要、润色、翻译、代码排查、简历、命名、决策。', href: 'ai.html#prompts', status: 'core', tags: 'prompt 提示词 模板 文案' },
    { name: '文本工作台', cat: '工具', icon: '⌁', desc: '一次粘贴，同时得到编码、哈希、JSON、字数与行统计。', href: 'workbench.html', status: 'core', tags: '文本 批量 编码 哈希 统计' },
    { name: '极客工具库', cat: '工具', icon: '⌗', desc: '21 个本地工具的总入口，按关键词筛选。', href: 'tools.html', status: 'core', tags: '工具 总览 本地' },
    { name: '密码生成器', cat: '工具', icon: '⌘', desc: 'CSPRNG 随机源，自定义长度与字符类型。', href: 'tools/password.html', status: 'core', tags: '密码 安全 随机' },
    { name: 'BMI 计算器', cat: '工具', icon: '◒', desc: '中国成人标准区间，给出健康体重参考。', href: 'tools/bmi.html', status: 'core', tags: 'bmi 健康 体重' },
    { name: '日期倒数', cat: '工具', icon: '◷', desc: '实时跳动的天、时、分、秒。', href: 'tools/date.html', status: 'core', tags: '日期 倒数 时间' },
    { name: '英寸换算', cat: '工具', icon: '↔', desc: '英寸与厘米双向换算，附屏幕尺寸对照。', href: 'tools/inch.html', status: 'core', tags: '英寸 厘米 单位' },
    { name: '随机数生成', cat: '工具', icon: '◇', desc: '自定义区间、个数、是否重复，整数或小数。', href: 'tools/random.html', status: 'core', tags: '随机 数字 抽签' },
    { name: 'JSON 格式化', cat: '工具', icon: '{ }', desc: '压缩、缩进、校验错误定位。', href: 'tools/json.html', status: 'core', tags: 'json 格式化 校验' },
  { name: 'CSV / JSON 互转', cat: '工具', icon: '⇄', desc: '表格与对象数组双向转换，支持引号、分隔符与表头。', href: 'tools/csv.html', status: 'new', tags: 'csv json 表格 转换 数据' },
  { name: 'Markdown 预览', cat: '工具', icon: '¶', desc: '安全渲染标题、列表、引用、代码与链接，不加载第三方库。', href: 'tools/markdown.html', status: 'new', tags: 'markdown md 预览 文档 笔记' },
  { name: 'Cron 表达式', cat: '工具', icon: '⌚', desc: '解析五段式 Cron，查看字段与接下来 5 次本地运行时间。', href: 'tools/cron.html', status: 'new', tags: 'cron 定时 计划 自动化 表达式' },
    { name: 'Base64 编解码', cat: '工具', icon: '⇄', desc: 'UTF-8 文本与 Base64 互转。', href: 'tools/base64.html', status: 'core', tags: 'base64 编码 解码' },
    { name: '时间戳转换', cat: '工具', icon: '◷', desc: '秒 / 毫秒互转，ISO 与本地时间对照。', href: 'tools/timestamp.html', status: 'core', tags: '时间戳 unix 时间' },
    { name: '颜色转换器', cat: '工具', icon: '◐', desc: 'HEX、RGB、HSL 互转，带实时色块。', href: 'tools/color.html', status: 'core', tags: '颜色 hex rgb hsl' },
    { name: '正则测试器', cat: '工具', icon: '.*', desc: '实时高亮匹配、分组与替换预览。', href: 'tools/regex.html', status: 'core', tags: '正则 regex 匹配' },
    { name: '二维码生成器', cat: '工具', icon: '▦', desc: '链接或文本转二维码，本地绘制并下载 PNG。', href: 'tools/qrcode.html', status: 'core', tags: '二维码 qrcode 链接' },
    { name: '文本对比', cat: '工具', icon: '⇄', desc: '逐行比较两段文本，标出新增、删除与相同行。', href: 'tools/textdiff.html', status: 'core', tags: '文本 diff 对比' },
    { name: '哈希计算', cat: '工具', icon: '#', desc: '本地计算 SHA-1 / SHA-256 / SHA-512。', href: 'tools/hash.html', status: 'core', tags: '哈希 hash sha256' },
    { name: '时区换算', cat: '工具', icon: '◍', desc: '北京、纽约、伦敦等城市时间互转。', href: 'tools/timezone.html', status: 'core', tags: '时区 城市 会议' },
    { name: '单位换算', cat: '工具', icon: '↔', desc: '长度、质量、温度、数据、速度一次换算。', href: 'tools/unit.html', status: 'core', tags: '单位 换算 长度 质量' },
    { name: 'URL 编解码', cat: '工具', icon: '↗', desc: '参数编码、链接还原与协议/主机/参数拆解。', href: 'tools/url.html', status: 'core', tags: 'url 编码 解码 参数' },
    { name: 'JWT 解码', cat: '工具', icon: '◈', desc: '查看头部、载荷与过期时间；只解码不验证签名。', href: 'tools/jwt.html', status: 'core', tags: 'jwt token 解码' },
    { name: '自动整理文件', cat: '自动化', icon: '⌸', desc: '按扩展名把桌面或指定目录整理进子文件夹，先预览后执行。', href: 'automation.html?recipe=organize', status: 'new', tags: '文件 整理 扩展名 脚本' },
    { name: '目录备份', cat: '自动化', icon: '⇉', desc: '用 robocopy 做只增不删的目录镜像，附日志。', href: 'automation.html?recipe=backup', status: 'new', tags: '备份 目录 robocopy 脚本' },
    { name: '电脑体检报告', cat: '自动化', icon: '✚', desc: '生成系统、磁盘、电池、启动项与网络摘要。', href: 'automation.html?recipe=health', status: 'new', tags: '体检 系统 报告 电池 磁盘' },
    { name: '大文件扫描', cat: '自动化', icon: '⌕', desc: '找出指定目录里超过阈值的大文件，只报告不删除。', href: 'automation.html?recipe=bigfiles', status: 'new', tags: '大文件 扫描 磁盘 清理' },
    { name: '重复文件扫描', cat: '自动化', icon: '⧉', desc: '按大小与哈希找重复文件，只报告不删除。', href: 'automation.html?recipe=duplicates', status: 'new', tags: '重复 文件 哈希 扫描' },
    { name: '启动项清单', cat: '自动化', icon: '▤', desc: '列出开机启动项与来源，方便你手动决定。', href: 'automation.html?recipe=startup', status: 'new', tags: '启动项 开机 清单' },
    { name: '网络诊断', cat: '自动化', icon: '⌁', desc: '网卡、IP、DNS、路由与连通性一次收集。', href: 'automation.html?recipe=network', status: 'new', tags: '网络 dns 路由 ping' },
    { name: '临时文件扫描', cat: '自动化', icon: '▢', desc: '统计临时目录占用，只报告不删除。', href: 'automation.html?recipe=cleanup', status: 'new', tags: '临时文件 缓存 扫描' },
    { name: '图片批量压缩', cat: '文件', icon: '▧', desc: '调整最大宽度与质量，输出 JPEG/WebP/PNG。', href: 'filelab.html', status: 'new', tags: '图片 压缩 批量 尺寸' },
    { name: '文件指纹', cat: '文件', icon: '#', desc: '对任意文件计算 SHA-256，校验下载是否一致。', href: 'filelab.html#hash', status: 'new', tags: '文件 哈希 sha256 校验' },
    { name: '我的内容', cat: '创作', icon: '▤', desc: '便签、收藏、帖子、工具链与 AI 对话的时间线。', href: 'timeline.html', status: 'core', tags: '时间线 便签 收藏 内容' },
    { name: '个人中枢', cat: '创作', icon: '◉', desc: '等级、签到、便签、加密档案与本机设置。', href: 'profile.html', status: 'core', tags: '个人 便签 等级 设置' },
    { name: '公开名片', cat: '创作', icon: '▣', desc: '只把你主动选择的内容编码进链接，本地解码。', href: 'card.html', status: 'core', tags: '名片 分享 隐私' },
    { name: '玄机排盘', cat: '玄学', icon: '☯', desc: '19 个术数模块，出生信息不出本机。', href: 'xuanji/index.html', status: 'core', tags: '玄学 八字 紫微 六爻 排盘' },
    { name: '静室', cat: '玄学', icon: '◌', desc: '木鱼、抽签、本地公屏、合成音轨与 2048。', href: 'zen.html', status: 'core', tags: '玄学 木鱼 抽签 电台 2048' },
    { name: '情报雷达', cat: '情报', icon: '◈', desc: '热榜、金融、前沿与节假日，标注真实来源。', href: 'news.html', status: 'core', tags: '情报 热榜 新闻 金融' },
    { name: '资源虫洞', cat: '情报', icon: '◎', desc: '公开资源索引，支持场景筛选、收藏与替代。', href: 'resources.html', status: 'core', tags: '资源 导航 收藏' },
    { name: 'PWA 离线', cat: '系统', icon: '▢', desc: '安装到桌面，断网仍能打开核心页面。', href: 'offline.html', status: 'core', tags: 'pwa 离线 安装' },
    { name: '隐私与边界', cat: '系统', icon: '◇', desc: '本站做什么、不做什么、数据去了哪里。', href: 'privacy.html', status: 'core', tags: '隐私 边界 安全' },
    { name: '关于 NEXUS', cat: '系统', icon: '◎', desc: '产品定位、技术栈、已知限制与版本说明。', href: 'about.html', status: 'core', tags: '关于 说明 版本' }
  ];

  var CATS = ['全部', '工具', 'AI', '自动化', '文件', '数据', '创作', '玄学', '情报', '系统'];
  var state = { cat: '全部', q: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function statusLabel(status) {
    if (status === 'new') return '<span class="ws-status is-new"><i></i>NEW</span>';
    if (status === 'beta') return '<span class="ws-status is-beta"><i></i>BETA</span>';
    return '<span class="ws-status is-core"><i></i>LIVE</span>';
  }

  function card(item) {
    return '<a class="ws-card" href="' + esc(item.href) + '" data-cat="' + esc(item.cat) + '" data-search="' + esc((item.name + ' ' + item.desc + ' ' + item.tags + ' ' + item.cat).toLowerCase()) + '">' +
      '<span class="ws-card-icon" aria-hidden="true">' + esc(item.icon) + '</span>' +
      '<h3>' + esc(item.name) + '</h3>' +
      '<p>' + esc(item.desc) + '</p>' +
      '<span class="ws-card-foot">' + esc(item.cat) + statusLabel(item.status) + '</span>' +
      '</a>';
  }

  function renderChips() {
    var host = document.getElementById('capChips');
    if (!host) return;
    host.innerHTML = CATS.map(function (cat) {
      return '<button class="ws-chip' + (state.cat === cat ? ' is-on' : '') + '" type="button" data-cap-cat="' + esc(cat) + '" aria-pressed="' + (state.cat === cat ? 'true' : 'false') + '">' + esc(cat) + '</button>';
    }).join('');
  }

  function applyFilter() {
    var grid = document.getElementById('capGrid');
    var empty = document.getElementById('capEmpty');
    var count = document.getElementById('capCount');
    if (!grid) return;
    var q = state.q.trim().toLowerCase();
    var visible = 0;
    Array.prototype.forEach.call(grid.querySelectorAll('.ws-card'), function (node) {
      var okCat = state.cat === '全部' || node.getAttribute('data-cat') === state.cat;
      var okQ = !q || (node.getAttribute('data-search') || '').indexOf(q) !== -1;
      var on = okCat && okQ;
      node.hidden = !on;
      if (on) visible++;
    });
    if (empty) empty.hidden = visible !== 0;
    if (count) count.textContent = visible + ' / ' + CAPS.length + ' CAPABILITIES';
  }

  function initStats() {
    var live = document.getElementById('capStatLive');
    var tools = document.getElementById('capStatTools');
    var notes = document.getElementById('capStatNotes');
    var favs = document.getElementById('capStatFavs');
    if (live) live.textContent = String(CAPS.length);
    if (tools) tools.textContent = String(CAPS.filter(function (x) { return x.cat === '工具' && x.name !== '极客工具库'; }).length);
    try {
      if (notes && window.Nexus && window.Nexus.memoList) notes.textContent = String(window.Nexus.memoList().length);
      if (favs && window.Nexus && window.Nexus.favorites) favs.textContent = String(window.Nexus.favorites.count());
    } catch (e) {}
  }

  function init() {
    var grid = document.getElementById('capGrid');
    if (!grid) return;
    grid.innerHTML = CAPS.map(card).join('');
    renderChips();
    initStats();
    applyFilter();

    var search = document.getElementById('capSearch');
    if (search) {
      search.addEventListener('input', function () {
        state.q = search.value || '';
        applyFilter();
      });
    }
    var chips = document.getElementById('capChips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-cap-cat]') : null;
        if (!btn) return;
        state.cat = btn.getAttribute('data-cap-cat') || '全部';
        renderChips();
        applyFilter();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
