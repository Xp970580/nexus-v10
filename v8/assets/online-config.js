/* NEXUS V10 · 联机公开配置（仅放 Supabase URL 与 anon public key）
   不要把 service_role key 写进这个文件或任何前端文件。
   留空时自动使用「本机演示」：同一浏览器开两个标签页即可完成双人象棋对局。
   配置后刷新联机大厅，会使用 Supabase Anonymous Sign-in 创建匿名游客并跨设备联机。 */
(function (global) {
  'use strict';
  global.NEXUS_ONLINE_CONFIG = {
    supabaseUrl: '',
    supabaseAnonKey: '',
    roomTtlMinutes: 30,
    pollMs: 900
  };
})(typeof self !== 'undefined' ? self : this);