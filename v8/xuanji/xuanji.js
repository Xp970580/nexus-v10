/* ===== NEXUS 接入层：内联 handler 已改为 data-act，由这里统一委托 ===== */
(function () {
  var __NX_ACTS = [
function(event){ cycleTheme(); },
function(event){ teachOpen(); },
function(event){ toggleHelp(true); },
function(event){ toggleDict(true); },
function(event){ toggleHistory(); },
function(event){ clearHistory(); },
function(event){ if(event.target===this)toggleDict(false); },
function(event){ toggleDict(false); },
function(event){ if(event.target===this)toggleHelp(false); },
function(event){ toggleHelp(false); },
function(event){ if(event.target===this)toggleTeach(false); },
function(event){ toggleTeach(false); },
function(event){ doBazi(); },
function(event){ saveMyBirth('bz'); },
function(event){ doBazi(true); },
function(event){ saveBazi(); },
function(event){ listBaziHistory(); },
function(event){ doZiwei(); },
function(event){ saveMyBirth('zw'); },
function(event){ doZiwei(true); },
function(event){ doHehun(); },
function(event){ saveMyBirth('hh'); },
function(event){ doLiuyao(); },
function(event){ randomLiuyao(); },
function(event){ doMeihua(); },
function(event){ mhNow(); },
function(event){ doMeihuaNum(); },
function(event){ doQimen(); },
function(event){ doLiuren(); },
function(event){ doXiao(); },
function(event){ nowXiao(); },
function(event){ doCezi(); },
function(event){ randomChar(); },
function(event){ doZheji(); },
function(event){ todayZheji(); },
function(event){ doZhejiMonth(); },
function(event){ doChengGu(); },
function(event){ doLiunian(); },
function(event){ doHucan(); },
function(event){ saveMyBirth('hc'); },
function(event){ doKanyu(); },
function(event){ nowKanyu(); },
function(event){ doXingming(); },
function(event){ doQiming(); },
function(event){ doQizheng(); },
function(event){ saveMyBirth('qz'); },
function(event){ doYizhang(); },
function(event){ nowYizhang(); },
function(event){ saveMyBirth('yz'); },
function(event){ jyToday(); },
function(event){ doJinyun(); },
function(event){ jyMonth(); },
function(event){ jyWeek(); },
function(event){ jyNow(); },
function(event){ doQianyun(); },
function(event){ qyDemo(); },
function(event){ qyNow(); },
function(event){ doQyCalib(); }
];
  /* ---- 懒加载包：非八字模块的引擎与渲染都在 xuanji-rest.js，用到才下载 ---- */
  var __restPromise = null;
  var __restErrorAt = 0;
  function ensureRest() {
    if (window.__XJ_REST_READY__) return Promise.resolve(true);
    if (__restPromise) return __restPromise;
    __restPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      var v = window.__XJ_VER__ || '';
      s.src = 'xuanji-rest.js' + (v ? '?v=' + v : '');
      s.async = true;
      s.onload = function () { window.__XJ_REST_READY__ = true; __restErrorAt = 0; resolve(true); };
      s.onerror = function () {
        __restPromise = null;
        // 同一秒内的重复尝试（预取 + 点击）只提示一次；用户过一会再试仍能看到提示
        if (typeof toast === 'function' && Date.now() - __restErrorAt > 1500) {
          __restErrorAt = Date.now();
          toast('模块包加载失败，请检查网络后重试');
        }
        resolve(false);
      };
      document.head.appendChild(s);
    });
    return __restPromise;
  }
  window.__ensureXuanjiRest = ensureRest;
  /* 0..16 是首屏动作（主题/帮助/词典/历史/八字起盘与存档），其余一律先确保 rest 就位；
     例外见 __REST_ACTS：索引在首屏段内、但实现会调 rest 里函数的动作（红队 2026-12-10 抓到的 14 号"起盘并入互参"）。 */
  var __CORE_MAX_ACT = 16;
  var __REST_ACTS = { 14: 1 };
  var __CORE_NAMED = { toggleHistory: 1, exportResult: 1, printResult: 1, copyResult: 1, dictCopy: 1, dstBz: 1, loadBazi: 1, delBazi: 1, doBazi: 1, saveToNexus: 1 };
  function named(name, el, ev) {
    switch (name) {
      case 'toggleHistory': if (typeof toggleHistory === 'function') toggleHistory(); break;
      case 'exportResult': if (typeof exportResult === 'function') exportResult(); break;
      case 'printResult': window.print(); break;
      case 'copyResult': if (typeof copyResult === 'function') copyResult(el); break;
      case 'dictCopy': if (typeof dictCopy === 'function') dictCopy(el); break;
      case 'dstBz': if (typeof dstMinus1h === 'function') dstMinus1h('bz_hour', doBazi); break;
      case 'dstJy': if (typeof dstMinus1h === 'function') dstMinus1h('jy_hour', doJinyun); break;
      case 'loadBazi': if (typeof loadBazi === 'function') loadBazi(parseInt(el.getAttribute('data-i'), 10)); break;
      case 'delBazi': if (typeof delBazi === 'function') delBazi(parseInt(el.getAttribute('data-i'), 10)); break;
      case 'zjMonth': if (typeof zjMonthFilter === 'function') zjMonthFilter(el.getAttribute('data-f')); break;
      case 'doBazi': if (typeof doBazi === 'function') doBazi(); break;
      case 'doCezi': if (typeof doCezi === 'function') doCezi(); break;
      case 'doJinyun': if (typeof doJinyun === 'function') doJinyun(); break;
      case 'jyMonth': if (typeof jyMonth === 'function') jyMonth(); break;
      case 'jyWeek': if (typeof jyWeek === 'function') jyWeek(); break;
      case 'saveToNexus': if (typeof saveToNexus === 'function') saveToNexus(); break;
      default: break;
    }
  }
  function dispatch(t, e) {
    var v = t.getAttribute('data-act');
    var idx = -1, needRest;
    if (/^\d+$/.test(v)) { idx = parseInt(v, 10); needRest = idx > __CORE_MAX_ACT || !!__REST_ACTS[idx]; }
    else { needRest = !__CORE_NAMED[v]; }
    function run() {
      if (idx >= 0) { var fn = __NX_ACTS[idx]; if (fn) fn.call(t, e); }
      else named(v, t, e);
    }
    if (!needRest) { run(); return; }
    ensureRest().then(function (ok) { if (ok) run(); });
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    dispatch(t, e);
  }, true);
})();


/* ===== NEXUS 自用版：全模块直接可用 ===== */
window.__VERSION__='1.0.0';
window.__XJ_VER__=window.NEXUS_VERSION||'unknown';

/* ================================================================
   玄机排盘 · 综合引擎 v2
   数据来源：传统经典古籍整理（渊海子平/紫微斗数全书/卜筮正宗/梅花易数/奇门遁甲统宗/大六壬指南）
   ================================================================ */
/* 模块索引（单文件按区块顺序执行，改代码前先按此定位；新增跨模块逻辑请抽到对应区块，勿在各页各写一份）
   ① 历法与天文核心   —— JD/节气/真太阳时/干支（受保护，改动须先对拍 lunar-javascript）
   ② 出生校正与口径   —— zishiAdvance/lateZiDate/shiftDate/suiYear（跨日与岁运定位全站唯一入口）
   ③ 八字引擎         —— 四柱/十神/喜用/大运/baziSuiyun/流年评注
   ④ 紫微引擎         —— 农历安星/庙旺/四化/格局/断语
   ⑤ 六爻引擎         —— 纳甲/世应/用神(liuyaoYongMap)/旺衰/动变(liuyaoBianInfo)
   ⑥ 梅花/奇门/六壬/小六壬/择日/堪舆等单法引擎
   ⑦ 评分与互参       —— scoreBazi/scoreZiwei/scoreLiuyao/scoreQimen…/hucanCore
   ⑧ 渲染与页面       —— 各 doXxx 入口、结果渲染、导出/打印/主题/路由
   注：跨页共用的口径务必走 ②；评分用神/断语用神各页统一走对应引擎的映射函数。 */

/* ---------- 基础常量 ---------- */
var GAN=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
var ZHI=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
var WX=['木','木','火','火','土','土','金','金','水','水'];   // 天干五行
var ZHI_SX=['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];
var WXIDX={'木':0,'火':1,'土':2,'金':3,'水':4};
var WXN=['木','火','土','金','水'];

/* ================================================================
   历法引擎 v3（权威数据表，GB/T 33661-2017 农历编算标准）
   数据来源：solarlunar@2.0.7 内置农历/节气表（1900-2100）
   ================================================================ */
var LUNAR_INFO=[19416,19168,42352,21717,53856,55632,91476,22176,39632,21970,19168,42422,42192,53840,119381,46400,54944,44450,38320,84343,18800,42160,46261,27216,27968,109396,11104,38256,21234,18800,25958,54432,59984,28309,23248,11104,100067,37600,116951,51536,54432,120998,46416,22176,107956,9680,37584,53938,43344,46423,27808,46416,86869,19872,42416,83315,21168,43432,59728,27296,44710,43856,19296,43748,42352,21088,62051,55632,23383,22176,38608,19925,19152,42192,54484,53840,54616,46400,46752,103846,38320,18864,43380,42160,45690,27216,27968,44870,43872,38256,19189,18800,25776,29859,59984,27480,23232,43872,38613,37600,51552,55636,54432,55888,30034,22176,43959,9680,37584,51893,43344,46240,47780,44368,21977,19360,42416,86390,21168,43312,31060,27296,44368,23378,19296,42726,42208,53856,60005,54576,23200,30371,38608,19195,19152,42192,118966,53840,54560,56645,46496,22224,21938,18864,42359,42160,43600,111189,27936,44448,84835,37744,18936,18800,25776,92326,59984,27424,108228,43744,37600,53987,51552,54615,54432,55888,23893,22176,42704,21972,21200,43448,43344,46240,46758,44368,21920,43940,42416,21168,45683,26928,29495,27296,44368,84821,19296,42352,21732,53600,59752,54560,55968,92838,22224,19168,43476,42192,53584,62034,54560];
function lYearDays(y){ var i,sum=348; for(i=0x8000;i>0x8;i>>=1){ sum+=(LUNAR_INFO[y-1900]&i)?1:0; } return sum+leapDays(y); }
function leapMonth(y){ return (LUNAR_INFO[y-1900]&0xf); }
function leapDays(y){ return leapMonth(y)?((LUNAR_INFO[y-1900]&0x10000)?30:29):0; }
function monthDays(y,m){ return m>12||m<1?-1:((LUNAR_INFO[y-1900]&(0x10000>>m))?30:29); }
function getTerm(y,n){
  if(y<1900||y>2100)return-1; if(n<1||n>24)return-1;
  // 北京时制的交节日（solarTermTime 为 UT 日，直接取 .d 会差 1 天，如 2024 小寒 UT 1/5 20:09 = 北京 1/6 04:09）
  var t=solarTermTime(y,n);
  var bjd=jdFromDate(t.y,t.m,t.d)+(t.h+8-12)/24+t.min/1440;
  return jdToDate(bjd).d;
}
function solar2lunar(y,m,d,hour){
  if(y<1900||y>2100)return null;
  if(y===1900&&m===1&&d<31)return null;
  var offset=(Date.UTC(y,m-1,d)-Date.UTC(1900,0,31))/86400000;
  var i,temp=0;
  for(i=1900;i<2101&&offset>0;i++){ temp=lYearDays(i); offset-=temp; }
  if(offset<0){ offset+=temp; i--; }
  var year=i,leap=leapMonth(i),isLeap=false;
  for(i=1;i<13&&offset>0;i++){
    if(leap>0&&i===(leap+1)&&!isLeap){ --i; isLeap=true; temp=leapDays(year); }
    else { temp=monthDays(year,i); }
    if(isLeap&&i===(leap+1)){ isLeap=false; }
    offset-=temp;
  }
  if(offset===0&&leap>0&&i===leap+1){ isLeap=isLeap?false:true; --i; }
  if(offset<0){ offset+=temp; --i; }
  var month=i, day=offset+1;
  var gzYear, gzMonth;
  /* 传入出生时刻(24小时制)时月柱/年柱按精确交节时刻切分，与 buildBazi 的 preciseMonthYear 完全同源；
     不传时维持“交节日粒度”（供只看农历、或按某日查月建的场景，保持向后兼容） */
  var hh=(typeof hour==='number'&&isFinite(hour))?hour:null;
  if(hh!==null){
    var pm=preciseMonthYear(y,m,d,hh);
    gzYear=GAN[pm.gy]+ZHI[pm.gz];
    gzMonth=GAN[pm.mg]+ZHI[pm.mz];
  } else {
    var term3=getTerm(y,3);
    gzYear=toGanZhi(y-4);
    if(Date.UTC(y,m-1,d)<Date.UTC(y,1,term3)){ gzYear=toGanZhi(y-5); }
    var firstNode=getTerm(y,m*2-1);
    // 月柱：五虎遁月干（与八字 preciseMonthYear 同源，替代原序数法纪月；节按北京日切分）
    var gzYear0=(gzYear||'').charAt(0);
    var mz0=m%12; // 节后月支：公历1月(小寒后)=丑(1)…12月(大雪后)=子(0)
    var mzS=(d>=firstNode)?mz0:((mz0-1+12)%12);
    gzMonth=GAN[monthGan(GAN.indexOf(gzYear0),mzS)]+ZHI[mzS];
  }
  var dayCyclical=Date.UTC(y,m-1,1,0,0,0)/86400000+25567+10;
  var gzDay=toGanZhi(dayCyclical+d-1);
  return {lYear:year,lMonth:month,lDay:day,isLeap:isLeap,leapMonth:leap,gzYear:gzYear,gzMonth:gzMonth,gzDay:gzDay};
}
function toGanZhi(offset){ return GAN[((offset%10)+10)%10]+ZHI[((offset%12)+12)%12]; }
function lunar2solar(y,m,d,isLeap){
  var leap=leapMonth(y);
  if(isLeap&&leap!==m)return null;
  if(y<1900||y>2100)return null;
  var day=monthDays(y,m);
  if(d>day)return null;
  var offset=0;
  for(var i=1900;i<y;i++){ offset+=lYearDays(i); }
  var added=false;
  for(i=1;i<m;i++){ var lm=leapMonth(y); if(!added){ if(lm<=i&&lm>0){ offset+=leapDays(y); added=true; } } offset+=monthDays(y,i); }
  if(isLeap)offset+=leapDays(y);
  var st=Date.UTC(1900,1,30,0,0,0);
  var cal=new Date((offset+d-31)*86400000+st);
  return {y:cal.getUTCFullYear(),m:cal.getUTCMonth()+1,d:cal.getUTCDate()};
}
function monthZhiOfSolar(y,m,d){
  // 该月所属"节"（定月支）：1月小寒1、2月立春3、3月惊蛰5…12月大雪23
  var jieByMonth={1:1,2:3,3:5,4:7,5:9,6:11,7:13,8:15,9:17,10:19,11:21,12:23};
  var jieZhi={1:1,3:2,5:3,7:4,9:5,11:6,13:7,15:8,17:9,19:10,21:11,23:0}; // 节→月支
  var jieN=jieByMonth[m]||1, day=getTerm(y,jieN), zhi=jieZhi[jieN];
  if(d>=day) return zhi;
  return (zhi-1+12)%12;
}

/* 地支藏干：0子..11亥 */
var HIDDEN={
  0:['癸'],1:['己','癸','辛'],2:['甲','丙','戊'],3:['乙'],
  4:['戊','乙','癸'],5:['丙','庚','戊'],6:['丁','己'],7:['己','丁','乙'],
  8:['庚','壬','戊'],9:['辛'],10:['戊','辛','丁'],11:['壬','甲']
};

/* ---------- 历法引擎（真实算法） ---------- */
/* 儒略日→干支日：以1900-1-1=甲戌（序10）为基准 */
function jdFromDate(y,m,d){
  var a=Math.floor((14-m)/12), yy=y+4800-a, mm=m+12*a-3;
  return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;
}
/* 24节气名 & 黄经（0=春分起，每15°一节气） */
var TERM_NAME=['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
var TERM_LON=[285,300,315,330,345,0,15,30,45,60,75,90,105,120,135,150,165,180,195,210,225,240,255,270];
/* 带时刻的儒略日（Meeus：jdFromDate 返回该日正午12点，故 (h-12)/24） */
function JD(y,m,d,h,mn){ return jdFromDate(y,m,d)+(h-12)/24+(mn||0)/1440; }
/* 太阳视黄经（简化公式，含周年中心差；误差约数十角分→交节时刻偏差约十几分钟内，对术数够用） */
function sunLon(jd){
  var T=(jd-2451545.0)/36525;
  var L0=280.46646+36000.76983*T+0.0003032*T*T;
  var M=(357.52911+35999.05029*T-0.0001537*T*T)*Math.PI/180;
  var C=(1.914602-0.004817*T-0.000014*T*T)*Math.sin(M)+(0.019993-0.000101*T)*Math.sin(2*M)+0.000289*Math.sin(3*M);
  var lon=(L0+C)%360;
  // 视黄经：补光行差(−20.5″)与章动(±17″)，提升交节时刻精度（Meeus 低精度章动项）
  var omega=(125.04452-1934.136261*T)*Math.PI/180;
  lon=lon-0.00569-0.00478*Math.sin(omega);
  lon=((lon%360)+360)%360; return lon;
}
/* 年份y第n个节气的交节JD（牛顿迭代求太阳黄经=TERM_LON[n-1]） */
function solarTermJD(y,n){
  var target=TERM_LON[n-1];
  var approxMo=[1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12][n-1];
  var approxD=[5,20,4,19,6,21,5,20,6,21,6,21,7,23,7,23,8,23,8,23,7,22,7,22][n-1];
  var jd=JD(y,approxMo,approxD,12);
  for(var i=0;i<20;i++){
    var lon=sunLon(jd);
    var dlt=(lon-target+360)%360; if(dlt>180)dlt-=360;   // 太阳日行约1°
    if(Math.abs(dlt)<0.00001) break;
    jd-=dlt;
  }
  return jd;
}
/* JD→公历(y,m,d,h,min) */
function jdToDate(jd){
  var z=Math.floor(jd+0.5), f=(jd+0.5)-z, A;
  if(z<2299161){ A=z; }else{ var al=Math.floor((z-1867216.25)/36524.25); A=z+1+al-Math.floor(al/4); }
  var B=A+1524, C=Math.floor((B-122.1)/365.25), D=Math.floor(365.25*C), E=Math.floor((B-D)/30.6001);
  var day=B-D-Math.floor(30.6001*E)+f;
  var month=(E<14)?E-1:E-13;
  var year=(month>2)?C-4716:C-4715;
  var h=(day-Math.floor(day))*24, hd=Math.floor(day);
  return {y:year,m:month,d:hd,h:Math.floor(h),min:Math.floor((h-Math.floor(h))*60)};
}
/* 节气n在y年的精确交节时刻，返回{y,m,d,h,min} */
function solarTermTime(y,n){ return jdToDate(solarTermJD(y,n)); }
/* 交节时刻→"北京时制 JD"（solarTermTime 为 UT，需 +8h 统一时制） */
function termBJD(y,n){ var t=solarTermTime(y,n); return jdFromDate(t.y,t.m,t.d)+(t.h+8-12)/24+t.min/1440; }
/* 临节提示文案：diffH=出生距月令交节的小时数（取绝对值）。
   精度口径：本引擎太阳黄经为 Meeus 低精度级，与开源历法库 lunar-javascript 对拍 1990-2025 共 828 个节气，
   实测最大偏差 ±13 分钟、无超 15 分钟者；故 15 分钟内视为「可能因引擎误差而改月柱」，须明示存疑，
   不能像原来那样一律报「与排盘结果一致」——那会给出虚假的确定性 */
function jieNearNote(diffH){
  var ah=Math.abs(diffH), h=Math.floor(ah+1e-9), mm=Math.round((ah-h)*60);
  if(mm>=60){ h+=1; mm-=60; }
  var span=(h?h+' 小时 ':'')+mm+' 分钟';
  if(ah*60<=15) return '<b>警示：出生距交节仅约 '+span+'，落在本引擎节气时刻误差范围内（对拍开源历法库实测最大偏差 ±13 分钟），月柱（进而年柱/大运/十神）可能因此改判，请以专业万年历的交节时刻复核</b>';
  if(ah<=48) return '你出生在节气交界附近（距交节约 '+span+'），月柱已按精确交节时刻核对，与排盘结果一致；若再靠近 ±13 分钟内则需外部复核';
  return '出生距月令交节约 '+span+'，月支明确为 ';
}
/* 精确年柱/月柱：年以立春交节时刻换年，月以各"节"交节时刻换月（输入公历，hour 为所用时制的小时） */
function preciseMonthYear(y,m,d,hour){
  var hh=(typeof hour==='number'&&isFinite(hour))?hour:12;
  var bJD=jdFromDate(y,m,d)+(hh-12)/24;             // 出生时刻（与 hour 同制）
  var gyYear=(bJD>=termBJD(y,3))?y:(y-1);           // 立春（精确时刻）换年
  var gy=yearGanZhi(gyYear)[0], gz=yearGanZhi(gyYear)[1];
  var jieByMonth={1:1,2:3,3:5,4:7,5:9,6:11,7:13,8:15,9:17,10:19,11:21,12:23};
  var jieZhiMap={1:1,3:2,5:3,7:4,9:5,11:6,13:7,15:8,17:9,19:10,21:11,23:0};
  var jn=jieByMonth[m], tjJD=termBJD(y,jn), mz, startN, startY, startJD;
  if(bJD<tjJD){                                     // 未到本月节 → 归属上一节
    mz=(jn===1)?0:jieZhiMap[jn-2];
    startN=(jn===1)?23:jn-2; startY=(jn===1)?(y-1):y;
    startJD=termBJD(startY,startN);
  } else { mz=jieZhiMap[jn]; startN=jn; startY=y; startJD=tjJD; }
  return {gy:gy,gz:gz,mz:mz,mg:monthGan(gy,mz),gyYear:gyYear,startN:startN,startY:startY,startJD:startJD,bJD:bJD};
}
/* 中国夏令时（1935-1991，起止日均含）。表源：Renhuai123/ziwei-doushu lib/ziwei/dst-cn.ts（MIT）
   每项 [年, 起月, 起日, 止月, 止日]；仅标记，不自动减 1 小时——用户可能报的是已换算过的标准时，
   默默减时会把时柱整体挪错一个时辰 */
var DST_CN=[[1935,5,1,9,30],[1936,5,1,9,30],[1937,5,1,9,30],[1938,5,1,9,30],
[1939,5,1,9,30],[1940,5,1,9,30],[1941,5,1,9,30],[1942,5,1,9,30],
[1943,5,1,9,30],[1944,5,1,9,30],[1945,5,1,9,30],[1946,5,1,9,30],
[1947,5,1,9,30],[1948,5,1,9,30],[1949,5,1,9,30],[1950,5,1,9,30],
[1951,5,1,9,30],[1952,3,1,10,31],[1953,4,1,10,31],[1954,4,1,10,31],
[1955,5,1,9,30],[1956,5,1,9,30],[1957,4,1,9,30],[1958,4,1,9,30],
[1959,4,1,9,30],[1960,6,1,9,30],[1961,6,1,9,30],[1974,4,1,10,31],
[1975,4,1,10,31],[1979,7,1,9,30],[1986,5,4,9,14],[1987,4,12,9,13],
[1988,4,10,9,11],[1989,4,16,9,17],[1990,4,15,9,16],[1991,4,14,9,15]];
/* 某年夏令时区间（含端点日），无则返回 null */
function chinaDSTSpan(y){
  for(var i=0;i<DST_CN.length;i++){ if(DST_CN[i][0]===y) return {sM:DST_CN[i][1],sD:DST_CN[i][2],eM:DST_CN[i][3],eD:DST_CN[i][4]}; }
  return null;
}
/* 是否落在夏令时区间内（按日期判定，不看小时；纯日期比较，边界日含） */
function isChinaDST(y,m,d){
  var t=chinaDSTSpan(y);
  if(!t) return false;
  if(m>t.sM&&m<t.eM) return true;
  if(m===t.sM){ if(d>=t.sD) return true; }
  else if(m===t.eM){ if(d<=t.eD) return true; }
  return false;
}
/* 夏令时一键减1小时重排：把指定时刻输入框减1小时后重跑对应模块（h=0 减时会跨日，不代劳，提示用户手改前一日23时） */
function dstMinus1h(hourId,rerunFn){
  var inp=el(hourId); if(!inp) return;
  var h=parseInt(inp.value,10);
  if(!isFinite(h)){ toast('请先填写出生时刻'); return; }
  if(h<=0){ toast('当前已是0时，减1小时需跨日——请把日期改前一日、时刻填23再重排'); return; }
  inp.value=h-1;
  if(typeof rerunFn==='function') rerunFn();
}
/* 真太阳时：平太阳时(北京时间整点h) + 经度修正 + 均时差 */
function trueSolarHour(y,m,d,h,lon){
  lon=(lon===undefined||isNaN(lon))?120:+lon;
  var start=Date.UTC(y,0,1), cur=Date.UTC(y,m-1,d);
  var N=Math.round((cur-start)/86400000)+1; // 年积日
  var B=2*Math.PI*(N-1)/365; // NOAA 均时差公式的年角参数
  var eot=229.18*(0.000075+0.001868*Math.cos(B)-0.032077*Math.sin(B)-0.014615*Math.cos(2*B)-0.040849*Math.sin(2*B)); // 均时差(分钟)
  var lonAdj=(lon-120)*4; // 经度修正(分钟)，东经120为标准
  var tsH=h+(lonAdj+eot)/60; // 真太阳时(小时,可为小数)
  var dayOff=0;                          // 跨日偏移：真太阳时越过 0 点/24 点时所属的前/后一日
  while(tsH<0){ tsH+=24; dayOff--; }
  while(tsH>=24){ tsH-=24; dayOff++; }
  var tsHr=Math.floor(tsH), tsMin=Math.round((tsH-tsHr)*60);
  /* 分钟四舍五入进位（如 23.995→23:60）时 tsH 必须同步进位，否则 tsHr 已是 24 而 tsH 仍为 23.995，
     执行下方 tsH-24 会得到负数，zishiAdvance 失效、dayOff 与起占口径互相矛盾 */
  if(tsMin>=60){ tsHr+=1; tsMin-=60; tsH=tsHr+tsMin/60; }
  if(tsHr>=24){ tsHr-=24; tsH=tsH-24; dayOff++; }
  return {h:tsH,hour:tsHr,min:tsMin,eot:eot,lonAdj:lonAdj,lon:lon,dayOff:dayOff,dst:isChinaDST(y,m,d)};
}
/* 日柱干支：以 1900-01-01 甲戌为锚点的儒略日推算法 */
function dayGanZhi(y,m,d){
  var base=jdFromDate(1900,1,1);
  var diff=jdFromDate(y,m,d)-base; // 天数差
  // 1900-1-1 = 甲戌：gan序10,zhi序10
  var g=((10+diff)%10+10)%10, z=((10+diff)%12+12)%12;
  return [g,z];
}
function yearGanZhi(y){ var n=(y-4)%60; if(n<0)n+=60; return [n%10,n%12]; }

/* 五虎遁：年干->寅月干 */
var WUHU={0:2,1:4,2:6,3:8,4:0,5:2,6:4,7:6,8:8,9:0};
function monthGan(gy,mz){ return (WUHU[gy]+((mz-2+12)%12))%10; } // 五虎遁：寅月干+月支相对寅位偏移
/* 五鼠遁：日干->子时干 */
var WUSHU={0:0,1:2,2:4,3:6,4:8,5:0,6:2,7:4,8:6,9:8};
function hourGan(gy,hz){ return (WUSHU[gy]+hz)%10; }
function hourZhi(hour){ hour=+hour; if(!isFinite(hour)) hour=0; var z=Math.floor((hour+1)/2); return ((z%12)+12)%12; } // 归一化，负时辰（西经地真太阳时）不再返回 -1

/* 十神：以日干定 */
function shishen(dayG,otherG){
  var di=WXIDX[WX[dayG]], oi=WXIDX[WX[otherG]];
  var sameYin=(dayG%2===otherG%2);
  if(di===oi) return sameYin?'比肩':'劫财';
  if((di+1)%5===oi) return sameYin?'食神':'伤官';   // 我生（di+1）
  if((di+4)%5===oi) return sameYin?'偏印':'正印';   // 生我（di+4）
  if((di+3)%5===oi) return sameYin?'七杀':'正官';   // 克我（di+3 克 di）
  if((di+2)%5===oi) return sameYin?'偏财':'正财';   // 我克（di 克 di+2）
  return '';
}

/* ---------- 八字引擎 ---------- */
function buildBazi(y,m,d,hour,gender,lon){ // lon 仅为兼容旧调用保留：真太阳时由调用方先校正后再传入 hour
  // 年/月柱按精确交节时刻（含时制统一，交节当天不再按日粒度误判），日柱用儒略日干支
  var hh0=(typeof hour==='number'&&isFinite(hour))?hour:12;
  var myz=preciseMonthYear(y,m,d,hh0);
  var gy=myz.gy, gz=myz.gz, mz=myz.mz, mg=myz.mg;
  var dg0=dayGanZhi(y,m,d);
  var dgz=dg0[0], dz=dg0[1];
  var hz=hourZhi(hour), hg=hourGan(dgz,hz);
  var dayG=dgz;
  var pillars=[
    {label:'年柱',g:gy,z:gz},
    {label:'月柱',g:mg,z:mz},
    {label:'日柱',g:dgz,z:dz},
    {label:'时柱',g:hg,z:hz}
  ];
  // 五行力量（近似加权）
  var w=[0,0,0,0,0];
  pillars.forEach(function(p){
    w[WXIDX[WX[p.g]]]+=0.4;
    var hid=HIDDEN[p.z];
    hid.forEach(function(g,idx){ w[WXIDX[WX[GAN.indexOf(g)]]]+=idx===0?0.6:0.3; });
  });
  var dw=WXIDX[WX[dayG]], total=w.reduce(function(a,b){return a+b;},0);
  /* 身强弱·传统三要素量化（得令+得地+得势）
     得令：日主对月令旺相休囚死（同我=旺50、生我=相40、我生=休20、我克=囚10、克我=死0）
     得地：年日时三支藏干中比劫/印之根气（主气12/中气8/余气4，印减半；月令已由得令体现不重复计）
     得势：年月时天干比劫+10、印+5 */
  var moonWX=WXIDX[WX[GAN.indexOf(HIDDEN[mz][0])]]; // 月令主气五行
  var ling = moonWX===dw?50 : moonWX===(dw+4)%5?40 : moonWX===(dw+1)%5?20 : moonWX===(dw+2)%5?10 : 0;
  var gen=0, shi=0;
  pillars.forEach(function(p,i2){
    if(i2!==1){ HIDDEN[p.z].forEach(function(g,idx){
      var rel=shishen(dayG,GAN.indexOf(g)), base=idx===0?12:idx===1?8:4;
      if(rel==='比肩'||rel==='劫财'){ gen+=base; if(idx===0){ var cs=csOf(dayG,p.z); if(cs==='临官'||cs==='帝旺') gen+=6; } } // 禄刃通根加重
      else if(rel==='正印'||rel==='偏印') gen+=base/2;
    }); }
    if(i2===2) return; // 日干自身不计天干帮扶
    var rel2=shishen(dayG,p.g);
    if(rel2==='比肩'||rel2==='劫财') shi+=10; else if(rel2==='正印'||rel2==='偏印') shi+=5;
  });
  /* 身强身弱传统三要素量化（满分约110，≥55 判强）：
     得令 ling——月令对日主的旺相休囚死（旺50/相40/休20/囚10/死0），权重最高；
     得地 gen——地支藏干通根（主气12/中气8/余气4，印星减半；禄刃再加6），看日主有无根基；
     得势 shi——天干帮扶（比劫10/印5），看全局生扶多寡。 */
  var strength=ling+gen+shi;                       // 满分约 110
  var strong=strength>=55;                          // 扶抑法：强则抑、弱则扶
  var selfPow=w[dw]+w[(dw+4)%5];                    // 原始五行力量（供 selfRatio/从格判定，不乘系数）
  // 喜用（扶抑法）——同时给出五行索引数组，供各模块统一取用（避免各处按 p.strong 重算，从格/专旺时会取反）
  var yongWxArr, jiWxArr, yongshen;
  if(strong){ yongWxArr=[(dw+1)%5,(dw+2)%5,(dw+3)%5]; jiWxArr=[(dw+4)%5,dw]; yongshen=[WXN[(dw+1)%5]+'(食伤)',WXN[(dw+2)%5]+'(财)',WXN[(dw+3)%5]+'(官杀)'].join('、'); }
  else { yongWxArr=[(dw+4)%5,dw]; jiWxArr=[(dw+1)%5,(dw+2)%5,(dw+3)%5]; yongshen=[WXN[(dw+4)%5]+'(印)',WXN[dw]+'(比劫)'].join('、'); }
  /* 从格/专旺（《滴天髓》）：三要素分极低→日主孤立无援，弃命从最旺一行；
     分极高→旺极成势（曲直/炎上/稼穑/从革/润下），顺用印比食伤。满足则改取顺势用神，喜用数组同步改写 */
  var congGe=null;
  if(strength<=14){
    var mx=0; for(var wi=1;wi<5;wi++){ if(w[wi]>w[mx]) mx=wi; }
    congGe='从'+WXN[mx]+'格';
    /* 依《渊海子平》从格取用：
       从财格 → 喜财、食伤（生财），忌印比；
       从官杀格 → 喜官杀、财（财滋官杀），忌印比；
       从儿格 → 喜食伤、财（儿又生儿），忌印比；
       从印/从强格 → 喜印、比劫，忌食伤财官。
       注：旧式「旺神+其所生」写法会使从杀格的印、从印格的印比同时落入喜与忌两组，自相矛盾，故按上表分派 */
    if(mx===dw||mx===(dw+4)%5){
      yongWxArr=[dw,(dw+4)%5]; jiWxArr=[(dw+1)%5,(dw+2)%5,(dw+3)%5];
      yongshen=WXN[(dw+4)%5]+'(印)、'+WXN[dw]+'(比劫)，顺其旺势；忌食伤财官逆势';
    } else {
      var congCai=(dw+2)%5, congShi=(dw+1)%5;
      yongWxArr=[mx,(mx===congCai?congShi:congCai)]; jiWxArr=[dw,(dw+4)%5];
      yongshen=WXN[mx]+'(旺神)、'+WXN[mx===congCai?congShi:congCai]+'(顺其旺势)；忌印比扶身逆势';
    }
    strong=false;
  } else if(strength>=96){
    congGe='专旺格（'+'曲直炎上稼穑从革润下'.substr(dw*2,2)+'）';
    yongshen=WXN[dw]+'(比劫)、'+WXN[(dw+4)%5]+'(印)、'+WXN[(dw+1)%5]+'(食伤)，顺其旺势；忌官杀触怒';
    yongWxArr=[dw,(dw+4)%5,(dw+1)%5]; jiWxArr=[(dw+3)%5];  // 专旺喜比劫印食伤，忌官杀
    strong=true;
  }
  // 大运：阴阳年定顺逆，依出生到最近"节"的天数/3 定起运岁，大运干支自月柱顺逆排
  var yang=(gz%2===0);
  var shun = (gender==='male')===yang; // 阳男阴女顺，阴男阳女逆
  var qd=qiyunAge(y,m,d,hour,shun), qiyun=qd.age;
  var dayun=[];
  var monthSeq=seq60(mg,mz); // 月柱60序号
  for(var i=0;i<8;i++){
    var step=shun?(i+1):-(i+1);                       // 顺排自月后一步、逆排自月前一步
    var seq=((monthSeq+step)%60+60)%60;
    dayun.push({g:seq%10,z:seq%12,label:(qiyun+i*10)+'岁'+(i===0&&qd.mon>0?qd.mon+'个月':'')+'起',shun:shun});
  }
  return {pillars:pillars,dayG:dayG,dayZ:dz,yearG:gy,yearZ:gz,gender:gender,wxPower:w,dw:dw,strong:strong,strength:{ling:ling,gen:gen,shi:shi,total:strength},selfRatio:selfPow/total,yongshen:yongshen,yongWx:yongWxArr,jiWx:jiWxArr,congGe:congGe,dayun:dayun,monthZ:mz,qiyun:qiyun,qiyunMon:qd.mon,bY:y,bM:m,bD:d};
}
/* 起运岁：出生时刻到最近"节"交节时刻的时差÷3天（每3天=1岁，1天=4个月，1时辰=10天），顺行取下节、逆行取上节
   坐标系统一为北京时制：jdFromDate 返回当日正午12:00(UT) 的 JDN，北京时 H 点对应 JD = JDN+(H-12)/24；
   交节时刻 solarTermTime 为 UT 系统，+8h 转北京时 */
function qiyunAge(y,m,d,hour,shun){
  var jieN=[3,5,7,9,11,13,15,17,19,21,23,1]; // 12个节（立春起）
  var hh=(typeof hour==='number'&&!isNaN(hour))?hour:0;
  var birthJD=jdFromDate(y,m,d)+(hh-12)/24; // 出生时刻（北京时制 JD）
  function jdOf(t){ return jdFromDate(t.y,t.m,t.d)+(t.h+8-12)/24+t.min/1440; } // 交节UT时刻→北京时制 JD
  function nearest(yy,dir){
    var cand=[];
    for(var k=0;k<jieN.length;k++){
      var t=solarTermTime(yy,jieN[k]);
      var j=jdOf(t);
      if(dir>0&&j>birthJD) cand.push(j);
      if(dir<0&&j<birthJD) cand.push(j);
    }
    if(!cand.length) return null;
    cand.sort(function(a,b){ return dir>0?a-b:b-a; });
    return cand[0];
  }
  var nNext=nearest(y,1)||nearest(y+1,1);
  var nPrev=nearest(y,-1)||nearest(y-1,-1);
  var hours;
  if(shun&&nNext){ hours=(nNext-birthJD)*24; }
  else if(!shun&&nPrev){ hours=(birthJD-nPrev)*24; }
  else { hours=72; }
  var days=Math.max(0,hours/24);
  var age=Math.floor(days/3);                        // 3日=1岁
  var mon=Math.round((days-age*3)*4);                // 余日折月：1日=4个月、1时辰=10天
  if(mon>=12){ age+=1; mon-=12; }
  if(age<1&&mon<1){ mon=1; }                         // 不足1个月按1个月
  return {age:age,mon:mon,days:days};
}

/* 神煞：依日干/日支取；第六参 pills 为四柱[{g,z}]，传入时做临盘校验——只列四柱中真实出现者；第七参 hz 为时辰支（0-11），提供时天乙贵人分昼夜 */
/* 天乙贵人表（全站唯一）：甲戊庚牛羊、乙己鼠猴乡、丙丁猪鸡位、壬癸兔蛇藏、六辛逢马虎。
   数组顺序固定 [昼贵, 夜贵]；昼夜以出生/当值时辰支划分：卯(3)~申(8)为昼，酉(9)~寅(2)为夜。
   八字神煞 shenSha 与今日运势 tianyiGui 共用本表——原两处各写一份同数据表，改一处漏一处即会漂移。 */
var TY_GUI={0:['丑','未'],4:['丑','未'],6:['丑','未'],1:['子','申'],5:['子','申'],2:['亥','酉'],3:['亥','酉'],8:['卯','巳'],9:['卯','巳'],7:['午','寅']};
/* 返回该日干的天乙贵人支数组：未给时辰 → 昼夜两支并列（供"临盘校验"用）；给时辰 → 只取当值一支 */
function tyGuiBranches(dayG,hzIdx){
  var a=TY_GUI[dayG]; if(!a) return null;
  if(typeof hzIdx!=='number'||hzIdx<0) return a;
  return [a[(hzIdx>=3&&hzIdx<=8)?0:1]];
}
function shenSha(dayG,dayZ,yearG,yearZ,monthZ,pills,hz){
  var s=[], chk=!!pills;
  function hasZ(ch){ if(!chk) return true; var i=ZHI.indexOf(ch); for(var k=0;k<pills.length;k++){ if(pills[k].z===i) return true; } return false; }
  function hasG(ch){ if(!chk) return true; var i=GAN.indexOf(ch); for(var k=0;k<pills.length;k++){ if(pills[k].g===i) return true; } return false; }
  // 天乙贵人（昼夜分）：表与昼夜划分统一走全局 TY_GUI / tyGuiBranches（与今日运势 tianyiGui 同源）
  var tyList=tyGuiBranches(dayG,hz);
  if(tyList){
    if(!chk){ s.push('天乙贵人('+tyList.join('/')+')'); }
    else { var hit=null; for(var i=0;i<tyList.length;i++){ if(hasZ(tyList[i])){ hit=tyList[i]; break; } } if(hit) s.push('天乙贵人('+hit+')'); }
  }
  // 桃花（咸池）：申子辰见酉，亥卯未见子，寅午戌见卯，巳酉丑见午
  var tao={0:'酉',4:'酉',8:'酉',2:'卯',6:'卯',10:'卯',1:'午',5:'午',9:'午',3:'子',7:'子',11:'子'};
  if(tao[dayZ]&&hasZ(tao[dayZ])){ s.push('桃花('+tao[dayZ]+')'); }
  // 驿马：申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳
  var ma={0:'寅',4:'寅',8:'寅',2:'申',6:'申',10:'申',1:'亥',5:'亥',9:'亥',3:'巳',7:'巳',11:'巳'};
  if(ma[dayZ]&&hasZ(ma[dayZ])){ s.push('驿马('+ma[dayZ]+')'); }
  // 羊刃：甲卯乙寅丙午丁巳戊午己巳庚酉辛申壬子癸亥
  var yr={0:'卯',1:'寅',2:'午',3:'巳',4:'午',5:'巳',6:'酉',7:'申',8:'子',9:'亥'};
  if(yr[dayG]&&hasZ(yr[dayG])){ s.push('羊刃('+yr[dayG]+')'); }
  // 禄神：甲禄在寅...
  var lu={0:'寅',1:'卯',2:'巳',3:'午',4:'巳',5:'午',6:'申',7:'酉',8:'亥',9:'子'};
  if(lu[dayG]&&hasZ(lu[dayG])){ s.push('禄神('+lu[dayG]+')'); }
  // 华盖：申子辰见辰，亥卯未见未，寅午戌见戌，巳酉丑见丑
  var huagai={0:'辰',4:'辰',8:'辰',2:'戌',6:'戌',10:'戌',1:'丑',5:'丑',9:'丑',3:'未',7:'未',11:'未'};
  if(huagai[dayZ]&&hasZ(huagai[dayZ])){ s.push('华盖('+huagai[dayZ]+')'); }
  // 将星：申子辰见子，亥卯未见卯，寅午戌见午，巳酉丑见酉
  var jiang={0:'子',4:'子',8:'子',2:'午',6:'午',10:'午',1:'酉',5:'酉',9:'酉',3:'卯',7:'卯',11:'卯'};
  if(jiang[dayZ]&&hasZ(jiang[dayZ])){ s.push('将星('+jiang[dayZ]+')'); }
  // 金舆：甲龙乙蛇丙戊羊，丁己猴乡庚犬方，辛猪壬牛癸逢虎
  var jinyu={0:'辰',1:'巳',2:'未',3:'申',4:'未',5:'申',6:'戌',7:'亥',8:'丑',9:'寅'};
  if(jinyu[dayG]&&hasZ(jinyu[dayG])){ s.push('金舆('+jinyu[dayG]+')'); }
  // 天德贵人（依月支）：正丁二坤(申)三壬，四辛五乾(亥)六甲，七癸八艮(寅)九丙，十乙子巽(巳)丑庚
  var tiande={2:'丁',3:'申',4:'壬',5:'辛',6:'亥',7:'甲',8:'癸',9:'寅',10:'丙',11:'乙',0:'巳',1:'庚'};
  if(monthZ!==undefined&&tiande[monthZ]){
    var ch=tiande[monthZ];
    if(!chk||(ZHI.indexOf(ch)>=0?hasZ(ch):hasG(ch))) s.push('天德('+ch+')');
  }
  // 孤辰寡宿（依年支）：亥子丑孤寅寡戌，寅卯辰孤巳寡丑，巳午未孤申寡辰，申酉戌孤亥寡未
  var gugMap={0:['寅','戌'],1:['寅','戌'],2:['寅','戌'],3:['巳','丑'],4:['巳','丑'],5:['巳','丑'],6:['申','辰'],7:['申','辰'],8:['申','辰'],9:['亥','未'],10:['亥','未'],11:['亥','未']};
  if(yearZ!==undefined&&gugMap[yearZ]){
    var g0=gugMap[yearZ][0], g1=gugMap[yearZ][1];
    if(!chk){ s.push('孤辰'+g0+'寡宿'+g1); }
    else { if(hasZ(g0)) s.push('孤辰('+g0+')'); if(hasZ(g1)) s.push('寡宿('+g1+')'); }
  }
  // 文昌贵人（日干）：甲乙巳午报君知，丙戊申宫丁己鸡，庚猪辛鼠壬逢虎，癸人见卯入云梯
  var wenchang={0:'巳',1:'午',2:'申',3:'酉',4:'申',5:'酉',6:'亥',7:'子',8:'寅',9:'卯'};
  if(wenchang[dayG]&&hasZ(wenchang[dayG])){ s.push('文昌('+wenchang[dayG]+')'); }
  // 红鸾/天喜（年支）：红鸾子卯丑寅逆推，天喜为红鸾对冲
  var hongluan={0:'卯',1:'寅',2:'丑',3:'子',4:'亥',5:'戌',6:'酉',7:'申',8:'未',9:'午',10:'巳',11:'辰'};
  if(yearZ!==undefined&&hongluan[yearZ]&&hasZ(hongluan[yearZ])){ s.push('红鸾('+hongluan[yearZ]+')'); }
  var tianxi={0:'酉',1:'申',2:'未',3:'午',4:'巳',5:'辰',6:'卯',7:'寅',8:'丑',9:'子',10:'亥',11:'戌'};
  if(yearZ!==undefined&&tianxi[yearZ]&&hasZ(tianxi[yearZ])){ s.push('天喜('+tianxi[yearZ]+')'); }
  // 魁罡（日柱）：庚辰庚戌壬辰戊戌 四日
  if((dayG===6&&(dayZ===4||dayZ===10))||(dayG===8&&dayZ===4)||(dayG===4&&dayZ===10)){ s.push('魁罡('+GAN[dayG]+ZHI[dayZ]+')'); }
  // 天赦（月令）：春戊寅、夏甲午、秋戊申、冬甲子
  if(monthZ!==undefined){
    var tsPair=(monthZ>=2&&monthZ<=4)?['戊','寅']:(monthZ>=5&&monthZ<=7)?['甲','午']:(monthZ>=8&&monthZ<=10)?['戊','申']:['甲','子'];
    if(dayG===GAN.indexOf(tsPair[0])&&dayZ===ZHI.indexOf(tsPair[1])){ s.push('天赦('+GAN[dayG]+ZHI[dayZ]+')'); }
  }
  // 劫煞/亡神（日支）：申子辰劫巳亡亥、寅午戌劫亥亡巳、巳酉丑劫寅亡申、亥卯未劫申亡寅
  var jie={0:'巳',4:'巳',8:'巳',2:'亥',6:'亥',10:'亥',1:'寅',5:'寅',9:'寅',3:'申',7:'申',11:'申'};
  if(jie[dayZ]&&hasZ(jie[dayZ])){ s.push('劫煞('+jie[dayZ]+')'); }
  var wang={0:'亥',4:'亥',8:'亥',2:'巳',6:'巳',10:'巳',1:'申',5:'申',9:'申',3:'寅',7:'寅',11:'寅'};
  if(wang[dayZ]&&hasZ(wang[dayZ])){ s.push('亡神('+wang[dayZ]+')'); }
  // 旬空（空亡）：依日柱定旬，甲子旬戌亥空、甲戌旬申酉空、甲申旬午未空、甲午旬辰巳空、甲辰旬寅卯空、甲寅旬子丑空
  var xz0=((dayZ-dayG)%12+12)%12;           // 本旬旬首（甲）所落地支
  var k1=ZHI[(xz0+10)%12], k2=ZHI[(xz0+11)%12];
  var kong=[]; if(hasZ(k1)) kong.push(k1); if(hasZ(k2)) kong.push(k2);
  s.push('旬空(日柱)：'+k1+k2+(kong.length?'（'+kong.join('、')+'落空）':'（四柱不落空）'));
  return s;
}

/* 八字断语（结构化主库 · 深度版：格局/十神/调候/大运阶段） */
function baziDuan(p){
  var dw=p.dw, gx=p.dayG;
  var d=[];
  // 1 日主（身强弱三要素量化）
  var ss=WXN[dw];
  var st=p.strength;
  d.push({k:'日主',v:GAN[gx]+'属'+ss+(p.congGe?(p.congGe.indexOf('专旺')===0?'，旺极成势（'+p.congGe+'）':'，弱极从势（'+p.congGe+'）'):(p.strong?'，身旺':'，身弱'))+'（得令'+st.ling+'＋得地'+st.gen+'＋得势'+st.shi+'＝'+st.total+'分，满约110，≥55为强），'+(p.congGe?(p.congGe.indexOf('专旺')===0?'喜比劫印食伤顺其旺势，忌官杀触怒':'喜旺神顺其势，忌印比扶身逆势'):(p.strong?'喜克泄耗，宜开拓进取':'喜印比生扶，宜稳中求进')),src:'依《子平真诠》旺衰三要素（得令·得地·得势）'});
  // 2 性格（日主+格局综合）
  d.push({k:'性格',v:baziChar(p)});
  // 3 喜用
  d.push({k:'喜用',v:p.yongshen,src:(p.congGe?'依《滴天髓》顺逆取用（从格/专旺）':'依《子平真诠》扶抑取用')});
  // 4 格局（月令取格）
  var geju=baziGeju(p);
  d.push({k:'格局',v:geju.name+'：'+geju.desc+(p.congGe?'；【'+p.congGe+'】成立，用神已改取顺势，常法扶抑不适用':'' ),src:'依《子平真诠》月令取格'});
  // 5 十神分布
  d.push({k:'十神',v:baziShishenDist(p)});
  // 5b 十二长生
  d.push({k:'十二长生',v:baziChangsheng(p).join('；')});
  // 6 事业
  d.push({k:'事业',v:baziCareer(p,geju)});
  // 7 财运
  d.push({k:'财运',v:baziCai(p)});
  // 8 婚姻
  d.push({k:'婚姻',v:baziHun(p)});
  // 8b 配偶相貌（日支夫妻宫五行为基调，男看财星、女看官星为辅）
  d.push({k:'配偶相貌',v:spouseLook(p)});
  // 8c 桃花（日支查咸池，桃花支五行定恋爱对象形貌）
  d.push({k:'桃花',v:taoHuaLook(p)});
  // 9 健康
  d.push({k:'健康',v:healthNote(p.dayG)+'；调候：'+baziTiaohou(p)});
  // 10 人缘
  d.push({k:'人缘',v:(hasShi(p,'比')||hasShi(p,'劫')?'比劫旺，朋友多但防竞争破耗':'印星护持，得长辈与贵人荫庇')});
  // 11 大运阶段
  d.push({k:'大运',v:baziDayun(p)});
  // 12 神煞
  var ssArr=shenSha(p.dayG,p.dayZ,p.yearG,p.yearZ,p.monthZ,p.pillars,p.pillars[3]?p.pillars[3].z:-1);
  d.push({k:'神煞',v:ssArr.length?ssArr.join('、'):'神煞平和'});
  // 13 十神组合
  d.push({k:'十神组合',v:baziZuhe(p)});
  // 14 化解建议
  d.push({k:'化解建议',v:baziHuajie(p)});
  return d;
}
/* 格局判定：依月令地支藏干主气十神 */
function baziGeju(p){
  var mz=p.monthZ; // 月支 index
  var mainGan=HIDDEN[mz][0]; // 月支本气（藏干第一个）
  var sh=shishen(p.dayG,GAN.indexOf(mainGan));
  var map={
    '正官':'正官格', '七杀':'七杀格', '正财':'正财格', '偏财':'偏财格',
    '正印':'正印格', '偏印':'偏印格', '食神':'食神格', '伤官':'伤官格',
    '比肩':'建禄格', '劫财':'羊刃格'
  };
  var name=map[sh]||'杂气格';
  var desc={
    '正官格':'官星得地，主贵气，重名誉与规矩，宜公职政商、管理协调，一生有贵人提携，忌见伤官破格',
    '七杀格':'杀星当令，胆识过人，能担大任，宜军警、开创、挑战性行业，驾驭得当则大权在握，制化失当则多劳碌',
    '正财格':'财星当令，务实重财，勤俭持家，宜实体经营、稳定收入，正财运佳，忌比劫夺财',
    '偏财格':'偏财当令，头脑灵活，善抓机遇，宜投资、商贸、流动之财，出手大方，财来得快也去得快',
    '正印格':'印星当令，重学识涵养，心慈面善，宜文教、医道、学术研究，得长辈师长荫庇，忌财星破印',
    '偏印格':'偏印当令，思虑深沉，心思细腻，宜研究、策划、冷门技艺与玄学五术，直觉敏锐，忌偏印过旺则孤僻多疑',
    '食神格':'食神当令，乐观豁达，口福才艺俱佳，宜文艺、餐饮、创作，安稳知足，忌偏印夺食',
    '伤官格':'伤官当令，才思敏捷，个性张扬，宜艺术、设计、技术、创新，才华横溢但须防锋芒太露、官非口舌',
    '建禄格':'月令建禄，身旺有根，独立自主，宜自食其力、创业守成，兄弟朋友助力，忌比劫过旺争夺',
    '羊刃格':'月令羊刃，性格刚强，魄力十足，宜武职、竞技、开创，能成大器，但须防刚愎自用、冲突破财',
    '杂气格':'月令杂气，用神未显，格局凭大运流年引动，人生多转折，宜早定方向、善用机遇'
  }[name]||'格局清正，依大运流年走势而定';
  return {name:name,desc:desc};
}
/* 性格：日主+格局+旺衰 */
function baziChar(p){
  var base=ganChar(p.dayG);
  var ge=baziGeju(p).name;
  var shen=p.strong?'自信果决，行动力强':'谨慎内敛，谋定后动';
  var geCh= {
    '正官格':'重原则与秩序，为人正派','七杀格':'外刚内敏，敢作敢当','正财格':'务实踏实，守信用','偏财格':'爽朗大方，善应酬',
    '正印格':'温厚仁慈，好学问','偏印格':'思深敏锐，善独处','食神格':'豁达乐观，好享受生活','伤官格':'聪明外露，重自由','建禄格':'独立自主，不喜受人约束',
    '羊刃格':'刚烈果决，重义气','杂气格':'随环境而变，适应力强'
  }[ge]||'个性中正';
  return base+'。'+geCh+'，'+shen;
}
/* 十神分布：四柱各十神+意象 */
function baziShishenDist(p){
  var parts=[];
  var posMap={'年柱':'早年/祖上','月柱':'中年/父母','日柱':'自身/配偶','时柱':'晚年/子女'};
  p.pillars.forEach(function(pl){
    var s=pl.label==='日柱'?'日主':shishen(p.dayG,pl.g);
    parts.push(pl.label+'·'+posMap[pl.label]+'：'+s);
  });
  var shiImg={'官':'主职位与规矩','杀':'主魄力与压力','财':'主财源与妻子','印':'主学识与庇荫','食':'主福禄与才艺','伤':'主才华与傲气','比':'主自我与同伴','劫':'主竞争与破耗'};
  var shenList=[];
  p.pillars.forEach(function(pl){ if(pl.label!=='日柱'){ var s=shishen(p.dayG,pl.g); if(shiImg[s]) shenList.push(s); } });
  return parts.join('；')+'。十神意象：'+shenList.filter(function(x,i,self){return self.indexOf(x)===i;}).map(function(s){return s+shiImg[s];}).join('、');
}
/* 事业：格局+官杀财印 */
function baziCareer(p,geju){
  var hasGuan=hasShi(p,'官')||hasShi(p,'杀');
  var hasCai=hasShi(p,'财');
  var hasYin=hasShi(p,'印');
  var part=[];
  if(hasGuan) part.push('官杀当令或得用，宜公职、管理、执法，有领导之象');
  if(hasCai) part.push('财星透出，宜经商、理财、凭技艺取财');
  if(hasYin) part.push('印星有力，宜文教、学术、专业深耕');
  if(!hasGuan&&!hasCai&&!hasYin) part.push('十神中和，事业凭大运流年引动而定，宜先深耕一技再求扩展');
  return geju.name+'下，'+part.join('；')+'。'+(p.strong?'身旺能任财官，事业格局可大':'身弱宜借力而行，先稳根基再图发展');
}
/* 学业：印主学业、食伤主才思、官杀主压力 */
function baziXue(p){
  var hasYin=hasShi(p,'印'), hasShiX=hasShi(p,'食')||hasShi(p,'伤'), hasGuan=hasShi(p,'官')||hasShi(p,'杀');
  var s=[];
  if(hasYin) s.push('印星照命，学业根基稳，记性好，宜文科与专业研究');
  if(hasShiX) s.push('食伤泄秀，聪慧有才思，宜艺科、技术、创作');
  if(hasGuan) s.push('官杀加身，有上进心与自律，升学考试压力大而能成');
  if(!hasYin&&!hasShiX) s.push('印星食伤不显，学业凭运程引动，逢印食旺运则精进');
  return (p.strong?'身旺任学，学有余力，可兼攻数科':'身弱宜专注一科，循序渐进，劳逸结合')+'。'+s.join('；');
}
/* 出行：驿马主动、伤官比劫主奔波 */
function baziChu(p){
  var ma=p.dayZ;
  var m={0:'寅',4:'寅',8:'寅',2:'申',6:'申',10:'申',1:'亥',5:'亥',9:'亥',3:'巳',7:'巳',11:'巳'}[ma];
  var dong=(hasShi(p,'伤')||hasShi(p,'比')||hasShi(p,'劫'));
  var s='';
  if(m) s='日坐驿马('+m+')，主一生多走动，出行有利，宜异地发展';
  else s='日不带驿马，出行较平，利本地安顿';
  return s+'。'+(dong?'伤官/比劫透出，性喜动，出差旅行频繁，宜防途中口舌':'行事持重，出行平稳，宜择吉日而动');
}
/* 官讼：官杀主官非、伤官主口舌 */
function baziGuan(p){
  var hasGuan=hasShi(p,'官')||hasShi(p,'杀'), hasShiX=hasShi(p,'伤');
  var s=[];
  if(hasGuan&&!p.strong) s.push('身弱逢官杀，官讼/工作压力易来，宜避争讼，以和为贵，可借印星化官护身');
  if(hasGuan&&p.strong) s.push('身旺任官杀，遇官讼能据理力争、占得先机，宜走正当渠道');
  if(hasShiX) s.push('伤官透出，言语易惹口舌是非，宜谨言慎行，防官非');
  if(!hasGuan&&!hasShiX) s.push('官杀伤官不显，一生少官讼，与公门缘分浅，为人清平');
  return s.join('；');
}
/* 十神组合断语：经典格局组合专项解读 */
function baziZuhe(p){
  var s=[];
  var b=hasShi(p,'比'), j=hasShi(p,'劫'), y=hasShi(p,'印'), x=hasShi(p,'枭');
  var sh=hasShi(p,'食'), sg=hasShi(p,'伤'), c=hasShi(p,'财'), pc=hasShi(p,'偏财');
  var g=hasShi(p,'官'), sh2=hasShi(p,'杀');
  if(sh&&sh2) s.push('<b>食神制杀</b>：食神透而制七杀，权威谋略兼备，宜武职、管理，能以柔克刚');
  if(sg&&g) s.push('<b>伤官见官</b>：伤官与正官并见，言行易触逆上，宜低调忍让，女性防婚姻波折');
  if(y&&sh2) s.push('<b>印绶化杀</b>：正印化七杀，化压力为权柄，遇困得贵人扶持，逢凶化吉');
  if(c&&sh2) s.push('<b>财生杀旺</b>：财星生七杀，求财心切反招压力，宜稳守勿冒进，防因财生灾');
  if(sh&&c) s.push('<b>食神生财</b>：食神生财星，财源顺遂，以技艺、口才、投资生财，白手可兴');
  if(sg&&c) s.push('<b>伤官生财</b>：伤官生财，才华变现，富创造力，宜自由业、经商');
  if((b||j)&&c) s.push('<b>比劫争财</b>：比劫旺而夺财，钱财易被亲友借贷、合作分利，宜独立经营');
  if(y&&sh) s.push('<b>印星夺食</b>：印旺克食伤，才华受抑、表达不畅，宜动中求财、不宜守成');
  if(sh&&x) s.push('<b>枭神夺食</b>：偏印夺食神，防健康、子女、投资受挫，宜以财制枭');
  if(g&&c) s.push('<b>官星护财</b>：正官护财星，财库稳固，守法经营得财，地位与财富并行');
  if(s.length===0) s.push('十神组合平和，无显著破格，依喜用大运走而发');
  return s.join('；');
}
/* 化解建议：依喜用神给出方位、颜色、佩戴、行业 */
function baziHuajie(p){
  var yong=p.yongshen.match(/[木火土金水]/g); if(!yong) yong=['木'];
  var wx=yong[0];
  var dir={'木':'东方/东南','火':'南方','土':'中原/本地','金':'西方','水':'北方'};
  var color={'木':'青、绿','火':'红、紫','土':'黄、咖','金':'白、金','水':'黑、蓝'};
  var wear={'木':'绿幽灵、翡翠、木质','火':'红玛瑙、石榴石','土':'黄水晶、虎眼石','金':'白水晶、金属饰品','水':'黑曜石、海蓝宝'};
  var ind={'木':'文教、出版、园艺、木材','火':'电子、餐饮、能源、美容','土':'地产、建筑、农业、中介','金':'金融、机械、五金、法律','水':'物流、贸易、水产、传媒'};
  return '喜'+wx+'：方位宜'+dir[wx]+'；幸运色'+color[wx]+'；宜戴'+wear[wx]+'类饰品；宜从事'+ind[wx]+'等行业；忌长期处'+({木:'西',火:'北',土:'东',金:'南',水:'西南/东北'})[wx]+'方。';
}
/* 五行力量雷达图（SVG） */
function wxRadar(power){
  var labels=['木','火','土','金','水'];
  var wxC={'木':'#4caf50','火':'#e53935','土':'#c49a3b','金':'#9e9e9e','水':'#1e88e5'};
  var max=Math.max(1,Math.max.apply(null,power));
  var cx=100,cy=100,r=70;
  var pts=[],poly=[];
  for(var i=0;i<5;i++){
    var ang=-Math.PI/2+i*2*Math.PI/5;
    var len=power[i]/max*r;
    pts.push({x:cx+len*Math.cos(ang),y:cy+len*Math.sin(ang)});
    poly.push((cx+len*Math.cos(ang)).toFixed(1)+','+(cy+len*Math.sin(ang)).toFixed(1));
  }
  var grid='';
  for(var g=1;g<=4;g++){
    var gp=[]; for(i=0;i<5;i++){ var a=-Math.PI/2+i*2*Math.PI/5; var rr=r*g/4; gp.push((cx+rr*Math.cos(a)).toFixed(1)+','+(cy+rr*Math.sin(a)).toFixed(1)); }
    grid+='<polygon points="'+gp.join(' ')+'" fill="none" stroke-width="0.6" class="xjs32" />';
  }
  var axes='';
  for(i=0;i<5;i++){ var a=-Math.PI/2+i*2*Math.PI/5; axes+='<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+r*Math.cos(a)).toFixed(1)+'" y2="'+(cy+r*Math.sin(a)).toFixed(1)+'" stroke-width="0.6" class="xjs32" />'; }
  var lbl='';
  for(i=0;i<5;i++){ var a=-Math.PI/2+i*2*Math.PI/5; var lx=cx+(r+14)*Math.cos(a), ly=cy+(r+14)*Math.sin(a); lbl+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" font-size="12" fill="'+wxC[labels[i]]+'" font-weight="700">'+labels[i]+power[i].toFixed(1)+'</text>'; }
  return '<svg viewBox="0 0 200 200" class="radar-svg">'+grid+axes+'<polygon points="'+poly.join(' ')+'" fill="rgba(168,50,40,0.2)" stroke-width="1.5" class="xjs33" />'+lbl+'</svg>';
}
/* 大运时间轴 */
function dayunTimeline(dayun,qiyun,birthYear,dayG){
  var items=dayun.slice(0,8);
  var html='<div class="timeline">';
  for(var i=0;i<items.length;i++){
    var d=items[i]; var sy=birthYear+qiyun+i*10; var ey=sy+9;
    html+='<div class="tl-item"><div class="tl-dot"></div><div class="tl-body"><div class="tl-title">'+GAN[d.g]+ZHI[d.z]+'（'+d.label+'）</div><div class="tl-sub">'+sy+'–'+ey+' · '+(dayG!==undefined?shishen(dayG,d.g):'')+'</div></div></div>';
  }
  return html+'</div>';
}
/* 家宅：印主房屋长辈、比劫主同辈兄弟 */
function baziJia(p){
  var hasYin=hasShi(p,'印'), hasBi=hasShi(p,'比')||hasShi(p,'劫'), hasGuan=hasShi(p,'官')||hasShi(p,'杀');
  var s=[];
  if(hasYin) s.push('印星护宅，家宅安稳，得长辈荫庇，房产之运随运程而兴');
  if(hasBi) s.push('比劫透出，家中同辈/兄弟联系多，或多人同住，宜和睦共处');
  if(hasGuan) s.push('官杀临身，家宅多规矩与责任，居家宜有秩序');
  if(!hasYin&&!hasBi) s.push('印比不显，家宅自主自立，亲缘平，宜自置房产');
  return s.join('；')+'。年柱主祖业，月柱主父母家业，日柱主自身，时柱主晚景，可综合观之';
}
/* 八字问事取断：按所问返回专项 */
function baziAskDetail(p,ask){
  var m={shi:baziCareer(p,baziGeju(p)),cai:baziCai(p),hun:baziHun(p),jian:healthNote(p.dayG)+'；'+baziTiaohou(p),xue:baziXue(p),chu:baziChu(p),guan:baziGuan(p),jia:baziJia(p)};
  return m[ask]||('综合来看，'+baziDayun(p));
}
/* 八字流派视角：同一命局不同流派的用神取舍断语 */
function baziSchoolView(p,school){
  var dw=WXN[p.dw];
  var s=(p.monthZ>=2&&p.monthZ<=4?'春':p.monthZ>=5&&p.monthZ<=7?'夏':p.monthZ>=8&&p.monthZ<=10?'秋':'冬');
  if(school==='tiaohou') return '调候优先：日主'+dw+'生于'+s+'季，先取调候之喜（'+baziTiaohou(p)+'），再以喜用'+p.yongshen+'为辅，两相并参断吉凶';
  if(school==='wangshuai') return p.congGe?('旺衰平衡：命局属'+p.congGe+'，旺衰已偏至极、不宜再论平衡，当顺势取用（'+p.yongshen+'）'):('旺衰平衡：身'+(p.strong?'旺':'弱')+'，以'+p.yongshen+'为扶抑用神，兼观通关（'+WXN[(p.dw+1)%5]+'泄其秀）与调候，忌过旺过弱');
  if(school==='geju') return '格局法：此局为'+baziGeju(p).name+'，格局成而喜用清，观财官印食之当令与透干，定一生层次与取向';
  if(school==='tongguan'){
    // 通关：找力量最强的两行，若相克取中间通关之神
    var max1=0,max2=-1; for(var i=0;i<5;i++){ if(p.wxPower[i]>p.wxPower[max1])max1=i; }
    for(var j=0;j<5;j++){ if(j!==max1&&(max2<0||p.wxPower[j]>p.wxPower[max2]))max2=j; }
    var tg2=(max1+2)%5===max2, tgIdx=tg2?(max1+1)%5:((max2+2)%5===max1?(max2+1)%5:-1);
    return tgIdx>=0
      ?'通关法：局中'+WXN[max1]+'（'+p.wxPower[max1].toFixed(1)+'）与'+WXN[max2]+'（'+p.wxPower[max2].toFixed(1)+'）两行相战，取'+WXN[tgIdx]+'为通关用神，引战为和，逢'+WXN[tgIdx]+'之岁运最吉'
      :'通关法：局中两强'+WXN[max1]+'与'+WXN[max2]+'并无相克之势，无需通关，仍以扶抑喜用'+p.yongshen+'为准';
  }
  if(school==='bingyao'){
    if(p.congGe) return '病药法：'+p.congGe+'成势，病在'+WXN[p.jiWx[0]]+'（逆其旺势之五行），以'+WXN[p.yongWx[0]]+'为药，顺其势则安，逢忌神之岁运宜守成缓进';
    // 病药：身弱以官杀为病；身旺以耗泄行（食伤/财/官杀）中最旺者为病；药=克病之五行
    var bing;
    if(p.strong){ var cands=[(p.dw+1)%5,(p.dw+2)%5,(p.dw+3)%5]; bing=cands[0]; for(var i=1;i<3;i++){ if(p.wxPower[cands[i]]>p.wxPower[bing])bing=cands[i]; } }
    else bing=(p.dw+3)%5;
    var yao=(bing+2)%5;
    return '病药法：此局之病在'+WXN[bing]+'（'+(p.strong?'旺神逼身':'官杀攻身')+'），以'+WXN[yao]+'为药（'+WXN[yao]+'克'+WXN[bing]+'），药神得力则病去人安，行'+WXN[yao]+'运为佳';
  }
  if(school==='congge'){
    if(p.selfRatio<0.22) return '从格法：日主'+GAN[p.dayG]+'仅占全局'+Math.round(p.selfRatio*100)+'%，印比无力，入从势格，弃命从势，喜财官食伤顺其旺势（'+p.yongshen+'），忌印比扶身逆势';
    if(p.selfRatio>0.68) return '专旺法：日主'+GAN[p.dayG]+'占全局'+Math.round(p.selfRatio*100)+'%，旺极成势，入专旺格（曲直/炎上/稼穑/从革/润下），顺其势取印比食伤，忌官杀触怒旺神';
    return '常格法：日主占全局'+Math.round(p.selfRatio*100)+'%，旺衰适中不入从格，仍以扶抑用神'+p.yongshen+'为准';
  }
  if(p.congGe) return (p.congGe.indexOf('专旺')===0?'专旺格（'+p.congGe+'）：旺极成势，顺其势取比劫印食伤为用（'+p.yongshen+'），忌官杀触怒旺神':'从格（'+p.congGe+'）：日主孤立无援，弃命从最旺一行，顺其势取用（'+p.yongshen+'），忌印比扶身逆势')+'；此为从格变法，常法扶抑不适用';
  return '子平扶抑：身'+(p.strong?'旺，以克泄耗为用（食伤财官杀，即'+p.yongshen+'）':'弱，以生扶为用（印比，即'+p.yongshen+'）')+'，此为最通行之定用之法';
}
/* 十二长生：日干对四柱地支（阳顺阴逆） */
var CS_NAME=['长生','沐浴','冠带','临官','帝旺','衰','病','死','墓','绝','胎','养'];
var CS_START={0:11,1:6,2:2,3:9,4:2,5:9,6:5,7:0,8:8,9:3}; // 甲亥乙午丙寅丁酉戊寅己酉庚巳辛子壬申癸卯
var CS_DESC={长生:'生机初发，根基有源，主开拓与庇荫',沐浴:'桃花沐浴，性情不定，主变动风流',冠带:'渐成气象，自尊自强，主进取立业',临官:'临官得禄，独立稳健，主自食其力',帝旺:'鼎盛之极，气势最旺，主锋芒过盛宜收敛',衰:'由盛转平，保守持重，主守成历练',病:'气力渐弱，多思多虑，主耗损防病',死:'气敛无生，执着固执，主消沉宜疏解',墓:'收藏入库，积蓄深沉，主大器晚成',绝:'气绝分离，孤决果断，主变动宜慎',胎:'受气成形，怀柔蓄志，主暗藏转机',养:'滋养温养，和顺悠然，主平顺得养'};
function csOf(dayG,zhi){
  var st=CS_START[dayG], off=((zhi-st)+12)%12;
  return (dayG%2===0)?CS_NAME[off]:CS_NAME[(12-off)%12];
}
function baziChangsheng(p){
  var rows=[], pillars=[{l:'年',z:p.yearZ},{l:'月',z:p.monthZ},{l:'日',z:p.dayZ},{l:'时',z:p.pillars[3].z}];
  pillars.forEach(function(pl){
    var cs=csOf(p.dayG,pl.z);
    rows.push(pl.l+'支'+ZHI[pl.z]+'坐'+cs+'（'+CS_DESC[cs]+'）');
  });
  var dayCs=csOf(p.dayG,p.dayZ);
  var root=(dayCs==='长生'||dayCs==='临官'||dayCs==='帝旺'||dayCs==='冠带')
    ?'日主自坐'+dayCs+'，根气强健，自立自强，不假外力'
    :(dayCs==='墓'||dayCs==='死'||dayCs==='绝')?'日主自坐'+dayCs+'，根基偏弱，宜借年月印比帮扶，行身旺之运方展其才':'日主自坐'+dayCs+'，根基平和，视大运引动而发';
  rows.push(root);
  return rows;
}
/* 十二生肖详批（年支定性：性格/贵人/相冲/开运） */
var SX_DATA=[
  {sx:'鼠',ch:'子',desc:'机敏灵活，善储蓄，嗅觉敏锐，防小气多疑',gui:'猴、龙、牛',chong:'马(午)',yx:'遇猴龙三合、逢牛六合，忌午冲',color:'蓝、金',dir:'北方、东南'},
  {sx:'牛',ch:'丑',desc:'勤恳坚韧，耐力过人，重信守诺，防固执己见',gui:'蛇、鸡、鼠',chong:'羊(未)',yx:'遇蛇鸡三合、逢鼠六合，忌未冲',color:'黄、红',dir:'北方、正西'},
  {sx:'虎',ch:'寅',desc:'胆识过人，敢闯敢拼，重情仗义，防冲动冒进',gui:'马、狗、猪',chong:'猴(申)',yx:'遇马狗三合、逢猪六合，忌申冲',color:'青、绿',dir:'东北、正南'},
  {sx:'兔',ch:'卯',desc:'温和机巧，人缘佳，审美好，防优柔寡断',gui:'羊、猪、狗',chong:'鸡(酉)',yx:'遇羊猪三合、逢狗六合，忌酉冲',color:'粉、蓝',dir:'正东、西北'},
  {sx:'龙',ch:'辰',desc:'气度恢弘，志向远大，行事大气，防好高骛远',gui:'鼠、猴、鸡',chong:'狗(戌)',yx:'遇鼠猴三合、逢鸡六合，忌戌冲',color:'金、橙',dir:'东南、正西'},
  {sx:'蛇',ch:'巳',desc:'聪慧深沉，洞察力强，雅致神秘，防多疑藏心',gui:'鸡、牛、猴',chong:'猪(亥)',yx:'遇鸡牛三合、逢猴六合，忌亥冲',color:'红、紫',dir:'东南、正北'},
  {sx:'马',ch:'午',desc:'热情奔放，行动力强，崇尚自由，防急躁善变',gui:'虎、狗、羊',chong:'鼠(子)',yx:'遇虎狗三合、逢羊六合，忌子冲',color:'红、绿',dir:'正南、东北'},
  {sx:'羊',ch:'未',desc:'温润仁厚，有艺术气质，重家庭，防优柔依赖',gui:'兔、猪、马',chong:'牛(丑)',yx:'遇兔猪三合、逢马六合，忌丑冲',color:'米、红',dir:'西南、正南'},
  {sx:'猴',ch:'申',desc:'机变百出，多才多艺，善应变，防浮滑不专',gui:'鼠、龙、蛇',chong:'虎(寅)',yx:'遇鼠龙三合、逢蛇六合，忌寅冲',color:'白、金',dir:'西南、正北'},
  {sx:'鸡',ch:'酉',desc:'精明干练，注重仪表，条理分明，防挑剔直言',gui:'蛇、牛、龙',chong:'兔(卯)',yx:'遇蛇牛三合、逢龙六合，忌卯冲',color:'金、棕',dir:'正西、东南'},
  {sx:'狗',ch:'戌',desc:'忠诚正直，重义气，护主顾家，防执拗多虑',gui:'虎、马、兔',chong:'龙(辰)',yx:'遇虎马三合、逢兔六合，忌辰冲',color:'黄、棕',dir:'西北、正东'},
  {sx:'猪',ch:'亥',desc:'厚道随和，福气绵长，慷慨重情，防轻信懒散',gui:'兔、羊、虎',chong:'蛇(巳)',yx:'遇兔羊三合、逢虎六合，忌巳冲',color:'黑、金',dir:'西北、东北'}
];
function baziShengxiao(p){
  var d=SX_DATA[p.yearZ];
  return [
    {k:'生肖',v:ZHI[p.yearZ]+'('+d.sx+')，'+d.desc},
    {k:'贵人属相',v:d.gui+'——合作共事、婚配交友宜优先考量'},
    {k:'相冲属相',v:d.chong+'——'+d.yx},
    {k:'开运色/方位',v:'宜'+d.color+'色系；吉方在'+d.dir}
  ];
}
/* 岁运联动：大运→流年→流月 喜忌推演（by=出生年, cy=推演年份） */
function baziSuiyun(p,by,cy,gm,gd){
  /* 大运定位统一按「周岁到月」口径（与 dayunAt 完全同源）：
     原用虚岁 xu=cy-by+1 判断 xu>=qi+i*10，比周岁早一年，导致今日运势「岁运」行（dayunAt）
     与互参命层（本函数）在同一年可能给出不同大运。
     年粒度调用方（八字页岁运/流年页）不传月日，统一取年中 6/15（与流年互参同锚点）；
     带日期调用方（今日/本月运势）传实月日，使「大运—流年」定位与所评日期严格对称 */
  var qi=(p.qiyun!==undefined?p.qiyun:4);
  var mm0=(gm===undefined||gm===null)?6:gm, dd0=(gd===undefined||gd===null)?15:gd;
  var startM=qi*12+(p.qiyunMon||0), months=(cy-by)*12+(mm0-(p.bM||6))-(dd0<(p.bD||15)?1:0);
  var idx=Math.floor((months-startM)/120), preQy=months<startM;
  if(idx<0) idx=0;
  if(idx>=p.dayun.length) idx=p.dayun.length-1;
  var cur=p.dayun[idx];
  var out=[];
  var dYong=false, lYong=false;   // 结构化返回，供 hucanCore 直接取用，不再匹配「喜用」文案（文案一改即失效）
  // 当前大运
  if(preQy){
    out.push('大运','尚未起运（'+qi+'岁'+(p.qiyunMon||0)+'个月起运），行童限，不叠大运喜忌——流年流月照常推演');
  } else {
    var ds=shishen(p.dayG,cur.g), dwx=WXN[WXIDX[WX[cur.g]]];
    dYong=p.yongshen.indexOf(dwx)>-1;
    out.push('大运','第'+(idx+1)+'步 · '+GAN[cur.g]+ZHI[cur.z]+'运（'+ds+'，'+dwx+'）——'+(dYong?'喜用之运，顺势进取、机遇多':'忌神之运，宜守成蓄力、谨慎决策'));
  }
  // 当前流年
  var yg=yearGanZhi(cy), ly=GAN[yg[0]]+ZHI[yg[1]];
  var ls=shishen(p.dayG,yg[0]), lwx=WXN[WXIDX[WX[yg[0]]]];
  lYong=p.yongshen.indexOf(lwx)>-1;
  var strong=p.strong;
  out.push('流年',''+cy+'年 · '+ly+'年（'+ls+'，'+lwx+'）——'+(lYong?'逢喜用，此年多有进益、宜把握良机':'逢忌神，此年宜守宜稳、防破耗与是非')+'；流年天干'+GAN[yg[0]]+'与原局日干形成'+ls+'，'+(lYong?'顺势':'逆势')+'之局');
  // 当前流月（全年12节气月喜忌标出，附公历月：寅月≈2月立春起……子月≈12月、丑月≈次年1月）
  var startG=monthGan(yg[0],2), good=[], bad=[], mMap={};
  for(var mm=0;mm<12;mm++){
    var zg=(startG+mm)%10, zw=(2+mm)%12;
    var mwx=WXN[WXIDX[WX[zg]]];
    var isY=p.yongshen.indexOf(mwx)>-1;
    mMap[zw]=isY;   // 供「本月运势」互参按所评月支叠加流月喜忌（日运互参不传月支，不叠加）
    var gzYue=zw===0?12:(zw===1?1:zw); // 节气月→公历月（寅2…亥11、子12、丑1）
    var item=GAN[zg]+ZHI[zw]+'('+gzYue+'月)';
    if(isY) good.push(item);
    else bad.push(item);
  }
  out.push('流月','喜用之月（'+good.join('、')+'）宜进；忌神之月（'+bad.join('、')+'）宜守');
  // 流年地支神煞速断
  var zx=ZHI[yg[1]];
  var shen=[];
  if(yg[1]===0||yg[1]===4||yg[1]===8) shen.push('流年支见驿马，主动迁变动');
  if(shen.length) out.push('流年神煞',shen.join('；'));
  /* 数组附带结构化元信息（不影响原有的成对遍历渲染）：hucanCore 依此判岁运喜忌 */
  out.meta={preQy:preQy,dyYong:(preQy?false:dYong),lyYong:lYong,mMap:mMap};
  return out;
}
/* 事件级年份推断：扫描大运流年，找出财运年/婚期/官非年/健康预警年 */
function baziEventYears(p,by){
  var qi=(p.qiyun!==undefined?p.qiyun:4);
  var caiYears=[], hunYears=[], guanYears=[], jianYears=[];
  for(var i=0;i<p.dayun.length;i++){
    var du=p.dayun[i];
    var ds=shishen(p.dayG,du.g), dwx=WXN[WXIDX[WX[du.g]]];
    var dYong=p.yongshen.indexOf(dwx)>-1;
    var ageS=qi+i*10, ageE=ageS+9;
    var ys=by+ageS, ye=by+ageE;
    for(var y=ys;y<=ye;y++){
      var yg=yearGanZhi(y);
      var ls=shishen(p.dayG,yg[0]), lwx=WXN[WXIDX[WX[yg[0]]]];
      var lYong=p.yongshen.indexOf(lwx)>-1;
      var age=y-by;
      // 财运年：大运或流年走财星且为喜用，或走食伤生财
      if((dYong&&isShi(ds,'财'))||(lYong&&isShi(ls,'财'))){
        if(caiYears.length<6) caiYears.push(y+'年('+age+'岁)');
      }
      // 婚期：大运/流年走桃花、妻星(财)/夫星(官)、或日支被合
      // 桃花依日支查流年支：申子辰见酉、寅午戌见卯、巳酉丑见午、亥卯未见子
      var dz0=p.dayZ;
      var thZ=(dz0===0||dz0===4||dz0===8)?9:(dz0===2||dz0===6||dz0===10)?3:(dz0===1||dz0===5||dz0===9)?6:0;
      var isTaoHua=(yg[1]===thZ);
      if((p.gender==='male'&&(isShi(ds,'财')||isShi(ls,'财')))||(p.gender==='female'&&(isShi(ds,'官')||isShi(ds,'杀')||isShi(ls,'官')||isShi(ls,'杀')))||isTaoHua){
        if(hunYears.length<6&&age>=18&&age<=50) hunYears.push(y+'年('+age+'岁)');
      }
      // 官非年：大运/流年走官杀且为忌，或伤官见官
      if((!dYong&&(isShi(ds,'官')||isShi(ds,'杀')))||(!lYong&&(isShi(ls,'官')||isShi(ls,'杀')))){
        if(guanYears.length<6) guanYears.push(y+'年('+age+'岁)');
      }
      // 健康预警：大运/流年走忌神且克日主，或走七杀/羊刃
      if(!lYong&&(isShi(ls,'杀')||isShi(ls,'官'))&&!p.strong){
        if(jianYears.length<6) jianYears.push(y+'年('+age+'岁)');
      }
    }
  }
  // 每类最多列前 6 个：满 6 个时明确提示「非全部」，避免误以为只这几年有机会
  function cap(a){ return a.join('、')+(a.length>=6?'（每类最多列前 6 个，非全部）':''); }
  return [
    {k:'财运年',v:caiYears.length?'逢喜用财星之年：'+cap(caiYears)+'，此数年求财机遇多，宜把握':'命盘财星需待特定大运方兴，宜守成待机'},
    {k:'婚期',v:hunYears.length?'命中显婚恋信息之年：'+cap(hunYears)+'，此数年姻缘易成，宜主动把握':'婚姻信息不显著，宜随缘，多在中年后稳定'},
    {k:'官非/是非年',v:guanYears.length?'逢官杀忌神之年：'+cap(guanYears)+'，此数年宜谨言慎行、避争讼、守法度':'官杀不显，一生少官非是非'},
    {k:'健康预警',v:jianYears.length?'身弱逢官杀之年：'+cap(jianYears)+'，此数年宜注意作息、定期体检、防过劳':'日主强健，健康无大碍，仍宜养生'}
  ];
}
/* 五行形貌表（依《渊海子平》五行形貌）：八字配偶相貌与六爻应爻断人共用，索引=木0火1土2金3水4 */
function wxLook(idx){ return ['身形修长，眉目清秀，发质佳，肤色偏青白','面色红润，眉目分明，额头偏宽，身形适中','身形敦厚，面方鼻直，肤色偏黄，举止沉稳','皮肤白净，脸型偏方有轮廓，眉目清朗，声音清亮','身形圆润，眼大有神，肤色偏深，气质灵秀'][idx]; }
/* 配偶相貌：男以财星、女以官星为主，日支夫妻宫为辅（依《渊海子平》星宫合参）。夫妻星按「近者为重」取（天干：月干→时干→年干；藏干：日支→月支→时支→年支），并参月令旺衰定相貌层次 */
function spouseLook(p){
  var gwx=p.dayG>>1;                                    // 甲乙木0 丙丁火1 戊己土2 庚辛金3 壬癸水4
  var gongWx=ZHI_WX_IDX[p.dayZ];                        // 日支=夫妻宫
  var starWx=(p.gender==='female')?(gwx+3)%5:(gwx+2)%5; // 克我=官星，我克=财星
  var starName=p.gender==='female'?'官星':'财星';
  var POSG=['年干','月干','','时干'], POSZ=['年支','月支','日支','时支'];
  var where='';
  var GORD=[1,3,0];                                     // 天干近者为重：月干、时干贴身，年干最远
  for(var i=0;i<3;i++){ var gi=GORD[i]; if((p.pillars[gi].g>>1)===starWx){ where='透于'+POSG[gi]; break; } }
  if(!where){
    var ZORD=[2,1,3,0];                                 // 藏干近者为重：日支（夫宫）最先
    outer: for(var j=0;j<4;j++){
      var zi=ZORD[j], cg=HIDDEN[p.pillars[zi].z]||[];
      for(var k=0;k<cg.length;k++){ if((GAN.indexOf(cg[k])>>1)===starWx){ where='藏于'+POSZ[zi]; break outer; } }
    }
  }
  var PHASE_TXT={'旺':'相貌出众，光彩照人','相':'相貌端正中上，耐看','休':'相貌中等，平和亲切','囚':'相貌平实，以气质见长','死':'相貌朴素，重在内秀'};
  function phaseOf(wx){                                  // 月令旺衰：当令旺、令生相、生令休、克令囚、令克死
    if(p.monthZ===undefined||p.monthZ===null) return '';
    var mw=ZHI_WX_IDX[p.monthZ];
    if(wx===mw) return '旺'; if(wx===(mw+1)%5) return '相'; if(wx===(mw+4)%5) return '休'; if(wx===(mw+3)%5) return '囚'; return '死';
  }
  var v='日支（夫妻宫）属'+WXN[gongWx]+'，宫象：'+wxLook(gongWx);
  if(where){
    var tou=where.indexOf('透')===0;
    v+='；'+starName+'属'+WXN[starWx]+'（'+where+'），'+(tou?'配偶相貌以星象为主：':'星藏不透，星宫兼论：')+wxLook(starWx);
    var ph=phaseOf(starWx);
    if(ph) v+='；'+starName+ph+'于月令，'+PHASE_TXT[ph];
    if(where==='藏于日支') v+='；星坐本宫，缘分真切，配偶贴心';
  } else {
    v+='，'+starName+'不显于命局，相貌以宫象为凭';
    var ph2=phaseOf(gongWx);
    if(ph2) v+='；宫星'+ph2+'于月令，'+PHASE_TXT[ph2];
  }
  return v;
}
/* 桃花（咸池）：日支查桃花支，五行定形貌（依《三命通会》咸池：申子辰在酉，寅午戌在卯，巳酉丑在午，亥卯未在子） */
var TAO={0:9,4:9,8:9,2:3,6:3,10:3,1:6,5:6,9:6,3:0,7:0,11:0}; // 日支idx→桃花支idx
function taoHuaLook(p){
  var tz=TAO[p.dayZ]; if(tz===undefined) return '';
  var POSN=['年支','月支','日支','时支'], inPos=[], outPos=[];
  for(var i=0;i<4;i++){ if(p.pillars[i].z===tz){ (i<2?inPos:outPos).push(POSN[i]); } }
  var wx=ZHI_WX_IDX[tz];
  var head='日支'+ZHI[p.dayZ]+'的桃花在'+ZHI[tz]+'（'+ZHI_SX[tz]+'）：';
  if(!inPos.length&&!outPos.length)
    return head+'命局不见桃花，逢'+ZHI[tz]+'年（'+ZHI_SX[tz]+'年）感情易动；桃花属'+WXN[wx]+'，其形貌——'+wxLook(wx);
  var wall=(inPos.length&&outPos.length)?'墙内墙外俱见，人缘异性缘皆旺，宜把握分寸'
    :(inPos.length?'为墙内桃花，主感情融洽、人缘佳':'为墙外桃花，主异性缘旺，宜自重');
  return head+'命局带桃花（现于'+inPos.concat(outPos).join('、')+'），'+wall+'；桃花属'+WXN[wx]+'，其形貌——'+wxLook(wx);
}
/* 财运（财星临局须分喜忌：从财格身弱却喜财，身弱财旺为忌则财多反累） */
function baziCai(p){
  var hasCai=hasShi(p,'财');
  var cai5=(p.dw+2)%5, caiYong=p.yongWx.indexOf(cai5)>=0, caiJi=p.jiWx.indexOf(cai5)>=0;
  if(hasCai){
    if(caiYong) return '财星明现且为喜用'+(p.congGe?'（'+p.congGe+'，顺财之势）':'，身能任财')+'，财来有源、理财有道；正财主稳定收入，偏财主流动之财，宜扬长避短';
    if(caiJi) return '财星明现却为忌神（身弱不胜财，财多反为财累），见财易散、易因财生扰，宜守成节流，待印比之运再图进取；正财主稳定收入，偏财主流动之财，宜先固本';
    return '财星明现而喜忌偏平，财运平稳，宜按部就班求财；正财主稳定收入，偏财主流动之财，宜扬长避短';
  }
  return '财星藏而不透，早年财运平缓，宜在'+p.yongshen+'所主的大运流年中抓住求财时机，守成而后进取';
}
/* 婚姻 */
function baziHun(p){
  var cai5=(p.dw+2)%5, guan5=(p.dw+3)%5;
  if(p.gender==='male'){
    var hasCai=hasShi(p,'财');
    var caiJi=p.jiWx.indexOf(cai5)>=0;
    return '男命以财为妻，'+(hasCai?(caiJi?'财星明现却为忌神（身弱财旺），妻缘虽见而易因家累分心，宜择贤而婚、量力经营':'财星明现，妻宫得助，婚姻可期，妻缘佳'):'财星不显，宜晚婚，婚后多助，夫妻相扶')+'；日支为妻宫，日坐'+ZHI[p.dayZ]+'，看日支藏干十神知配偶性情';
  }else{
    var hasGuan=hasShi(p,'官');
    var guanJi=p.jiWx.indexOf(guan5)>=0;
    return '女命以官为夫，'+(hasGuan?(guanJi?'官星明现却为忌神（身弱官旺），夫缘虽见而易感压力，宜择情性相投者、相互体谅':'官星明现，夫星得地，婚姻顺遂，夫缘佳'):'官星不显，宜晚成，配偶性格互补')+'；日支为夫宫，日坐'+ZHI[p.dayZ]+'，看日支藏干十神知配偶性情';
  }
}
/* 调候：日主五行×季节 */
function baziTiaohou(p){
  // 依月支定季节（0子冬 1丑冬 2寅春 3卯春 4辰春 5巳夏 6午夏 7未夏 8申秋 9酉秋 10戌秋 11亥冬）
  var season=p.monthZ;
  var s = season>=2&&season<=4?'春':season>=5&&season<=7?'夏':season>=8&&season<=10?'秋':'冬';
  var w=WXN[p.dw];
  var map={
    '木':{'春':'春木当令，喜火调候，宜疏泄','夏':'夏木火炎，喜水滋润','秋':'秋木凋零，喜金雕琢亦喜水','冬':'冬木寒凉，喜火暖局'},
    '火':{'春':'春火初旺，喜木生扶','夏':'夏火炎烈，喜水调候','秋':'秋火渐敛，喜木续焰','冬':'冬火无焰，喜木火并济'},
    '土':{'春':'春土疏松，喜火暖土','夏':'夏土燥热，喜水润泽','秋':'秋土生金，宜收敛','冬':'冬土冻寒，喜火解冻'},
    '金':{'春':'春金弱，喜土生金','夏':'夏金熔，喜水降温','秋':'秋金当令，旺相宜火炼','冬':'冬金寒，喜火暖局'},
    '水':{'春':'春水泛，喜土制水','夏':'夏水枯，喜金生水','秋':'秋水清，喜金水相涵','冬':'冬水旺，喜火暖局'}
  }[w][s]||'中和';
  return '生于'+s+'季，'+map;
}
/* 大运：一生阶段走势 */
function baziDayun(p){
  var dy=p.dayun;
  if(!dy||!dy.length) return '大运依出生后起运岁数顺逆排布，逢喜用则顺势，逢忌神则谨慎';
  var qi=(p.qiyun!==undefined?p.qiyun:4); // 起运岁
  var parts=[];
  dy.forEach(function(d,i){
    var startAge=qi+i*10;
    var label=startAge<20?'少年':startAge<35?'青年':startAge<55?'中年':'晚年';
    var sh=shishen(p.dayG,d.g);
    var isYong = p.yongshen.indexOf(WXN[WXIDX[WX[d.g]]])>-1;
    var trend = isYong?'喜用之运，宜把握机遇、积极进取':'平淡忌神之运，宜守成求稳、蓄积实力';
    parts.push(label+startAge+'岁起·'+GAN[d.g]+ZHI[d.z]+'（'+sh+'）——'+trend);
  });
  return parts.join('；');
}
/* 十神简名→全名组（shishen 返回全名：比肩/劫财/食神/伤官/偏印/正印/七杀/正官/偏财/正财） */
var SHI_GROUP={'比':['比肩'],'劫':['劫财'],'食':['食神'],'伤':['伤官'],'枭':['偏印'],'印':['正印','偏印'],'官':['正官'],'杀':['七杀'],'财':['正财','偏财']};
function isShi(ss,name){ return (SHI_GROUP[name]||[name]).indexOf(ss)>-1; }
function hasShi(p,name){ var f=false; p.pillars.forEach(function(pl){ if(isShi(shishen(p.dayG,pl.g),name))f=true; }); return f; }
function ganChar(g){
  var c={'甲':'阳木，如参天大树，正直刚强','乙':'阴木，如花草藤萝，柔韧灵活','丙':'阳火，如太阳，光明磊落','丁':'阴火，如灯烛，内敛细腻','戊':'阳土，如高山，厚重沉稳','己':'阴土，如田园，包容务实','庚':'阳金，如刀剑，果断刚毅','辛':'阴金，如珠玉，精致聪慧','壬':'阳水，如江河，奔流不息','癸':'阴水，如雨露，聪慧内秀'};
  var key=(typeof g==='number')?GAN[g]:g;
  return c[key]||'';
}
function healthNote(g){
  var w=WX[g];
  var m={'木':'肝胆筋脉，宜疏肝养目','火':'心小肠血压，宜静心护心','土':'脾胃消化，宜节食养胃','金':'肺大肠呼吸道，宜润肺','水':'肾膀胱泌尿，宜固肾'};
  return '五行属'+w+'，宜注意'+m[w];
}

var ZHI_WX_IDX=[4,2,0,0,2,1,1,2,3,3,2,4]; // 子..亥 五行索引（木0火1土2金3水4）
/* 干支→60甲子序号（0甲子..59癸亥） */
function seq60(g,z){ for(var s=0;s<60;s++){ if(s%10===g&&s%12===z)return s; } return 0; }
/* ================================================================
   渲染辅助
   ================================================================ */
function el(id){ return document.getElementById(id); }
/* 城市选择联动经度 */
function lonFromCity(sel,lonId){ var lon=parseFloat(sel.value); if(!isNaN(lon)) el(lonId).value=lon; }   // 原 if(lon) 会把经度 0°（本初子午线）判为假而不填
/* 读取经度：空值才用兜底，0° 是合法值（不能用 ||120 吞掉） */
function lonOf(id,def){
  var inp=el(id); if(!inp) return def;
  var raw=inp.value.trim(); if(raw==='') return def;
  var v=parseFloat(raw); return isFinite(v)?v:def;
}
/* 晚子时口径：全站统一读 bz_zihour 开关（默认归次日=主流）；适用于23点后出生/起课/起局的日柱判定 */
function zishiAdvance(hour){ return hour>=23 && ((el('bz_zihour')&&el('bz_zihour').value)||'early')==='early'; }
/* 晚子时换日：真太阳时≥23 点归次日。八字页/今日运势已就地处理，此处抽出供合婚、多法互参、流年等入口复用——
   原这些入口只做真太阳时跨日、漏了晚子进位，同一个 23:30 出生者日柱会比八字页差一天（十神/喜用/大运全链皆偏） */
function lateZiDate(y,m,d,h24){
  if(!zishiAdvance(h24)) return {y:y,m:m,d:d};
  var nd=new Date(Date.UTC(y,m-1,d)); nd.setUTCDate(nd.getUTCDate()+1);
  return {y:nd.getUTCFullYear(),m:nd.getUTCMonth()+1,d:nd.getUTCDate()};
}
/* 日期偏移（真太阳时跨日/晚子进位）：全站十余处原各写一遍 Date.UTC+setUTCDate，抽此复用，避免某处漏改 */
function shiftDate(y,m,d,off){
  if(!off) return {y:y,m:m,d:d};
  var nd=new Date(Date.UTC(y,m-1,d)); nd.setUTCDate(nd.getUTCDate()+off);
  return {y:nd.getUTCFullYear(),m:nd.getUTCMonth()+1,d:nd.getUTCDate()};
}
/* 岁运定位年：流年以立春换年，元旦至立春前仍属上一「立春年」。
   yearGanZhi 只按公历年取干支（不做立春切分），故须与农历表 gzYear 比对：二者不同即说明尚未立春，年份应减一。
   今日/本月/流年互参的岁运定位统一走本函数——原直接传公历年，1月1日~立春间会把流年干支整体错排一年 */
function suiYear(y,m,d){
  try{
    var sl=solar2lunar(y,m,d,12);
    if(sl&&sl.gzYear){
      var cal=GAN[yearGanZhi(y)[0]]+ZHI[yearGanZhi(y)[1]];
      if(sl.gzYear!==cal) return y-1;
    }
  }catch(e){}
  return y;
}
/* 轻提示 Toast：替代原生 alert，不阻塞排盘，2.6s 自动消失（样式在 xuanji.css） */
function toast(msg){
  var box=el('xj_toast');
  if(!box){ box=document.createElement('div'); box.id='xj_toast'; document.body.appendChild(box); }
  var t=document.createElement('div'); t.className='xj-toast'; t.textContent=msg; box.appendChild(t);
  setTimeout(function(){ t.classList.add('show'); },10);
  setTimeout(function(){ t.classList.remove('show'); setTimeout(function(){ if(t.parentNode)t.parentNode.removeChild(t); },320); },2600);
}
/* 日期粗校验（农历表单亦可用）：范围 1900-2100、月1-12、日1-31；公历表单另走 validSolar 精校闰月/当月天数 */
function badYmd(y,m,d){ return !(y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=31); }
/* 城市经度联动：下拉嵌在经度输入框同一格内，避免额外占用栅格把整行挤乱 */
function initCitySelects(){
  var cities=[['北京',116.4],['上海',121.5],['广州',113.3],['深圳',114.1],['汕头',116.7],['潮州',116.6],['揭阳',116.4],['香港',114.2],['澳门',113.5],['成都',104.1],['西安',108.9],['武汉',114.3],['杭州',120.2],['南京',118.8],['重庆',106.5],['昆明',102.7],['长沙',113],['天津',117.2],['沈阳',123.4],['哈尔滨',126.5],['兰州',103.8],['乌鲁木齐',87.6],['拉萨',91.1],['海口',110.3],['厦门',118.1],['台北',121.6]];
  var inner='<option value="">其他（手填经度）</option>';
  cities.forEach(function(c){ inner+='<option value="'+c[1]+'">'+c[0]+' '+c[1]+'°</option>'; });
  ['bz_lon','zw_lon','hh_m_lon','hh_f_lon','hc_lon','qz_lon','qm_lon','lr_lon','ln_lon','jy_lon','qy_lon'].forEach(function(id){
    var inp=el(id); if(!inp) return;
    var field=inp.closest('.field'); if(!field) return;
    if(field.querySelector('.city-sel')) return;   // 惰性挂载后本函数会被再次调用，已有城市下拉则跳过
    var sel=document.createElement('select');
    sel.className='city-sel';
    sel.id='citySel_'+id;
    sel.name='citySel_'+id;
    sel.setAttribute('title','城市快捷选择（选中后自动填经度）');
    sel.setAttribute('aria-label','城市快捷选择（选中后自动填经度）');
    sel.innerHTML=inner;
    sel.onchange=function(){ lonFromCity(sel,id); };
    field.insertBefore(sel, inp);
    syncCitySel(id);
  });
}
/* 经度值变化后同步城市下拉（找不到对应城市则显示“其他”） */
function syncCitySel(id){
  var inp=el(id); if(!inp) return;
  var sel=inp.previousElementSibling;
  if(!sel||sel.tagName!=='SELECT'||!sel.classList.contains('city-sel')) return;
  var v=String(inp.value);
  sel.value=sel.querySelector('option[value="'+v+'"]')?v:'';
}
/* 公历日期合法性校验 */
function validSolar(y,m,d){
  if(y<1900||y>2100) return '年份请在1900-2100之间';
  if(m<1||m>12) return '月份请在1-12之间';
  var dim=[31,((y%4===0&&y%100!==0)||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
  if(d<1||d>dim[m-1]) return '日期超出当月天数（'+m+'月共'+dim[m-1]+'天）';
  return '';
}
var LAST_RESULT_ID='';
/* 跨模块测算历史（localStorage） */
var HIST_MOD={bz:'八字',zw:'紫微',hh:'合婚',ly:'六爻',mh:'梅花',qm:'奇门',lr:'大六壬',xn:'小六壬',cz:'测字',zj:'择日',ky:'堪舆',xm:'姓名',qz:'七政',yz:'一掌经',hc:'互参',cg:'称骨',ln:'流年',jy:'今日',qy:'前运'};
function pushHistory(id,html){
  var mod=HIST_MOD[id.replace('_result','')]; if(!mod) return;
  var m=html.match(/<h3>([^<]+)<\/h3>/); var title=m?m[1].replace(/<[^>]+>/g,''):'';
  if(!title) return;
  var list=[]; try{list=JSON.parse(localStorage.getItem('xj_history')||'[]');}catch(e){}
  /* 同模块同标题保留最近3条（不同起卦/排盘时间互不覆盖），超出则剔除最旧一条同题记录 */
  var same=list.filter(function(r){ return r.mod===mod&&r.title===title; });
  if(same.length>=3){
    var drop=same[same.length-1].t;
    list=list.filter(function(r){ return !(r.mod===mod&&r.title===title&&r.t===drop); });
  }
  list.unshift({mod:mod,title:title,t:Date.now()});
  if(list.length>30) list.length=30;
  try{localStorage.setItem('xj_history',JSON.stringify(list));}catch(e){}
}
function toggleHistory(){
  var p=el('hist_panel');
  if(p.classList.contains('hidden')){ renderHistory(); p.classList.remove('hidden'); }
  else p.classList.add('hidden');
}
/* 历史记录模块→路由映射（模块级常量，原在 renderHistory 内每次调用重建） */
var HIST_ROUTE={八字:'bazi',紫微:'ziwei',合婚:'hehun',六爻:'liuyao',梅花:'meihua',奇门:'qimen',大六壬:'liuren',小六壬:'xliun',测字:'cezi',择日:'zheji',堪舆:'kanyu',姓名:'xingming',七政:'qizheng',一掌经:'yizhang',互参:'hucan',称骨:'chenggu',流年:'liunian',今日:'jinyun',前运:'qianyun'};
function renderHistory(){
  var list=[]; try{list=JSON.parse(localStorage.getItem('xj_history')||'[]');}catch(e){}
  var h='';
  if(!list.length) h='<div class="xjs28">暂无历史记录，去各模块排一盘吧。</div>';
  list.forEach(function(r){
    var d=new Date(r.t);
    var ts=(d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
    h+='<div class="xjs34">'
      +'<span class="xjs35">'+ts+'</span>'
      /* r.mod/r.title 取自 pushHistory 抓取的页面标题，esc 防未来模块把用户输入放进标题时注入 */
      +'<span class="tag mid xjs36">'+esc(r.mod)+'</span>'
      +'<a href="#'+(HIST_ROUTE[r.mod]||'bazi')+'" data-act="toggleHistory" class="xjs37">'+esc(r.title)+'</a></div>';
  });
  el('hist_list').innerHTML=h;
}
function clearHistory(){
  if(!confirm('确定清空全部最近测算记录吗？此操作不可恢复。')) return;
  localStorage.removeItem('xj_history'); renderHistory();
}
/* 本盘速览：按模块白名单从结果行中选取关键栏目（纯选取拼接，不做任何生成）；无白名单模块取前几行兜底 */
var SUM_KEYS={
  bz:['^日主','^格局','^喜用','^大运','^神煞','^化解建议','^配偶相貌'],
  zw:['^命宫','^紫微格局','^四化','^庙旺','^大限'], // 原含 '^主星'，会误取「十四主星分布」总述；命宫行已含命宫主星
  hh:['^结论','^纳音根基','^地支关系','^五行互补','^夫妻星','^建议'],
  ly:['^卦象','^用神旺衰','^世爻旺衰','^用神$','^动爻','^对方特征'],
  mh:['^本卦','^体用','^互卦','^应期'],
  qm:['^格局','^天盘八门','^门迫','^六仪击刑','^奇仪入墓','^吉凶'],
  lr:['^吉凶','^三传','^用神','^四课','^天将'],
  xn:['^断语','^属性','^历程'],
  cz:['^字义','^所问'],
  zj:['^宜$','^忌$','^建除$','^干支$'],
  qz:['^命宫','^星曜落宿','^太阳','^太阴'],
  yz:['^命宫','^事业','^财运','^六亲'],
  ky:['^吉方$','^凶方$','^吉方宜用','^凶方化解'],
  xm:['^综合$','三才'],
  xm_qm:['^参考喜用','^提醒','^优先级'],
  hc:['^整体一致性','^命层','^卜层'],
  jy:['^总评','^互参总断','^今日建议','^感情·桃花','^财运','^事业·学业'],
  qy:['^事件数','^命中率','^解读'],
  cg:['^骨重','^称骨歌','^五行补缺'],
  ln:['^大运总览']
};
/* 智能截断：优先在句号/分号/逗号处收束，避免截出半句话 */
function clipText(t,n){
  if(t.length<=n) return t;
  var s=t.slice(0,n), cut=Math.max(s.lastIndexOf('；'),s.lastIndexOf('。'),s.lastIndexOf('，'),s.lastIndexOf('、'));
  s=(cut>n*0.5?s.slice(0,cut):s);
  /* 安全截断：若末尾残留半个代理对（生僻字/emoji 的高半码元），回退一位，避免显示乱码 */
  var c=s.charCodeAt(s.length-1);
  if(c>=0xD800&&c<=0xDBFF) s=s.slice(0,-1);
  return s+'…';
}
function buildSummary(id,html){
  var mod=id.replace('_result','');
  var rules=SUM_KEYS[mod];
  var box=document.createElement('div'); box.innerHTML=html;
  var rows=[],all=box.querySelectorAll('.list-row');
  for(var i=0;i<all.length;i++){
    if(all[i].classList.contains('bh'))continue; /* 白话行不入速览 */
    var kEl=all[i].querySelector('.k'),vEl=all[i].querySelector('.v');
    if(kEl&&vEl)rows.push({k:kEl.textContent.trim(),v:vEl.textContent.trim()});
  }
  var conclEl=box.querySelector('.conclusion');
  var picks=[];
  if(conclEl&&conclEl.textContent.trim()) picks.push({k:'总断',v:conclEl.textContent.trim()});
  if(rules){
    var used={};
    for(var r0=0;r0<rules.length&&picks.length<6;r0++){
      var re=new RegExp(rules[r0]);
      for(var j=0;j<rows.length;j++){
        if(!used[j]&&re.test(rows[j].k)){ used[j]=1; picks.push(rows[j]); break; }
      }
    }
  }
  if(!picks.length)picks=rows.slice(0,4); /* 无白名单且无总断时兜底取前几行 */
  if(!picks.length) return '';
  var h='<div class="sum-card"><div class="sum-title">本盘速览</div>';
  picks.forEach(function(p2){
    h+='<div class="sum-row"><span class="sum-k">'+esc(p2.k)+'</span><span class="sum-v">'+esc(clipText(p2.v,48))+'</span></div>';
  });
  return h+'</div>';
}
/* 趋避建议：从本盘专业断语（含总断）中逐字抽取「宜/忌」行动句，分组去重并标注来源栏目——全部为盘上原文，不做生成 */
var SUG_STOP=/详参|参看|对照本栏|仅供|理性看待|正式起名|以完整八字|结合.*考量|参见|另文|泄克耗/;
function buildSuggest(id,html){
  var box=document.createElement('div'); box.innerHTML=html;
  var groups={'宜':[],'忌':[]}, seen={};
  function grab(text,k){
    var m, re=/([宜忌])(?!神)[\s\u3000:：]*([^；;。，,（）\s、][^；;。，,（）\s·—宜忌]{1,32})/g;
    while((m=re.exec(text))){
      /* 否定式（不宜/勿/无/禁…）不是「宜」行动项；「百忌」「五行喜忌」等标题里的忌也不是 */
      var prev=m.index>0?text.charAt(m.index-1):'';
      if(/[不勿毋莫无禁免百]/.test(prev)) continue;
      var t=m[2].replace(/[、，,\s]+$/,'');
      if(t.length<2||SUG_STOP.test(t)) continue;
      if(t.length<3&&k!=='宜'&&k!=='忌') continue; /* 两字短词（如残片「疏解」「酉冲」）只信任宜忌栏目原文 */
      var key=m[1]+t;
      if(seen[key]) continue;
      seen[key]=1;
      groups[m[1]].push({t:t,k:k});
    }
  }
  var conclEl=box.querySelector('.conclusion');
  /* 分歧总断是"如何求证"的方法说明而非行动清单，抽宜/忌会得到半句残片，故跳过 */
  if(conclEl&&conclEl.textContent.trim().indexOf('【分歧】')!==0) grab(conclEl.textContent,'总断');
  var all=box.querySelectorAll('.list-row');
  for(var i=0;i<all.length;i++){
    if(all[i].classList.contains('bh'))continue;
    var kEl=all[i].querySelector('.k'),vEl=all[i].querySelector('.v');
    if(kEl&&vEl){
      var kk=kEl.textContent.trim();
      /* 仅「宜/忌」栏目把标题当作标记前置；其余栏目（如「五行喜忌」）末尾的忌字不是标记 */
      grab((kk==='宜'||kk==='忌'?kk+' ':'')+vEl.textContent,kk);
    }
  }
  if(!groups['宜'].length&&!groups['忌'].length) return '';
  function line(arr,word,limit){
    if(!arr.length) return '';
    var items=arr.slice(0,limit).map(function(x){
      return esc(x.t)+' <span class="sug-src">（'+esc(x.k)+'）</span>';
    });
    return '<div class="sug-line '+(word==='宜'?'yi':'ji')+'"><b>'+word+'</b>　'+items.join('；')+'</div>';
  }
  return '<div class="sug-card"><div class="sug-title">趋避建议</div>'
    +line(groups['宜'],'宜',4)+line(groups['忌'],'忌',3)
    +'<div class="xjs30">仅取最相关的宜/忌数条并标注来源，完整内容见对应栏目。</div></div>';
}
/* 结果纯文本：剔除按钮与免责声明，供复制/导出使用 */
function resultPlainText(r){
  var c=r.cloneNode(true);
  c.querySelectorAll('.btn-row,.foot-note,button').forEach(function(n){ n.parentNode.removeChild(n); });
  c.style.position='fixed'; c.style.left='-9999px'; c.style.top='0'; c.style.width='800px'; c.style.display='block';
  document.body.appendChild(c);
  var text=(c.innerText||c.textContent||'').replace(/\n{3,}/g,'\n\n').trim();
  document.body.removeChild(c);
  return text;
}
function applyDataWidths(root){
  var nodes=root.querySelectorAll('[data-w]');
  for(var i=0;i<nodes.length;i++){
    var w=parseFloat(nodes[i].getAttribute('data-w'));
    if(isFinite(w)) nodes[i].style.width=Math.max(0,Math.min(100,w))+'%';
  }
}
function show(id,html){
  var r=el(id);
  r.innerHTML=buildSummary(id,html)+buildSuggest(id,html)+html; applyDataWidths(r);
  r.classList.remove('hidden'); LAST_RESULT_ID=id;
  pushHistory(id,html);
  /* 出结果后滚动到结果顶部：手机端表单与结果常隔数屏，原先算完页面停在原处，像"没反应"。
     结果已在视野中部时不打扰（仅当结果块完全在视口下方或上方时才滚） */
  try{
    var top=r.getBoundingClientRect().top;
    if(top>window.innerHeight*0.6||top<-window.innerHeight*0.6) r.scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){}
}
/* 导出当前命盘为 .txt */
function exportResult(){
  var r=el(LAST_RESULT_ID); if(!r) return;
  var text=resultPlainText(r);
  var now=new Date();
  var dateStr=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  var headLines=[
    '玄机排盘 · 报告导出',
    '版本：'+(window.__VERSION__||'1.0.0')+' · 生成日期：'+dateStr,
    ''
  ].filter(Boolean).join('\n');
  var footLines='\n\n本报告含：命盘、关键断语、依据出处、免责声明、生成日期。\n'+
    'This software is a traditional Chinese metaphysics charting tool provided for cultural research and entertainment only. It does not provide medical, legal, financial, or psychological advice, and it does not predict future events. By using this software you agree that all decisions are your own.\n'+
    '术数为传统文化，结果仅供参考，请理性看待，不构成任何决策依据。';
  text=headLines+text+footLines;
  var blob=new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a'); a.href=url; a.download='玄机排盘报告_'+dateStr+'.txt'; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); },1000);
}
/* 通用复制：Clipboard API 优先，execCommand 兜底（file:// 双击打开时常禁用 Clipboard API） */
function copyPlain(text,done){
  function fallback(){
    try{
      var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok=document.execCommand('copy'); ta.remove(); done(ok);
    }catch(e){ done(false); }
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){done(true);},fallback);
  } else fallback();
}
function dictCopy(node){
  var t=node.getAttribute('data-term')||node.textContent;
  node.style.outline='1px solid var(--gold)';
  setTimeout(function(){ node.style.outline=''; },1200);
  copyPlain(t,function(ok){ toast(ok?('已复制：'+t):'复制失败，请长按选择文字后手动复制'); });
}
/* 一键复制当前命盘结果（Clipboard API 优先，execCommand 兜底） */
function copyResult(btn){
  var r=el(LAST_RESULT_ID); if(!r) return;
  var text=resultPlainText(r);
  text+='\n\n—— 术数为传统文化，结果仅供参考，请理性看待。';
  function done(ok){
    var old=btn.textContent;
    btn.textContent=ok?'已复制':'复制失败';
    setTimeout(function(){ btn.textContent=old; },1500);
  }
  function fallback(){
    try{
      var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select();
      var ok=document.execCommand('copy'); ta.remove(); done(ok);
    }catch(e){ done(false); }
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){done(true);},fallback);
  } else fallback();
}
function sealSVG(ch){
  return '<svg class="seal-mark" viewBox="0 0 34 34"><rect x="2" y="2" width="30" height="30" rx="3" fill="#a83228"/><text x="17" y="23" text-anchor="middle" font-size="18" fill="#f5efe2" font-family="serif" font-weight="700">'+ch+'</text></svg>';
}
function head(ch,title){ return '<div class="result-head">'+sealSVG(ch)+'<h3>'+title+'</h3></div>'; }
function sec(t){ return '<div class="section-title">'+t+'</div>'; }

/* =========================================================================
   白话层（表驱动）——只做「同义改写」，不新增任何结论、不改动任何排盘结果
   规则按序匹配专业断语文本，命中即在原行下方追加一行「白话」，并标注依据。
   表里没有的白话一律不写（宁缺勿错）。新增规则只需往 BAIHUA 里加一行。
   ========================================================================= */
var BAIHUA=[
/* ---------- 精确匹配优先：紫微辅星/杂曜整行（须早于通用神煞规则，避免「孤辰…寡宿」被劫持） ---------- */
{re:/天魁落.+地劫落/, k:'辅星', say:'「辅星」是命盘里的配角星：六吉（左辅右弼文昌文曲天魁天钺）主助力、才学与贵人；禄存主财源守成；擎羊陀罗火星铃星为四煞，主阻碍与刚烈冲动；地空地劫主破耗落空；红鸾天喜主婚喜与桃花。建议：吉星所落之宫可放心经营、多借外力；煞星所落之宫宜守不宜攻，遇事多留后手。', src:'依《紫微斗数全书》辅星'},
{re:/三台落.+孤辰落/, k:'杂曜', say:'「杂曜」是紫微的辅助小星，只作加味、不单独定吉凶：三台八座恩光天贵主贵显与贵人提携；龙池凤阁主才艺审美；天哭天虚主多愁善感与心力虚耗；孤辰寡宿主孤独感、宜晚婚；华盖主才艺与宗教缘；咸池天姚主异性缘与情欲；天刑主自律，亦主官非刑伤。建议：以主星与四化定大局，再看这些星落在哪一宫加重或减弱；孤辰寡宿显者宜主动经营人际，咸池天姚显者宜守分寸。', src:'依《紫微斗数全书》杂曜'},
/* ---------- 八字：身强弱三要素 ---------- */
{re:/得令\d+＋得地\d+＋得势\d+/, say:'把你八字的力量拆成三块打分：出生月份是否帮衬你（得令）、地支里有没有自己的根基（得地）、天干上有没有同类帮手（得势）。三块相加过半，就称为「身强」。建议：强弱只是底盘，具体吉凶请以喜用神一栏为准。', src:'依《子平真诠》旺衰三要素'},
{re:/根气强健/, say:'你的本命根基扎实，属于靠自己也能立得住、不太依赖别人的人。建议：根基既稳，宜自食其力、放手任事。', src:'依《渊海子平》日主自坐'},
{re:/根基偏弱/, say:'你的本命根基偏薄，需要家人、师长或朋友的扶持，走到帮衬你的运程才容易发挥。建议：先蓄根基——学技艺、攒资源、养身体，待生扶之运再进取。', src:'依《渊海子平》日主自坐'},
{re:/根基平和/, say:'你的本命根基不偏不倚，本身不算强也不算弱，主要看大运流年往哪边推。建议：运顺则进、运滞则守，不必强求速成。', src:'依《渊海子平》日主自坐'},
{re:/，身旺/, say:'你先天底气足、扛得住事，适合主动出击、多担责任；但要留意别硬撑、别与人硬碰。建议：身旺宜泄宜克，多做事、多担当，把精力用在事业与财路上，忌懒散内耗。', src:'依《渊海子平》旺衰扶抑'},
{re:/，身弱/, say:'你底子偏薄，单打独斗容易累，宜借长辈、师长、同伴之力，先稳根基再图发展。建议：身弱宜生宜扶，多亲近提携你的人、借助平台与团队，不宜单打独斗或过度冒险。', src:'依《渊海子平》旺衰扶抑'},
{re:/喜克泄耗/, say:'因为你身强，所以「消耗你」的五行（财、官、食伤）反而对你有用——多做事、多动脑、多承担，压力能转成成绩。建议：主动承担责任、追求事业与财富，把过旺的精力泄出去，反而顺遂。', src:'依《子平真诠》扶抑取用'},
{re:/喜印比生扶/, say:'因为你身弱，所以「帮衬你」的五行（印、比劫）才最有用——多亲近提携你的人、多借助平台与团队，稳中求进。建议：补印（学习、靠山）、补比（同伴、合作），先强身再任事，不宜冒进。', src:'依《子平真诠》扶抑取用'},
/* ---------- 八字：喜用神 ---------- */
{re:/\(食伤\)、.*\(财\)、.*\(官杀\)/, say:'你的命最需要的五行依次是：让你发挥才华的（食伤）、带来财路的（财）、给你位置与责任的（官杀）。建议：择业、择居、择时可优先顺应这三类五行所属。', src:'依扶抑法取用神'},
{re:/\(印\)、.*\(比劫\)/, say:'你的命最需要的是：滋养你、给你靠山的（印），以及帮衬你的同类（比劫）。建议：宜亲近师长靠山与同伴助力，稳扎稳打。', src:'依扶抑法取用神'},
{re:/\(旺神\)、.*顺其旺势/, say:'你的八字气势偏于一边（专旺或从格），最佳策略是顺着这股气势走，而不是硬去扶助弱身。建议：行业、方位皆取旺势五行所属，忌逆势硬抗。', src:'依《滴天髓》顺逆取用'},
{re:/顺其旺势；忌官杀触怒/, say:'你的八字已经随了大势（从格），要顺着最旺的那股力量走；最忌的相反五行来冲撞它。建议：逢旺势五行之年可进取，逢官杀（逆势）之年务必收敛避让。', src:'依《滴天髓》从格顺势'},
/* ---------- 八字：十二长生 ---------- */
{re:/坐长生（/, say:'「长生」像刚冒芽——力量正处在起步、往上长的阶段，是美事，宜起步与成长。', src:'依《渊海子平》十二长生'},
{re:/坐沐浴（/, say:'「沐浴」像婴儿洗浴、尚在摇晃——力量不稳、易受外界影响，宜谨慎、勿冒进。', src:'依《渊海子平》十二长生'},
{re:/坐冠带（/, say:'「冠带」像成年加冠——力量渐成、开始有样子，宜积累资历、立起形象。', src:'依《渊海子平》十二长生'},
{re:/坐临官（/, say:'「临官」即禄位——力量正当盛时、能独当一面，宜担当要职、放手去做。', src:'依《渊海子平》十二长生'},
{re:/坐帝旺（/, say:'「帝旺」是力量最顶点——气势最足，但盛极将转，宜趁势成事、同时留后手。', src:'依《渊海子平》十二长生'},
{re:/坐衰（/, say:'「衰」是过了顶点往下走——力量开始回落，宜守成、不宜再扩张。', src:'依《渊海子平》十二长生'},
{re:/坐病（/, say:'「病」是力量羸弱——气力不济，宜休整调养、量力而行。', src:'依《渊海子平》十二长生'},
{re:/坐死（/, say:'「死」不是没命，是力量停滞不动——此位助力最弱，宜借外力推动。', src:'依《渊海子平》十二长生'},
{re:/坐墓（/, say:'「墓」是收纳入库——力量藏起来待用，宜积累、宜收藏，逢冲则开库而出。', src:'依《渊海子平》十二长生'},
{re:/坐绝（/, say:'「绝」是气息最弱之处——助力最少，宜小心谨慎、借他人之力。', src:'依《渊海子平》十二长生'},
{re:/坐胎（/, say:'「胎」像在母腹成形——力量尚在孕育，宜打基础、静待其成。', src:'依《渊海子平》十二长生'},
{re:/坐养（/, say:'「养」像受抚养长大——力量在慢慢滋养恢复，宜休养蓄力、循序渐进。', src:'依《渊海子平》十二长生'},
/* ---------- 八字：神煞 ---------- */
{re:/天乙贵人\(/, say:'天乙贵人是命中最有力的一颗吉星，代表遇事常有人伸手相助、逢凶化吉。建议：遇难事可多向长辈、上司与德高之人求助，贵人正在此列。', src:'依《三命通会》天乙贵人'},
{re:/禄神\(/, say:'禄神代表俸禄、稳定收入与自身底气，主衣食无忧、有正业可依。建议：宜走正业领薪之路，稳定积累最利你。', src:'依《三命通会》禄神'},
{re:/驿马\(/, say:'驿马主走动、迁移、异地发展，命带驿马的人一生多在奔波中得机会。建议：出外求财求发展更顺，可留意异地机遇或流动性强的行当。', src:'依《三命通会》驿马'},
{re:/华盖\(/, say:'华盖主孤高、聪慧、亲近玄学文艺，喜清静独处，常有一技之才。建议：宜深耕一门专长（技艺、文艺、玄学皆可），静心钻研恰是你的强项。', src:'依《三命通会》华盖'},
{re:/将星\(/, say:'将星主领导统御之才，遇事能掌局，宜任管理、带团队。建议：主动争取带团队、担管理之职，统御是你的长处。', src:'依《三命通会》将星'},
{re:/金舆\(/, say:'金舆主车马富贵、得配偶之助，多与生活优裕、有贵人扶持相关。建议：珍惜配偶与贵人之助，你的福分多在生活品质上体现。', src:'依《三命通会》金舆'},
{re:/天德\(/, say:'天德是一颗解厄吉星，能化解不少凶险，命带者多心存厚道、遇难有救。建议：常怀善念、多结善缘，你的解厄之力正来自这份厚道。', src:'依《三命通会》天德贵人'},
{re:/孤辰.*寡宿/, say:'孤辰寡宿主性情清孤、不喜热闹，感情上易显疏淡，宜主动经营人际。建议：多参与群体活动、主动表达关心，可解孤清之性。', src:'依《三命通会》孤辰寡宿'},
{re:/旬空\(日柱\).*四柱不落空/, say:'「旬空」又称空亡：六十甲子每旬十天，日柱所在旬中轮空的两个地支即为空亡。你的四柱地支都不落在空亡上，各柱力量完整，无空亡之扰。', src:'依《渊海子平》旬空'},
{re:/旬空\(日柱\)/, say:'「旬空」又称空亡：六十甲子每旬十天，日柱所在旬中轮空的两个地支即为空亡。命中地支逢空，其力量打折——吉神逢空吉力减，凶煞逢空反可解。建议：落空之字所主的人事宜缓不宜急，待流年「填实」（空亡之支到位）或「冲空」之时，其事方见分晓。', src:'依《渊海子平》旬空'},
{re:/神煞平和/, say:'你的命盘没有明显吉凶神煞，吉凶主要由格局与大运流年决定。建议：宜重点参看大运、流年两栏，把握岁运节奏。', src:'神煞查法'},
/* ---------- 八字：十神组合 ---------- */
{re:/食神制杀/, say:'你有「以巧劲制住压力」的本事：能靠本事与谋略驾驭难题，宜走技术、管理、统御类路子。建议：以智取胜、以柔克刚，遇压力不硬碰，用专业能力化解，反能掌权。', src:'依《子平真诠》食神制杀'},
{re:/伤官见官/, say:'才华与规矩容易顶牛：说话做事容易冲撞上级或规则，宜低调忍让；女性还需留意婚缘起伏。建议：收敛锋芒、把才华用在作品而非口舌上，远离官场是非，女性宜柔婉处世。', src:'依《子平真诠》伤官见官'},
{re:/印绶化杀/, say:'你有把压力转化为权力的底子：遇到难关常有贵人或长辈帮衬，逢凶能化吉。建议：亲近长辈师长、借力化解压力，印化杀为贵，宜走文教、管理、公职之路。', src:'依《子平真诠》印绶化杀'},
{re:/财生杀旺/, say:'求财心切反而招来压力：容易因钱的事操心受累，宜稳守本分、莫贪快钱。建议：财多身弱不胜财，先强身（印比）再求财，忌借贷投机，守成为上。', src:'依《子平真诠》财生杀'},
{re:/食神生财/, say:'你靠本事、口才或投资就能生财，属于白手起家、财路顺遂的类型。建议：持续打磨专业技能，以技艺、口才或创意生财，财源稳且长久。', src:'依《子平真诠》食神生财'},
{re:/伤官生财/, say:'你能把才华直接变现，创造力强，适合自由职业或经商。建议：把创意商业化、走创新路线，但须防恃才傲物，财来财去，宜储蓄守成。', src:'依《子平真诠》伤官生财'},
{re:/比劫争财/, say:'钱财容易被亲友借贷、合伙人分走，宜独立经营、账目清楚。建议：不与亲友合伙做大买卖、不轻易担保借贷，财务独立、公私分明，方免破耗。', src:'依《子平真诠》比劫夺财'},
{re:/印星夺食/, say:'你的才华容易被压住、表达不畅，宜在行动中求财，不适合一味守成。建议：少想多做、用行动（财）破印之滞，主动出击方能发挥才华。', src:'依《子平真诠》枭印夺食'},
{re:/枭神夺食/, say:'要留意健康、子女与投资这三方面受挫，可用「财」来牵制过旺的偏印。建议：规律作息、关注子女教育、投资稳健为主，以财（务实行动）制衡偏印之偏。', src:'依《子平真诠》枭神夺食'},
{re:/官星护财/, say:'有规矩护着你的财：守法经营、正道取财，地位与财富能一起走。建议：走正途、守法规，官星护财则财稳，忌走偏门、贪赃枉法。', src:'依《子平真诠》官护财'},
{re:/十神组合平和，无显著破格/, say:'你的十神搭配平和，没有明显的大起大落的组合，主要顺着喜用大运走出运势。建议：无破格之忧，稳步经营即可，不必刻意改运。', src:'依《子平真诠》格局平正'},
/* ---------- 八字：格局 ---------- */
{re:/正官格/, say:'你的格局以「正官」为核心——重名誉、守规矩，适合公职、管理、体制内或规范化的行业，一生多贵人提携。建议：走正道、守信用，官星怕伤，勿与规则顶撞，功名自来。', src:'依《子平真诠》正官格'},
{re:/七杀格/, say:'你的格局以「七杀」为核心——胆识过人、能扛重任，适合军警、开创、有挑战性的行当；驾驭得好能掌大权。建议：七杀需「制」（食神制杀）或「化」（印化杀），有制化则威权在手，无制化则易招灾祸，宜刚柔并济。', src:'依《子平真诠》七杀格'},
{re:/正财格/, say:'你的格局以「正财」为核心——务实肯干、看重稳定收入，适合实体经营与稳健理财。建议：正财宜守不宜冒，踏实积累、量入为出，忌投机赌博，财库自丰。', src:'依《子平真诠》正财格'},
{re:/偏财格/, say:'你的格局以「偏财」为核心——头脑活、善抓机会，适合投资、商贸等流动性大的财路，出手大方。建议：偏财来去快，宜见好就收、分散风险，忌孤注一掷，否则易大起大落。', src:'依《子平真诠》偏财格'},
{re:/正印格/, say:'你的格局以「正印」为核心——重学识修养、心善，适合文教、医道、学术，多得长辈师长庇荫。建议：印星主学问与靠山，宜深耕专业、亲近长辈，但印过旺则懒，需以财破印、激励行动。', src:'依《子平真诠》正印格'},
{re:/食神格/, say:'你的格局以「食神」为核心——乐观、有口福才艺，适合文艺、餐饮、创作，安稳知足。建议：食神生财最吉，宜把才华变现；但食神怕枭印（偏印）夺，遇偏印运宜低调守成。', src:'依《子平真诠》食神格'},
{re:/伤官格/, say:'你的格局以「伤官」为核心——才思敏捷、个性张扬，适合艺术、设计、技术、创新；但要防锋芒太露招是非。建议：伤官生财为正途，把才华用在创造上；伤官见官为祸，宜远离体制、勿直接顶撞权威。', src:'依《子平真诠》伤官格'},
{re:/建禄格/, say:'你的格局以「建禄」为核心——身旺有根、独立自主，适合自力更生、创业守成，有兄弟朋友助力。建议：建禄身旺宜任财官，主动出击担责任；但比劫旺则分财，宜独立经营、账目分明。', src:'依《子平真诠》建禄格'},
{re:/羊刃格/, say:'你的格局以「羊刃」为核心——性格刚强、魄力足，适合武职、竞技、开创；但要防刚愎自用、冲动破财。建议：羊刃喜官杀制之（「羊刃驾杀」为贵），宜走纪律性强的路子，切忌逞强斗狠。', src:'依《子平真诠》羊刃格'},
{re:/偏印格/, say:'你的格局以「偏印」为核心——思虑深沉、直觉敏锐，适合研究、策划、冷门技艺与玄学五术类专精之路，多靠独门本事立足。建议：偏印为「枭」，喜食神制之（「枭神夺食」则成患），宜把独特思路落地为作品，忌闭门造车、钻牛角尖。', src:'依《子平真诠》偏印格'},
{re:/杂气格/, say:'你的月令是「杂气」，用神不明显，人生的方向多由大运流年引动，宜早定目标、把握时机。建议：杂气之库逢刑冲则开，刑冲开库之运常是转机，宜提前布局。', src:'依《子平真诠》杂气格'},
{re:/【从[木火土金水]格】成立|【专旺/, say:'这属于特殊的「从格/专旺格」：常规的补弱扶强之法在这里不适用，必须改用「顺着气势走」的办法。建议：顺旺势五行择业择向，最忌逆势五行（官杀）之年强出头。', src:'依《滴天髓》从格专旺'},
/* ---------- 八字：性格/事业/财运/婚姻/健康/人缘/大运/化解 ---------- */
{re:/十神意象：/, say:'上面是每个天干在你命里代表什么角色：官=职位与规矩、财=钱财与伴侣、印=学识与靠山、食伤=才华与表达、比劫=自我与同伴。', src:'依《渊海子平》十神取象'},
{re:/身旺能任财官/, say:'你身强，担得起财与责任，事业格局可以做大。建议：宜主动担责、放手进取，财官皆可任。', src:'依《渊海子平》身旺任财官'},
{re:/身弱宜借力而行/, say:'你身弱，宜借力而行——先稳住根基，再图发展。建议：多借团队与长辈之力，忌单打独斗硬扛。', src:'依《渊海子平》身弱借力'},
{re:/身旺任学/, say:'你精力富余，学有余力，可以同时兼顾几门方向。建议：可主修之外再辅修一门，多线并进。', src:'依《渊海子平》身旺任学'},
{re:/身弱宜专注一科/, say:'你精力有限，宜集中攻一门，循序渐进、注意劳逸结合。', src:'依《渊海子平》身弱专注'},
{re:/官杀当令或得用/, say:'你有做管理和担责任的底子，宜走公职、管理、执法类路子，有领导之象。建议：宜考公职、走管理岗，你的领导底子放对位置才值钱。', src:'依《渊海子平》官杀主事'},
{re:/财星透出，宜经商/, say:'财星露头，说明你适合靠经商、理财或一门手艺去挣钱。建议：可从小本经营或理财实践起步，边做边积累商感。', src:'依《渊海子平》财星透干'},
{re:/印星有力，宜文教/, say:'印星有劲，说明你适合走文教、学术或专业深耕的路子。建议：宜深造学历、考取资格，专业深耕是你的晋升路径。', src:'依《渊海子平》印星主学'},
{re:/身旺逢官杀|身旺任官杀/, say:'你身强，遇上纠纷或压力时能据理力争、占得先机，宜走正当渠道解决。建议：遇纠纷可走正当渠道正面解决，你占得住理。', src:'依《渊海子平》身旺任杀'},
{re:/身弱逢官杀/, say:'你身弱又遇官杀，工作和纠纷的压力容易找上门，宜避争讼、以和为贵，借助贵人或长辈化解。', src:'依《渊海子平》身弱逢杀'},
{re:/伤官透出，言语易惹/, say:'伤官露头的人嘴上容易得罪人，宜谨言慎行，防口舌与是非。建议：发言前多想三分，锋芒留给作品而非口舌。', src:'依《渊海子平》伤官主口舌'},
{re:/日坐驿马/, say:'你日柱带驿马，一生走动多，利出行与异地发展。建议：出差、外派、异地项目可积极争取，走动生财。', src:'依《三命通会》驿马'},
{re:/日不带驿马/, say:'你日柱不带驿马，出行较平稳，适合在本地安顿。建议：深耕本地资源更稳，不必强求远行折腾。', src:'依《三命通会》驿马'},
{re:/比劫旺，朋友多但防竞争破耗/, say:'同辈朋友多、人缘热闹，但也要防因竞争或借贷而破财。建议：借贷担保务必谨慎，合伙须先小人后君子。', src:'依《渊海子平》比劫'},
{re:/印星护持，得长辈与贵人荫庇/, say:'你有长辈缘，能得到上司、师长与贵人的提携照顾。建议：多亲近师长上司、主动请教，把贵人缘用起来。', src:'依《渊海子平》印星'},
{re:/印星照命，学业根基稳/, say:'印星在命，学习底子扎实、记性好，适合文科与专业研究。建议：宜走文科或研究路线，考试运是你的优势项。', src:'依《渊海子平》印主学业'},
{re:/食伤泄秀，聪慧有才思/, say:'食伤透出，聪明且有才思，适合艺科、技术与创作。建议：宜选才艺、技术、创作类方向，把才思变现。', src:'依《渊海子平》食伤泄秀'},
{re:/喜[木火土金水]：方位宜/, say:'这段是给你的「开运调理」：适合的方位、颜色、饰品与行业，还有一个方向要少待。', src:'依喜用神取调候'},
{re:/调候：/, say:'调候是看你的八字是偏寒还是偏燥，需要用哪种五行来「调温」——如同天冷添衣、天热解凉。', src:'依《穷通宝鉴》调候'},
/* ---------- 八字：生肖详批 ---------- */
{re:/贵人属相/, say:'这几个属相与你相合，合作、交友或婚配时可优先考虑。建议：与相合属相共事顺遂省力，可优先结缘。', src:'依三合六合'},
{re:/三合、逢.*六合，忌/, say:'你与这几个属相是三合、六合（合得来），与所忌的属相相冲（易起摩擦）。建议：与相冲属相共事宜多磨合、保持边界。', src:'依《三命通会》刑冲合害'},
{re:/开运色|^开运色/, say:'按你的生肖喜忌给出的幸运色系与吉利方位，可作日常穿搭、布置的参考。', src:'依生肖五行取用'},
/* ---------- 八字：事件年份 / 岁运 ---------- */
{re:/流年支见驿马/, say:'这一年地支遇到驿马，容易有搬迁、出差或换环境的变化。建议：变动之年宜提前规划，主动求变优于被动应对。', src:'依《三命通会》驿马'},
/* 注：原 /桃花/ 宽规则会误伤紫微辅星「红鸾天喜主桃花」、十二长生沐浴「桃花沐浴」等行，已删；婚恋年份统一由 k:'婚期' 规则覆盖 */
/* ---------- 八字：流日提示 ---------- */
{re:/当日五行恰为喜用/, say:'今天的五行正好是你命里所喜的，适合去办要紧的事。建议：要紧事可安排在今天办。', src:'依喜用神择日'},
{re:/当日五行非喜用/, say:'今天的五行不是你命里所喜的，适合按部就班处理常规事务。建议：重大决策另择喜用之日。', src:'依喜用神择日'},
/* ---------- 八字：排盘信息（真太阳时/节气/流日/岁运） ---------- */
{k:'出生时刻', say:'这一栏是你输入的北京时间与对应时辰；下面几行把它逐步校正为真太阳时。', src:'依真太阳时算法'},
{k:'经度修正', say:'北京时间以东经120°为基准，出生地每偏1度太阳时就差4分钟，这里按实际经度加减。', src:'依真太阳时经度修正'},
{k:'均时差', say:'地球公转轨道与自转轴的缘故，太阳时全年比钟表快慢约±16分钟以内，这一栏是出生当日的修正量。', src:'依天文均时差'},
{k:'真太阳时', say:'真太阳时是太阳真正照到出生地的时间；古法定时辰以它为准，比钟表时间更贴近出生那一刻的天象。', src:'依真太阳时定辰'},
{k:'五行', say:'这是八个字里金木水火土五行的力量统计，看哪一行偏旺、哪一行偏弱，可对照旁边雷达图。', src:'依四柱五行力量'},
{k:'月令起始节', say:'「月令」以节气为界（如立春起才是寅月），这一栏标出你出生月份的交节精确时刻。', src:'依节气定月令'},
{re:/^临节提示$|^出生与节距$|^月支复核$/, say:'出生时刻若临近交节，月柱最容易排错。这一栏已按精确到分钟的交节时刻复核月支；但本引擎的节气时刻本身有约 ±13 分钟误差（与开源历法库逐条对拍得出），所以距交节 15 分钟以内时会明确标红存疑。建议：极近交节出生者，另用专业万年历查出交节时刻复核一次。', src:'依精确交节核月柱'},
{k:'流日用法', say:'流月定一个月的基调，流日应一天的吉凶；办要紧事时，可从流月、流日里挑喜用的日子。', src:'依流日喜忌'},
{re:/^\d+岁(\d+个月)?起$/, say:'「大运」每十年换一步，这一栏标出你从几岁起进入该步大运；大运看人生各阶段的起伏，是八字里最关键的运程。', src:'依《渊海子平》大运'},
{k:'流年', say:'「流年」是所推演那一年的干支，与你的大运、八字合看生克，便知这一年顺逆。', src:'依流年太岁'},
{k:'流月', say:'这一栏把推演年份的十二个节气月逐个标出：喜用之月宜进，忌神之月宜守。', src:'依流月推演'},
{k:'财运年', say:'这一栏把大运、流年走到「喜用财星」的年份列出来，作为较利求财的时段参考。建议：这些年份是较利求财的窗口，宜提前布局、积极进取。', src:'依大运流年财运推断'},
{k:'婚期', say:'这一栏把走桃花或夫妻星（男命看财星、女命看官星）的年份列出来，作为婚恋易成之年的参考。建议：婚恋大事可顺势在这些年份推进。', src:'依桃花与夫妻星推断'},
{k:'官非/是非年', say:'这一栏把走到「忌神官杀」的年份列出来，提示这些年份宜谨言慎行、守法避讼。建议：这些年份少沾是非、守法依规，纠纷宜和解不宜兴讼。', src:'依官杀忌神推断'},
{k:'健康预警', say:'这一栏把身弱再逢官杀克身的年份列出来，提示宜注意作息与健康（养生参考，非医疗建议）。建议：这些年份注意作息与体检，以养生为主（非医疗建议）。', src:'依官杀克身推断'},
{k:'生肖', say:'生肖由出生年支定性，这一栏是该生肖的传统性情批注。', src:'依年支生肖定性'},
/* ---------- 紫微斗数 ---------- */
{re:/命宫无主星（借对宫）/, say:'你的命宫本身没有主星坐守，要借对宫的星来论——通常代表性格随环境而变、早年主见未定，宜连同对宫与三方一起看。建议：定方向时多参考对宫与三方四正，兼听则明。', src:'依《紫微斗数全书》命宫借星'},
{re:/坐命，主/, say:'命宫是整张紫微盘的「总开关」，坐在这里的主星决定你的基本性格与人生格局。建议：以坐命主星的特质定发展路线，扬长避短。', src:'依《紫微斗数全书》命宫'},
{re:/入(命宫|兄弟|夫妻|子女|财帛|疾厄|迁移|交友|官禄|田宅|福德|父母)：/, say:'上面把十四颗主星分别落到你各个宫位、并说明它在那个宫代表什么——一个人身上会有多颗星，性格本就是多面的。', src:'依《紫微斗数全书》星曜入宫'},
{re:/化禄「/, say:'化禄落在哪个宫，那个领域就顺、就容易进财。建议：把握化禄所在宫位的机遇，主动进取，财源与顺遂由此而来。', src:'依《紫微斗数全书》四化'},
{re:/化权「/, say:'化权落在哪个宫，那个领域你有掌控力、能掌权做主。建议：在化权所在领域勇于担当、主动领导，但勿过于强势，以免孤掌难鸣。', src:'依《紫微斗数全书》四化'},
{re:/化科「/, say:'化科落在哪个宫，那个领域容易出名、得到认可。建议：在化科所在领域塑造声誉、积累名望，利于考试、评选与公众表现。', src:'依《紫微斗数全书》四化'},
{re:/化忌「/, say:'化忌落在哪个宫，那个领域最容易出岔子，要重点防范。建议：化忌所在宫位宜守不宜攻，提前预防、谨慎处理，可借对宫吉星化解。', src:'依《紫微斗数全书》四化'},
{re:/化禄.*主财.*化权.*主势.*化科.*主名.*化忌.*主失/, say:'「四化」是按你出生年的天干，把四颗星分别点亮成禄、权、科、忌：禄=进财顺遂、权=掌权有力、科=名声文采、忌=最需留意的缺口。', src:'依《紫微斗数全书》四化'},
{re:/紫微坐.*宫，/, say:'紫微是帝王之星，代表格局、地位与领导力；它所落的位置与状态决定你「贵气」的成色。建议：贵气所在宜善用，格局与领导力是你的资本。', src:'依《紫微斗数全书》紫微星'},
{re:/贵人星，主得提携助力/, say:'天魁、天钺是贵人星，代表关键时刻会有人拉你一把。建议：关键时刻主动向长辈与上位者求助，你的贵人缘要会用。', src:'依《紫微斗数全书》天魁天钺'},
{re:/禄存落/, say:'禄存主稳定收入，还能帮你化解一些麻烦。建议：正财稳定，宜靠薪俸与稳健理财积累。', src:'依《紫微斗数全书》禄存'},
{re:/煞星所在主波折/, say:'擎羊、陀罗是煞星，落在哪个宫，那个领域就容易有波折与是非，需谨慎。建议：煞星所落宫位相关事宜宜放缓节奏、多留后手。', src:'依《紫微斗数全书》擎羊陀罗'},
{re:/性刚烈，宜激发不宜冲犯/, say:'火星、铃星性子刚烈，所在宫位易有突发或急躁之事，宜疏导、不宜硬碰。建议：遇突发之事先冷静再动作，忌急躁硬碰。', src:'依《紫微斗数全书》火铃'},
{re:/主助力辅佐/, say:'左辅、右弼是帮手星，代表身边有得力助手或贵人相助。建议：善用团队与伙伴，合作能放大你的成绩。', src:'依《紫微斗数全书》辅弼'},
{re:/主才学、文书、口才/, say:'文昌主文书与学业（偏理性），文曲主口才与才艺（偏感性）。建议：文书学业与口才表达是你的加分项，宜善加运用。', src:'依《紫微斗数全书》昌曲'},
{re:/主桃花与喜庆/, say:'红鸾、天喜主感情桃花与婚喜庆事。建议：逢红鸾天喜之年利婚恋喜庆，可顺势推进感情大事。', src:'依《紫微斗数全书》红鸾天喜'},
{re:/空劫主破耗与幻灭/, say:'地空、地劫主破耗与落空，最忌入财帛、田宅宫——宜踏实、忌投机。建议：钱财宜落袋为安、务实理财，忌投机赌博。', src:'依《紫微斗数全书》空劫'},
{re:/庙旺星：/, say:'「庙旺」是这颗星在它所在宫位的力量等级（庙＞旺＞利＞得＞平＞陷）；庙旺的星是你命里的强项，落陷的则需谨慎。', src:'依《紫微斗数全书》庙旺平陷'},
{re:/庙旺远多于落陷|庙旺略胜|庙旺与落陷相当/, say:'这是整体评价：庙旺多说明格局强、顺境多；落陷多则该领域要多加小心。建议：庙旺之星放心发挥，落陷相关领域多加小心即可。', src:'依《紫微斗数全书》庙旺平陷'},
{re:/主一生之基/, say:'紫微把人生分成十二个「宫」，每宫管一个领域：命宫=你自己、兄弟=手足、夫妻=婚姻、子女=子女缘、财帛=钱财、疾厄=健康、迁移=外出、交友=人际、官禄=事业、田宅=家宅、福德=精神、父母=长辈；上面逐个列出各宫有什么星。', src:'依《紫微斗数全书》十二宫'},
{re:/坐财帛|财帛宫/, say:'财帛宫看钱财：里面的星决定你的赚钱方式与理财风格。', src:'依《紫微斗数全书》财帛宫'},
{re:/坐官禄|官禄宫/, say:'官禄宫看事业与功名：里面的星决定你适合的行当与职场表现。', src:'依《紫微斗数全书》官禄宫'},
{k:'配偶相貌', re:/^日支（夫妻宫）属/, say:'这一栏以男看财星、女看官星为主、日支（夫妻宫）为辅，依传统「五行形貌」推配偶相貌：夫妻星透干以星为准，不透看藏干兼论——是传统推法，供参考，真人以见面为准。', src:'依《渊海子平》五行形貌'},
{k:'桃花', say:'这一栏以日支查桃花（咸池）：命局带桃花者人缘异性缘天生较旺，不带的逢桃花年感情易动；桃花支的五行可看恋爱对象的形貌基调，供参考。', src:'依《三命通会》咸池'},
{k:'桃花运', say:'这一栏看今日的桃花（咸池）运势：以日支查桃花位，再看今日日支是否当值或与你的日支合冲。判「旺」须同时满足——今日日支正是你的桃花位、你命局本带桃花、且此桃花支非命中忌神、命局无支相冲；若桃花支为忌神或逢冲，则属「桃花劫」性质，多主虚情应酬、露水之缘，宜守心自持。此为传统推法只作倾向参考，实际感情仍取决于自身主动经营与人际往来。', src:'依《三命通会》咸池·桃花喜忌'},
{k:'岁运', say:'「岁运」是今日运势的背景板：日运吉凶要放在当前十年大运与今年流年的底色上看，同一命盘行喜用运与行忌神运，同一天的顺逆并不相同。大运干支属你的喜用五行则整体助力、属忌神则整体耗力；流年干同理。尚未起运的孩子不看大运，重点在家庭抚养与环境。建议：行喜用运可积极进取，行忌神运则稳扎稳打、少逆势扩张。', src:'依《渊海子平》大运流年'},
{k:'吉时', say:'「吉时」是把今日十二个时辰逐个打分后挑出的较有利时段：时辰干支五行属你的喜用则加分、属忌神则减分；时辰恰为天乙贵人当值最吉，与贵人六合次之；桃花时加分（桃花劫不加）；另忌「时冲日支」的日破之时（减分），时支六合日支则略增和顺。建议：签约、谈判、求人、面试等要事放在列出的吉时；日破之时宜静守，不宜强推大事。此为传统择时推法，供参考。', src:'依《协纪辨方书》日时宜忌'},
{k:'事业·学业', say:'这一栏把事业与学业合在一起看：官杀星（克你的五行）代表事业、职权与工作压力，印星（生你的五行）代表学业、文书考试与长辈提携，食伤（你生的五行）代表才华口才与创意表现，三者吉凶一律以你的喜用忌神为准——喜用透干则业旺利进取，忌神透干则业滞宜守。判「旺」须官星或印星今日透干且属喜用；判「滞」则是忌神临身，压力琐事多。建议：业旺之日宜推进面试、述职、考试报名、签约等重要事项；业滞之日踏实做事、少争论，重大求职跳槽另择时机；学业靠日常积累，印为喜可加码，印为忌须靠自律督促。此为传统推法，供参考。', src:'依《渊海子平》官印食伤喜忌'},
{k:'神煞联动', say:'这一栏看你命局自带的吉星与今日日支的互动：驿马主走动迁移——驿马被冲则出行奔波有变、被合则走动见喜、驿马当值（今日正是你的驿马位）则动象最强，利出行办事、变动求财；红鸾、天喜主姻缘喜庆——被冲合则感情有讯，当值则喜庆之力最显。命中无对应联动时此栏不显示。建议：驿马联动日可安排出行与走动办事，红鸾天喜联动日可留意感情与喜讯，冲驿马之日远行宜缓。', src:'依《三命通会》驿马·红鸾天喜'},
{k:'月神煞联动', say:'这一栏看你命局自带的吉星与本月月支的互动：驿马被冲则本月奔波有变、被合则走动见喜、当值则动象最强，利出行办事、变动求财；红鸾、天喜被冲合或当值，主本月的感情讯息与喜庆之事。建议：驿马联动之月可安排出行与走动办事，冲驿马之月远行宜缓，红鸾天喜联动之月可留意感情与喜讯。', src:'依《三命通会》驿马·红鸾天喜'},
{k:'本月建议', say:'这一栏把本月的主要互动收敛成几条可执行的建议：月支与日支的合冲刑害决定本月基调（合则宜进、冲则重大决定宜缓、刑害防是非小人、破忌借贷担保）；驿马联动利出行走动，红鸾天喜联动留意感情喜讯；喜用当值宜进取，忌神当值宜守成。建议：月初可照此安排本月重要事项的节奏，月中复核一次。', src:'依月令互动与喜忌取用'},
{k:'互参总断', say:'「互参总断」是所评时段（日/月/年）的最终交叉判定：命层用你的八字与紫微看先天禀赋，卜层用梅花、大六壬、奇门、六爻、小六壬按起占时刻看当下之机，两层同参得出结论。判「吉」须两层皆吉（内外俱顺）；「凶」为两层皆凶（宜退守）；「先凶后吉」是命有底子但时机未到，宜待时；「先吉后慎」是当下有机可乘但底子偏弱，宜见好就收；两层有一层中平则依另一层行事。若同一层内部（如卜层五术之间）吉凶不一，则直接标【分歧】，不拿平均分硬凑吉凶，改为按所问取对应之法分别求证。建议：按此分层结论安排此时段的行动，不要只看单一方法；所问维度决定各派取用口径，换一个问题结论可能不同，属正常。', src:'依多法互参·命卜两层'},
{k:'互参校验', say:'这一栏把互参结论与所评时段（日/月/年）的单法总评放在一起对照：两者一致，说明多法指向同一方向，可信度较高；两者分歧，说明此时段变数较大，宜按互参的分层归因行事——命弱而时顺则借机见好就收，命强而时逆则耐心等时机，重大决定分步推进，不要孤注一掷。若互参自身已标【分歧】，则不再与单法强行比对方向，只提示各法信息不一致、宜分步求证。另需知：卜层属时间起卦，六爻是按起占时刻自动成卦而非手摇铜钱，缺起心动念环节，仅作交叉参考，重大事项宜到六爻页手动起卦。', src:'依多法互参·交叉校验'},
{k:'今日', say:'这一栏是所评日期的三重坐标：公历年月日、农历月日、以及当日干支与生肖。干支是命理推算的基准——年管大势、月管当月基调、日管当天应事；生肖只取年支，用来看当年太岁的属相。建议：对日子办事时以「日干支」为主、以农历为辅，两者对不上时以干支为准（节气与朔望各有分界）。', src:'依《黄历》历法'},
{k:'黄历', say:'这一栏汇总当日黄历三件套：「建除十二神」是日支相对月建的十二个位置（建、除、满、平、定、执、破、危、成、收、开、闭），定当日宜忌大方向；「宜/忌」是传统通书列出的当日可行与当避之事；「彭祖百忌」是天干地支各一句口诀（如甲不开仓、子不问卜），提示当日干支的忌讳。建议：办大事先看建除定调，再看宜忌是否与你要办的事相符，忌日宁可另择；彭祖百忌属细节禁忌，日常小事不必过分拘泥。', src:'依《协纪辨方书》《玉匣记》'},
{k:'互动', say:'这一栏逐条列出当日（或本月）干支与你命局的互动，是吉凶评分的主要来源：日支与你的日支六合为和合顺遂、相冲为动荡变动、相刑为是非磕碰、伏吟为反复、相害为暗损口舌、相破为小事龃龉；当日天干与你日主成何十神、是否五合，以及是否喜用当值、岁运是助是耗，都一并列在这里。建议：合日利合作洽谈与约见，冲日避远行与大额决策，刑害破日宜忍让、勿争讼与担保，伏吟日按旧章办事；先看互动定基调，再结合财运、桃花、事业各栏细项安排当天节奏。', src:'依《渊海子平》干支互动与喜忌'},
{k:'五行喜忌', say:'这一栏说明当日的天干、地支各属什么五行、对你日主是什么十神，以及它们落在你的喜用还是忌神一侧。喜用当值则身心顺遂、做事有底，忌神当值则易耗力、宜低调。干支后的色块是五行着色（木绿、火红、土黄、金褐、水蓝），便于一眼看清今日之气偏向哪一行。建议：喜用当值宜推进要事、穿对应色系；忌神当值宜守成蓄力，避免在忌神方位办大事。', src:'依《子平真诠》取用神'},
{k:'贵人', say:'这一栏依「天乙贵人」诀定今日贵人方位、当值时辰与贵人气性：贵人落于何支，其对应方位（如卯为东方）与属相气质便是你今日宜求助的对象；列出的是贵人当值及与贵人六合的时辰，适合求人办事、递材料、面试。若你命局本就带天乙贵人且今日当值，则遇难更易得长辈上司相助。建议：求人、面试、递方案优先选贵人方位与贵人吉时；命带贵人也须自己先开口，贵人不会凭空出现。', src:'依《三命通会》天乙贵人'},
{k:'增运贴士', say:'这一栏把你的喜用五行翻译成可操作的日常选择：五行各有对应色系（木青绿、火红紫、土黄褐、金白、水黑蓝）、河图数（水1/6、火2/7、木3/8、金4/9、土5/10）与方位（木东、火南、金西、水北、土居中）。建议：重要场合的衣饰、随身物件、办公朝向可偏向喜用五行；这只是顺势的辅助，不替代实际准备，也不必为此花费过多。', src:'依喜用神取调候'},
{k:'今日建议', say:'这一栏把当日各维度的结论收敛成几条能直接照做的行动建议：当天与命局的互动类型（合/冲/刑/害/破/伏吟）定总基调，财运、桃花、事业学业的旺滞决定具体事项取舍，贵人方位与吉时给出可用的时机与方向，互参分层结论提示是否需要见好就收或分步推进。建议：挑其中与你今天真正要做的事相关的两三条执行即可，不必条条照做；无特别提示时按平常节奏行事。', src:'依当日互动·喜忌·神煞综合'},
{k:'总评', say:'这一栏是「单法」总评：只按八字流日（或流月）对命局的互动、十神喜忌、黄历宜忌、岁运背景逐项加减后得出的吉/平/凶与置信度。置信度反映证据条目的多少，不等于命中概率，条目越多只说明判断依据越充分。它与下方「互参总断」是两种视角：单法看当日干支一条线，互参看七派交叉——两者一致则更可信，分歧则说明此日变数大。建议：以互参总断为最终参考，把单法总评当作其中一票来理解，不要因为两者不同就认为算错了。', src:'依八字流日评分'},
{re:/坐夫妻宫|夫妻宫/, say:'夫妻宫看婚姻与配偶：里面的星提示缘分类型与相处之道。', src:'依《紫微斗数全书》夫妻宫'},
{re:/疾厄宫/, say:'疾厄宫看健康：里面的星提示较需留意的身体部位（属传统对应，仅供养生参考，不作医疗诊断）。', src:'依《紫微斗数全书》疾厄宫'},
{k:'五行局', say:'「五行局」由命宫纳音定出（水二局、木三局、金四局、土五局、火六局），决定你几岁起大限，之后每十年换一步。', src:'依《紫微斗数全书》定五行局'},
{k:'真太阳时校正', say:'紫微以时辰定命宫；这一栏把时辰按出生地经度校正为真太阳时，若校正后跨了时辰界线，命宫会随之更正。', src:'依真太阳时定辰'},
{k:'紫微在', say:'「紫微在X宫」是安星第一步：先定紫微落宫，其余主星才能依序排布。', src:'依《紫微斗数全书》安星诀'},
{k:'身宫', say:'「身宫」看后天发展方向与你用心所在，与命宫（先天禀赋）合参。', src:'依《紫微斗数全书》身宫'},
{re:/每十年一步大限/, say:'「大限」是紫微的十年运程（相当于八字的大运）；这一栏说明你从几岁起进入第一步大限。', src:'依《紫微斗数全书》大限'},
/* ---------- 六爻纳甲（按栏目名解释术语） ---------- */
{k:'卦象', say:'这一卦的总体吉凶判断。', src:'依《增删卜易》卦象'},
{k:'动爻', say:'「动爻」是卦里发生变化的那一爻，代表这件事的关键点，主要看它。', src:'依《增删卜易》动爻'},
{k:'世应', say:'「世爻」代表你自己（求测人），「应爻」代表对方或所问之事；两者一看强弱、二看生克，便知双方态势。', src:'依《增删卜易》世应'},
{k:'变卦', say:'「变卦」代表事情发展的结果。', src:'依《增删卜易》变卦'},
{k:'六亲', say:'「六亲」是把六爻分成父母、兄弟、子孙、妻财、官鬼五类：父母=长辈与文书、兄弟=同辈与竞争、子孙=晚辈与福气、妻财=钱财与配偶、官鬼=职位与压力。', src:'依《增删卜易》六亲'},
{re:/为用神/, say:'「用神」是按你所问之事挑出来的那一个关键爻——看它的旺衰与生克，就能断吉凶。', src:'依《增删卜易》用神'},
{re:/动，化/, say:'这是动爻的变化：本爻化作变爻，代表事情由现状转向结果。「化进神」是力量增强、「化退神」是力量减退、「化回头生」有转机、「化回头克」多阻碍。', src:'依《增删卜易》动变生克'},
{k:'动爻变化', say:'这一栏看动爻的变化去向：化进神力量增强、化退神减退、化回头生有转机、化回头克多阻碍。', src:'依《增删卜易》动变生克'},
{k:'月建', say:'「月建」是占卦当月的地支（按节气定），是衡量卦中各爻旺衰的第一标尺：爻临月建最旺，月建生之次旺，被月克则衰。建议：用神得月建生扶则事易成，被月建克伤或逢月破则宜缓办，待生扶之月再举。', src:'依《增删卜易》月建'},
{k:'用神旺衰', say:'这一栏把用神（所问之事的关键爻）对着月建、日辰逐项体检：临月建为旺、得生扶为相，被克则衰，并标出月破、旬空、日冲等失陷信号。建议：用神有力所谋可成，可放心推进；用神失陷（月破、旬空）或无力时，宜待「出空出破」或生扶之月日再行动，不可强求。', src:'依《增删卜易》用神旺衰'},
{k:'世爻旺衰', say:'世爻代表占卦人自己，这一栏看你在此事中的自身状态：世爻旺相说明自身有力、可担事，休囚则心有余而力不足。建议：世爻旺相可主动进取；世爻衰弱宜先养精蓄锐、借他人之力，或择旺相之日月再谋。', src:'依《增删卜易》世爻'},
/* ---------- 梅花易数（按栏目名解释术语） ---------- */
{k:'本卦', say:'「本卦」是你所问之事当下的状态。', src:'依《梅花易数》本卦'},
{k:'体用', say:'「体」代表你自己（不动的一方），「用」代表所问之事（动的一方）；两者五行关系定吉凶：用生体、体克用、体用比和为吉，体生用、用克体为凶。', src:'依《梅花易数》体用'},
{k:'五行意象', say:'把体用两卦的五行关系，还原成具体场景的意象。', src:'依《梅花易数》五行生克'},
{k:'互卦', say:'「互卦」由本卦中间四爻组成，看事情发展过程中的内情与原因。', src:'依《梅花易数》互卦'},
{k:'综卦', say:'「综卦」把整卦上下颠倒来看，代表对方的立场与事情的另一方面。', src:'依《梅花易数》综卦'},
{k:'错卦', say:'「错卦」把阴阳全部反转，代表事情的对立面与隐藏的转机。', src:'依《梅花易数》错卦'},
{k:'体卦', say:'「体卦」代表求测人自己，宜旺、宜受生。', src:'依《梅花易数》体用'},
{k:'用卦', say:'「用卦」代表所问之事，视其与体卦的五行生克定吉凶。', src:'依《梅花易数》体用'},
{k:'应期', say:'「应期」是推断事情大致何时应验。', src:'依《梅花易数》应期'},
{k:'紫微格局', say:'这一栏识别命盘的经典「格局」（君臣庆会、紫府同宫、府相朝垣、阳梁昌禄、火贪/铃贪、武贪、杀破狼、机月同梁、廉贞天相）：格局是古人把特定星曜组合归纳成的一类人命基调，成格者特征集中、方向明确；标注「大吉／吉／平／慎」是成格强弱，并提示破格条件（三方四正煞星多、空劫同会、化忌都会打折）。未见大格不等于命差，多数命盘是以命宫主星与三方四正细论。建议：成格者按格局所示方向择业择路最能借力，破格者在对应领域多留后手；格局只作基调参考，不决定具体事件。', src:'依《紫微斗数全书》《骨髓赋》诸格局'},
/* ---------- 通用字段（多模块共用） ---------- */
{k:'喜用', say:'「喜用神」是你八字里最有帮助、最需要的五行；顺着它去安排方位、颜色、行业，就叫「取用」。', src:'依《子平真诠》取用神'},
{k:'性格', say:'这一栏依你的日主天干与格局，归纳出性格倾向。', src:'依《渊海子平》性情'},
{k:'十神', say:'「十神」是把你八字里每个天干按与你日主的关系分类：官杀=约束与责任、财=钱财伴侣、印=学识靠山、食伤=才华表达、比劫=自我同伴。', src:'依《渊海子平》十神'},
{k:'神煞', say:'「神煞」是命理中的吉凶标记星，如贵人主助力、驿马主走动、华盖主孤高之类。', src:'依《三命通会》神煞'},
{k:'格局', say:'「格局」是依你出生月份的地支，判定你命局的整体类型与走向。', src:'依《子平真诠》格局'},
{k:'事业', say:'这一栏看事业方向与适合的行当。', src:'依《渊海子平》事业'},
{k:'财运', say:'这一栏看财路与理财风格。', src:'依《渊海子平》财星'},
{k:'婚姻', say:'这一栏看感情缘分与配偶相处之道。', src:'依《渊海子平》配偶星'},
{k:'问题', say:'这里回显你填写的所问之事，仅作记录，不影响占断结果。', src:'输入回显'},
{k:'对方特征', say:'应爻代表对方或你要问的那个人：应爻的五行断形貌、应爻所属六亲断性情、应爻旺衰（参月建日辰）断对方当下的状态与条件。问「对我有利的人长什么样」就看这一栏，再配合卦的吉凶看其人与你是相生还是相克。', src:'依《增删卜易》应爻'},
{k:'健康', say:'这一栏是传统五行对身体的提示，仅供养生参考，不作医疗诊断。', src:'依五行脏腑对应'},
{k:'人缘', say:'这一栏看人际助力与竞争关系。', src:'依《渊海子平》比劫印星'},
{k:'大运', say:'「大运」是每十年一换的运势阶段；「起运」指从几岁开始进入第一步大运。', src:'依《渊海子平》大运'},
{k:'化解建议', say:'这一栏依喜用神给出方位、颜色、饰品与行业的调理建议。', src:'依喜用神取调候'},
{k:'日主', say:'「日主」就是你出生的那一天的天干，代表你自己，是整张八字盘的立足点。', src:'依《渊海子平》日主'},
/* ---------- 奇门遁甲 ---------- */
{re:/^(阳遁|阴遁)\d+局/, say:'「阳遁/阴遁＋几局」是这一时辰的奇门排盘格局，由节气与上中下三元决定。', src:'依《烟波钓叟歌》布局'},
{re:/旬首.*值符.*值使/, say:'这一课的基本信息：时干时支、旬首（当值的六仪）、值符星与值使门——值符、值使是这一盘的主宰。', src:'依《奇门遁甲》值符值使'},
{k:'天盘九星', say:'九颗星（天蓬、天任、天冲、天辅、天英、天芮、天柱、天心、天禽）分落九宫，吉星主顺利、凶星（如天芮）主病患麻烦。', src:'依《奇门遁甲》九星'},
{k:'天盘八门', say:'八门分落九宫：开、休、生为三吉门；景门主文书、杜门主隐匿、惊门主口舌、伤门主争斗、死门主衰败。', src:'依《奇门遁甲》八门'},
{k:'八神', say:'八神（值符、螣蛇、太阴、六合、白虎、玄武、九地、九天）给各宫加一层吉凶色彩。', src:'依《奇门遁甲》八神'},
{re:/用神「/, say:'这段依你所问之事取「用神」（如求财看生门、问事业看开门），再看它落宫与门的五行关系来断吉凶。', src:'依《奇门遁甲》用神断法'},
{k:'六仪击刑', say:'「六仪击刑」是天盘六仪落到受刑之宫（如戊落震三宫），主自相矛盾、事多刑伤阻碍。标「无」则本课无此忌；若列出，则相关宫位之事易生纠葛。建议：击刑之宫所对应的人事宜避开，勿在此方位行动或强求。', src:'依《奇门遁甲》六仪击刑'},
{k:'奇仪入墓', say:'「入墓」是天盘奇仪落到其墓库之宫（如乙奇落乾六宫，戌为乙墓），力量被收进库里发挥不出来，主事受困、人受制。标「无」则本课无此忌；若列出，则该宫之事如物入库、一时难成。建议：入墓之宫宜守不宜攻，待冲墓开库之时（辰戌丑未月日）再图。', src:'依《奇门遁甲》奇仪入墓'},
{k:'门迫', say:'「门迫」是八门五行克制所落宫位的五行（如开门属金落震三宫，金克木），门的力量被宫消耗，吉门减吉、凶门更凶。标「无」则门与宫相安；若列出，则该门之事费力打折。建议：门迫之宫不宜作主攻方向，可改取门宫相生之宫行事。', src:'依《奇门遁甲》门迫'},
/* ---------- 大六壬 ---------- */
{k:'月将', say:'「月将」是把太阳所在宫位加在时辰上，这是六壬起盘的第一步。', src:'依《大六壬》月将加时'},
{k:'日辰', say:'「日辰」即占测当天的干支：在六爻中它是衡量各爻旺衰的第二标尺（日生爻则旺、日克爻则衰，静爻逢日冲为暗动、动爻逢冲恐冲散）；在六壬中日干代表你自己、日支代表对方或事情本身。建议：用神得日辰生扶则事易成，被日辰克制则宜缓办。', src:'依《大六壬》《增删卜易》日辰'},
{k:'四课', say:'「四课」由日干日支与天地盘叠出，共四课，用来看事情的来龙去脉与内外关系。', src:'依《大六壬》四课'},
{k:'三传', say:'「三传」（初传、中传、末传）代表事情的开端、过程与结果，是断课的核心；括号里是各传所乘的天将。', src:'依《大六壬》三传'},
{k:'天将', say:'十二天将（贵人、螣蛇、朱雀、六合、勾陈、青龙、天空、白虎、太常、玄武、太阴、天后）顺或逆布在盘上，给各宫加吉凶色彩。', src:'依《大六壬》十二天将'},
{k:'用神', say:'「类神」是按你所问之事选定的参照（如求财看青龙与财爻、问婚看六合与天后）。', src:'依《大六壬》类神'},
{k:'吉凶', say:'这段把三传与日干的生克、初传所乘天将的吉凶合起来断，并给出行动建议。', src:'依《大六壬》断课'},
/* ---------- 小六壬 ---------- */
{k:'属性', say:'「小六壬」用六个掌诀（大安、留连、速喜、赤口、小吉、空亡）定位；这栏是它的五行、颜色与方位。', src:'依《小六壬》掌诀'},
{k:'断语', say:'这是本条术数针对你所问之事给出的具体判断。', src:'依各法断法'},
{k:'历程', say:'这是按「月上起日、日上起时」逐层顺数的过程，最后落到本掌诀。', src:'依《小六壬》起课法'},
/* ---------- 测字 ---------- */
{k:'字义', say:'这是这个字本身的字义与吉凶取象。', src:'依《测字》字义'},
{k:'所问', say:'这是结合你所问之事所作的具体解读。', src:'依《测字》断法'},
{re:/暂未录入详解库/, say:'这个字暂时不在详解字库里，换个常用吉字（如福、财、喜、安）即可出完整解读。', src:'依测字字库'},
{re:/五格全吉组合较少/, say:'这个姓氏的笔画较难凑出五格全吉的名字，可换单字或双字名型、更换候选字再试。', src:'依《五格剖象法》组合'},
/* ---------- 择日黄历 ---------- */
{k:'干支', say:'这一天对应的干支与生肖。', src:'依《黄历》干支'},
{k:'建除', say:'「建除十二神」（建、除、满、平、定、执、破、危、成、收、开、闭）是黄历每日的值日神，直接决定此日宜忌。', src:'依《黄历》建除十二神'},
{k:'三煞', say:'「三煞」是流年三合局所冲之方（如申子辰年煞在南），该方位当年忌动土、修造。建议：本年勿在三煞方破土施工，其余用事不忌。', src:'依《协纪辨方书》三煞'},
{k:'日冲', say:'「日冲」是当日的日支所冲的生肖与煞方（如子日冲马、煞南）。这一天该生肖的人诸事宜缓，该方位不宜动土、远行。建议：所冲生肖者谨言慎行、不签重大契约即可，不必整日避讳。', src:'依《协纪辨方书》日冲'},
{k:'吉神方位', say:'这一栏是当日喜神、财神、福神与阳贵神、阴贵神所在的方位（按日干查表）。办事时朝喜神方、求财朝财神方，是择日里最常用的「取向」。注意：阳贵神、阴贵神与八字里的「天乙贵人」是两套不同的神煞，不要混为一谈。', src:'依《协纪辨方书》吉神方位'},
{k:'宜', say:'这一天适合做的事项。建议：需要办事可对照本栏挑日子。', src:'依《黄历》宜忌'},
{k:'忌', say:'这一天不适合做的事项，犯之易生波折。建议：本栏事项今日莫做，另择吉日。', src:'依《黄历》宜忌'},
{k:'择吉', say:'综合本日建除给出的择吉结论。', src:'依《黄历》择吉'},
{re:/^所选·/, say:'这一栏结合本日建除吉凶，针对你所选的具体事项给出宜、忌或平的结论——宜则可办、忌则另择吉日、平则可行但宜择吉时吉方。', src:'依《黄历》择吉'},
/* ---------- 姓名学五格剖象 ---------- */
{k:'康熙笔画', say:'五格剖象法用姓名的康熙字典笔画来算：「天格」=祖运、「人格」=主运（最重要）、「地格」=前运、「总格」=后运、「外格」=人际。', src:'依《五格剖象法》'},
{k:'天格', say:'「天格」代表祖运与父母，看家世根基。', src:'依《五格剖象法》天格'},
{k:'人格', say:'「人格」是五格中最重要的一格，代表你一生的主运与自身。', src:'依《五格剖象法》人格'},
{k:'地格', say:'「地格」代表前半生与基础（含子女、配偶）。', src:'依《五格剖象法》地格'},
{k:'总格', say:'「总格」代表后半生与一生总运。', src:'依《五格剖象法》总格'},
{k:'外格', say:'「外格」代表人际与外缘。', src:'依《五格剖象法》外格'},
{k:'三才', say:'「三才」指天格、人格、地格的五行搭配，三者相生为吉、相克为凶。', src:'依《五格剖象法》三才'},
{k:'综合', say:'这是综合五格吉凶与三才配置给出的总评。', src:'依《五格剖象法》总评'},
/* ---------- 一掌经 ---------- */
{re:/天贵|天厄|天权|天破|天文|天福|天驿|天孤|天刃|天艺|天寿|天奸/, say:'「一掌经」把人生定在十二宫（天贵、天厄、天权、天破、天文、天福、天驿、天孤、天刃、天艺、天寿、天奸），落到哪一宫，便以该宫的含义来论。', src:'依《达摩一掌经》十二宫'},
/* ---------- 堪舆八宅 ---------- */
{k:'命卦', say:'「命卦」是依性别与出生年推得的八卦命卦（如坎命、艮命），是八宅风水的判断基准。', src:'依《八宅明镜》命卦'},
{k:'吉方', say:'「吉方」是四吉方：生气（最旺财）、天医（健康）、延年（人际和合）、伏位（安稳本位）。建议：卧室、书房、办公桌宜朝向或位于四吉方。', src:'依《八宅明镜》四吉方'},
{k:'凶方', say:'「凶方」是四凶方：绝命（最凶）、五鬼（是非火险）、六煞（感情损耗）、祸害（口舌小病）。建议：凶方宜静不宜动，避免久坐久卧于此方位。', src:'依《八宅明镜》四凶方'},
{k:'吉方宜用', say:'吉方宜布置卧室、书房、灶位或办公朝向等常用空间。', src:'依《八宅明镜》布局'},
{k:'凶方化解', say:'凶方宜作储物、卫浴等次要空间，或用对应五行之物化解。', src:'依《八宅明镜》化解'},
/* ---------- 合婚（分项栏目名为动态文本，故用 ^… 锚定的栏目名正则） ---------- */
{re:/^年柱纳音同为/, say:'两人年柱的纳音五行相同，说明家世根基接近，是稳当的基础（此项满分2分）。', src:'依《三命通会》纳音合婚'},
{re:/^男方年纳音.*生女方/, say:'男方的年柱纳音生助女方，象征男方对女方有扶持之力，得2分。', src:'依《三命通会》纳音相生'},
{re:/^男方年纳音.*克女方/, say:'男方的年柱纳音克女方，象征根基略有相损，此项不得分。', src:'依《三命通会》纳音相克'},
{re:/^年柱纳音中性/, say:'两人的年柱纳音之间既不相生也不相克，属中性，得1分。', src:'依《三命通会》纳音合婚'},
{re:/^日柱天干五合/, say:'两人的日干正好构成天干五合（甲己、乙庚、丙辛、丁壬、戊癸），是感情融洽的吉配，得3分（此项分值最高）。', src:'依《三命通会》天干五合'},
{re:/^日干无五合/, say:'两人的日干之间没有五合关系，缘分为中平，得1分。', src:'依《三命通会》天干合婚'},
{re:/^日支六合/, say:'两人的日支正好构成六合（如子丑、寅亥），代表情意相投、相处融洽，得2分。', src:'依《三命通会》地支六合'},
{re:/^日支相冲/, say:'两人的日支相冲（如子午、卯酉），性格与想法容易对撞，此项不得分，宜多沟通包容。', src:'依《三命通会》地支相冲'},
{re:/^日支无特殊关系/, say:'两人的日支之间既不合也不冲，关系平和，得1分。', src:'依《三命通会》地支关系'},
{re:/^男方喜用.*恰为女方旺神/, say:'男方的喜用五行正好是女方八字里最旺的那一行，即「女能补男」，加2分。', src:'依喜用互补'},
{re:/^女方喜用.*恰为男方旺神/, say:'女方的喜用五行正好是男方八字里最旺的那一行，即「男能补女」，加2分。', src:'依喜用互补'},
{re:/^五行互补性一般/, say:'两人的喜用与旺神没有形成互补，这个占比最大的分项（满分4分）得分偏低。', src:'依喜用互补'},
{re:/^男有财星/, say:'男命有财星（妻星）、女命有官星（夫星），两人的「夫妻星」都清明显现，主姻缘名分较正，得2分。', src:'依《渊海子平》夫妻星'},
{re:/^一方夫妻星明现/, say:'只有一方的夫妻星明显，缘分尚可，得1分。', src:'依《渊海子平》夫妻星'},
{re:/^双方夫妻星皆不显/, say:'两人的命盘都没有明显的夫妻星，姻缘需靠后天用心经营。', src:'依《渊海子平》夫妻星'},
{k:'结论', say:'这是把上面各维度（纳音、天干五合、地支关系、五行互补、生肖、紫微互参共六维，各占不同分值）累加后的合婚总分与等级（满分15分）。分数越高，说明两人命局的契合度越好，但分数只是参考，感情仍需双方用心经营。', src:'依《三命通会》合婚评分'},
{k:'建议', say:'这是依合婚结果给出的相处与调理建议：高分者宜珍惜、相互扶持；中分者宜多沟通、扬长避短；低分者不必轻言放弃，但需正视差异、以感情基础为重，可借风水、方位调和。', src:'依《三命通会》合婚调理'},
/* ---------- 起名建议（年柱简法） ---------- */
{k:'出生年', say:'这一栏标出出生年的干支与五行，作为起名补益的推演基准（年柱简法）。', src:'依年柱取用'},
{k:'参考喜用', say:'按年干五行推补益方向：一般补「生我之印」与「同类比和」；若整体身旺，则宜改取克泄之字，最终以完整八字喜用为准。', src:'依年柱简法取用'},
{k:'字库', say:'候选字取自与你喜用五行相同的常用吉祥字，并附康熙笔画供五格计算。', src:'依五格字库'},
{re:/^「.+」$/, say:'这是推荐的名字，后面依次列出人格、地格、外格、总格的数理与吉凶等级。', src:'依《五格剖象法》'},
{k:'优先级', say:'五格取舍的轻重：总格与人格为重，地格、外格次之；三才（天人地五行）宜相生不宜相克。', src:'依《五格剖象法》'},
{k:'数理五行', say:'数理五行按格数尾数定：1、2属木，3、4属火，5、6属土，7、8属金，9、0属水。', src:'依五格数理五行'},
{k:'提醒', say:'这是使用说明：本建议仅按年柱简法生成，正式起名还应结合完整八字、家族辈分与字义音律。', src:'依起名简法说明'},
/* ---------- 多法互参 ---------- */
{k:'整体一致性', say:'「一致性」是看各派结论的分歧程度：越一致，说明吉凶指向越明确；分歧越大，就越要两层参看、谨慎行事。', src:'依多法互参'},
{re:/^【吉】命层/, say:'命层（先天禀赋，看八字与紫微）与卜层（当下之机，看五术占断）都指向吉，此时内外俱顺，可放手去做。', src:'依多法互参·命卜两层'},
{re:/^【凶】命层/, say:'命层与卜层都指向凶，此时内外受阻，宜退守蓄力、暂避锋芒，不要硬来。', src:'依多法互参·命卜两层'},
{re:/^【先凶后吉】/, say:'命里有此禀赋，但眼下时机未到——先等一等，时机转好再出手。', src:'依多法互参·命卜两层'},
{re:/^【先吉后慎】/, say:'眼下确实有机可乘，但先天底气偏弱——可趁此时机行事，但要见好就收，防后劲不足。', src:'依多法互参·命卜两层'},
{re:/^命层中平，/, say:'命层没有明显大起大落，成败关键在当下操作，宜依卜层（占断）的判断行事。', src:'依多法互参·命卜两层'},
{re:/^卜层中平，此事当下无明显吉凶/, say:'此事当下没有明显吉凶信号，成败在人；宜顺着命层给出的方向去做。', src:'依多法互参·命卜两层'},
{k:'吉象之派', say:'列出结论偏吉的那几派，作为「为何断吉」的证据。', src:'依多法互参·证据链'},
{k:'凶象之派', say:'列出结论偏凶的那几派，作为「为何断凶」的证据。', src:'依多法互参·证据链'},
{k:'中平之派', say:'列出结论中平、不计吉凶的那几派。', src:'依多法互参·证据链'},
{k:'八字命理', say:'这一派依你的出生八字，看你在这件事上的先天禀赋与终身趋向。', src:'依《子平真诠》'},
{k:'紫微斗数', say:'这一派依你的紫微命盘，看相关宫位的星曜吉凶。', src:'依《紫微斗数全书》'},
{k:'梅花易数', say:'这一派以问事的时间起卦，用体卦与用卦的生克看此事的当下之机。', src:'依《梅花易数》'},
{k:'大六壬', say:'这一派以月将加时起课，看三传与十二天将断此事吉凶。', src:'依《大六壬》'},
{k:'奇门遁甲', say:'这一派以时家奇门布局，看用神落宫与门、星的五行生克。', src:'依《奇门遁甲》'},
{k:'六爻', say:'这一派以纳甲六爻起卦，看世应、用神与动变爻的生克。', src:'依《增删卜易》'},
{k:'小六壬', say:'这一派以六掌诀速断，看落到的宫位直接断吉凶。', src:'依《小六壬》'},
/* ---------- 一掌经（补充） ---------- */
{re:/（累加定宫）/, say:'这一宫是把年、月、日、时四个地支的序号逐一累加，再落到十二宫中得出的（即一掌经的「顺数定宫法」）。', src:'依《达摩一掌经》定宫法'},
{re:/六亲缘薄|早年家庭多磨|得祖荫，父母有力|家庭和乐，妻贤子孝|六亲平淡/, say:'这一栏论「六亲」——即父母、兄弟、配偶、子女等至亲，看你与这些亲人的缘分厚薄。', src:'依《达摩一掌经》六亲'},
/* ---------- 七政四余 ---------- */
{k:'命宫', say:'「命宫」是命盘的核心宫位，代表你自己与一生的基本格局；各门术数都以它作为定盘的立足点。', src:'依命宫本义'},
{k:'太阳', say:'太阳主官贵、父亲与事业，是七政中的「君」星；它落在哪个星宿，就影响这方面的事情。建议：事业功名与长辈缘是你的助力，宜积极争取。', src:'依《七政四余》太阳'},
{k:'太阴', say:'太阴（月亮）主妻财、母亲与田宅，是七政中的「后」星。建议：田宅、妻财有荫，置产与家事多顺。', src:'依《七政四余》太阴'},
{k:'五星', say:'「七政」中的五星各司其职：木星主仁厚福寿（吉）、火星主急躁刑克（凶）、土星主迟滞孤寡（凶）、金星主婚姻财帛（吉）、水星主智慧文采（吉）。', src:'依《七政四余》五星'},
{k:'木星', say:'木星为七政吉星，主仁厚、富贵、福寿；此行是它入哪一宿、几度与该宿吉凶。建议：逢木星入吉宿之年利进修、拓展与人脉。', src:'依《七政四余》木星'},
{k:'火星', say:'火星为七政凶星，主刑克、急躁、血光之扰；此行是它入宿度数与吉凶。建议：急躁之事宜缓办，出行运动多留心，防意外之伤。', src:'依《七政四余》火星'},
{k:'土星', say:'土星为七政凶星，主迟滞、疾病、孤寡之象；此行是它入宿度数与吉凶。建议：迟滞之年宜耐心蓄力、谋定后动，不宜急进。', src:'依《七政四余》土星'},
{k:'金星', say:'金星为七政吉星，主礼仪、婚姻、财帛；此行是它入宿度数与吉凶。建议：婚姻财帛之事多顺，宜把握良机。', src:'依《七政四余》金星'},
{k:'水星', say:'水星为七政吉星，主智慧、文采、变迁；此行是它入宿度数与吉凶。建议：文思与口才是你的长项，宜用于学习、谈判与写作。', src:'依《七政四余》水星'},
{k:'罗睺', say:'罗睺为四余虚星，主是非口舌；此行是它入宿的度数。建议：罗睺所临之年谨言慎行，防口舌是非。', src:'依《七政四余》罗睺'},
{k:'计都', say:'计都为四余虚星，主暗昧不明；此行是它入宿的度数。建议：计都所临之年文书契约细核，防暗昧牵扯。', src:'依《七政四余》计都'},
{k:'紫炁', say:'紫炁为四余虚星，主清贵孤高、近善近道。建议：宜修身养性、亲近文化与善缘，清贵自显。', src:'依《七政四余》紫炁'},
{k:'月孛', say:'月孛为四余虚星，主情欲暗耗。建议：节制欲望与开销，防暗中耗损。', src:'依《七政四余》月孛'},
{k:'四余', say:'「四余」是罗睺、计都、紫炁、月孛四颗虚星：罗睺主是非、计都主暗昧、紫炁主清贵、月孛主情欲；其作用要看与七政诸星的生克而定。', src:'依《七政四余》四余'}
];
function baihuaOf(k,v){
  if(v===undefined||v===null) return null;
  var t=String(v).replace(/<[^>]*>/g,''); // 去掉 <b> 等标签后再匹配
  var kk=String(k==null?'':k);
  for(var i=0;i<BAIHUA.length;i++){ if(BAIHUA[i].re&&BAIHUA[i].re.test(t)) return BAIHUA[i]; }   // 先按断语文本匹配（更具体）
  for(var m=0;m<BAIHUA.length;m++){ if(BAIHUA[m].re&&BAIHUA[m].re.test(kk)) return BAIHUA[m]; }   // 再按栏目名匹配（用于动态栏目名，如合婚分项）
  for(var j=0;j<BAIHUA.length;j++){ if(BAIHUA[j].k&&BAIHUA[j].k===k) return BAIHUA[j]; }          // 最后按静态栏目名兜底（解释术语本身）
  return null;
}
function listRow(k,v,src){
  var h='<div class="list-row"><span class="k">'+k+'</span><span class="v">'+v+(src?'<span class="src">依据：'+src+'</span>':'')+'</span></div>';
  var b=baihuaOf(k,v);
  if(b) h+='<div class="list-row bh"><span class="k">白话</span><span class="v">'+b.say+'<span class="src">依据：'+b.src+'</span></span></div>';
  return h;
}
function listBlock(rows){ var h='<div class="list">'; rows.forEach(function(r){ h+=listRow(r.k,r.v,r.src); }); h+='</div>'; return h; }
function tagCls(jx){
  if(/凶|bad/.test(jx)) return 'bad';
  if(/吉|成|good/.test(jx)) return 'good';
  return 'mid';
}
var FOOT='<div class="btn-row xjs38"><button class="btn ghost" data-act="exportResult">导出命盘</button><button class="btn ghost" data-act="copyResult">复制结果</button><button class="btn ghost" data-act="saveToNexus">存入 NEXUS</button><button class="btn ghost" data-act="printResult">打印命盘</button></div><p class="foot-note xjs39">术数为传统文化，结果仅供参考，请理性看待。</p>';
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
/* 术语速查词典 */
var DICT_DATA=[
{cat:'天干地支',items:[['十天干','甲(木)乙(木)丙(火)丁(火)戊(土)己(土)庚(金)辛(金)壬(水)癸(水)；阳干：甲丙戊庚壬，阴干：乙丁己辛癸。'],['十二地支','子(水)丑(土)寅(木)卯(木)辰(土)巳(火)午(火)未(土)申(金)酉(金)戌(土)亥(水)；藏干见「地支藏干」。'],['六十甲子','天干×地支最小公倍组合：甲子乙丑丙寅……共60组一循环，纪年/月/日/时皆用。'],['纳音','六十甲子每两组配一五行纳音（如甲子乙丑海中金），用于合婚/五行局/称骨等。'],['六冲','地支相隔六位相冲：子午、丑未、寅申、卯酉、辰戌、巳亥，主动荡变动。'],['六合','地支相合：子丑、寅亥、卯戌、辰酉、巳申、午未，主和合亲睦。'],['三合','地支三合局：申子辰合水、寅午戌合火、亥卯未合木、巳酉丑合金，成局则力大。'],['六害','地支相害：子未、丑午、寅巳、卯辰、申亥、酉戌，主暗损不睦。'],['相刑','地支相刑：寅巳申三刑、丑戌未三刑、子卯刑、辰午酉亥自刑，主是非口舌。'],['十二生肖','子鼠丑牛寅虎卯兔辰龙巳蛇午马未羊申猴酉鸡戌狗亥猪，属相依年支。']]},
{cat:'五行',items:[['五行生克','相生：木→火→土→金→水→木；相克：木克土、土克水、水克火、火克金、金克木。'],['五行旺相休囚死','当令者旺、令生者相、生令者休、克令者囚、令克者死（以月令论）。'],['天干合化','甲己合土、乙庚合金、丙辛合水、丁壬合木、戊癸合火，合化需成化条件。'],['地支藏干','子藏癸、丑藏己癸辛、寅藏甲丙戊、卯藏乙、辰藏戊乙癸、巳藏丙庚戊、午藏丁己、未藏己丁乙、申藏庚壬戊、酉藏辛、戌藏戊辛丁、亥藏壬甲。']]},
{cat:'八字',items:[['四柱','年柱、月柱、日柱、时柱，各一干一支，合称八字。'],['十神','以日干为「我」：同我=比肩劫财、我生=食神伤官、我克=偏财正财、克我=七杀正官、生我=偏印正印。'],['日主','出生日的天干，即命主自身，又称日元/身。'],['身强身弱','得令得地得势三要素量化日主力量：强则喜克泄耗（食伤财官杀），弱则喜生扶（印比）。'],['从格','日主极弱无根弃命从旺神（从财/从杀/从儿），或旺极成专旺格，取顺势用神。'],['喜用神','对命局最有利的五行/十神（扶抑、调候、通关等取法），是断吉凶与起名的核心。'],['大运','每十年一步大运，干支按阳男阴女顺排/阴男阳女逆排，从月柱起排。'],['起运','出生到交第一步大运的年数：顺行数至下一个节、逆行数至上一个节，三日折一岁。'],['流年','逐年太岁干支，岁运并临/冲合刑害日柱需特别留意。'],['真太阳时','平太阳时(北京时间)+经度修正+均时差；命理排盘应按出生地真太阳时定时辰。'],['节气换月','八字月柱以「节」换（立春/惊蛰/清明…），非农历初一；年柱以立春换。'],['旬空/空亡','甲子旬戌亥空…依日柱定旬，旬中无此二支为落空，主虚而不实。'],['晚子时','23-1点出生日柱口径：主流归次日（本应用默认），早子派归当日，可开关切换。'],['魁罡','庚辰庚戌壬辰戊戌四日，性格刚毅果决，女命尤须留意。'],['天赦','春戊寅夏甲午秋戊申冬甲子（日柱），逢之主逢凶化吉。'],['文昌贵人','甲巳乙午丙戊申…主聪明好学、利考试文职。'],['羊刃','甲卯乙寅丙午丁巳…阳刃主刚猛决断，过旺主刑伤。'],['驿马','申子辰马在寅…主奔波远行、动中求财。'],['桃花(咸池)','申子辰见酉…主人缘魅力，墙内墙外分法不同。'],['华盖','申子辰见辰…主艺术宗教缘、孤高喜静。']]},
{cat:'神煞',items:[['天乙贵人','甲戊庚牛羊、乙己鼠猴乡…逢之主人缘贵助、逢凶化吉，分昼贵夜贵。'],['禄神','甲禄寅乙禄卯…主俸禄衣食之享，比肩坐禄为建禄格。'],['将星','申子辰见子…主权柄威仪，逢将星易得领导之位。'],['金舆','甲龙乙蛇…主富贵荣华、车马之福。'],['天德/月德','天德：正丁二申三壬…；月德：寅午戌月丙…主化灾解厄。'],['红鸾天喜','年支推：红鸾主婚喜，天喜为对冲，逢之主婚嫁添丁之喜。'],['劫煞亡神','三合局旺所冲之辰为劫煞、其合为亡神，主破财是非（见者多虑）。'],['孤辰寡宿','亥子丑孤寅寡戌…主孤独之性，多在命/身宫论。']]},
{cat:'紫微',items:[['十四主星','紫微/天府系十四颗主星（紫微天机太阳武曲天同廉贞+天府太阴贪狼巨门天相天梁七杀破军），落十二宫断人事物。'],['十二宫','命宫兄弟夫妻子女财帛疾厄迁移交友官禄田宅福德父母，各主一类人事。'],['身宫','与命宫并看后天努力方向，寄于十二宫之一（或命宫）。'],['五行局','依命宫干支纳音定：水二局木三局金四局土五局火六局，决定紫微起例与起运岁。'],['四化','化禄化权化科化忌依生年天干入某星，主吉凶成就与破耗。'],['辅星','左辅右弼文昌文曲天魁天钺禄存擎羊陀罗火星铃星地空地劫…各司其职。'],['庙旺平陷','星曜亮度：庙旺主力大吉显，平陷主力小或凶显。'],['大限','每十年一大限（类似八字大运），依五行局与性别顺逆行十二宫。']]},
{cat:'奇门六壬',items:[['奇门遁甲','以九宫八卦+三奇六仪+八门九星八神排局，断时空吉凶，分转盘/飞盘。'],['三奇六仪','乙丙丁三奇、戊己庚辛壬癸六仪，阳遁顺布阴遁逆布。'],['八门','休生伤杜景死惊开，各主一类人事（开门宜求职、休门宜休闲…）。'],['九星','天蓬天任天冲天辅天英天芮天柱天心天禽，落宫断事。'],['值符值使','当班旬首所遁之星为值符、其门为值使，是断局的纲领。'],['大六壬','三传四课推演，月将加时起课，九宗门取三传（贼克比用涉害遥克昴星别责八专）。'],['月将','太阳过宫换将（雨水亥将、春分戌将…），月将加时定天地盘。'],['四课','干上干下支上支下四课，是六壬占断的根本。'],['三传','初传中传末传，由九宗门规则取定，代表事之始中终。']]},
{cat:'六爻梅花',items:[['六爻','以三枚铜钱/三数成卦，装六亲六神看世应动变，断一事之吉凶。'],['世应','世爻代表问卦人自身，应爻代表对方/所问之事，是断卦纲目。'],['六亲','父母兄弟子孙妻财官鬼，以卦宫五行与各爻五行生克定。'],['六神','青龙朱雀勾陈腾蛇白虎玄武，依起卦日干布六爻，主事象分类。'],['卦身','阳世从子起、阴世从午起数至世爻位，是卦之"灵魂"，断事之本体。'],['月建日辰','起卦之月支日支（可指定日期），衡量爻之旺衰（月建为提纲、日辰为六爻之主宰）。'],['动爻变爻','动爻主事情之变化，变出之爻主变化之结果。'],['梅花易数','以年月日时/数字起卦，体用互变综错卦断吉凶，重"卦名卦德+体用生克"。'],['体用','梅花以无动爻之卦为体（自己）、有动爻之卦为用（所问之事），生克定吉凶。'],['应期','断吉凶发生的时间，常参卦数、月日、动爻变爻数定。']]},
{cat:'通用',items:[['真太阳时','平太阳时+经度(每度4分钟)+均时差(±16分)，是排盘定时的标准。'],['阴历/农历','朔望月制，闰月每2-3年一置；术数多用农历月日（如小六壬/称骨）。'],['黄道吉日','青龙明堂金匮天德玉堂司命六黄道为吉，天刑朱雀白虎天牢玄武勾陈为黑道。'],['建除十二神','建除满平定执破危成收开闭，宜忌各有专主。'],['紫白飞星','九星（一白至九紫）按年/月/日/时飞布九宫，断方位吉凶（如二黑五黄忌动土）。'],['三煞','申子辰年煞南…动土修造宜避三煞方。'],['岁破','太岁所冲之方（如子年午方），忌动土嫁娶。'],['称骨','袁天罡称骨歌：年月日时骨重相加断一生格局，纯娱乐参考。'],['多法互参','同题用多门术数各占一票，一致则指向明确、分歧则谨慎，是本应用的特色功能。']]}
];
function toggleDict(open){
  var mask=el('dict_mask');
  if(open&&!el('dict_list').innerHTML){
    var h='';
    DICT_DATA.forEach(function(g){
      h+='<div class="xjs40">'+g.cat+'</div>';
      g.items.forEach(function(it){
        h+='<div data-term="'+esc(it[0])+'" data-act="dictCopy" class="xjs41"><b>'+it[0]+'</b>　'+it[1]+'</div>';
      });
    });
    el('dict_list').innerHTML=h;
  }
  mask.classList[open?'add':'remove']('show');
}
/* 使用说明弹窗开关 */
/* 弹窗惰性挂载：说明/学堂正文默认在 <template data-tpl-body> 里，首次打开才克隆进 DOM */
function hydrateOverlay(maskId){
  var mask=el(maskId); if(!mask) return;
  var box=mask.querySelector('.help-box'); if(!box) return;
  var tpl=box.querySelector('template[data-tpl-body]'); if(!tpl) return;
  box.insertBefore(tpl.content.cloneNode(true),tpl);
  box.removeChild(tpl);
}
/* E19 · 弹窗焦点管理：进来先落到第一个可聚焦元素，Tab 在弹窗内循环，Esc 关闭并把焦点还给触发按钮。
   beforeunload/重复打开都安全；不依赖 assets/core.js（玄机是独立页，不加载它）。 */
var __ovReturn = null, __ovTrap = null;
function overlayFocusables(box){
  return Array.prototype.filter.call(
    box.querySelectorAll('button,[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])'),
    function(n){ return n.offsetWidth > 0 || n.offsetHeight > 0 || n === document.activeElement; }
  );
}
function overlayOpen(maskId, trigger){
  var mask = el(maskId); if(!mask) return;
  __ovReturn = trigger || document.activeElement;
  var box = mask.querySelector('.help-box') || mask;
  __ovTrap = function(e){
    if(e.key === 'Escape'){ e.preventDefault(); overlayClose(maskId); return; }
    if(e.key !== 'Tab') return;
    var f = overlayFocusables(box); if(!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', __ovTrap, true);
  var f = overlayFocusables(box);
  (f[0] || box).focus();
  if(!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
}
function overlayClose(maskId){
  var mask = el(maskId); if(!mask) return;
  mask.classList.remove('show');
  if(__ovTrap){ document.removeEventListener('keydown', __ovTrap, true); __ovTrap = null; }
  if(__ovReturn && __ovReturn.focus){ try{ __ovReturn.focus(); }catch(e){} }
  __ovReturn = null;
}
function toggleHelp(open){ if(open){ hydrateOverlay('help_mask'); el('help_mask').classList.add('show'); overlayOpen('help_mask'); } else { overlayClose('help_mask'); } }
/* 学堂（教学/辅助解读）弹窗：打开时自动定位到当前页签对应教程 */
function toggleTeach(open){ if(open){ hydrateOverlay('teach_mask'); el('teach_mask').classList.add('show'); overlayOpen('teach_mask'); } else { overlayClose('teach_mask'); } }
function teachOpen(){ toggleTeach(true); var r=(location.hash||'#bazi').replace('#',''); var t=el('teach_'+r); if(t){ t.open=true; setTimeout(function(){ t.scrollIntoView({block:'start'}); },50); } }
/* 所问之事自由输入回显（仅记录展示，不参与占断） */
function askEcho(id){ var e=el(id); var q=e?String(e.value||'').trim():''; return q?'<div class="section">'+sec('所问之事')+listRow('问题',esc(q))+'</div>':''; }

/* ================================================================
   八字渲染
   ================================================================ */
/* 校验失败时除了 2.6 秒就消失的浮层，还要在结果区留一条常驻、可被读屏播报的拒绝说明；
   否则用户（尤其读屏/低视力）只看到点了按钮但什么都没发生 */
function inlineReject(boxId, msg){
  var box=el(boxId); if(!box) return;
  box.innerHTML='<div class="section reject-box" role="alert"><div class="section-title">无法排盘</div>'
    +'<p class="reject-msg">'+esc(msg)+'</p>'
    +'<p class="reject-hint">请核对出生信息后重新起盘。</p></div>';
}
function doBazi(toRef){
  var y=+el('bz_year').value,m=+el('bz_month').value,d=+el('bz_day').value;
  var hRaw=el('bz_hour').value, h=+hRaw;
  var gender=el('bz_gender').value;
  if(!y||!m||!d||hRaw===''||isNaN(h)){ toast('请填写完整出生信息（含出生时刻，0 时亦须填写）'); inlineReject('bz_result','出生信息不完整：年、月、日、时都要填（0 时也要填 0）。'); return; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); inlineReject('bz_result',ve); return; }
  // 真太阳时校正：以真太阳时排四柱（时柱随校正后时辰变动）
  var lon=lonOf('bz_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  var tsH=ts.h;
  var dy=y,dm=m,dd=d;
  if(ts.dayOff){                                   // 真太阳时跨日（西经地子夜等）→ 日期随之偏移，避免时辰与日柱失配
    var _sd0=shiftDate(y,m,d,ts.dayOff); dy=_sd0.y; dm=_sd0.m; dd=_sd0.d;
  }
  var _lz0=lateZiDate(dy,dm,dd,tsH);               // 早子流派：真太阳时≥23点起算次日（与奇门/六壬同口径，读全站开关）
  dy=_lz0.y; dm=_lz0.m; dd=_lz0.d;
  var p=buildBazi(dy,dm,dd,tsH,gender);
  var rows=baziDuan(p);
  var html=head('命','四柱八字命盘');
  // 真太阳时校正
  var hzN=hourZhi(h), hzT=hourZhi(tsH);
  html+='<div class="section">'+sec('真太阳时校正')+'<div class="list">'
    +listRow('出生时刻','北京时间 '+('0'+h).slice(-2)+':00（'+ZHI[hzN]+'时）')
    +listRow('经度修正',(ts.lonAdj>=0?'+':'')+ts.lonAdj.toFixed(1)+' 分钟（东经'+ts.lon+'°，相对120°）')
    +listRow('均时差',(ts.eot>=0?'+':'')+ts.eot.toFixed(1)+' 分钟')
    +listRow('真太阳时',('0'+ts.hour).slice(-2)+':'+('0'+ts.min).slice(-2)+'（'+ZHI[hzT]+'时'+(hzT!==hzN?'，时辰已变，已按此时辰排盘':'，时辰不变')+'）')
    +(ts.dst?listRow('夏令时提示','出生日落在我国夏令时实行区间（'+chinaDSTSpan(y).sM+'月'+chinaDSTSpan(y).sD+'日—'+chinaDSTSpan(y).eM+'月'+chinaDSTSpan(y).eD+'日），当时钟表比标准时快 1 小时。本系统未自动减时；若你填的是当时墙上钟表时间，请把时刻减 1 小时后重新排盘 <button class="btn btn-ghost xjs42" data-act="dstBz">按夏令时减1小时重排</button>'):'')
    +'</div></div>';
  // 四柱
  html+='<div class="section">'+sec('四柱排盘')+'<div class="bazi-grid">';
  p.pillars.forEach(function(pl){
    var shi=pl.label==='日柱'?'日主':shishen(p.dayG,pl.g);
    html+='<div class="bazi-cell"><div class="pz">'+GAN[pl.g]+ZHI[pl.z]+'</div><div class="zz">'+pl.label+'</div><div class="shi">'+shi+'</div><div class="hid">藏：'+HIDDEN[pl.z].join(' ')+'</div></div>';
  });
  html+='</div><div class="src xjs39">依据：依《渊海子平》四柱排法（年柱立春换年、月柱节气换月、日柱干支纪日、时柱五鼠遁）</div></div>';
  // 藏干透干分析：地支藏干若透出四柱天干则显象有力，未透则藏而待时（依《渊海子平》透干论）
  var touR=[];
  p.pillars.forEach(function(pl){
    HIDDEN[pl.z].forEach(function(hg){
      for(var ti=0;ti<4;ti++){
        if(GAN[p.pillars[ti].g]===hg){
          touR.push(hg+'（'+shishen(p.dayG,GAN.indexOf(hg))+'）藏于'+pl.label+ZHI[pl.z]+'、透于'+p.pillars[ti].label);
          break;
        }
      }
    });
  });
  var tSet=[], tList=[];
  touR.forEach(function(x){ if(tSet.indexOf(x)<0){ tSet.push(x); tList.push(x); } });
  html+='<div class="section"><details class="fold"><summary>藏干透干（显象力）· 点击展开</summary><div class="list">'+listRow('透干',tList.length?tList.join('；')+'。透干者显于外、力当令而彰，藏而不透者待大运流年引出方显':'四柱天干无地支藏干透出，诸星多藏支待时，主内秀深藏，待大运流年引出方显')+'</div></details></div>';
  // 五行
  html+='<div class="section">'+sec('五行力量')+'<div class="row3"><div class="list">'+listRow('五行','木'+p.wxPower[0].toFixed(1)+' 火'+p.wxPower[1].toFixed(1)+' 土'+p.wxPower[2].toFixed(1)+' 金'+p.wxPower[3].toFixed(1)+' 水'+p.wxPower[4].toFixed(1))+'</div>'+wxRadar(p.wxPower)+'</div></div>';
  // 节气历注（精确交节时刻 + 月柱复核）
  var myz2=preciseMonthYear(dy,dm,dd,tsH);
  var bjt=jdToDate(termBJD(myz2.startY,myz2.startN));     // 月令起始节（北京时）
  var diffH=(myz2.bJD-myz2.startJD)*24;                   // 出生距月令起始节的时长(小时)
  var naiveMz=(function(){ var sl=solar2lunar(dy,dm,dd); return sl?ZHI.indexOf(sl.gzMonth[1]):null; })();
  var note;
  if(naiveMz!==null&&naiveMz!==p.monthZ){
    note=listRow('月支复核','本月为交节月：按"交节日粒度"会误判月支为 '+ZHI[naiveMz]+'，已按精确交节时刻（'+('0'+bjt.h).slice(-2)+':'+('0'+bjt.min).slice(-2)+'）修正为 '+ZHI[p.monthZ]);
  } else if(Math.abs(diffH)<=48){
    note=listRow('临节提示',jieNearNote(diffH));
  } else {
    note=listRow('出生与节距',jieNearNote(diffH)+ZHI[p.monthZ]);
  }
  html+='<div class="section">'+sec('节气历注（精确到时分）')+'<div class="list">'
    +listRow('月令起始节',TERM_NAME[myz2.startN-1]+' · '+bjt.y+'年'+bjt.m+'月'+bjt.d+'日 '+('0'+bjt.h).slice(-2)+':'+('0'+bjt.min).slice(-2)+' 交节（北京时）')
    +note+'</div></div>';
  // 大运
  html+='<div class="section">'+sec('大运（每十年）')+dayunTimeline(p.dayun,p.qiyun,y,p.dayG)+'</div>';
  html+='<div class="section"><div class="list">';
  p.dayun.forEach(function(du,dui){
    html+=listRow(du.label, GAN[du.g]+ZHI[du.z]+'运 · '+shishen(p.dayG,du.g)+' · '+(p.qiyun+dui*10)+'~'+(p.qiyun+dui*10+9)+'岁');
  });
  html+='</div></div>';
  // 断语
  var school=(el('bz_school')&&el('bz_school').value)||'fuyi';
  if(school&&school!=='fuyi'){ var schN={tiaohou:'调候优先',wangshuai:'旺衰平衡',geju:'格局法',tongguan:'通关取用',bingyao:'病药取用',congge:'从格/专旺'}[school]||school; html+='<div class="section">'+sec('流派视角 · '+schN)+'<div class="list">'+listRow('此流派',baziSchoolView(p,school))+'</div></div>'; }
  html+='<div class="section">'+sec('综合断语')+listBlock(rows)+'</div>';
  // 问事专项
  var ask=(el('bz_ask')&&el('bz_ask').value)||'';
  if(ask){ html+='<div class="section">'+sec('问事专项 · '+({shi:'事业',cai:'财运',hun:'婚姻',jian:'健康',xue:'学业',chu:'出行',guan:'官讼',jia:'家宅'}[ask]||ask))+'<div class="list">'+listRow('所问',baziAskDetail(p,ask))+'</div></div>'; }
  // 岁运联动
  var cy=+(el('bz_cy')&&el('bz_cy').value)||new Date().getFullYear();
  if(cy>=y){
    var syr=baziSuiyun(p,y,cy);
    html+='<div class="section">'+sec('岁运联动推演 · '+cy+'年')+'<div class="list">';
    for(var si=0;si<syr.length;si+=2){ html+=listRow(syr[si],syr[si+1]); }
    html+='</div></div>';
  }
  // 事件级年份推断
  html+='<div class="section">'+sec('事件级年份推断（依大运流年）')+listBlock(baziEventYears(p,y))+'</div>';
  // 十二生肖详批
  html+='<div class="section">'+sec('十二生肖详批（年支定性）')+listBlock(baziShengxiao(p))+'</div>';
  // 流日提示（当日干支喜忌）
  var now0=new Date(), tg2=dayGanZhi(now0.getFullYear(),now0.getMonth()+1,now0.getDate());
  var tWx=WXN[WXIDX[WX[tg2[0]]]], tYong=p.yongshen.indexOf(tWx)>-1;
  html+='<div class="section">'+sec('流日提示 · '+now0.getFullYear()+'-'+(now0.getMonth()+1)+'-'+now0.getDate())+'<div class="list">'
    +listRow('当日干支',GAN[tg2[0]]+ZHI[tg2[1]]+'日（'+tWx+'），'+(tYong?'当日五行恰为喜用，宜乘势推进要事':'当日五行非喜用，宜守成处理常规事务'))
    +listRow('流日用法','流月定一月之基调，流日应一时之吉凶，具体行事可择喜用之日')
    +'</div></div>';
  /* 口径提示：本页按精确节气换月换年；紫微页闰月按本月计，两页对照时月/年可能差一格，非错盘 */
  html+='<div class="hint">口径说明：本页月柱、年柱按<b>精确节气交节时刻</b>换月换年（立春换年、节气换月）；「紫微斗数」页的农历生日若逢闰月按<b>本月计</b>（主流 prev-month 口径），故闰月出生者两页的年/月可能相差一格，属口径差异非错盘。今日/本月运势的命层与此页同源。</div>';
  html+=FOOT;
  show('bz_result',html);
  if(toRef) sendToHucan(y,m,d,h,gender,lon);
}
/* 保存命盘到 localStorage：不再用 prompt（移动端体验差且易被拦截），直接用"年/月/日·男/女"命名 */
function saveBazi(){
  var y=+el('bz_year').value,m=+el('bz_month').value,d=+el('bz_day').value,h=+el('bz_hour').value;
  if(!y||!m||!d){toast('请先填写出生信息');return;}
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  var g=el('bz_gender').value;
  var name=y+'年'+m+'月'+d+'日'+(g==='male'?'男':'女')+(y===2005&&m===10&&d===9?' · 我的命造':'');
  var list=JSON.parse(localStorage.getItem('bz_history')||'[]');
  var lonV=parseFloat(el('bz_lon').value);
  list.unshift({name:name,y:y,m:m,d:d,h:h,gender:g,lon:isFinite(lonV)?lonV:114.1,ts:Date.now()});   // 经度 0° 合法（本初子午线出生者），||114.1 会把 0 吞掉
  localStorage.setItem('bz_history',JSON.stringify(list.slice(0,30)));
  toast('已保存：'+name);
}
/* 列出历史命盘 */
function listBaziHistory(){
  var list=[]; try{list=JSON.parse(localStorage.getItem('bz_history')||'[]');}catch(e){}
  if(!list.length){toast('暂无保存的命盘');return;}
  var html=head('史','历史命盘（'+list.length+'）');
  html+='<div class="section"><div class="list">';
  list.forEach(function(r,i){
    html+='<div class="list-row"><span class="k">'+r.name+'</span><span class="v">'+r.y+'/'+r.m+'/'+r.d+' '+r.h+'时 '+(r.gender==='male'?'男':'女')+' <button data-act="loadBazi" data-i="'+i+'">载入</button> <button data-act="delBazi" data-i="'+i+'">删除</button></span></div>';
  });
  html+='</div><div class="btn-row xjs16"><button class="btn btn-ghost" data-act="doBazi">返回当前排盘（不载入历史）</button></div></div>'+FOOT;
  show('bz_result',html);
}
function loadBazi(i){
  var list=JSON.parse(localStorage.getItem('bz_history')||'[]');
  var r=list[i]; if(!r) return;
  el('bz_year').value=r.y;el('bz_month').value=r.m;el('bz_day').value=r.d;el('bz_hour').value=r.h;
  el('bz_gender').value=r.gender; el('bz_lon').value=(typeof r.lon==='number'&&isFinite(r.lon))?r.lon:DEFAULT_BIRTH.lon; syncCitySel('bz_lon');
  doBazi();
}
function delBazi(i){
  if(!confirm('确定删除这条命盘档案吗？')) return;
  var list=JSON.parse(localStorage.getItem('bz_history')||'[]');
  list.splice(i,1); localStorage.setItem('bz_history',JSON.stringify(list));
  listBaziHistory();
}

/* ================================================================
   路由 & 初始化
   ================================================================ */
/* 首屏惰性挂载：非默认模块的 section 内容封在 <template data-tpl> 里，首次进入该路由才克隆进 DOM。
   目的：首屏只解析/渲染默认模块（DOM 与解析成本下降），19 模块功能、离线与 CSP 口径完全不变。 */
function hydrateRoute(route){
  var sec=document.querySelector('.view[data-route="'+route+'"]');
  if(!sec) return false;
  if(sec.getAttribute('data-hydrated')==='1') return false;
  var tpl=sec.querySelector('template[data-tpl]');
  if(!tpl){ sec.setAttribute('data-hydrated','1'); return false; }
  sec.insertBefore(tpl.content.cloneNode(true),tpl);
  sec.removeChild(tpl);
  sec.setAttribute('data-hydrated','1');
  initCitySelects();   // 新挂载的经度输入需要城市下拉
  applyMyBirth();      // 新挂载的出生信息字段需要回填「我的命造」
  return true;
}
function router(){
  var raw=location.hash.replace('#','');
  var route=raw||'bazi';
  // 不存在的模块不能白屏（RUN-20）：以前这里只做 classToggle，route 找不到任何 .view 就
  // 一个都不 active，用户看到的是页头+空白主体，还以为站坏了。
  // 现在：退回默认模块 + 明确说明 + 把 URL 纠正回 #bazi（不留一条指向不存在模块的地址可分享）。
  var known=!!document.querySelector('.view[data-route="'+route+'"]');
  // 站内锚点（例如跳转链接的 #main）不是模块名：它是"跳到页内某个元素"，不能当成非法路由退回 bazi，
  // 否则按 Enter 用跳转链接会把人送回八字模块，视图也不该被改。
  var isAnchor=!!raw&&!!document.getElementById(raw);
  var notice=el('routeNotice');
  if(!known&&isAnchor){
    if(notice){ notice.hidden=true; notice.textContent=''; }
    return;
  }
  if(!known){
    route='bazi';
    if(notice){
      notice.textContent='没有「'+(raw||'').slice(0,40)+'」这个模块，已回到八字命理。';
      notice.hidden=false;
    }
    try{ history.replaceState(null,'',location.pathname+location.search+'#bazi'); }catch(e){}
  } else if(notice){
    notice.hidden=true;
    notice.textContent='';
  }
  hydrateRoute(route);
  if(route!=='bazi'&&typeof window.__ensureXuanjiRest==='function') window.__ensureXuanjiRest();
  document.querySelectorAll('.view').forEach(function(v){ v.classList.toggle('active',v.dataset.route===route); });
  document.querySelectorAll('.nav a').forEach(function(a){ a.classList.toggle('active',a.dataset.route===route); });
}
/* 页脚版本号 */
function renderFooterVersion(){
  var box=el('footer_version'); if(!box) return;
  /* 优先用站点唯一版本源（assets/version.js），子应用自己的 1.0.0 只作兜底 */
  box.textContent=(window.NEXUS_VERSION||window.__VERSION__||'1.0.0');
}
window.addEventListener('hashchange',router);
/* ===== 我的命造预设（localStorage，避免每次重复输入） ===== */
// 默认：1990年农历五月廿三（公历1990-06-15）巳时，男（中性示例）
var DEFAULT_BIRTH={sY:1990,sM:6,sD:15,hour:10,lon:114.1,gender:'male',lY:1990,lM:5,lD:23,leap:0,zhiHour:5};
function getMyBirth(){
  var b=null;
  try{ var s=localStorage.getItem('my_birth'); if(s) b=JSON.parse(s); }catch(e){}
  if(!b) b={};
  // 旧存档没有经度：按默认深圳经度补齐，避免各模块回填后退回 120°
  if(typeof b.lon!=='number'||!isFinite(b.lon)) b.lon=DEFAULT_BIRTH.lon;
  return (b.sY?b:DEFAULT_BIRTH);
}
function applyMyBirth(){
  var b=getMyBirth();
  // 公历模块：八字/互参/一掌经/七政/合婚(男)/流年/今日/前运
  var solarIds=['bz','hc','yz','qz','hh_m','ln','jy','qy'];
  solarIds.forEach(function(p){
    var ye=el(p+'_year'),me=el(p+'_month'),de=el(p+'_day'),he=el(p+'_hour'),ge=el(p+'_gender');
    if(ye) ye.value=b.sY; if(me) me.value=b.sM; if(de) de.value=b.sD;
    if(he){ if(he.tagName==='SELECT') he.value=b.zhiHour; else he.value=b.hour; }
    if(ge) ge.value=b.gender;
  });
  // 经度一并回填（含今日/前运），并在城市下拉中同步定位
  var lonMap={bz:'bz_lon',zw:'zw_lon',hc:'hc_lon',qz:'qz_lon',hh_m:'hh_m_lon',ln:'ln_lon',jy:'jy_lon',qy:'qy_lon'};
  for(var id in lonMap){ var inp=el(lonMap[id]); if(inp){ inp.value=b.lon; syncCitySel(lonMap[id]); } }
  // 农历模块：紫微
  var zy=el('zw_year'),zm=el('zw_month'),zd=el('zw_day'),zl=el('zw_leap'),zh=el('zw_hour'),zg=el('zw_gender');
  if(zy) zy.value=b.lY; if(zm) zm.value=b.lM; if(zd) zd.value=b.lD; if(zl) zl.value=b.leap;
  if(zh) zh.value=b.zhiHour; if(zg) zg.value=b.gender;
  // 仅需出生年/性别的模块：堪舆命卦、起名
  var kyy=el('ky_year'),kyg=el('ky_gender'); if(kyy) kyy.value=b.sY; if(kyg) kyg.value=b.gender;
  var qmy=el('qiming_year'),qmg=el('qiming_gender'); if(qmy) qmy.value=b.sY; if(qmg) qmg.value=b.gender;
  // 推演年份默认跟随当前年份（跨年自动更新，避免写死旧年）
  var cy=el('bz_cy'); if(cy&&!cy.value) cy.value=new Date().getFullYear();
}
function saveMyBirth(route){
  // 从对应模块读取当前输入，保存为预设
  var b={};
  if(route==='zw'){
    b.lY=+el('zw_year').value; b.lM=+el('zw_month').value; b.lD=+el('zw_day').value;
    b.leap=+el('zw_leap').value; b.zhiHour=+el('zw_hour').value; b.gender=el('zw_gender').value;
    var s=lunar2solar(b.lY,b.lM,b.lD,b.leap);
    b.sY=s?s.y:b.lY; b.sM=s?s.m:b.lM; b.sD=s?s.d:b.lD;
    b.hour=b.zhiHour*2; // 时辰中点转24小时制（巳时=10点，避免旧写法 +1 落到午时）
    b.lon=lonOf('zw_lon',DEFAULT_BIRTH.lon);
  } else {
    var p=route==='hh'?'hh_m':route;
    var ye=el(p+'_year'); if(!ye){ toast('此模块不含完整出生时间，已退化为仅存年份与性别。'); } else {
      b.sY=+ye.value;
      b.gender=el(p+'_gender')?el(p+'_gender').value:'male';
      b.lon=lonOf(p+'_lon',DEFAULT_BIRTH.lon);
      var me=el(p+'_month'),de=el(p+'_day'),he=el(p+'_hour');
      if(me&&de){
        b.sM=+me.value; b.sD=+de.value;
        if(he){ if(he.tagName==='SELECT'){ b.zhiHour=+he.value; b.hour=b.zhiHour*2; } else { b.hour=+he.value; b.zhiHour=Math.floor((b.hour+1)/2)%12; } }
        var l=solar2lunar(b.sY,b.sM,b.sD);
        b.lY=l?l.lYear:b.sY; b.lM=l?l.lMonth:b.sM; b.lD=l?l.lDay:b.sD; b.leap=l?(l.isLeap?1:0):0;
      } else {
        // 仅有出生年的模块（堪舆/起名），用默认月日时分填充
        b.sM=DEFAULT_BIRTH.sM; b.sD=DEFAULT_BIRTH.sD; b.hour=DEFAULT_BIRTH.hour; b.zhiHour=DEFAULT_BIRTH.zhiHour;
        b.lY=DEFAULT_BIRTH.lY; b.lM=DEFAULT_BIRTH.lM; b.lD=DEFAULT_BIRTH.lD; b.leap=DEFAULT_BIRTH.leap;
      }
    }
  }
  try{ localStorage.setItem('my_birth',JSON.stringify(b)); }catch(e){}
  toast('已保存为我的命造（含经度 '+b.lon+'°），所有模块将自动填充。');
}
/* 主题切换：自动/深色/浅色 三态，localStorage 'xj_theme' 记忆（html[data-theme] 由 CSS 消费） */
function applyTheme(){
  var t='auto'; try{ t=localStorage.getItem('xj_theme')||'auto'; }catch(e){}
  if(t!=='auto'&&t!=='dark'&&t!=='light') t='auto';
  document.documentElement.setAttribute('data-theme',t);
  var b=el('theme_btn'); if(b) b.textContent=({auto:'◐ 自动',dark:'🌙 深色',light:'☀ 浅色'})[t];
  updateChartTheme();
}
/* 盘面跟随主题：深色模式下把宣纸底/深墨字换成暗色系，避免夜里刺眼 */
function updateChartTheme(){
  var t=document.documentElement.getAttribute('data-theme');
  var dark=t==='dark'||(t==='auto'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  if(document.body) document.body.classList.toggle('chart-dark',!!dark);
}
function cycleTheme(){
  var cur=document.documentElement.getAttribute('data-theme')||'auto';
  var next=(cur==='auto')?'dark':(cur==='dark')?'light':'auto';
  try{ localStorage.setItem('xj_theme',next); }catch(e){}
  applyTheme();
}
window.addEventListener('load',function(){
  var d=new Date();
  var m=d.getMonth()+1,day=d.getDate();
  var today=d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(day<10?'0':'')+day;
  var zj=el('zj_date'); if(zj) zj.value=today;
  // 主题（自动/深/浅）记忆应用
  applyTheme();
  renderFooterVersion();
  // 我的命造预设填充（城市下拉先建好，回填经度时才能同步选项）
  initCitySelects();
  applyMyBirth();
  // 起卦时间默认填当前系统时间
  var gy=el('hc_g_year'); if(gy) gy.value=d.getFullYear();
  var gm=el('hc_g_month'); if(gm) gm.value=m;
  var gd=el('hc_g_day'); if(gd) gd.value=day;
  var gh=el('hc_g_hour'); if(gh) gh.value=d.getHours();
  if(window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',updateChartTheme);
  router();
});


/* ===== 2.0：把当前结果存为 NEXUS 便签（同一浏览器 localStorage，我的内容可见） ===== */
function saveToNexus() {
  var box = (typeof LAST_RESULT_ID === 'string' && LAST_RESULT_ID) ? el(LAST_RESULT_ID) : null;
  if (!box || !String(box.textContent || '').trim()) {
    toast('先排一次盘，再存入 NEXUS');
    return;
  }
  var h = box.querySelector('h3');
  var title = h ? String(h.textContent || '').replace(/\s+/g, ' ').trim() : '玄机排盘结果';
  var body = String(box.innerText || box.textContent || '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1800);
  var list = [];
  try { list = JSON.parse(localStorage.getItem('nexus.v8.memo.v2') || '[]'); } catch (e) { list = []; }
  if (!Array.isArray(list)) list = [];
  var now = Date.now();
  list.unshift({
    id: 'xj' + now.toString(36) + Math.floor(Math.random() * 1e4),
    text: '【玄机排盘 · ' + title + '】\n' + body,
    tags: ['玄学'],
    source: 'xuanji',
    sourcePage: 'xuanji/index.html',
    sourceTitle: title,
    createdAt: now,
    updatedAt: now,
    pinned: false
  });
  if (list.length > 2000) list.length = 2000;
  try {
    localStorage.setItem('nexus.v8.memo.v2', JSON.stringify(list));
    toast('已存入 NEXUS 便签（我的内容可见）');
  } catch (e) {
    toast('本机存储空间不足，未存入');
  }
}
