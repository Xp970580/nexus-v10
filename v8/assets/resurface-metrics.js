/* NEXUS V9 · Resurface Metrics (local only)
 * 只读本地计数，不上传、不包含正文。
 */
(function () {
  'use strict';

  const LABEL = {
    'R-AGE': '时间',
    'R-TAG': '同标签',
    'R-SOURCE': '来源',
    'R-DUE': '到期',
    'R-ECHO': '同主题',
    'R-RANDOM': '兜底'
  };

  function summary() {
    const S = window.NexusResurfaceState;
    if (!S) return null;
    const data = S.summary();
    const reasons = Object.keys(data.reasons || {}).map(code => ({
      code: code,
      label: LABEL[code] || code,
      count: data.reasons[code]
    })).sort((a, b) => b.count - a.count);
    return {
      counters: data.counters,
      today: data.today,
      sevenDay: data.sevenDay,
      totalItems: data.totalItems,
      reasons: reasons,
      seed: data.seed
    };
  }

  function debugText() {
    const s = summary();
    if (!s) return 'resurface: unavailable';
    const c = s.counters || {};
    const w = s.sevenDay || {};
    return [
      '今天：' + (s.today ? s.today.done + '/' + s.today.total : '0/0'),
      '7 日完成率：' + (w.done || 0) + '/' + (w.shown || 0) + ' = ' + (w.completionRate || 0) + '%',
      '展示 ' + (c.shown || 0) + ' / 打开 ' + (c.opened || 0) + ' / 完成 ' + (c.done || 0),
      '稍后 ' + (c.later || 0) + ' / 不感兴趣 ' + (c.not_interested || 0) + ' / 换批 ' + (c.refreshes || 0),
      '状态条目 ' + (s.totalItems || 0),
      '理由：' + (s.reasons || []).map(r => r.label + ' ' + r.count).join(' / ')
    ].join('\n');
  }

  window.NexusResurfaceMetrics = { summary: summary, debugText: debugText };
})();
