/* ===== 玄机模块包（懒加载）：紫微/六爻/梅花/奇门/六壬/小六壬/测字/择日/互参/一掌经/称骨/流年/堪舆/七政/前运校验 =====
   由 xuanji.js 的 ensureRest() 在首次用到非八字模块时注入；文件内仍是全局函数声明，跨文件调用与拆分前完全一致。 */
/* ================================================================
   紫微引擎（真实安星）
   ================================================================ */
var GONG='寅卯辰巳午未申酉戌亥子丑'.split('');
/* 十四主星：0紫微1天机2太阳3武曲4天同5廉贞6天府7太阴8贪狼9巨门10天相11天梁12七杀13破军 */
var STAR=['紫微','天机','太阳','武曲','天同','廉贞','天府','太阴','贪狼','巨门','天相','天梁','七杀','破军'];
/* 十二宫名（依命宫起顺时针） */
var GONGNAMES=['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','交友','官禄','田宅','福德','父母'];
/* 十四主星庙旺平陷表（本表按地支子=0 顺序索引：子丑寅卯辰巳午未申酉戌亥）：0陷 1平 2得 3利 4旺 5庙 */
var ZW_BRIGHT={
  '紫微':[4,5,5,4,2,4,5,4,5,1,2,4],
  '天机':[5,0,2,5,3,1,5,0,2,5,3,1],
  '太阳':[0,0,4,5,4,4,5,2,2,1,0,0],
  '武曲':[4,5,2,3,5,1,4,5,2,3,5,1],
  '天同':[4,0,3,1,1,5,0,0,4,1,1,5],
  '廉贞':[1,3,5,1,3,0,1,3,5,1,3,0],
  '天府':[4,5,5,2,5,2,4,5,5,2,5,2],
  '太阴':[5,5,4,0,0,0,0,1,3,4,4,5],
  '贪狼':[4,5,1,3,5,0,4,5,1,3,5,0],
  '巨门':[4,0,5,5,1,1,4,0,5,5,1,1],
  '天相':[5,5,5,0,2,2,5,5,5,0,2,2],
  '天梁':[5,4,5,5,5,0,5,4,0,2,5,0],
  '七杀':[4,5,5,0,3,1,4,5,5,0,3,1],
  '破军':[5,0,5,0,4,1,5,0,5,0,4,1]
};
var ZW_BRIGHT_NAME=['陷','平','得','利','旺','庙'];
var ZW_BRIGHT_WX=['陷落无功，反为困顿','平和无奇，平淡处之','得地有力，可担其用','利益顺遂，吉而有用','旺地得势，发挥极佳','入庙乘旺，光芒尽显'];
function zwBrightOf(name,zhiIdx){ var t=ZW_BRIGHT[name]; return t?t[((zhiIdx+2)%12)]:1; } /* 调用方传入寅=0宫位，表按子=0，故 +2 归位 */
/* 庙旺综合：数庙旺陷，给总评 */
function zwBrightSummary(b){
  var miao=[],xian=[],cnt=[0,0,0,0,0,0];
  for(var i=0;i<14;i++){
    var lv=zwBrightOf(STAR[i],b.stars[i]);
    cnt[lv]++;
    if(lv===5) miao.push(STAR[i]);
    if(lv===0) xian.push(STAR[i]);
  }
  var v=[];
  v.push('庙旺星：'+(miao.length?miao.join('、')+'（共'+miao.length+'颗，主局中强项所在）':'无'));
  v.push('落陷星：'+(xian.length?xian.join('、')+'（共'+xian.length+'颗，其宫事宜谨慎）':'无'));
  var score=cnt[5]*2+cnt[4]-cnt[0];
  v.push(score>=5?'庙旺远多于落陷，格局清朗，吉星之力得以尽显，人生顺境居多':score>=2?'庙旺略胜，吉中带磨，顺处防骄、逆处有救':'庙旺与落陷相当，起伏互见，成败多系于大限流年引动');
  return v;
}
/* 十四主星落宫由 buildZiwei 依「紫微系逆行、天府系顺行」程序化推算（不再用静态对照表） */
/* 四化表（按生年干，星名制：化禄/权/科/忌） */
var SIHUA=[
  {lu:'廉贞',quan:'破军',ke:'武曲',ji:'太阳'}, //甲
  {lu:'天机',quan:'天梁',ke:'紫微',ji:'太阴'}, //乙
  {lu:'天同',quan:'天机',ke:'文昌',ji:'廉贞'}, //丙
  {lu:'太阴',quan:'天同',ke:'天机',ji:'巨门'}, //丁
  {lu:'贪狼',quan:'太阴',ke:'右弼',ji:'天机'}, //戊
  {lu:'武曲',quan:'贪狼',ke:'天梁',ji:'文曲'}, //己
  {lu:'太阳',quan:'武曲',ke:'太阴',ji:'天同'}, //庚
  {lu:'巨门',quan:'太阳',ke:'文曲',ji:'文昌'}, //辛
  {lu:'天梁',quan:'紫微',ke:'左辅',ji:'武曲'}, //壬
  {lu:'破军',quan:'巨门',ke:'太阴',ji:'贪狼'}  //癸
];
/* 取某星所落宫位（寅=0）；主星按索引查 stars，辅星查 aux，找不到返回-1 */
function zwStarGong(b,name){
  var si=STAR.indexOf(name);
  if(si>-1) return b.stars[si];
  if(b.aux && b.aux[name]!==undefined) return b.aux[name];
  return -1;
}
/* 五行局辅助：五虎遁寅宫首干（甲己丙、乙庚戊、丙辛庚、丁壬壬、戊癸甲） */
var HU_TIGER=[2,4,6,8,0,2,4,6,8,0];
/* 纳音五行（60甲子，按甲子起每2位一对，取五行：金木水火土用index 0金1木2水3火4土） */
var NAYIN5=['金','火','木','土','金','火','水','土','金','木','水','土','火','木','水','金','火','木','土','金','火','水','土','金','木','水','土','火','木','水'];
/* 纳音五行 -> 局数 */
var NAYIN_JU={'金':4,'木':3,'水':2,'火':6,'土':5};
/* 局名（依WXIDX顺序 木0火1土2金3水4） */
var NAYIN_JU_NAMES=['木三','火六','土五','金四','水二'];
function nayin5(g,z){
  var seq=0;
  for(var s=0;s<60;s++){ if(s%10===g && s%12===z){ seq=s; break; } }
  return NAYIN5[Math.floor(seq/2)];
}

function buildZiwei(y,m,d,hour){
  // 紫微以农历安星：公历转农历
  var sl=solar2lunar(y,m,d);
  if(sl){
    /* 紫微生年干支依「农历年」（正月初一换年），与主流紫微排盘（中州派/全书派/文墨天机/iztro）一致。
       注意不可用 sl.gzYear——那是八字口径的立春换年；农历年与立春之间的空档（春节早于立春的年份为正月初一~立春前，
       春节晚于立春的年份为立春~除夕）会把生年四化与年系辅星（红鸾/天喜/天马/魁钺/禄存）整体排错 */
    var gy=yearGanZhi(sl.lYear)[0], gz=yearGanZhi(sl.lYear)[1];
    // 农历月/日（紫微安星依农历；闰月按本月计，与主流 prev-month 口径一致）
    m=sl.lMonth; d=sl.lDay;
  } else {
    var gy=yearGanZhi(y)[0], gz=yearGanZhi(y)[1];
  }
  var hz = (hour>=0 && hour<=11) ? hour : hourZhi(hour); // 时辰地支 0-11（输入可能是地支序号或24小时制）
  // 命宫起法：寅起正月顺数至生月，逆数至生时（顺月逆时）
  var ming=((m-1) - hz + 24)%12;
  // 身宫：顺数至生时
  var shen=((m-1)+hz)%12;
  // 五行局：依命宫干支纳音定（金4木3水2火6土5）
  var mingG=((HU_TIGER[gy]+ming)%10);         // 命宫天干（五虎遁布至命宫）
  var mingZ=(ming+2)%12;                        // 命宫地支（寅宫为地支寅=2）
  var nayin=nayin5(mingG,mingZ);                // 命宫纳音五行
  var juN=NAYIN_JU[nayin];                      // 局数 2/3/4/5/6
  var ju=WXIDX[nayin];
  // 安紫微：商数法（最小补数凑整，商数自寅起，补数偶顺奇逆）
  var kk=0; while((d+kk)%juN!==0) kk++;
  var Q=(d+kk)/juN;
  var ziweiPos=((Q-1)%12+12)%12;
  if(kk%2===0){ ziweiPos=(ziweiPos+kk)%12; } else { ziweiPos=(ziweiPos-kk+12)%12; }
  // 十四主星落宫（紫微系逆行、天府系顺行）
  var stars=new Array(14);
  var ziOff=[0,-1,-3,-4,-5,-8]; // 紫微0 天机1 太阳2 武曲3 天同4 廉贞5（相对紫微逆偏移）
  for(var k=0;k<6;k++){ stars[k]=((ziweiPos+ziOff[k])%12+12)%12; }
  var fuPos=((12-ziweiPos)%12+12)%12; // 天府与紫微以寅申为轴镜像：天府=(-紫微) mod 12
  var fuOff=[0,1,2,3,4,5,6,10];   // 天府6 太阴7 贪狼8 巨门9 天相10 天梁11 七杀12 破军13（相对天府顺偏移）
  for(var k2=0;k2<8;k2++){ stars[6+k2]=((fuPos+fuOff[k2])%12+12)%12; }
  // 生年四化
  var sh=SIHUA[gy];
  // 辅星安星（宫位用 寅=0 索引）
  var tiankui=auxTiankui(gy), lucun=auxLucun(gy), hongluan=auxHongluan(gz);
  var grp=-1;
  [[2,6,10],[8,0,4],[5,9,1],[11,3,7]].forEach(function(a,i){ if(a.indexOf(gz)>-1) grp=i; }); // 寅午戌/申子辰/巳酉丑/亥卯未
  var hxS=[11,0,1,7], lxS=[1,8,8,8]; // 火铃起宫：丑/寅/卯/酉 与 卯/戌/戌/戌
  var aux={
    '天魁':tiankui, '天钺':auxTianyue(gy), '禄存':lucun,
    '擎羊':(lucun+1)%12, '陀罗':(lucun-1+12)%12,
    '红鸾':hongluan, '天喜':(hongluan+6)%12,
    '左辅':(2+(m-1))%12, '右弼':(8-(m-1)+12)%12,       // 左辅辰起顺月、右弼戌起逆月
    '文昌':(8-hz+12)%12, '文曲':(2+hz)%12,             // 文昌戌起逆时、文曲辰起顺时
    '火星':(hxS[grp]+hz)%12, '铃星':(lxS[grp]+hz)%12,
    '地劫':(9+hz)%12, '地空':(9-hz+12)%12,             // 地劫亥起顺数生时、地空亥起逆数生时
    '天马':({0:0,4:0,8:0,2:6,6:6,10:6,1:9,5:9,9:9,3:3,7:3,11:3})[gz] // 年马（寅=0）：申子辰马在寅、寅午戌马在申、巳酉丑马在亥、亥卯未马在巳
  };
  /* 杂曜（日系/月系/年系）：公式已与 iztro v2.5.3 逐盘对拍（1056 盘×30 星零分歧），索引统一寅=0 */
  var mi=m-1, di=d-1;                       // 农历月索引、农历日索引（初一=0）
  aux['三台']=(2+mi+di)%12;                 // 左辅起初一顺行至生日
  aux['八座']=((8-mi-di)%12+12)%12;         // 右弼起初一逆行至生日
  aux['恩光']=((8-hz)+di-1+12)%12;          // 文昌起初一顺行至生日，再退一步
  aux['天贵']=((2+hz)+di-1+12)%12;          // 文曲起初一顺行至生日，再退一步
  aux['龙池']=(2+gz)%12; aux['凤阁']=(8-gz+12)%12;   // 辰起子顺行、戌起子逆行至生年支
  aux['天哭']=(4-gz+12)%12; aux['天虚']=(4+gz)%12;   // 午起子逆行/顺行至生年支
  aux['孤辰']=[0,0,3,3,3,6,6,6,9,9,9,0][gz];         // 寅卯辰巳、巳午未申、申酉戌亥、亥子丑寅
  aux['寡宿']=[8,8,11,11,11,2,2,2,5,5,5,8][gz];      // 寅卯辰丑、巳午未辰、申酉戌未、亥子丑戌
  aux['华盖']=[2,11,8,5,2,11,8,5,2,11,8,5][gz];      // 申子辰辰、巳酉丑丑、寅午戌戌、亥卯未未
  aux['咸池']=[7,4,1,10,7,4,1,10,7,4,1,10][gz];      // 申子辰酉、巳酉丑午、寅午戌卯、亥卯未子
  aux['天姚']=(11+mi)%12; aux['天刑']=(7+mi)%12;     // 丑起正月顺行、酉起正月顺行
  return {gy:gy,gz:gz,ju:ju,juN:juN,ziweiPos:ziweiPos,stars:stars,ming:ming,shen:shen,sh:sh,aux:aux,nayin:nayin,
    leap:!!(sl&&sl.isLeap), lMonth:m, lDay:d};
}
/* 某宫星曜（主星+辅星） */
function zwStarsAt(b,g){
  var out=[];
  for(var i=0;i<14;i++){ if(b.stars[i]===g) out.push(STAR[i]); }
  for(var a in b.aux){ if(b.aux[a]===g) out.push(a); }
  return out;
}
/* 经典格局识别：只用星曜落宫与生年四化（不引飞星派自化/大限四化，依倪师《天纪》立场）
   格局条件与破格规则取《紫微斗数全书》《骨髓赋》通行构成 */
function zwPatterns(b){
  var P=[], m=b.ming;
  var sanG=[m,(m+4)%12,(m+8)%12,(m+6)%12];
  function inSan(g){ return sanG.indexOf(g)>-1; }
  function sfSet(){ var o={}; sanG.forEach(function(g){ zwStarsAt(b,g).forEach(function(n){ o[n]=1; }); }); return o; }
  function shaNum(list){ var n=0; sanG.forEach(function(g){ zwStarsAt(b,g).forEach(function(s){ if(list.indexOf(s)>-1) n++; }); }); return n; }
  var HARD=['擎羊','陀罗','火星','铃星'], KONG=['地空','地劫'];
  var sf=sfSet();
  var zi=zwStarGong(b,'紫微'), fu=zwStarGong(b,'天府'), xiang=zwStarGong(b,'天相');
  var tan=zwStarGong(b,'贪狼'), wu=zwStarGong(b,'武曲'), lian=zwStarGong(b,'廉贞');
  function push(name,lv,desc){ P.push({name:name,lv:lv,desc:desc}); }
  /* 君臣庆会：紫微守命 + 左辅右弼同会三方四正 */
  if(zi===m&&sf['左辅']&&sf['右弼']){
    var brkK=(sf['地空']&&sf['地劫']);
    push('君臣庆会',brkK?'吉':'大吉','紫微守命而左右辅弼同会，帝星得贤臣，主统御之才、贵人不绝；宜走管理、政商高位与团队领袖之途。'+(brkK?'本盘空劫双会，贵气打折。':''));
  }
  /* 紫府同宫：紫微天府同宫（寅申） */
  if(zi>=0&&zi===fu){
    var brkZF=(zwStarsAt(b,zi).indexOf('地空')>-1||zwStarsAt(b,zi).indexOf('地劫')>-1);
    push('紫府同宫',zi===m&&!brkZF?'大吉':'吉',(zi===m?'紫微天府同守命宫，帝相并临，尊贵端正、衣食丰足，宜担任要职。':'紫微天府同宫但不在命宫，贵气依托他人，需看会照吉煞而定。')+(brkZF?'本盘紫府宫见空劫，贵气有损。':''));
  }
  /* 府相朝垣：天府天相分守命宫三方四正 */
  if(fu>=0&&xiang>=0&&fu!==xiang&&(fu!==m||xiang!==m)&&inSan(fu)&&inSan(xiang)){
    var brkFX=(zwStarsAt(b,m).some(function(s){return HARD.indexOf(s)>-1;})||shaNum(HARD)>=3);
    push('府相朝垣',brkFX?'吉':'大吉','天府天相分守命宫三方四正，文武并济、衣食丰足，古谓「府相朝垣千钟食禄」；宜政界、企业管理与稳定经营。'+(brkFX?'本盘煞重，福力打折。':''));
  }
  /* 阳梁昌禄：太阳天梁文昌禄存四星会命三方 */
  if(sf['太阳']&&sf['天梁']&&sf['文昌']&&sf['禄存']){
    var brkYL=(shaNum(HARD)>=2);
    push('阳梁昌禄',brkYL?'吉':'大吉','太阳天梁文昌禄存四星齐会命宫三方，古称「科举之星」，主清贵显达、考运佳；宜学术、文教、研究与专业资格之路。'+(brkYL?'本盘三方煞重，功名打折。':''));
  }
  /* 火贪格 / 铃贪格：贪狼与火/铃同宫或会照，且贪狼在命三方 */
  if(tan>=0&&inSan(tan)){
    [['火星','火贪格'],['铃星','铃贪格']].forEach(function(pair){
      var sp=zwStarGong(b,pair[0]);
      if(sp<0) return;
      var rel=(tan===sp)||((tan+4)%12===sp)||((tan+8)%12===sp)||((tan+6)%12===sp);
      if(!rel) return;
      var at=zwStarsAt(b,tan), brk=(at.indexOf('擎羊')>-1||at.indexOf('陀罗')>-1||at.indexOf('地空')>-1||at.indexOf('地劫')>-1);
      push(pair[1],brk?'吉':'大吉','贪狼遇'+pair[0]+(tan===sp?'同宫':'会照')+'，主突发横财与突如其来之机遇；然来得快去得也快，宜见好就收。'+(brk?'本盘贪狼宫见羊陀或空劫，横发之力打折。':''));
    });
  }
  /* 武贪格：武曲贪狼同宫或对拱，且会命三方 */
  if(wu>=0&&tan>=0&&(wu===tan||(wu+6)%12===tan)&&(inSan(wu)||inSan(tan))){
    var at2=zwStarsAt(b,wu), brkW=(at2.indexOf('擎羊')>-1||at2.indexOf('陀罗')>-1||at2.indexOf('地空')>-1||at2.indexOf('地劫')>-1);
    push('武贪格',brkW?'吉':'大吉','武曲贪狼会命，财星与欲望星交辉，古云「武贪不发少年人」，三十岁后厚积薄发；宜金融、销售、投机与娱乐业。'+(brkW?'本盘武贪宫见羊陀或空劫，聚财打折。':''));
  }
  /* 杀破狼：七杀破军贪狼全入命宫三方四正 */
  if(sf['七杀']&&sf['破军']&&sf['贪狼']){
    var brkS=(shaNum(HARD)>=3||zwStarsAt(b,m).some(function(s){return KONG.indexOf(s)>-1;}));
    push('杀破狼',brkS?'慎':'吉','七杀破军贪狼三星会命，开创闯荡之格；一生变动多、不甘平凡，宜创业、军警、业务销售。'+(brkS?'本盘煞重或命坐空劫，动而多阻，宜稳中求变。':'中年后方能稳定守成。'));
  }
  /* 机月同梁：天机太阴天同天梁四星全入命宫三方四正 */
  if(sf['天机']&&sf['太阴']&&sf['天同']&&sf['天梁']){
    var brkJ=(shaNum(HARD)>=3||zwStarsAt(b,m).some(function(s){return HARD.indexOf(s)>-1;}));
    push('机月同梁',brkJ?'吉':'大吉','天机太阴天同天梁四星齐会命宫三方，文质善谋；宜公职、学术、文艺、医疗与服务等稳定累积之业，不宜大投机。'+(brkJ?'本盘煞重，清贵之力打折。':''));
  }
  /* 廉贞天相：同宫 */
  if(lian>=0&&lian===xiang){
    var at3=zwStarsAt(b,lian), brkL=(at3.indexOf('擎羊')>-1||b.sh.ji==='廉贞');
    push('廉贞天相',brkL?'慎':(lian===m?'吉':'平'),'廉贞天相同宫，印绶之格，秉公处事、主清廉之名；宜公职、法务、行政与企划。'+(brkL?'本盘见擎羊或廉贞化忌，反主官非口舌，宜守法守规。':''));
  }
  return P;
}
function auxTiankui(g){
  var m={0:11,1:10,2:9,3:9,4:11,5:10,6:11,7:4,8:1,9:1}; // 天魁（寅=0）：甲戊庚丑 乙己子 丙丁亥 辛午 壬癸卯
  return m[g];
}
function auxTianyue(g){
  var m={0:5,1:6,2:7,3:7,4:5,5:6,6:5,7:0,8:3,9:3}; // 天钺（寅=0）：甲戊庚未 乙己申 丙丁酉 辛寅 壬癸巳
  return m[g];
}
function auxLucun(g){
  var m={0:0,1:1,2:3,3:4,4:3,5:4,6:6,7:7,8:9,9:10}; // 禄存（寅=0）：甲寅乙卯 丙戊巳 丁己午 庚申 辛酉 壬亥 癸子
  return m[g];
}
function auxHongluan(z){
  var m=[1,0,11,10,9,8,7,6,5,4,3,2]; // 红鸾（寅=0）：子年卯宫起，逆数至生年支
  return m[z];
}

/* 紫微断语库（深度版：14星性格+十二宫逐宫+四化落宫+辅星） */
function ziweiDuan(b){
  var d=[];
  var mingStar=[]; for(var i=0;i<14;i++){ if(b.stars[i]===b.ming)mingStar.push(STAR[i]); }
  var mainIdx = mingStar.length ? STAR.indexOf(mingStar[0]) : -1;
  d.push({k:'命宫',v:(mingStar.length?mingStar.join('、')+'坐命':'命宫无主星（借对宫）')+'，主'+ziweiMain(mainIdx)+'。'+ziweiMingChar(b),src:'依《紫微斗数全书》命宫与主星同宫论'});
  d.push({k:'主星',v:ziweiXingGe(b),src:'依《紫微斗数全书》诸星问答论（十四主星星性）'});
  var zp=zwPatterns(b);
  d.push({k:'紫微格局',v:zp.length?zp.map(function(x){return x.name+'【'+x.lv+'】'+x.desc;}).join('；'):'未见经典大格，以命宫主星与三方四正会照细论（不硬套格局）',src:'依《紫微斗数全书》诸格局（三方四正会照）'});
  var sh=SIHUA[b.gy];
  d.push({k:'四化',v:GAN[b.gy]+'年四化：化禄'+sh.lu+'(主财)、化权'+sh.quan+'(主势)、化科'+sh.ke+'(主名)、化忌'+sh.ji+'(主失)。'+ziweiSihua(b),src:'依《紫微斗数全书》生年四化'});
  d.push({k:'紫微',v:'紫微坐'+GONG[b.ziweiPos]+'宫，'+ziweiZiweiText(b.ziweiPos)});
  d.push({k:'辅星',v:ziweiAux(b),src:'依《紫微斗数全书》辅星（六吉·禄存·四煞·空劫·红鸾天喜）'});
  d.push({k:'杂曜',v:ziweiAuxExtra(b),src:'依《紫微斗数全书》杂曜'});
  var br=zwBrightSummary(b);
  d.push({k:'庙旺',v:br.join('；'),src:'依《紫微斗数全书》星曜庙旺利陷表'});
  d.push({k:'大限',v:'五行局'+NAYIN_JU_NAMES[b.ju]+'局，命宫纳音'+b.nayin+'，起运'+b.juN+'岁，每十年一步大限',src:'依《紫微斗数全书》定五行局与大限起法'});
  d.push({k:'十二宫',v:ziweiGongall(b)});
  /* 六亲局限：斗数以星曜论亲缘厚薄，长于趋势、拙于核验具体人事，历来诸家皆承认此短（倪海厦《天纪》亦称「斗数批六亲本来就比较差一点」）。
     单列一行提示，避免把父母/兄弟/子女宫的描述当成事实性结论 */
  d.push({k:'六亲局限',v:'父母、兄弟、子女三宫的星曜只论亲缘厚薄与相处气味，不用于核验具体人数、存殁或事件；斗数于六亲本非所长，此三宫宜参考不宜定论'});
  d.push({k:'财运',v:ziweiCai(b)});
  d.push({k:'官禄',v:ziweiGuan(b)});
  d.push({k:'婚姻',v:ziweiHun(b)});
  d.push({k:'健康',v:ziweiJian(b)});
  return d;
}
/* 命宫落宫位信息 */
function ziweiMingChar(b){
  var gong=(b.ming)%12;
  var m={0:'坐寅，木宫，主仁厚有为',1:'坐卯，木宫，主聪慧进取',2:'坐辰，土宫，主稳重',3:'坐巳，火宫，主热情开朗',4:'坐午，火宫，主光明磊落',5:'坐未，土宫，主包容',6:'坐申，金宫，主果断',7:'坐酉，金宫，主精致',8:'坐戌，土宫，主敦厚',9:'坐亥，水宫，主圆融',10:'坐子，水宫，主聪慧',11:'坐丑，土宫，主晚成'}[gong];
  return m||'落'+GONG[b.ming]+'宫';
}
/* 14主星性格与特点 */
function ziweiXingGe(b){
  var s=[];
  for(var i=0;i<14;i++){
    var gong=b.stars[i];
    var nm=STAR[i];
    // 该星相对命宫在哪一宫
    var rel=(gong-b.ming+12)%12;
    var relName=GONGNAMES[rel];
    var text={0:'帝星主贵，威仪天成，宜掌权柄',1:'机变主谋略，思虑周详，宜智囊、技术',2:'光明主名声，慷慨热心，宜公众事业',3:'刚毅主财武，果决务实，宜武职、财经',4:'温和主人缘，乐天知足，宜协调、福利',5:'贞烈主原则，是非分明，宜纪律、监察',6:'稳重主执掌，聚财有库，宜经营、管理',7:'温润主田财，细腻感性，宜地产、收藏',8:'欲望主开拓，主动进取，宜销售、开拓',9:'口才主沟通，敏锐多言，宜外交、传媒',10:'公正主辅佐，稳健务实，宜幕僚、行政',11:'清高主荫佑，老成持重，宜文教、宗教',12:'勇猛主开创，敢打敢拼，宜武职、开创',13:'破新主变革，不畏旧规，宜创业、革新'}[i];
    s.push(nm+'入'+relName+'：'+text);
  }
  return s.join('。');
}
/* 四化落宫含义 */
function ziweiSihua(b){
  var sh=b.sh, part=[];
  function gongOf(name){ var p=zwStarGong(b,name); return p<0?'（原局未安此星）':GONGNAMES[(p-b.ming+12)%12]; }
  part.push('化禄「'+sh.lu+'」落'+gongOf(sh.lu)+'，主该宫得财与顺遂');
  part.push('化权「'+sh.quan+'」落'+gongOf(sh.quan)+'，主该宫得势掌权');
  part.push('化科「'+sh.ke+'」落'+gongOf(sh.ke)+'，主该宫得名望');
  part.push('化忌「'+sh.ji+'」落'+gongOf(sh.ji)+'，主该宫有损，宜注意防患');
  return part.join('；');
}
/* 辅星详解 */
function ziweiAux(b){
  var part=[];
  function gongOf(name){ var p=b.aux[name]; return p===undefined?'—':GONGNAMES[(p-b.ming+12)%12]; }
  part.push('天魁落'+gongOf('天魁')+'、天钺落'+gongOf('天钺')+'，贵人星，主得提携助力');
  part.push('禄存落'+gongOf('禄存')+'，主财源稳定、能解厄');
  part.push('擎羊落'+gongOf('擎羊')+'、陀罗落'+gongOf('陀罗')+'，煞星所在主波折，宜防是非');
  part.push('火星落'+gongOf('火星')+'、铃星落'+gongOf('铃星')+'，性刚烈，宜激发不宜冲犯');
  part.push('左辅落'+gongOf('左辅')+'、右弼落'+gongOf('右弼')+'，主助力辅佐');
  part.push('文昌落'+gongOf('文昌')+'、文曲落'+gongOf('文曲')+'，主才学、文书、口才');
  part.push('红鸾落'+gongOf('红鸾')+'、天喜落'+gongOf('天喜')+'，主桃花与喜庆');
  part.push('地劫落'+gongOf('地劫')+'、地空落'+gongOf('地空')+'，空劫主破耗与幻灭，忌入财帛田宅，宜务实忌投机');
  return part.join('；');
}
/* 杂曜详解（日系/月系/年系；安星公式已与 iztro v2.5.3 逐盘对拍） */
function ziweiAuxExtra(b){
  function gongOf(name){ var p=b.aux[name]; return p===undefined?'—':GONGNAMES[(p-b.ming+12)%12]; }
  var part=[];
  part.push('三台落'+gongOf('三台')+'、八座落'+gongOf('八座')+'，主贵显有声望、行事有台面');
  part.push('恩光落'+gongOf('恩光')+'、天贵落'+gongOf('天贵')+'，主贵人提携、荣誉表彰');
  part.push('龙池落'+gongOf('龙池')+'、凤阁落'+gongOf('凤阁')+'，主才艺审美、仪态清雅');
  part.push('天哭落'+gongOf('天哭')+'、天虚落'+gongOf('天虚')+'，主多愁善感、易虚耗心力');
  part.push('孤辰落'+gongOf('孤辰')+'、寡宿落'+gongOf('寡宿')+'，主孤独感重、宜晚婚');
  part.push('华盖落'+gongOf('华盖')+'，主才艺与宗教缘、性喜清静');
  part.push('咸池落'+gongOf('咸池')+'、天姚落'+gongOf('天姚')+'，主异性缘与情欲，宜守分寸');
  part.push('天刑落'+gongOf('天刑')+'，主自律守规，亦主官非刑伤，宜守法慎争');
  var hun=(b.ming+2)%12, sig=[];
  if(b.aux['孤辰']===b.ming||b.aux['寡宿']===b.ming) sig.push('孤辰寡宿入命，性喜独处、心事不易外露');
  if(b.aux['华盖']===b.ming) sig.push('华盖入命，才艺出众而性情孤高，近宗教哲思');
  if(b.aux['咸池']===b.ming||b.aux['天姚']===b.ming) sig.push('咸池天姚入命，魅力足、感情主动，宜守分寸');
  if(b.aux['天刑']===b.ming) sig.push('天刑入命，自律刚直、原则性强，宜守法慎争');
  if(b.aux['孤辰']===hun||b.aux['寡宿']===hun) sig.push('孤辰寡宿入夫妻宫，感情易有距离感、宜晚婚');
  if(b.aux['华盖']===hun) sig.push('华盖入夫妻宫，配偶清高或年长、重精神契合');
  if(b.aux['咸池']===hun||b.aux['天姚']===hun) sig.push('咸池天姚入夫妻宫，异性缘旺、感情主动，宜守分寸');
  if(b.aux['天刑']===hun) sig.push('天刑入夫妻宫，择偶重原则、易聚少离多');
  if(sig.length) part.push(sig.join('，'));
  return part.join('；');
}
/* 十二宫逐宫断语 */
function ziweiGongall(b){
  var part=[];
  var gongFn={
    0:'命宫','1':'兄弟','2':'夫妻','3':'子女','4':'财帛','5':'疾厄','6':'迁移','7':'交友','8':'官禄','9':'田宅','10':'福德','11':'父母'
  };
  var hint={
    0:'命宫主一生之基',1:'兄弟宫主手足缘',2:'夫妻宫主婚姻配偶',3:'子女宫主子嗣缘',4:'财帛宫主财源财运',5:'疾厄宫主健康',6:'迁移宫主外出与际遇',7:'交友宫主人际与下属',8:'官禄宫主事业功名',9:'田宅宫主家宅房产',10:'福德宫主福分精神',11:'父母宫主父母长辈'
  };
  for(var g=0;g<12;g++){
    var gong=(b.ming+g)%12;
    var starsHere=[];
    for(var i=0;i<14;i++){ if(b.stars[i]===gong)starsHere.push(STAR[i]+ZW_BRIGHT_NAME[zwBrightOf(STAR[i],gong)]); }
    var auxHere=[];
    for(var a in b.aux){ if(b.aux[a]===gong){ auxHere.push(a); } }
    part.push(GONGNAMES[g]+'宫('+GONG[gong]+')'+(starsHere.length?('主星'+starsHere.join('、')):'' )+(auxHere.length?('辅星'+auxHere.join('、')):'')+'——'+hint[g]);
  }
  return part.join('。');
}
function ziweiGuan(b){
  var guan=(b.ming+8)%12;
  var stars=[]; for(var i=0;i<14;i++){ if(b.stars[i]===guan)stars.push(STAR[i]); }
  if(stars.indexOf('紫微')>-1) return '紫微坐官禄，事业主贵，宜领导管理';
  if(stars.indexOf('太阳')>-1) return '太阳坐官禄，光明磊落，宜公职名声';
  if(stars.indexOf('天机')>-1) return '天机坐官禄，智谋取胜，宜策划技术';
  if(stars.indexOf('武曲')>-1) return '武曲坐官禄，宜财经武职，实干有成';
  if(stars.indexOf('廉贞')>-1) return '廉贞坐官禄，宜纪律政法，是非分明';
  if(stars.indexOf('破军')>-1) return '破军坐官禄，宜开创变革，先难后成';
  return '官禄宫'+GONG[guan]+'，事业依大限流年引动，宜把握机遇';
}
function ziweiCai(b){
  var cai=(b.ming+4)%12; // 财帛宫在命宫顺四
  var stars=[]; for(var i=0;i<14;i++){ if(b.stars[i]===cai)stars.push(STAR[i]); }
  if(stars.indexOf('武曲')>-1) return '武曲坐财帛，财星得位，理财有方';
  if(stars.indexOf('太阴')>-1) return '太阴坐财帛，财源绵长，善储蓄';
  if(stars.indexOf('天府')>-1) return '天府坐财帛，聚财有库，稳健';
  if(stars.indexOf('紫微')>-1) return '紫微坐财帛，财源广大，宜掌大财';
  if(stars.indexOf('禄存')>-1||b.aux['禄存']===cai) return '禄存坐财帛，财源稳定';
  if(stars.indexOf('破军')>-1) return '破军坐财帛，财来财去，宜守成';
  return '财帛宫'+GONG[cai]+'，财运平稳，需把握流年财星';
}
function ziweiMain(s){
  var m={0:'有领导之威，主贵',1:'聪明机变，主谋略',2:'光明磊落，主名声',3:'刚毅果决，主财武',4:'温和圆融，主人缘',5:'贞烈有原则',6:'稳重威严，主执掌',7:'温润细腻，主田财',8:'欲望进取，主开拓',9:'口才是非，主沟通',10:'公正稳重，主辅佐',11:'清高老成，主荫佑',12:'勇猛独断，主开创',13:'破旧立新，主革新'};
  return m[s]||'';
}
function ziweiZiweiText(pos){
  var special={3:'紫微在巳，独坐，与天府同宫，帝星得势',4:'紫微在午，入庙，贵不可言',9:'紫微在亥，独坐，内敛',11:'紫微在丑，入庙，晚成',0:'紫微在寅，天府对照，君臣相得'};
  return special[pos]||'紫微主贵，得权得势，宜领导管理';
}
function ziweiHun(b){
  var hun=(b.ming+2)%12;
  var stars=[]; for(var i=0;i<14;i++){ if(b.stars[i]===hun)stars.push(STAR[i]); }
  if(stars.indexOf('贪狼')>-1) return '贪狼坐夫妻宫，异性缘佳，重感情也易多变';
  if(stars.indexOf('天同')>-1) return '天同坐夫妻宫，配偶温和，婚姻顺';
  if(stars.indexOf('七杀')>-1) return '七杀坐夫妻宫，配偶刚强，宜互让';
  return '夫妻宫'+GONG[hun]+'，婚姻宜经营包容';
}
function ziweiJian(b){
  var ji=(b.ming+5)%12;
  var stars=[]; for(var i=0;i<14;i++){ if(b.stars[i]===ji)stars.push(STAR[i]); }
  var m={0:'紫微：防心脑血管、高血压',1:'天机：防神经、精神压力',2:'太阳：防心脏、眼目',3:'武曲：防肺、呼吸',4:'天同：防泌尿、生殖',5:'廉贞：防血光、炎症',6:'天府：防脾胃、饮食',7:'太阴：防妇科、内分泌',8:'贪狼：防肝胆、欲望病',9:'巨门：防肠胃、口舌',10:'天相：防皮肤、筋骨',11:'天梁：防老年病、关节',12:'七杀：防意外、血光',13:'破军：防旧疾、破坏性病'};
  return stars.length?(m[STAR.indexOf(stars[0])]||'注意疾厄宫方位疾病'):'疾厄宫'+GONG[ji]+'，注意脾胃与情志';
}
/* 紫微学业：官禄宫+命宫星曜+化科 */
function ziweiXue(b){
  var guan=(b.ming+8)%12; var stars=[]; for(var i=0;i<14;i++) if(b.stars[i]===guan)stars.push(STAR[i]);
  var ke=b.sh.ke, kePos=zwStarGong(b,ke);
  var s=[];
  if(stars.indexOf('天机')>-1) s.push('官禄宫天机，主聪明善思，利学术、技术、策划');
  if(stars.indexOf('文昌')>-1||b.aux['文昌']===guan) s.push('文昌坐官禄，主文墨学业');
  if(kePos===b.ming||kePos===guan) s.push('化科之星('+ke+')坐命或官禄，主学业声名、考试得名');
  if(stars.indexOf('贪狼')>-1) s.push('官禄宫贪狼，才艺多元，宜艺科或综合发展');
  if(!s.length) s.push('学业依官禄宫星曜与流年科运引动，命宫主智识根基');
  return '官禄宫看学业，'+s.join('；');
}
/* 紫微出行：迁移宫 */
function ziweiChu(b){
  var qian=(b.ming+6)%12; var stars=[]; for(var i=0;i<14;i++) if(b.stars[i]===qian)stars.push(STAR[i]);
  if(b.aux['天马']===qian||stars.indexOf('紫微')>-1) return '迁移宫有天马或紫微等主动之星，主远行、外出发展有利';
  if(stars.indexOf('天相')>-1||stars.indexOf('天梁')>-1) return '迁移宫有庇护之星，出行平安，宜外出谋事';
  if(stars.indexOf('廉贞')>-1||stars.indexOf('七杀')>-1) return '迁移宫带煞，出行劳顿，宜注意安全与防盗';
  return '迁移宫'+GONG[qian]+'，出行平稳，宜择吉日而动';
}
/* 紫微官讼：官禄宫+化忌 */
function ziweiGuan2(b){
  var guan=(b.ming+8)%12; var stars=[]; for(var i=0;i<14;i++) if(b.stars[i]===guan)stars.push(STAR[i]);
  var ji=b.sh.ji, jiPos=zwStarGong(b,ji);
  var s=[];
  if(stars.indexOf('七杀')>-1) s.push('官禄宫七杀，主竞争与官司，宜据理力争、以正压邪');
  if(stars.indexOf('巨门')>-1) s.push('巨门主口舌，涉官讼易有言语是非，宜留证、慎言');
  if(jiPos===guan) s.push('化忌之星('+ji+')入官禄，防官非损名，宜低调化解、息事宁人');
  if(!s.length) s.push('官禄宫星曜平和，一生少官讼');
  return s.join('；');
}
/* 紫微家宅：田宅宫 */
function ziweiJia(b){
  var tian=(b.ming+9)%12; var stars=[]; for(var i=0;i<14;i++) if(b.stars[i]===tian)stars.push(STAR[i]);
  if(stars.indexOf('天府')>-1||stars.indexOf('太阴')>-1) return '田宅宫天府/太阴，家宅稳固，房产渐丰，宜置业';
  if(stars.indexOf('破军')>-1) return '田宅宫破军，家宅多变，房产随运势起伏，宜谨慎置业';
  if(stars.indexOf('廉贞')>-1) return '田宅宫廉贞，家宅多杂事，宜和睦家风';
  return '田宅宫'+GONG[tian]+'，家宅安顿，房产运势平稳，宜按需置产';
}
/* 紫微问事取断 */
function ziweiAskDetail(b,ask){
  var m={shi:ziweiGuan(b),cai:ziweiCai(b),hun:ziweiHun(b),jian:ziweiJian(b),xue:ziweiXue(b),chu:ziweiChu(b),guan:ziweiGuan2(b),jia:ziweiJia(b)};
  return m[ask]||'综合观命盘十二宫，详参岁运';
}

/* ================================================================
   六爻引擎（八宫64卦世应）
   ================================================================ */
/* 八宫：0乾金1坎水2艮土3震木4巽木5离火6坤土7兑金 */
/* 每宫八卦次序：本宫、一世、二世、三世、四世、五世、游魂、归魂 */
/* 世爻：本6一1二2三3四4五5游4归3 */
var GUA_META={}; // name-> {gong,wuxing,shi,ying}
(function(){
  var gongData=[
    ['乾为天','天风姤','天山遯','天地否','风地观','山地剥','火地晋','火天大有'], //乾金
    ['坎为水','水泽节','水雷屯','水火既济','泽火革','雷火丰','地火明夷','地水师'], //坎水
    ['艮为山','山火贲','山天大畜','山泽损','火泽睽','天泽履','风泽中孚','风山渐'], //艮土
    ['震为雷','雷地豫','雷水解','雷风恒','地风升','水风井','泽风大过','泽雷随'], //震木
    ['巽为风','风天小畜','风火家人','风雷益','天雷无妄','火雷噬嗑','山雷颐','山风蛊'], //巽木
    ['离为火','火山旅','火风鼎','火水未济','山水蒙','风水涣','天水讼','天火同人'], //离火
    ['坤为地','地雷复','地泽临','地天泰','雷天大壮','泽天夬','水天需','水地比'], //坤土
    ['兑为泽','泽水困','泽地萃','泽山咸','水山蹇','地山谦','雷山小过','雷泽归妹']  //兑金
  ];
  var gongWx=['金','水','土','木','木','火','土','金'];
  var shiPos=[6,1,2,3,4,5,4,3];
  gongData.forEach(function(guas,gidx){
    guas.forEach(function(gn,o){
      var shi=shiPos[o]; // 爻位1初..6上
      var ying=yingOf(shi);
      GUA_META[gn]={gong:gidx,wx:gongWx[gidx],shi:shi,ying:ying,order:o};
    });
  });
})();
function yingOf(shi){ return shi===1?4:shi===2?5:shi===3?6:shi===4?1:shi===5?2:3; }
/* 京房纳甲：八卦内卦/外卦所纳地支（子0..亥11） */
var NAJIA_IN={
  0:[0,2,4],   // 乾 子寅辰
  1:[5,3,1],   // 兑 巳卯丑
  2:[3,1,11],  // 离 卯丑亥
  3:[0,2,4],   // 震 子寅辰
  4:[1,11,9],  // 巽 丑亥酉
  5:[2,4,6],   // 坎 寅辰午
  6:[4,6,8],   // 艮 辰午申
  7:[7,5,3]    // 坤 未巳卯
};
var NAJIA_OUT={
  0:[6,8,10], 1:[11,9,7], 2:[9,7,5], 3:[6,8,10],
  4:[7,5,3], 5:[8,10,0], 6:[10,0,2], 7:[1,11,9]
};
/* 纳甲装卦：初爻..上爻 的 地支/五行/六亲（六亲以卦宫五行为我） */
function liuyaoNajia(g){
  var g0=WXIDX[g.meta.wx];
  var zis=NAJIA_IN[g.xia].concat(NAJIA_OUT[g.shang]);
  var arr=[];
  for(var i=0;i<6;i++){
    var z=zis[i], y=ZHI_WX_IDX[z], qin;
    if(y===g0) qin='兄弟';
    else if((g0+1)%5===y) qin='子孙';   // 我生
    else if((g0+4)%5===y) qin='父母';   // 生我
    else if((g0+2)%5===y) qin='妻财';   // 我克
    else qin='官鬼';                    // 克我
    arr.push({zhi:ZHI[z],wx:WXN[y],qin:qin});
  }
  return arr;
}
/* 起卦：报三数 */
function liuyaoGua(a,b,c){
  var shang=(a-1)%8, xia=(b-1)%8;
  var name=getGuaName(shang,xia);
  var dong=c%6||6;
  var meta=GUA_META[name]||{shi:0,ying:0,gong:0,wx:'金'};
  // 卦画：三爻自下而上（先天卦序0乾..7坤 → 爻象，1为阳）
  function triLines(t){ return [1-((t>>2)&1),1-((t>>1)&1),1-(t&1)]; }
  function linesToTri(l){ return ((1-l[0])<<2)|((1-l[1])<<1)|(1-l[2]); }
  var yang=triLines(xia).concat(triLines(shang));
  // 变卦：动爻阴阳互变
  var newYang=yang.slice();
  newYang[dong-1]=1-newYang[dong-1];
  var nx=linesToTri(newYang.slice(0,3));
  var ns=linesToTri(newYang.slice(3,6));
  var bianName=getGuaName(ns,nx);
  return {name:name,shang:shang,xia:xia,dong:dong,meta:meta,yang:yang,bianName:bianName};
}
function getGuaName(shang,xia){
  var m={'乾为天':[0,0],'泽天夬':[1,0],'火天大有':[2,0],'雷天大壮':[3,0],'风天小畜':[4,0],'水天需':[5,0],'山天大畜':[6,0],'地天泰':[7,0],
    '天泽履':[0,1],'兑为泽':[1,1],'火泽睽':[2,1],'雷泽归妹':[3,1],'风泽中孚':[4,1],'水泽节':[5,1],'山泽损':[6,1],'地泽临':[7,1],
    '天火同人':[0,2],'泽火革':[1,2],'离为火':[2,2],'雷火丰':[3,2],'风火家人':[4,2],'水火既济':[5,2],'山火贲':[6,2],'地火明夷':[7,2],
    '天雷无妄':[0,3],'泽雷随':[1,3],'火雷噬嗑':[2,3],'震为雷':[3,3],'风雷益':[4,3],'水雷屯':[5,3],'山雷颐':[6,3],'地雷复':[7,3],
    '天风姤':[0,4],'泽风大过':[1,4],'火风鼎':[2,4],'雷风恒':[3,4],'巽为风':[4,4],'水风井':[5,4],'山风蛊':[6,4],'地风升':[7,4],
    '天水讼':[0,5],'泽水困':[1,5],'火水未济':[2,5],'雷水解':[3,5],'风水涣':[4,5],'坎为水':[5,5],'山水蒙':[6,5],'地水师':[7,5],
    '天山遯':[0,6],'泽山咸':[1,6],'火山旅':[2,6],'雷山小过':[3,6],'风山渐':[4,6],'水山蹇':[5,6],'艮为山':[6,6],'地山谦':[7,6],
    '天地否':[0,7],'泽地萃':[1,7],'火地晋':[2,7],'雷地豫':[3,7],'风地观':[4,7],'水地比':[5,7],'山地剥':[6,7],'坤为地':[7,7]
  };
  for(var k in m){ if(m[k][0]===shang&&m[k][1]===xia) return k; }
  return '乾为天';
}
/* 卦身（京房八宫）：阳世从子起、阴世从午起，数至世爻位（初1..上6） */
function guaShenOf(g){
  var shiYang=g.yang[g.meta.shi-1]===1;
  return ((shiYang?0:6)+g.meta.shi-1)%12;
}
var GUA_JX={
  '乾为天':'大吉','兑为泽':'吉','离为火':'吉','震为雷':'中吉','巽为风':'小吉','坎为水':'凶','艮为山':'中平','坤为地':'大吉',
  '地天泰':'大吉','火天大有':'大吉','地山谦':'大吉','雷地豫':'吉','泽雷随':'吉','地泽临':'吉','地雷复':'吉','天雷无妄':'大吉',
  '山天大畜':'大吉','山雷颐':'中吉','泽山咸':'吉','雷风恒':'吉','火地晋':'吉','风火家人':'吉','雷水解':'吉','风雷益':'大吉',
  '地风升':'吉','水风井':'中吉','火风鼎':'大吉','风山渐':'吉','雷火丰':'吉','风泽中孚':'大吉','水火既济':'吉','火水未济':'中吉',
  '泽水困':'凶','水山蹇':'凶','泽火革':'中吉','地火明夷':'小凶','天水讼':'凶','天地否':'凶','山地剥':'凶','天山遯':'凶',
  '火泽睽':'小吉','泽风大过':'险','雷山小过':'中吉','雷泽归妹':'小凶','泽天夬':'吉','天风姤':'小吉','风地观':'中平','火雷噬嗑':'吉',
  '水泽节':'中吉','水雷屯':'小凶','泽地萃':'吉','水天需':'中平','水地比':'吉','山泽损':'中吉','风天小畜':'小吉','天泽履':'中平',
  '雷天大壮':'吉','火山旅':'中吉','天火同人':'吉','山水蒙':'中平','风水涣':'小凶','地水师':'吉',
  '山风蛊':'中平'
};
/* 自动补齐：确保64卦吉凶齐全 */
(function(){ var gongData=[['乾为天','天风姤','天山遯','天地否','风地观','山地剥','火地晋','火天大有'],['坎为水','水泽节','水雷屯','水火既济','泽火革','雷火丰','地火明夷','地水师'],['艮为山','山火贲','山天大畜','山泽损','火泽睽','天泽履','风泽中孚','风山渐'],['震为雷','雷地豫','雷水解','雷风恒','地风升','水风井','泽风大过','泽雷随'],['巽为风','风天小畜','风火家人','风雷益','天雷无妄','火雷噬嗑','山雷颐','山风蛊'],['离为火','火山旅','火风鼎','火水未济','山水蒙','风水涣','天水讼','天火同人'],['坤为地','地雷复','地泽临','地天泰','雷天大壮','泽天夬','水天需','水地比'],['兑为泽','泽水困','泽地萃','泽山咸','水山蹇','地山谦','雷山小过','雷泽归妹']];
  gongData.forEach(function(guas){ guas.forEach(function(gn){ if(!GUA_JX[gn])GUA_JX[gn]='中平'; }); });
})();
/* 64卦核心断语提示（吉凶+事象） */
function guaDuan(g){
  var hint={
    '乾为天':'六阳皆动，刚健自强，问事多吉，宜进取','坤为地':'厚德载物，包容承载，问事宜守成','屯':'万事开头难，宜积小成大','蒙':'蒙昧初开，宜学习求教','需':'待时而动，勿急进','讼':'争讼之象，宜忍让和解',
    '师':'兴师动众，宜谋定后动','比':'亲比相依，得众助','小畜':'小有积蓄，宜蓄势','履':'如履薄冰，谨慎而行','泰':'天地交泰，万事亨通','否':'天地不交，宜守不宜进','同人':'和同于人，得朋相助','大有':'大有所获，宜守成聚福',
    '谦':'谦逊受益，得众敬重','豫':'悦乐和顺，宜顺势','随':'随缘顺势，宜随时而动','蛊':'积弊当革，宜整治','临':'临事而惧，宜居安思危','观':'观瞻明辨，宜审时度势','噬嗑':'咬合去梗，宜果断','贲':'文饰之美，宜内外兼修',
    '剥':'剥落衰败，宜静守','复':'一阳来复，转机渐现','无妄':'无妄之灾，宜守正','大畜':'大积蓄，宜厚积薄发','颐':'颐养之道，宜养正','大过':'非常之举，宜力挽狂澜','坎':'重重险陷，宜沉着','离':'光明附着，宜守中',
    '咸':'感应相悦，婚恋多吉','恒':'恒久之道，贵有恒心','遯':'急流勇退，宜退避','大壮':'阳壮势盛，宜戒骄','晋':'进升之象，宜进取','明夷':'光明受伤，宜韬光','家人':'家道敦睦，宜家和','睽':'乖离之象，宜求同',
    '蹇':'前路艰难，宜待援','解':'解脱困滞，宜缓解','损':'减损之道，宜舍得','益':'增益之象，宜布施','夬':'决断去弊，宜当机立断','姤':'不期而遇，宜防不虞','萃':'荟萃聚集，宜得众心','升':'升腾之象，宜向上',
    '困':'困顿之际，宜安命守分','井':'井养不穷，宜修德济人','革':'变革之象，宜顺势而革','鼎':'鼎新之象，宜重器待人','震':'雷动奋发，宜临变不惊','艮':'止而不动，宜静不宜躁','渐':'循序渐进，宜稳步','归妹':'婚嫁之象，宜明正名',
    '丰':'丰盛之象，宜防盛极而衰','旅':'行旅在外，宜安分守己','巽':'柔顺谦逊，宜入而行事','兑':'喜悦和悦，宜以诚待人','涣':'涣散之象，宜聚合人心','节':'节制有度，宜适度','中孚':'诚信立身，宜以诚待物','小过':'小有过失，宜慎微',
    '既济':'功成之际，宜防盛满','未济':'事未竟成，宜续努力'
  };
  /* hint 表用卦名核心字（单字如'恒'/'遯'，两字如'大过'/'既济'），g.name 为全名（如'雷风恒'）：全名→尾2字→尾1字依次查找；梅花不传六爻的「世应用神」话术 */
  var n2=(g.name||'').slice(-2),n1=(g.name||'').slice(-1);
  return hint[g.name]||hint[n2]||hint[n1]
    ||(g._mh?'此卦吉凶以体用生克为主，合参互卦与变卦定事之过程结局':'此卦吉凶以世应用神与动爻论，宜详参卦象');
}
function liuyaoDuan(g){
  var jx=GUA_JX[g.name]||'中平';
  var d=[];
  d.push({k:'卦象',v:g.name+'，吉凶：'+jx+'。'+guaDuan(g)});
  d.push({k:'动爻',v:g.dong+'爻动，事情关键在此爻，详参其爻象'});
  d.push({k:'世应',v:'世爻'+g.meta.shi+'爻（我方），应爻'+g.meta.ying+'爻（对方），属'+g.meta.wx+'宫'});
  /* 应爻断人：五行定形貌、六亲定性情、旺衰（参月建日辰）定对方当下状态（依《增删卜易》应爻为对方/所问之人） */
  var _na=liuyaoNajia(g), _yw=_na[g.meta.ying-1];
  var _qinXing={'父母':'老成持重，重名分与文书','兄弟':'爽直重义，性好强争先','子孙':'随和乐观，心机少，好享受','妻财':'务实精细，重实际利益','官鬼':'沉稳有威仪，多思而慎行'};
  var _dt=new Date();
  var _dy=(g.dateY!==undefined)?g.dateY:_dt.getFullYear(), _dm=(g.dateM!==undefined)?g.dateM:_dt.getMonth()+1, _dd=(g.dateD!==undefined)?g.dateD:_dt.getDate();
  var _mz=monthZhiOfSolar(_dy,_dm,_dd), _dz=dayGanZhi(_dy,_dm,_dd)[1], _w=WXIDX[_yw.wx], _sup=0;
  if(ZHI_WX_IDX[_mz]===_w||(ZHI_WX_IDX[_mz]+1)%5===_w) _sup++;
  if(ZHI_WX_IDX[_dz]===_w||(ZHI_WX_IDX[_dz]+1)%5===_w) _sup++;
  var _lvl=_sup===2?'旺相':(_sup===1?'有扶':'休囚');
  var _lvlTxt={'旺相':'对方当下状态与条件俱佳，是能帮上忙的有力之人','有扶':'对方条件中等，可借力但不宜全赖','休囚':'对方当下力弱，指望有限，宜以自我为主'}[_lvl];
  d.push({k:'对方特征',v:'应爻临'+_yw.zhi+'（'+_yw.wx+'·'+_yw.qin+'）：所问之人形貌——'+wxLook(WXIDX[_yw.wx])+'；性情——'+_qinXing[_yw.qin]+'；应爻'+_lvl+'（参月建日辰），'+_lvlTxt});
  d.push({k:'变卦',v:g.bianName+'，为事之结果，参'+((GUA_JX[g.bianName]||'中平'))+'之象'});
  d.push({k:'六亲',v:sixQin(g)});
  d.push({k:'用神',v:liuyaoYongshen(g)});
  liuyaoWangshuai(g).forEach(function(r){ d.push(r); });   // 月建/日辰/用神旺衰/世爻旺衰
  return d;
}
/* 六爻「用神六亲」映射（全站唯一，含评分方向）：
   qin=详解/旺衰所用「用神」（传统取用）；scoreQin=互参评分所看之爻。
   问病是唯一「方向相反」的维度——官鬼为病源（旺则病重）、子孙为医药（旺则病轻），
   故详解看官鬼、评分看子孙；原三处各写一份表，漏改一处即出现「断语取官鬼、评分取子孙」或「问病按求财」的自相矛盾 */
function liuyaoYongMap(ask,gender){
  var gen=gender||'male';
  var m={
    cai:{qin:'妻财',scoreQin:'妻财'},
    shi:{qin:'官鬼',scoreQin:'官鬼'},
    hun:{qin:(gen==='female'?'官鬼':'妻财'),scoreQin:(gen==='female'?'官鬼':'妻财')},
    jian:{qin:'官鬼',scoreQin:'子孙'},
    xing:{qin:'子孙',scoreQin:'子孙'},
    sw:{qin:'妻财',scoreQin:'妻财'},
    xue:{qin:'父母',scoreQin:'父母'},
    chu:{qin:'子孙',scoreQin:'子孙'},
    guan:{qin:'官鬼',scoreQin:'官鬼'},
    jia:{qin:'父母',scoreQin:'父母'},
    qita:{qin:'',scoreQin:''}
  }[ask];
  return m||{qin:'',scoreQin:''};
}
/* 六爻用神取用（键与界面 ly_ask 对应；婚姻按性别取用） */
function liuyaoYongshen(g){
  var gen=g.gender||'male';
  var map={cai:'占财运以妻财爻为用神（妻财主财帛）',shi:'占事业以官鬼爻为用神（官鬼主职任权柄）',hun:gen==='female'?'占婚姻以官鬼爻为用神（女看官）':'占婚姻以妻财爻为用神（男看财）',jian:'占疾病以官鬼爻为用神（官鬼为病源，兼看子孙爻为医药）',xing:'占出行以子孙爻为用神（子孙为福神，官鬼受制则途稳）',sw:'占失物以妻财爻为用神（兼看父母爻为窝藏之所）',xue:'占学业以父母爻为用神（父母主文书学业）',chu:'占出行以子孙爻为用神（子孙为福神，官鬼受制则途稳）',guan:'占官讼以官鬼爻为用神（官鬼主官非词讼）',jia:'占家宅以父母爻为用神（父母主宅舍文书）',qita:'所问不定，以世爻代占者自身论旺衰'};
  return map[g.ask]||'依所问之事取用神，观其旺衰生克断吉凶';
}
/* 月建/日辰/用神旺衰（依《增删卜易》：月建司一月之权，日辰为六爻之主宰）
   g.dateY/M/D 可指定起卦日期（互参模块传起卦时间），缺省当前系统日期 */
var GONG_PURE=['乾为天','坎为水','艮为山','震为雷','巽为风','离为火','坤为地','兑为泽'];   // 八宫首卦（伏神所藏）
var GONG_TRI=[0,5,6,3,4,2,7,1]; // 八宫→纯卦三爻序（乾0坎5艮6震3巽4离2坤7兑1）
/* 用神爻定位（详解与互参评分共用）：独现取之；两现舍静取动→临日→临月→首见；不上卦取本宫首卦伏神。
   返回 {pos:爻位1-6, fu:{pos,zhiIdx,wx}|null}；dz=日支、mz=月建用于「两现」取舍 */
function liuyaoYongPos(g,yongQin,dz,mz){
  var nj=liuyaoNajia(g), cand=[];
  nj.forEach(function(x,i){ if(x.qin===yongQin) cand.push(i+1); });
  var pick=0, fu=null;
  if(cand.length===1) pick=cand[0];
  else if(cand.length>1){
    pick=cand.filter(function(pp){return pp===g.dong;})[0]
      ||cand.filter(function(pp){return ZHI.indexOf(nj[pp-1].zhi)===dz;})[0]
      ||cand.filter(function(pp){return ZHI.indexOf(nj[pp-1].zhi)===mz;})[0]
      ||cand[0];
  } else {
    var pu=GONG_PURE[g.meta.gong], pt=GONG_TRI[g.meta.gong];
    var pn=liuyaoNajia({name:pu,shang:pt,xia:pt,meta:GUA_META[pu],yang:[1,1,1,1,1,1],dong:0});
    for(var fi=0;fi<6;fi++){ if(pn[fi].qin===yongQin){ fu={pos:fi+1,zhiIdx:ZHI.indexOf(pn[fi].zhi),wx:pn[fi].wx}; break; } }
  }
  return {pos:pick,fu:fu};
}
function liuyaoWangshuai(g){
  var dt=new Date();
  var dy=(g.dateY!==undefined)?g.dateY:dt.getFullYear();
  var dm=(g.dateM!==undefined)?g.dateM:dt.getMonth()+1;
  var dd=(g.dateD!==undefined)?g.dateD:dt.getDate();
  var dgz=dayGanZhi(dy,dm,dd), dg=dgz[0], dz=dgz[1];
  var mz=monthZhiOfSolar(dy,dm,dd);          // 节气定月建
  var nj=liuyaoNajia(g);
  var mWX=WXN[ZHI_WX_IDX[mz]], dWX=WXN[ZHI_WX_IDX[dz]];
  var xz0=((dz-dg)%12+12)%12, kA=(xz0+10)%12, kB=(xz0+11)%12;    // 日柱旬空两支
  function kong(i){ return i===kA||i===kB; }
  /* 旺相休囚死：当令旺、令生相、生令休、克令囚、令克死 */
  function yueLvl(w){ var mw=ZHI_WX_IDX[mz];
    if(w===mw) return '临月建（旺）';
    if((mw+1)%5===w) return '月建生之（相）';
    if((w+1)%5===mw) return '泄于月建（休）';
    if((mw+2)%5===w) return '被月建克（死）';
    return '克月建（囚）'; }
  /* 日辰对该爻的作用（pos=爻位1-6，用于判断动冲/静冲） */
  function duiRi(zIdx,pos){
    var w=ZHI_WX_IDX[zIdx], dw=ZHI_WX_IDX[dz], out=[];
    if(zIdx===dz) out.push('临日辰');
    else if((dw+1)%5===w) out.push('日辰生扶');
    else if((w+1)%5===dw) out.push('泄于日辰');
    else if((dw+2)%5===w) out.push('日辰克之');
    else out.push('我克日辰');
    if(pos&&((zIdx+6)%12)===dz) out.push(pos===g.dong?'又逢日冲（动爻逢冲，恐冲散）':'又逢日冲（静爻逢冲，暗动）');
    if(kong(zIdx)) out.push('落旬空');
    return out;
  }
  var out=[];
  out.push({k:'月建',v:ZHI[mz]+'月 · 月建'+ZHI[mz]+mWX+'（节气定月）'});
  out.push({k:'日辰',v:GAN[dg]+ZHI[dz]+'日 · 日辰'+ZHI[dz]+dWX});
  var yongQin=liuyaoYongMap(g.ask,g.gender).qin;
  if(!yongQin){                                // 所问不定 → 以世爻代占者
    var si0=g.meta.shi-1, z0=ZHI.indexOf(nj[si0].zhi);
    var l0=yueLvl(ZHI_WX_IDX[z0]), r0=duiRi(z0,g.meta.shi);
    out.push({k:'用神旺衰',v:'所问不定用神，以世爻代占者：世爻'+nj[si0].qin+nj[si0].zhi+nj[si0].wx+'，'+l0+'，'+r0.join('，')+'——'+((l0.indexOf('旺')>-1||l0.indexOf('相')>-1)?'自身有力，事可为':'自身偏弱，宜借力待时')});
    return out;
  }
  /* 用神爻选取：统一走 liuyaoYongPos（与互参评分同源），独现取之/两现取舍/不上卦取伏神皆在其中 */
  var yp=liuyaoYongPos(g,yongQin,dz,mz);
  var pick=yp.pos, fu=yp.fu;
  if(fu){
    var fl=yueLvl(ZHI_WX_IDX[fu.zhiIdx]), fr=duiRi(fu.zhiIdx,0);
    out.push({k:'用神旺衰',v:'用神'+yongQin+'不上卦，伏神'+ZHI[fu.zhiIdx]+fu.wx+'藏于'+fu.pos+'爻下：'+fl+'，'+fr.join('，')+'——'+((fl.indexOf('旺')>-1||fl.indexOf('相')>-1)?'伏神有气，待引拔之日月应之，事可徐图':'伏神休囚，事难立见，宜待时而动')});
  } else {
    var yao=nj[pick-1], zIdx=ZHI.indexOf(yao.zhi);
    var lvl=yueLvl(ZHI_WX_IDX[zIdx]);
    var po=yuePo(zIdx)?'月破':'';
    var ri=duiRi(zIdx,pick);
    var strong=(lvl.indexOf('旺')>-1||lvl.indexOf('相')>-1)&&!po&&!kong(zIdx);
    out.push({k:'用神旺衰',v:'用神'+yongQin+'·'+yao.zhi+yao.wx+'（第'+pick+'爻'+(pick===g.dong?'·动':'·静')+'）：'+lvl+(po?'，月破':'')+'，'+ri.join('，')+'——'+(strong?'用神有力，所谋可成':(po||kong(zIdx)?'用神失陷（'+(po?'月破':'旬空')+'），事难立见，宜待出破出空之时':'用神无力，宜待生扶之月日再举'))});
  }
  var si=g.meta.shi-1, sZ=ZHI.indexOf(nj[si].zhi);
  var sLvl=yueLvl(ZHI_WX_IDX[sZ]), sRi=duiRi(sZ,g.meta.shi);
  out.push({k:'世爻旺衰',v:'世爻'+nj[si].qin+nj[si].zhi+nj[si].wx+'：'+sLvl+'，'+sRi.join('，')+'——'+((sLvl.indexOf('旺')>-1||sLvl.indexOf('相')>-1)?'占者自身状态佳，可担事':'占者自身欠力，宜养精蓄锐、借人之力')});
  return out;
  function yuePo(zIdx){ return ((zIdx+6)%12)===mz; }
}
function sixQin(g){
  var nj=liuyaoNajia(g);
  var parts=nj.map(function(x,i){ return (i+1)+'爻'+x.qin+'('+x.zhi+x.wx+')'; });
  return '属'+g.meta.wx+'宫，'+parts.join('、')+'（以卦宫五行为我定六亲）';
}
/* 六神：依日干定初爻起神，顺序青龙朱雀勾陈腾蛇白虎玄武 */
function liuyaoLiushen(dayG){
  var start={0:0,1:0,2:1,3:1,4:2,5:3,6:4,7:4,8:5,9:5}[dayG]||0; // 甲乙青龙起，丙丁朱雀，戊勾陈，己腾蛇，庚辛白虎，壬癸玄武
  var ls=['青龙','朱雀','勾陈','螣蛇','白虎','玄武'];
  var arr=[];
  for(var i=0;i<6;i++){ arr.push(ls[(start+i)%6]); }
  return arr;
}
/* 动爻化变的结构化结果：详解文案（liuyaoBianDuan）与互参评分（scoreLiuyao）共用同一份判定 */
function liuyaoBianInfo(g){
  var g0=WXIDX[g.meta.wx];
  // 变卦卦象
  function triLines(t){ return [1-((t>>2)&1),1-((t>>1)&1),1-(t&1)]; }
  function linesToTri(l){ return ((1-l[0])<<2)|((1-l[1])<<1)|(1-l[2]); }
  var newYang=g.yang.slice();
  newYang[g.dong-1]=1-newYang[g.dong-1];
  var nx=linesToTri(newYang.slice(0,3)), ns=linesToTri(newYang.slice(3,6));
  var zis=NAJIA_IN[nx].concat(NAJIA_OUT[ns]);
  var nj=liuyaoNajia(g); // 本卦六亲
  var dongIdx=g.dong-1;
  var benZ=nj[dongIdx].zhi, benWX=nj[dongIdx].wx, benQin=nj[dongIdx].qin;
  var bianZ=ZHI[zis[dongIdx]], bianWX=WXN[ZHI_WX_IDX[zis[dongIdx]]];
  // 变卦六亲
  var y=ZHI_WX_IDX[zis[dongIdx]], bianQin;
  if(y===g0) bianQin='兄弟';
  else if((g0+1)%5===y) bianQin='子孙';
  else if((g0+4)%5===y) bianQin='父母';
  else if((g0+2)%5===y) bianQin='妻财';
  else bianQin='官鬼';
  // 化进神/退神：同五行，按经典进退神对（寅化卯、巳化午、申化酉、亥化子、丑化辰、辰化未、未化戌、戌化丑为进）
  var JIN_DUI={'2':3,'5':6,'8':9,'11':0,'1':4,'4':7,'7':10,'10':1}; // 本爻支→化进支
  var benZo=ZHI.indexOf(benZ), bianZo=ZHI.indexOf(bianZ);
  var jinTui='';
  if(benWX===bianWX){
    if(JIN_DUI[benZo]===bianZo) jinTui='化进神（力量增强）';
    else if(JIN_DUI[bianZo]===benZo) jinTui='化退神（力量减退）';
  }
  // 回头生克：变爻地支五行对本爻地支五行的生克
  var shengKe='';
  var bw=WXIDX[benWX], xw=WXIDX[bianWX];
  if((xw+4)%5===bw) shengKe='化回头生（变爻生本爻，事有转机）';
  else if((xw+2)%5===bw) shengKe='化回头克（变爻克本爻，事多阻碍）';
  else if(xw===bw) shengKe='化比和（同气相助）';
  return {benQin:benQin,benZ:benZ,benWX:benWX,bianQin:bianQin,bianZ:bianZ,bianWX:bianWX,jinTui:jinTui,shengKe:shengKe};
}
/* 变卦纳甲六亲 + 动爻化进/化退/回头生克 */
function liuyaoBianDuan(g){
  var x=liuyaoBianInfo(g);
  var s=g.dong+'爻'+x.benQin+'('+x.benZ+x.benWX+')动，化'+x.bianQin+'('+x.bianZ+x.bianWX+')';
  if(x.jinTui) s+='，'+x.jinTui;
  if(x.shengKe) s+='，'+x.shengKe;
  return s;
}

/* ================================================================
   梅花易数引擎
   ================================================================ */
var BAGUA_N=['乾','兑','离','震','巽','坎','艮','坤'];
var BAGUA_WX=['金','金','火','木','木','水','土','土'];
var BAGUA_ATTR={乾:'刚健',兑:'喜悦',离:'光明',震:'奋发',巽:'柔入',坎:'险陷',艮:'静止',坤:'柔顺'};
var TIYONG='用生体则吉、体克用则吉、体生用则凶、用克体则凶、体用比和则吉';
/* 梅花报数起卦：上卦=数1%8、下卦=数2%8、动爻=数3%6（除尽取8/6）；卦体逻辑与时间起卦同源 */
function meihuaNumGua(n1,n2,n3){
  var shang=((n1%8)+8)%8; if(shang===0)shang=8; shang=shang-1;
  var xia=((n2%8)+8)%8; if(xia===0)xia=8; xia=xia-1;
  var dong=((n3%6)+6)%6; if(dong===0)dong=6;
  function numTri(idx){ return [1-((idx>>2)&1),1-((idx>>1)&1),1-(idx&1)]; }
  function numToTri(l){ return ((1-l[0])<<2)|((1-l[1])<<1)|(1-l[2]); }
  var lines=numTri(xia).concat(numTri(shang));
  var huXia=numToTri([lines[1],lines[2],lines[3]]), huShang=numToTri([lines[2],lines[3],lines[4]]);
  var huName=getGuaName(huShang,huXia);
  var nl=lines.slice(); nl[dong-1]=1-nl[dong-1];
  var bianXia=numToTri([nl[0],nl[1],nl[2]]), bianShang=numToTri([nl[3],nl[4],nl[5]]);
  var bianName=getGuaName(bianShang,bianXia);
  var zl=lines.slice().reverse();
  var zongName=getGuaName(numToTri([zl[3],zl[4],zl[5]]),numToTri([zl[0],zl[1],zl[2]]));
  var cl=lines.map(function(l){return 1-l;});
  var cuoName=getGuaName(numToTri([cl[3],cl[4],cl[5]]),numToTri([cl[0],cl[1],cl[2]]));
  var name=getGuaName(shang,xia);
  var ti=(dong<=3)?shang:xia, yong=(ti===shang)?xia:shang;
  var bianYong=(ti===shang)?bianXia:bianShang;
  return {shang:shang,xia:xia,dong:dong,name:name,huName:huName,bianName:bianName,zongName:zongName,cuoName:cuoName,ti:ti,yong:yong,bianYong:bianYong,lines:lines,_num:true};
}
function meihuaGua(year,m,d,hour){
  var shang=((year+m+d)%8)||8; shang=shang-1; // 0乾
  var xia=((year+m+d+hour)%8)||8; xia=xia-1;
  var dong=((year+m+d+hour)%6)||6;
  var name=getGuaName(shang,xia);
  // 六爻自下而上（先天卦序→爻象，1为阳）
  function tri(idx){ return [1-((idx>>2)&1),1-((idx>>1)&1),1-(idx&1)]; }
  function toTri(l){ return ((1-l[0])<<2)|((1-l[1])<<1)|(1-l[2]); }
  var lines=tri(xia).concat(tri(shang));
  // 互卦：2·3·4爻为下卦，3·4·5爻为上卦（主事情过程与内因）
  var huXia=toTri([lines[1],lines[2],lines[3]]), huShang=toTri([lines[2],lines[3],lines[4]]);
  var huName=getGuaName(huShang,huXia);
  // 变卦：动爻阴阳互变（主事情结局）
  var nl=lines.slice(); nl[dong-1]=1-nl[dong-1];
  var bianXia=toTri([nl[0],nl[1],nl[2]]), bianShang=toTri([nl[3],nl[4],nl[5]]);
  var bianName=getGuaName(bianShang,bianXia);
  // 综卦（覆卦）：六爻全倒置，主对方视角与事之反面
  var zl=lines.slice().reverse();
  var zongName=getGuaName(toTri([zl[3],zl[4],zl[5]]),toTri([zl[0],zl[1],zl[2]]));
  // 错卦（旁通）：阴阳全变，主事之对立面与隐藏契机
  var cl=lines.map(function(l){return 1-l;});
  var cuoName=getGuaName(toTri([cl[3],cl[4],cl[5]]),toTri([cl[0],cl[1],cl[2]]));
  // 体用：动爻所在之卦为「用」，不动之卦为「体」
  var ti=(dong<=3)?shang:xia, yong=(ti===shang)?xia:shang;
  var bianYong=(ti===shang)?bianXia:bianShang; // 变卦中与用卦同位之卦，断结局
  return {shang:shang,xia:xia,dong:dong,name:name,huName:huName,bianName:bianName,zongName:zongName,cuoName:cuoName,
          ti:ti,yong:yong,bianYong:bianYong,lines:lines};
}
function meihuaDuan(g){
  var d=[];
  d.push({k:'本卦',v:g.name+'，'+g.dong+'爻动。'+guaDuan({name:g.name,_mh:1})});
  var tw=BAGUA_WX[g.ti], yw=BAGUA_WX[g.yong];
  var tName=BAGUA_N[g.ti], yName=BAGUA_N[g.yong];
  d.push({k:'体用',v:'体卦'+tName+'('+tw+')，用卦'+yName+'('+yw+')。'+tiyongDuan(tw,yw)});
  d.push({k:'五行意象',v:meihuaWuxiang(tw,yw,g)});
  d.push({k:'互卦',v:'互卦'+g.huName+'，主事情酝酿之过程与内因；'+(g.huName===g.name?'其象与本卦相同，事由内生，变化不剧，宜稳中求进':guaDuan({name:g.huName,_mh:1}))});
  d.push({k:'变卦',v:'变卦'+g.bianName+'，为事之结局；'+tiyongDuan(tw,BAGUA_WX[g.bianYong])});
  d.push({k:'综卦',v:'综卦'+g.zongName+'，覆而观之，主对方立场与事之反面；换位思量可察对方态度与变数'+(g.zongName===g.name?'（本卦上下颠倒不变，属对称之卦，事态稳定、正反如一）':'')});
  d.push({k:'错卦',v:'错卦'+g.cuoName+'，阴阳旁通，主事之对立面与隐藏契机；若顺行受阻，可从错卦之象另辟蹊径'+(g.cuoName===g.name?'（本卦阴阳自备，无旁通之象）':'')});
  d.push({k:'应期',v:meihuaYingqi(g)});
  return d;
}
/* 梅花：体用五行意象 */
function meihuaWuxiang(tw,yw,g){
  var img={'木':'主东方、肝胆、文事','火':'主南方、心火、名声','土':'主中央、脾胃、家宅','金':'主西方、肺气、财帛','水':'主北方、肾水、流动'};
  return '体卦属'+tw+img[tw]+'，用卦属'+yw+img[yw]+'，所问之事与'+yw+'之象关联';
}
/* 梅花：应期推断 */
function meihuaYingqi(g){
  var wx=['土','金','水','木','火'][g.dong%5];
  var n=g.dong%12||12;
  return '动爻'+g.dong+'爻，依卦气应期，近则应于'+n+'日/周内，远则应于'+n+'月/年内，逢'+wx+'旺之时节事易成';
}
function tiyongDuan(tw,yw){
  var ti=WXIDX[tw],y=WXIDX[yw];
  if((ti+4)%5===y) return '用生体，吉，得助力';
  if((ti+2)%5===y) return '体克用，吉，事可成'; 
  if((ti+1)%5===y) return '体生用，凶，耗损';
  if((y+2)%5===ti) return '用克体，凶，受阻';
  if(ti===y) return '体用比和，吉，顺遂';
  return '中平';
}
/* ================================================================
   奇门遁甲引擎（阳遁演示局）
   ================================================================ */
var QM_GATE=['休门','生门','伤门','杜门','景门','死门','惊门','开门'];
var QM_STAR=['天蓬','天芮','天冲','天辅','天禽','天心','天柱','天任','天英'];
var QM_QI=['戊','己','庚','辛','壬','癸','丁','丙','乙'];
var QM_GOD=['值符','螣蛇','太阴','六合','白虎','玄武','九地','九天'];
/* 九宫序：0巽1离2坤3震4中5兑6艮7坎8乾 */
var QM_GONGNAMES=['巽','离','坤','震','中','兑','艮','坎','乾'];
var QM_GATE_JX={休门:'吉',生门:'大吉',伤门:'凶',杜门:'平',景门:'平',死门:'大凶',惊门:'凶',开门:'大吉'};
/* 地盘九星（按宫序 0巽1离2坤3震4中5兑6艮7坎8乾） */
/* 顺时针八宫环：坎艮震巽离坤兑乾，及其固定九星/八门 */
var QM_RING=[7,6,3,0,1,2,5,8];
var QM_RING_STAR=['天蓬','天任','天冲','天辅','天英','天芮','天柱','天心'];
var QM_RING_GATE=['休门','生门','伤门','杜门','景门','死门','惊门','开门'];
/* 宫五行（木0火1土2金3水4，中宫-1）与门五行 */
var QM_GONG_WX=[0,1,2,0,-1,3,2,4,3];
var QM_GATE_WX={休门:4,生门:2,伤门:0,杜门:0,景门:1,死门:2,惊门:3,开门:3};
function qmRingPos(p){ return QM_RING.indexOf(p); }
/* 奇门三元定局表：每节气三元局数，dir=1阳遁 -1阴遁（符头法：子午卯酉上元、寅申巳亥中元、辰戌丑未下元） */
/* 洛书九宫格坐标（宫序 巽离坤 / 震中兑 / 艮坎乾，行优先）：奇门盘与紫白盘共用。
   原两处各写一份且坐标错位（巽被放右上、坤放右中、兑放右下、乾放左上），整盘与洛书不符 */
var QM_GONG_XY=[{x:0,y:0},{x:1,y:0},{x:2,y:0},{x:0,y:1},{x:1,y:1},{x:2,y:1},{x:0,y:2},{x:1,y:2},{x:2,y:2}];
var QM_SANYUAN=[
  /* 第二列为 getTerm 节气序号（1=小寒…24=冬至）。原表把「气」按冬至起数错编（冬至写1、小寒写2、大寒写4…），
     而「节」恰好正确，导致气所在月份及交节边界取错节气、定局系统性偏差 */
  ['冬至',24,[1,7,4],1],['小寒',1,[2,8,5],1],['大寒',2,[3,9,6],1],
  ['立春',3,[8,5,2],1],['雨水',4,[9,6,3],1],['惊蛰',5,[1,7,4],1],
  ['春分',6,[3,9,6],1],['清明',7,[4,1,7],1],['谷雨',8,[5,2,8],1],
  ['立夏',9,[4,1,7],1],['小满',10,[5,2,8],1],['芒种',11,[6,3,9],1],
  ['夏至',12,[9,3,6],-1],['小暑',13,[8,2,5],-1],['大暑',14,[7,1,4],-1],
  ['立秋',15,[2,5,8],-1],['处暑',16,[1,4,7],-1],['白露',17,[9,3,6],-1],
  ['秋分',18,[7,1,4],-1],['寒露',19,[6,9,3],-1],['霜降',20,[5,8,2],-1],
  ['立冬',21,[6,9,3],-1],['小雪',22,[5,8,2],-1],['大雪',23,[4,7,1],-1]
];
/* 当日所属节（节气序号n 1..24），取交节时刻<=给定时刻且最近的节（精确到交节时分） */
function qimenJie(y,m,d,hour){
  var hh=(typeof hour==='number'&&isFinite(hour))?hour:12;
  var best=-1,bestKey=-1;
  for(var i=0;i<24;i++){
    var n=QM_SANYUAN[i][1];
    var td=getTerm(y,n);
    if(td<=0)continue;
    var jm=Math.floor((n+1)/2); // 节所在公历月
    if(jm<1)jm=1; if(jm>12)jm=12;
    var key=jm*100+td;
    if(key<=m*100+d && key>bestKey){ best=i; bestKey=key; }
  }
  if(best<0){ best=0; } // 1月小寒前归属上一年冬至节（阳遁）
  // 精确校核：交节当天若尚未到交节时刻，应归上一节
  var bJD=jdFromDate(y,m,d)+(hh-12)/24;
  var nSel=QM_SANYUAN[best][1];
  var t=termBJD(y,nSel), tj=jdToDate(t);
  if(tj.y===y&&tj.m===m&&tj.d===d&&bJD<t){ best=(best-1+24)%24; }
  return best;
}
function qimenJu(y,m,d,hour){
  // 所属节先按原日期与时刻判定（夜子时归次日只影响日柱，不影响交节时刻比较）
  var jie=qimenJie(y,m,d,hour);
  // 夜子时（23时后）日柱口径依全站 bz_zihour 开关（默认归次日）
  if(zishiAdvance(hour)){ var dt=new Date(Date.UTC(y,m-1,d)); dt.setUTCDate(dt.getUTCDate()+1); y=dt.getUTCFullYear(); m=dt.getUTCMonth()+1; d=dt.getUTCDate(); }
  // 日柱干支定三元符头（甲/己为符头日）
  var dz=dayGanZhi(y,m,d), dg=dz[0];
  var dseq=seq60(dg,dz[1]);
  var c=dseq%10, fseq;
  if(c===0||c===5){ fseq=dseq; }
  else if(c<5){ fseq=dseq-c; }
  else { fseq=dseq-(c-5); }
  var ftouZhi=fseq%12; // 符头日地支
  var yuan = (ftouZhi===0||ftouZhi===3||ftouZhi===6||ftouZhi===9)?0 : (ftouZhi===2||ftouZhi===5||ftouZhi===8||ftouZhi===11)?1:2; // 上/中/下元
  // 当日所属节（已在函数开头按原日期与时刻判定）
  var sy=QM_SANYUAN[jie][2], yang=QM_SANYUAN[jie][3];
  var ju=sy[yuan];
  // 地盘三奇六仪：戊己庚辛壬癸丁丙乙，阳遁顺布/阴遁逆布，自局数宫起（洛书宫数）
  // 洛书数 1坎2坤3震4巽5中6乾7兑8艮9离 → 九宫索引(巽离坤/震中兑/艮坎乾)
  var L2idx=[-1,7,2,3,0,4,8,5,6,1];
  var qis=new Array(9).fill('');
  for(var i=0;i<9;i++){
    var L=(((ju-1+(yang>0?i:-i))%9)+9)%9 + 1; // 洛书宫数1..9（阳遁顺布、阴遁逆布）
    qis[L2idx[L]]=QM_QI[i];
  }
  // 地盘八门（固定）：休坎、生艮、伤震、杜巽、景离、死坤、惊兑、开乾（中宫寄坤随死门）
  var gates=new Array(9).fill('');
  for(var mi=0;mi<8;mi++){ gates[QM_RING[mi]]=QM_RING_GATE[mi]; }
  gates[4]=gates[2];
  // 时干支与旬首
  var hz=hourZhi(hour), hg=hourGan(dg,hz);
  var hseq=seq60(hg,hz), xun=Math.floor(hseq/10);
  var xunYi=QM_QI[xun];          // 旬首所遁之仪（甲子戊/甲戌己/甲申庚/甲午辛/甲辰壬/甲寅癸）
  var xunZhi=(xun*10)%12;        // 旬首地支
  var xunName='甲'+ZHI[xunZhi];
  // 值符宫=旬首仪地盘落宫（中宫寄坤），值符星/值使门即该宫固定星门
  var fuIdx=qis.indexOf(xunYi); if(fuIdx===4)fuIdx=2;
  var rFu=qmRingPos(fuIdx);
  var zhiFuStar=QM_RING_STAR[rFu], zhiShiGate=QM_RING_GATE[rFu];
  // 天盘九星：值符随时干，整环旋转（甲时以旬首仪代时干）
  var shigan=(hg===0)?xunYi:GAN[hg];
  var tgt=qis.indexOf(shigan); if(tgt<0)tgt=fuIdx; if(tgt===4)tgt=2;
  var rT=qmRingPos(tgt);
  var shiftStar=((rT-rFu)%8+8)%8;
  var tStars=new Array(9).fill('');
  for(var r=0;r<8;r++){ tStars[QM_RING[(r+shiftStar)%8]]=QM_RING_STAR[r]; }
  var qinPos=-1; for(var p=0;p<9;p++){ if(tStars[p]==='天芮'){ qinPos=p; break; } } // 天禽随天芮
  // 天盘奇仪：随九星同步旋转（干随笔）
  var tQis=new Array(9).fill('');
  for(var r=0;r<8;r++){ tQis[QM_RING[(r+shiftStar)%8]]=qis[QM_RING[r]]; }
  // 天盘八门：值使随时（旬首宫起，阳顺阴逆数至时支），整环旋转
  var offset=((hz-xunZhi)%12+12)%12;
  var shiftGate=(((yang>0?offset:-offset)%8)+8)%8;
  var tGates=new Array(9).fill('');
  for(var r=0;r<8;r++){ tGates[QM_RING[(r+shiftGate)%8]]=QM_RING_GATE[r]; }
  // 八神：自值符星落宫起，值符螣蛇太阴六合白虎玄武九地九天，阳顺阴逆
  var tGods=new Array(9).fill('');
  var gdir=(yang>0?1:-1);
  for(var k=0;k<8;k++){ tGods[QM_RING[((rT+gdir*k)%8+8)%8]]=QM_GOD[k]; }
  return {yang:yang,ju:ju,qis:qis,gates:gates,yuan:yuan,ftouZhi:ftouZhi,jie:jie,
          hz:hz,hg:hg,xunYi:xunYi,xunZhi:xunZhi,xunName:xunName,
          fuIdx:fuIdx,rT:rT,zhiFuStar:zhiFuStar,zhiShiGate:zhiShiGate,
          shiftStar:shiftStar,shiftGate:shiftGate,
          tStars:tStars,qinPos:qinPos,tQis:tQis,tGates:tGates,tGods:tGods,jieName:QM_SANYUAN[jie][0],
          shigan:GANGAN(hg)};
}
/* 时干名（甲以旬首仪代时干情形另行说明） */
function GANGAN(hg){ return hg===0?'甲':GAN[hg]; }
/* 飞盘奇门：值符星随时干宫飞布，九星按洛书序阳顺阴逆飞；值使门随时支宫飞布 */
function qimenJuFei(y,m,d,hour){
  var j=qimenJu(y,m,d,hour); // 复用转盘法的地盘、旬首等基础
  /* 飞盘九星：值符星落时干宫，其余沿洛书序阳顺阴逆飞布（九星可飞入中宫，与转盘寄宫不同）。
     注：飞盘奇门各家对禽星寄宫、中宫起法分歧较大，本实现为演示级，仅作参考。 */
  var tStars=new Array(9).fill('');
  var rT=j.rT; // 值符星落宫(时干宫)
  var starOrder=['天蓬','天芮','天冲','天辅','天禽','天心','天柱','天任','天英'];
  var idxFu=starOrder.indexOf(j.zhiFuStar);
  var luoShu=[7,2,3,0,4,8,5,6,1]; // 洛书1..9对应宫索引
  var dir=j.yang>0?1:-1;
  for(var i=0;i<9;i++){
    var star=starOrder[(idxFu+i)%9];
    if(i===0) tStars[rT]=star; // 值符星落时干宫
    else {
      // 其余星自值符宫起沿洛书序飞布，跳过起点
      var targetGong=luoShu[((luoShu.indexOf(rT)+dir*i)%9+9)%9];
      if(!tStars[targetGong]) tStars[targetGong]=star;
    }
  }
  // 飞盘八门：值使门落时支宫，其余按洛书序阳顺阴逆飞布（中宫跳过不占）
  var tGates=new Array(9).fill('');
  var gateOrder=['休门','生门','伤门','杜门','景门','死门','惊门','开门'];
  var idxShi=gateOrder.indexOf(j.zhiShiGate);
  // 时支入宫：子坎 丑寅艮 卯震 辰巳巽 午离 未申坤 酉兑 戌亥乾
  var zhiGongMap=[7,6,6,3,0,0,1,2,2,5,8,8];
  var shiGong=zhiGongMap[j.hz];
  // 自值使落宫起沿洛书序走 8 步（跳过中宫）得八门落宫序列
  function flyWalk(startGong){
    var seq=[startGong], cur=luoShu.indexOf(startGong);
    while(seq.length<8){
      cur=((cur+dir)%9+9)%9;
      var pg=luoShu[cur];
      if(pg===4) continue;
      seq.push(pg);
    }
    return seq;
  }
  var gateSeq=flyWalk(shiGong);
  for(var gi=0;gi<8;gi++){ tGates[gateSeq[gi]]=gateOrder[(idxShi+gi)%8]; }
  // 八神飞盘：值符落值符星宫，阳顺阴逆飞（同样跳过中宫）
  var tGods=new Array(9).fill('');
  var godSeq=flyWalk(rT);
  for(var k=0;k<8;k++){ tGods[godSeq[k]]=QM_GOD[k]; }
  // 天禽本位宫（九星飞盘禽星自飞，不随芮）
  var qinPos2=-1; for(var p2=0;p2<9;p2++){ if(tStars[p2]==='天禽'){ qinPos2=p2; break; } }
  j.tStars=tStars; j.tGates=tGates; j.tGods=tGods; j.qinPos=(qinPos2>-1?qinPos2:j.qinPos);
  j.pai='飞盘';
  return j;
}
function qimenDuan(j,ask){
  var d=[];
  d.push({k:'格局',v:(j.yang?'阳遁':'阴遁')+j.ju+'局（'+j.jieName+'节·'+(['上','中','下'][j.yuan])+'元）'});
  d.push({k:'时课',v:j.shigan+ZHI[j.hz]+'时，旬首'+j.xunName+'（遁'+j.xunYi+'），值符'+j.zhiFuStar+'，值使'+j.zhiShiGate});
  d.push({k:'天盘九星',v:j.tStars.map(function(s,i){ return s?(QM_GONGNAMES[i]+':'+s+(i===j.qinPos?'(禽)':'')):null; }).filter(Boolean).join('、')});
  d.push({k:'天盘八门',v:j.tGates.map(function(g,i){ return g?(QM_GONGNAMES[i]+':'+g):null; }).filter(Boolean).join('、')});
  d.push({k:'八神',v:j.tGods.map(function(g,i){ return g?(QM_GONGNAMES[i]+':'+g):null; }).filter(Boolean).join('、')});
  qimenGeju(j).forEach(function(r){ d.push(r); });          // 六仪击刑/奇仪入墓/门迫
  d.push({k:'吉凶',v:qimenJudge(j,ask)});
  d.push({k:'应期',v:qimenYingqi(j,ask)});
  return d;
}
/* 奇门应期参考：用神落宫+门宫生克定事机迟速；值符伏吟迟滞、反吟反复（简化实用，供参考） */
function qimenYingqi(j,ask){
  /* 与 scoreQimen / qimenJudge 同一张映射表（三处必须同步，否则互参传 jian/jia/zong 时应期按求财出） */
  var use={cai:'生门',shi:'开门',chu:'开门',guan:'惊门',xue:'景门',he:'六合',hun:'六合',
    jian:'天芮',bing:'天芮',jia:'生门',zong:'开门',sw:'生门'}[ask]||'开门';
  var pos=-1;
  if(/门$/.test(use)){ pos=j.tGates.indexOf(use); }
  else if(QM_GOD.indexOf(use)>-1){ pos=j.tGods.indexOf(use); }
  else { pos=j.tStars.indexOf(use); if(pos<0&&use==='天芮')pos=j.qinPos; }
  if(pos<0) return '用神「'+use+'」未显于天盘，事机未明，暂难定时，宜静候数日再占';
  var gw=QM_GONG_WX[pos], mw=QM_GATE_WX[use];
  var speed='中速', win='约月内可见端倪';
  if(/门$/.test(use)&&gw>=0&&mw!==undefined){
    if((gw+1)%5===mw){ speed='较速'; win='约近日至旬内可见动向'; }
    else if((mw+1)%5===gw){ speed='较缓'; win='约旬至月余方见分晓'; }
    else if((gw+2)%5===mw){ speed='迟滞'; win='事机受制，宜缓至换局（交节）后再看'; }
    else if((mw+2)%5===gw){ speed='急而多阻'; win='事急而反复，宜谋定后动、勿仓促出手'; }
  }
  var extra='';
  if(j.shiftStar===0) extra='；局逢伏吟，事机迟滞，宜守待时';
  else if(j.shiftStar===4) extra='；局逢反吟，事机反复，变数多，宜稳中求变';
  return '用神「'+use+'」临'+QM_GONGNAMES[pos]+'宫，事机'+speed+'，'+win+extra;
}
/* 奇门格局：六仪击刑 / 奇仪入墓 / 门迫（查表判定，只报确证格局） */
function qimenGeju(j){
  // 六仪击刑：甲子戊刑震三、甲戌己刑坤二、甲申庚刑艮八、甲午辛刑离九、甲辰壬/甲寅癸刑巽四（宫索引：艮=6、离=1、震=3、坤=2、巽=0）
  var JI_XING={戊:3,己:2,庚:6,辛:1,壬:0,癸:0};
  // 奇仪入墓：依十干墓库——乙丙戊墓戌(乾)、丁己庚墓丑(艮)、辛壬墓辰(巽)、癸墓未(坤)
  var RU_MU={乙:8,丙:8,丁:6,戊:8,己:6,庚:6,辛:0,壬:0,癸:2};
  var ji=[], mu=[], po=[];
  for(var i=0;i<9;i++){
    if(i===4) continue;                                     // 中五宫不占
    var tq=j.tQis[i], tg=j.tGates[i];
    if(tq&&JI_XING[tq]===i) ji.push(tq+'落'+QM_GONGNAMES[i]+'宫（击刑）');
    if(tq&&RU_MU[tq]===i) mu.push(tq+'落'+QM_GONGNAMES[i]+'宫（入墓）');
    if(tg){ var mw=QM_GATE_WX[tg], gw=QM_GONG_WX[i];
      if(mw!==undefined&&gw>=0&&(mw+2)%5===gw) po.push(tg+'迫于'+QM_GONGNAMES[i]+'宫'); }
  }
  return [
    {k:'六仪击刑',v:ji.length?ji.join('；'):'无'},
    {k:'奇仪入墓',v:mu.length?mu.join('；'):'无'},
    {k:'门迫',v:po.length?po.join('；'):'无'}
  ];
}
function qimenJudge(j,ask){
  /* 与 scoreQimen 同一张映射表：补 jian/jia/zong，避免互参传 jian 时按求财（生门）断语 */
  var use={cai:'生门',shi:'开门',chu:'开门',guan:'惊门',xue:'景门',he:'六合',hun:'六合',
    jian:'天芮',bing:'天芮',jia:'生门',zong:'开门',sw:'生门'}[ask]||'开门';
  var pos=-1, kind='';
  if(/门$/.test(use)){ pos=j.tGates.indexOf(use); kind='门'; }
  else if(QM_GOD.indexOf(use)>-1){ pos=j.tGods.indexOf(use); kind='神'; }
  else { pos=j.tStars.indexOf(use); if(pos<0&&use==='天芮')pos=j.qinPos; kind='星'; }
  var extra='';
  if(j.shiftStar===0) extra+='（值符伏吟，事多迟滞，宜守不宜动）';
  else if(j.shiftStar===4) extra+='（值符反吟，事多反复，易起波澜）';
  if(pos<0) return '用神「'+use+'」未显于天盘，所问之事尚不明朗，宜静观其变'+extra;
  if(kind==='门'){
    var jx=QM_GATE_JX[use]||'平', gw=QM_GONG_WX[pos], mw=QM_GATE_WX[use];
    var rel='';
    if(gw>=0&&mw>=0){
      if((mw+1)%5===gw) rel='，门生宫，事顺但耗自身之力，宜借势而为';
      else if(mw===gw) rel='，门宫比和，事可平稳推进';
      else if((gw+1)%5===mw) rel='，宫生门，得地利相助，事半功倍';
      else if((gw+2)%5===mw) rel='，宫克门为「制」，事有牵制，宜缓图';
      else if((mw+2)%5===gw) rel='，门克宫为「迫」，事急而多阻，宜谨慎';
    }
    /* 门宫关系不利时，收束句须与「制/迫/耗」一致，不可再用「宜乘时进取」自相矛盾 */
    var tail;
    if(/制|迫/.test(rel)) tail=/吉/.test(jx)?'吉门受制迫，吉力打折，此时不宜强进，待门宫相扶之期再举':prosperity(jx);
    else if(rel.indexOf('耗自身')>-1&&/吉/.test(jx)) tail='用神得地，事可为之，宜借势量力、不宜独任强攻';
    else tail=prosperity(jx);
    return '用神「'+use+'」（'+jx+'）临'+QM_GONGNAMES[pos]+'宫'+rel+'。'+tail+extra;
  }
  /* 病星不套「吉门则吉」的通用句式：天芮临宫本身即病象显现，须另给就医口径 */
  if(use==='天芮'){
    var gJx=j.tGates[pos]?(QM_GATE_JX[j.tGates[pos]]||'平'):'平';
    return '用神「天芮」（病星）临'+QM_GONGNAMES[pos]+'宫'+(j.tGates[pos]?'（同宫临'+j.tGates[pos]+'）':'')+'，主病象显现；'
      +(/吉/.test(gJx)?'同宫门吉，病势多可控制，仍宜尽早就医辨证、勿自行判断轻重':'同宫门不吉，宜及早诊治、勿拖延')
      +'；病之所在与轻重须合宫位生克、天心与乙奇再断'+extra;
  }
  return '用神「'+use+'」临'+QM_GONGNAMES[pos]+'宫（'+QM_GONGNAMES[pos]+'宫'+(j.tGates[pos]?'临'+j.tGates[pos]:'')+'），'+prosperity(QM_GATE_JX[j.tGates[pos]]||'平')+extra;
}
function prosperity(jx){ return jx==='大吉'||jx==='吉'?'用神得地，事可为，宜乘时进取':jx==='大凶'?'用神受制，宜退守避锋，勿强求':'用神气平，可成可缓，宜量力而行'; }
/* ================================================================
   大六壬引擎（演示起课）
   ================================================================ */
var LR_TIANGJIANG=['贵人','螣蛇','朱雀','六合','勾陈','青龙','天空','白虎','太常','玄武','太阴','天后'];
var LR_JIANG_JX={'贵人':'吉','螣蛇':'凶','朱雀':'凶','六合':'吉','勾陈':'凶','青龙':'吉','天空':'凶','白虎':'大凶','太常':'吉','玄武':'凶','太阴':'吉','天后':'吉'};
/* 十干寄宫（甲寅 乙辰 丙巳 丁未 戊巳 己未 庚申 辛戌 壬亥 癸丑） */
var LR_JIANGONG={0:2,1:4,2:5,3:7,4:5,5:7,6:8,7:10,8:11,9:1};
/* 昼夜贵人（甲戊庚牛羊、乙己鼠猴乡、丙丁猪鸡位、壬癸兔蛇藏、六辛逢马虎） */
var LR_GUI_DAY=[1,0,11,11,1,0,1,6,3,3];
var LR_GUI_NIGHT=[7,8,9,9,7,8,7,2,5,5];
/* 三刑（伏吟中末传用） */
var LR_XING={0:3,3:0,2:5,5:8,8:2,1:10,10:7,7:1,4:4,6:6,9:9,11:11};
/* 驿马（返吟无克用）：申子辰马在寅、寅午戌马在申、亥卯未马在巳、巳酉丑马在亥 */
function lrHorse(z){ var m={8:2,0:2,4:2,2:8,6:8,10:8,11:5,3:5,7:5,5:11,9:11,1:11}; return m[z]; }
/* 六壬月将：依太阳过宫（12个"中气"换将）：大寒后子、雨水后亥、春分后戌、谷雨酉、小满申、夏至未、大暑午、处暑巳、秋分辰、霜降卯、小雪寅、冬至丑 */
function liurenJiang(y,m,d,hour){
  var jieN=[2,4,6,8,10,12,14,16,18,20,22,24]; // 12个中气（大寒、雨水、春分…冬至）
  var jiangZ=[0,11,10,9,8,7,6,5,4,3,2,1];    // 地支index：大寒后子、雨水后亥、春分后戌、谷雨酉、小满申、夏至未、大暑午、处暑巳、秋分辰、霜降卯、小雪寅、冬至丑
  // 找当日所属节
  var best=-1,bestKey=-1;
  for(var i=0;i<12;i++){
    var n=jieN[i], td=getTerm(y,n);
    if(td<=0)continue;
    var jm=Math.floor((n+1)/2); if(jm<1)jm=1; if(jm>12)jm=12;
    var key=jm*100+td;
    if(key<=m*100+d && key>bestKey){ best=i; bestKey=key; }
  }
  if(best<0){ best=11; } // 1月大寒前归属上一年冬至（月将丑）
  // 精确校核：中气当天若尚未到交气时刻，应归上一中气（同一时辰边界）
  var hh24=(typeof hour==='number'&&isFinite(hour))?hour:12;
  var bJD=jdFromDate(y,m,d)+(hh24-12)/24;
  var nSel=jieN[best], t=termBJD(y,nSel), tj=jdToDate(t);
  if(tj.y===y&&tj.m===m&&tj.d===d&&bJD<t){ best=(best-1+12)%12; }
  return jiangZ[best];
}
/* 发用取法：贼克→比用→涉害（孟仲季定序）；无克返回 null 交遥克/昴星 */
function lrFaYong(ke,tiangan){
  var zk=[], sk=[];
  for(var i=0;i<4;i++){
    var d=ZHI_WX_IDX[ke[i][0]], u=ZHI_WX_IDX[ke[i][1]];
    if((d+2)%5===u) zk.push(i);   // 下贼上
    if((u+2)%5===d) sk.push(i);   // 上克下
  }
  var list=zk.length?zk:sk, method=zk.length?'贼克':'上克下';
  if(!list.length){
    var tg=WXIDX[WX[tiangan]];
    for(var i2=0;i2<4;i2++){ if((ZHI_WX_IDX[ke[i2][1]]+2)%5===tg) return {u:ke[i2][1],method:'遥克(蒿矢)'}; }
    for(var i3=0;i3<4;i3++){ if((tg+2)%5===ZHI_WX_IDX[ke[i3][1]]) return {u:ke[i3][1],method:'遥克(弹射)'}; }
    return null;
  }
  if(list.length===1) return {u:ke[list[0]][1],method:method};
  var same=[];
  for(var j=0;j<list.length;j++){ if((ke[list[j]][0]%2)===(tiangan%2)) same.push(list[j]); }
  var use=same.length?same:list;
  if(use.length===1) return {u:ke[use[0]][1],method:'比用'};
  /* 涉害：上神自落宫顺行遁还本家，计途中受地盘克之数（跋涉受害），受克深者取；
     等深取落宫在孟（寅申巳亥）者，无孟取仲（子卯午酉） */
  function sheHaiDepth(up,dn){ // up=上神(天盘支)，dn=落宫(地盘支)
    var uw=ZHI_WX_IDX[up], cnt=0, z=dn;
    while(z!==up){ if((ZHI_WX_IDX[z]+2)%5===uw) cnt++; z=(z+1)%12; } // 地盘z克上神up
    return cnt;
  }
  var best=-1, depths=[];
  use.forEach(function(i){ var dp=sheHaiDepth(ke[i][1],ke[i][0]); depths.push([i,dp]); if(dp>best)best=dp; });
  var tops=[];
  depths.forEach(function(x){ if(x[1]===best) tops.push(x[0]); });
  if(tops.length===1) return {u:ke[tops[0]][1],method:'涉害'};
  var rank={}; [2,8,5,11].forEach(function(z){rank[z]=0;}); [0,6,3,9].forEach(function(z){rank[z]=1;}); [4,10,1,7].forEach(function(z){rank[z]=2;});
  tops.sort(function(a,b){ return (rank[ke[a][0]]!==undefined?rank[ke[a][0]]:3)-(rank[ke[b][0]]!==undefined?rank[ke[b][0]]:3); });
  return {u:ke[tops[0]][1],method:'涉害(取孟仲)'};
}
function liurenKe(y,m,d,hour,rawHour){
  var hz=hour;                                   // 0-11 时辰
  // 晚子时（23点后，rawHour 传 24 小时制原值）：依全站开关日柱进位，仅影响日柱，月将/时辰不变
  if(zishiAdvance(rawHour===undefined?-1:rawHour)){ var dtl=new Date(y,m-1,d+1); y=dtl.getFullYear(); m=dtl.getMonth()+1; d=dtl.getDate(); }
  var jiangIdx=liurenJiang(y,m,d,hz*2);          // 时辰索引→近似24小时（子=0），用于交气时刻精确校核
  var dz=dayGanZhi(y,m,d), tiangan=dz[0], dizhi=dz[1];
  var offset=((jiangIdx-hz)%12+12)%12;           // 月将加时：天盘神=地盘宫+offset
  var tian=new Array(12);
  for(var g=0;g<12;g++) tian[g]=(g+offset)%12;
  // 四课：干寄宫起，上下递推
  var jg=LR_JIANGONG[tiangan];
  var ke1=[jg,tian[jg]], ke2=[ke1[1],tian[ke1[1]]], ke3=[dizhi,tian[dizhi]], ke4=[ke3[1],tian[ke3[1]]];
  var ke=[ke1,ke2,ke3,ke4];
  // 三传（九宗门：贼克→比用→涉害→遥克→昴星→别责→八专，伏吟返吟优先）
  var chu,zhong,mo,method, fc=lrFaYong(ke,tiangan);
  var uniqKeys=[]; ke.forEach(function(c){ var kk2=c[0]+'_'+c[1]; if(uniqKeys.indexOf(kk2)<0)uniqKeys.push(kk2); });
  var keCnt=uniqKeys.length;                       // 去重后课数（4全/3备/2专）
  var bapzuan=(LR_JIANGONG[tiangan]===dizhi);      // 干寄宫===日支 → 八专日（甲寅丁未己未庚申癸丑）
  var noYaoKe=(fc&&fc.method.indexOf('遥克')>-1);  // 四课不全不取遥克
  var hasKe=(fc&&!noYaoKe);
  if(offset===0){                                 // 伏吟
    if(fc){ chu=fc.u; method='伏吟·'+fc.method; }
    else if(tiangan%2===0){ chu=ke1[1]; method='伏吟·阳日自任'; }
    else { chu=ke3[1]; method='伏吟·阴日自卑'; }
    zhong=LR_XING[chu]; mo=LR_XING[zhong];
  } else if(offset===6){                          // 返吟
    if(fc){ chu=fc.u; method='返吟·'+fc.method; }
    else { chu=lrHorse(dizhi); method='返吟·驿马'; }
    zhong=ke3[1]; mo=ke1[1];
  } else if(bapzuan){                             // 八专：干支同宫止有两课
    chu=tian[LR_JIANGONG[tiangan]];
    if(hasKe){ zhong=tian[chu]; mo=tian[zhong]; method='八专·'+fc.method; }
    else if(tiangan%2===0){ zhong=(chu+1)%12; mo=(chu+2)%12; method='八专·阳日顺推'; }
    else { zhong=(chu+11)%12; mo=(chu+10)%12; method='八专·阴日逆推'; }
  } else if(!hasKe&&keCnt<4){                     // 别责：四课不全三课备，无遥无克
    if(tiangan%2===0){ chu=tian[LR_JIANGONG[(tiangan+5)%10]]; method='别责·阳日(干合上神)'; }
    else { chu=tian[(dizhi+4)%12]; method='别责·阴日(支三合前)'; }
    zhong=tian[LR_JIANGONG[tiangan]]; mo=zhong;
  } else if(fc){
    chu=fc.u; method=fc.method; zhong=tian[chu]; mo=tian[zhong];
  } else {                                        // 昴星
    if(tiangan%2===0){ chu=tian[9]; zhong=ke3[1]; mo=ke1[1]; method='昴星·阳日'; }
    else { chu=((9-offset)%12+12)%12; zhong=ke1[1]; mo=ke3[1]; method='昴星·阴日'; }
  }
  // 天将（贵人所临地盘宫定顺逆）：亥子丑寅卯辰顺、巳午未申酉戌逆
  var dayTime=(hz>=3&&hz<=8);
  var guiZhi=dayTime?LR_GUI_DAY[tiangan]:LR_GUI_NIGHT[tiangan];
  var guiGong=((guiZhi-offset)%12+12)%12;
  var forward=([11,0,1,2,3,4].indexOf(guiGong)>-1);
  var jiangShen=new Array(12);
  for(var k=0;k<12;k++){ jiangShen[((guiZhi+(forward?k:-k))%12+12)%12]=LR_TIANGJIANG[k]; }
  // 十二宫视图（地盘宫：上神+天将）
  var gong=[];
  for(var g2=0;g2<12;g2++){ gong.push({di:ZHI[g2],shang:ZHI[tian[g2]],jiang:jiangShen[tian[g2]]}); }
  return {jiang:ZHI[jiangIdx],jiangIdx:jiangIdx,hz:hz,tiangan:tiangan,dizhi:dizhi,offset:offset,
          tian:tian,gong:gong,ke:ke,chuan:[chu,zhong,mo],method:method,
          guiZhi:ZHI[guiZhi],guiGong:ZHI[guiGong],forward:forward,
          csJiang:[jiangShen[chu],jiangShen[zhong],jiangShen[mo]]};
}
function liurenDuan(k,ask){
  var d=[];
  d.push({k:'月将',v:k.jiang+'（'+ZHI[k.hz]+'时，'+k.jiang+'加'+ZHI[k.hz]+'）'});
  d.push({k:'日辰',v:GAN[k.tiangan]+ZHI[k.dizhi]+'日（'+ZHI[k.dizhi]+'支）'});
  d.push({k:'四课',v:k.ke.map(function(p,i){ return (i+1)+'课'+ZHI[p[0]]+'上'+ZHI[p[1]]; }).join('　')});
  d.push({k:'三传',v:'初传'+ZHI[k.chuan[0]]+'('+k.csJiang[0]+') → 中传'+ZHI[k.chuan[1]]+'('+k.csJiang[1]+') → 末传'+ZHI[k.chuan[2]]+'('+k.csJiang[2]+')，'+k.method+'课'});
  d.push({k:'天将',v:'贵人临'+k.guiGong+'宫，'+(k.forward?'顺行':'逆行')+'布将'});
  d.push({k:'用神',v:liurenAsk(ask)});
  d.push({k:'吉凶',v:liurenJudge(k,ask)});
  return d;
}
function liurenAsk(a){
  var m={cai:'青龙与财爻',hun:'六合与天后',guan:'勾陈官鬼朱雀',chu:'传送驿马',bing:'白虎天医',shi:'玄武天空',ming:'青龙官鬼贵人',jia:'田宅类神'};
  return m[a]||'所问';
}
function liurenJudge(k,ask){
  var cj=LR_JIANG_JX[k.csJiang[0]]||'平';
  var cw=ZHI_WX_IDX[k.chuan[0]], dw=WXIDX[WX[k.tiangan]];
  var relTxt, tone;
  if((cw+1)%5===dw){ relTxt='初传生我（日干），得助而顺'; tone=1; }
  else if(cw===dw){ relTxt='初传与日干比和，事可平顺'; tone=1; }
  else if((cw+2)%5===dw){ relTxt='初传克日干，事多阻逆'; tone=-1; }
  else if((dw+1)%5===cw){ relTxt='我（日干）生初传，事成而耗力'; tone=0; }
  else { relTxt='日干克初传，事虽难而可制'; tone=0; }
  if(cj==='吉') tone+=1; else if(cj==='凶'||cj==='大凶') tone-=1;
  if(ask==='bing'&&cj==='大凶') return '占病，初传临白虎大凶之将，'+relTxt+'，病势宜慎，宜早诊治';
  var base='（'+k.method+'课，三传'+ZHI[k.chuan[0]]+'·'+ZHI[k.chuan[1]]+'·'+ZHI[k.chuan[2]]+'，初传'+k.csJiang[0]+'）';
  return relTxt+'，'+base+((tone>0)?'类神得用，'+askText6(ask)+'可成，宜乘时进取':(tone<0?'用神受制，'+askText6(ask)+'有阻，宜退守待时':'用神气平，'+askText6(ask)+'可成可缓，宜量力而行'));
}
function askText6(a){
  var m={cai:'财运',hun:'婚姻',guan:'官讼',chu:'出行',bing:'疾病',shi:'失物',ming:'功名',jia:'家宅'};
  return m[a]||'所问';
}

/* ================================================================
   小六壬引擎
   ================================================================ */
var XLN=[
  {name:'大安',attr:'大吉',wx:'木',color:'青',dir:'东',desc:'身未动时，主安稳平安顺利。谋事一、五、七，有静止吉祥之象。'},
  {name:'留连',attr:'中凶',wx:'水',color:'黑',dir:'北',desc:'卒未归时，主拖延留滞暗昧。谋事二、八、十，宜迟不宜急。'},
  {name:'速喜',attr:'中吉',wx:'火',color:'红',dir:'南',desc:'人即至时，主快速喜庆吉利。谋事三、六、九，喜事将近。'},
  {name:'赤口',attr:'大凶',wx:'金',color:'白',dir:'西',desc:'官事凶时，主口舌是非争执。谋事四、七、十，凡事宜谨慎。'},
  {name:'小吉',attr:'大吉',wx:'木',color:'绿',dir:'东',desc:'人来喜时，主好事和合喜事。谋事一、五、七，凡事皆和合。'},
  {name:'空亡',attr:'大凶',wx:'土',color:'黄',dir:'中',desc:'音信稀时，主落空无结果。谋事三、六、九，求财莫指望。'}
];
function xiaoliunian(m,d,hour){
  var p1=(m-1)%6, p2=(p1+d-1)%6, p3=(p2+hour)%6;
  return {p1:p1,p2:p2,p3:p3,res:XLN[p3]};
}
/* 小六壬问事分类断语：六宫 × 七事（依《小六壬》占断分类口诀，表驱动） */
var XIAO_ASK={
  '0':{cai:'求财得利，安稳顺手',sw:'失物去不远，在常活动之处可寻',xr:'行人未动身，静候为佳',gs:'官司可和，不宜争执',hun:'婚姻喜近，好事相成',chu:'出行平安，动则皆宜',bing:'病者无碍，调养即安'},
  '1':{cai:'求财迟滞，难有速成',sw:'失物难寻，多在暗中',xr:'行人未归，尚有延误',gs:'官司拖延，久而不决',hun:'婚姻迟延，宜缓不宜急',chu:'出行阻留，改期为宜',bing:'病者缠绵，宜静养缓治'},
  '2':{cai:'求财顺遂，喜气临门',sw:'失物急寻可得，速去寻之',xr:'行人即至，不日便归',gs:'官司了结快，不战而胜',hun:'婚姻成速，喜事将近',chu:'出行顺遂，速去速回',bing:'病者速愈，宜加调护'},
  '3':{cai:'求财破耗，谨防口舌',sw:'失物难寻，防人取走',xr:'行人阻隔，音信难通',gs:'官司凶险，宜和解避讼',hun:'婚姻多口舌，迟而多争',chu:'出行有阻，宜择他日',bing:'病者防反复，宜早诊治'},
  '4':{cai:'求财顺遂，和合得利',sw:'失物在西南方向，可寻',xr:'行人即回，喜信将至',gs:'官司和解，彼此相安',hun:'婚姻和合，两情相悦',chu:'出行大吉，顺利而归',bing:'病者无碍，渐次痊愈'},
  '5':{cai:'求财落空，莫存指望',sw:'失物无望，难以找回',xr:'行人杳无音信，恐有意外',gs:'官司有损，宜避不宜进',hun:'婚姻不成，缘浅莫强求',chu:'出行不利，恐空走一场',bing:'病者反复，宜谨慎看护'}
};
function xiaoAskName(a){ var m={cai:'求财',sw:'失物',xr:'行人',gs:'官司',hun:'婚姻',chu:'出行',bing:'健康'}; return m[a]||'所问'; }
function xiaoAskDuan(x,a){
  var row=XIAO_ASK[x.p3]||{};
  var base=row[a]||XLN[x.p3].desc;
  // 中吉/大凶等属性微调语气，附五行方位指引
  var dir=XLN[x.p3].dir, wx=XLN[x.p3].wx;
  return base+'（宫属'+XLN[x.p3].name+'·'+wx+'·'+dir+'方）';
}

/* ================================================================
   测字引擎
   ================================================================ */
var CZ_LIB={
  '福':['福','有衣有田，福气深厚',9,'财运顺遂，福禄双全'],
  '财':['财','贝才相合，主财',8,'财运可期，宜把握'],
  '喜':['喜','吉兆，主喜事',9,'喜事将近，顺心'],
  '安':['安','家有女则安，平安',9,'平安顺遂，宜安居'],
  '好':['好','女子相合，好事',9,'好事将近，和合'],
  '中':['中','中正居中得势',7,'持中而行，诸事顺'],
  '王':['王','三横一竖，王者之象',9,'尊贵有成，得势'],
  '山':['山','稳重有靠山',8,'有靠山，稳妥'],
  '水':['水','流动财源',7,'财如流水，宜流动'],
  '火':['火','旺而急躁是非',4,'防是非，宜静'],
  '木':['木','生长生机仁',7,'有生机，宜成长'],
  '金':['金','坚固利义',8,'财利坚固'],
  '土':['土','稳定厚重',7,'稳妥厚实'],
  '田':['田','有田富足',8,'田产富足'],
  '口':['口','口舌口才',5,'口舌之事，宜慎言'],
  '心':['心','心思情虑',6,'心绪多思，宜静'],
  '人':['人','得人助人缘',8,'得人相助'],
  '天':['天','高大得势',8,'前程高远'],
  '地':['地','稳定厚实',7,'根基稳固'],
  '大':['大','广大扩展',8,'事业扩展'],
  '小':['小','谦小细节',6,'宜重细节'],
  '来':['来','到来有进',7,'有进益'],
  '去':['去','离去散失',4,'防散失'],
  '门':['门','门户机会',7,'有机会，宜把握'],
  '家':['家','家庭安身',8,'家宅安康'],
  '官':['官','官职官司',5,'官事，宜谨慎'],
  '生':['生','生机兴起',9,'生机勃勃'],
  '吉':['吉','吉祥如意',9,'吉祥如意'],
  '顺':['顺','顺利通达',8,'诸事顺遂'],
  '和':['和','和合美满',9,'家庭和睦，诸事和'],
  '梦':['梦','梦想思虑',6,'心思如梦，宜务实'],
  '龙':['龙','尊贵腾达',9,'前程似锦，得势'],
  '凤':['凤','吉祥高贵',9,'贵气吉祥'],
  '鸿':['鸿','鸿运高照',9,'鸿运当头'],
  '发':['发','发达生发',9,'事业发达'],
  '富':['富','富足丰盈',9,'富足有余'],
  '贵':['贵','尊贵有贵人',8,'得贵人助'],
  '成':['成','成就成功',9,'事业有成'],
  '昌':['昌','昌盛兴旺',9,'家业昌盛'],
  '泰':['泰','安泰通达',9,'安泰顺遂'],
  '康':['康','健康安宁',9,'身体健康'],
  '禄':['禄','福禄之象，衣禄有余',9,'禄在其中，宜守成'],
  '寿':['寿','长久之象，主寿元',7,'宜养生惜福，寿在静养'],
  '印':['印','印信之象，主权柄文书',6,'文书权柄之事，宜守信'],
  '名':['名','夕口相合，主名声',6,'名显于外，宜惜名'],
  '荣':['荣','荣显之象，草木向荣',9,'荣显可期，宜进取'],
  '华':['华','华美之象',8,'华而有实，宜务实'],
  '平':['平','平稳无波',7,'平稳可行，无大起落'],
  '静':['静','安静守成',6,'宜静守，不宜躁动'],
  '雅':['雅','文雅得体',7,'以文雅行事，得人敬'],
  '祥':['祥','吉祥之象',9,'吉祥可期，诸事顺'],
  '如':['如','如意之象',7,'事随心意，宜顺势'],
  '意':['意','心意所向',6,'事在心意，宜先定志'],
  '圆':['圆','圆满之象',8,'圆满可期，宜善始善终'],
  '满':['满','充盈之象',8,'盈满防溢，宜留余'],
  '盛':['盛','旺盛之象',9,'盛极宜守，防亢龙有悔'],
  '败':['败','败退耗散',4,'防破耗，宜退守待时'],
  '坏':['坏','败坏之象',4,'防事败坏，宜修补根基'],
  '有':['有','手持月，主拥有',6,'有所得，宜守'],
  '无':['无','空虚待有',4,'先无后有，宜待时'],
  '利':['利','禾刀相合，主利',7,'有利可图，宜取之有道'],
  '你':['你','人尔相倚，主他人',7,'事在他人，宜借力'],
  '我':['我','手持戈，主自主',7,'自主而为，宜主动'],
  '明':['明','日月相照，主明达',8,'事理明朗，宜决断'],
  '信':['信','人言为信',8,'以信立事，得人托付'],
  '德':['德','德行厚重',9,'以德服人，根基稳固'],
  '新':['新','除旧布新',8,'宜更新改易，旧事可了'],
  '春':['春','万物生发',9,'生机初动，宜起步'],
  '秋':['秋','收敛收藏',7,'宜收成守成，不宜张扬'],
  '冬':['冬','闭藏待春',5,'宜蛰伏蓄势，静待时机'],
  '风':['风','流动无常',6,'事多变，宜顺势'],
  '云':['云','高远缥缈',6,'事尚虚浮，宜落实'],
  '月':['月','阴柔圆满',7,'宜柔进，待月圆之时'],
  '日':['日','光明正大',9,'光明之象，宜公开行事'],
  '路':['路','行路通达',8,'前路可行，宜稳步'],
  '过':['过','过往已去',5,'事已过，宜放下'],
  '回':['回','回转往复',7,'事有回旋，宜迂回'],
  '求':['求','求取之象',6,'有所求，宜诚'],
  '等':['等','等待之象',5,'时机未至，宜耐心'],
  '难':['难','艰难之象',4,'事有阻，宜缓图'],
  '易':['易','变易之象',7,'宜变通，不宜执一']
};

/* 测字所问维度断语表（表驱动，按字库评级取对应一档；未收录字只作参考提示） */
var CZ_ASK={
  cai:{good:'所问财运：正财可期，宜稳中求进，把握眼前机会',mid:'所问财运：平顺无大起落，宜守成、忌冒进',bad:'所问财运：财气有阻，宜守不宜攻，防破耗'},
  shi:{good:'所问事业：事可成，宜主动进取、坚持到底',mid:'所问事业：按部就班可行，宜稳守本分',bad:'所问事业：阻力较多，宜缓图、先固根基'},
  hun:{good:'所问婚姻：缘分和合，宜坦诚相待、顺势推进',mid:'所问婚姻：尚需磨合，宜多沟通少争执',bad:'所问婚姻：易生口舌隔阂，宜缓、宜静待'},
  jian:{good:'所问健康：气机和顺，宜保持作息',mid:'所问健康：暂无大碍，宜劳逸有度',bad:'所问健康：宜早休息、慎起居（传统口诀，非医疗建议）'},
  zong:{good:'所问综合：整体顺遂，宜把握时机、乘势而行',mid:'所问综合：平顺之象，宜守中道、不宜大动',bad:'所问综合：整体有阻，宜退守整顿、待时而动'}
};
function czAskName(a){ var m={cai:'财运',shi:'事业',hun:'婚姻',jian:'健康',zong:'综合'}; return m[a]||'综合'; }

/* ================================================================
   择日引擎
   ================================================================ */
/* 黄历吉神方位（《协纪辨方书》体系，按日干查表）。注意：阳贵神/阴贵神与「天乙贵人」是两套不同的神煞，
   天乙贵人以丑未/子申等支论，阳贵神以未申酉亥等支论，不可混用。
   本表五张（喜神/财神/福神/阳贵/阴贵）经开源历法库 lunar-javascript 逐干枚举核对，10 干全部一致 */
var JF_PALACE={
  xi:['艮','乾','坤','离','巽','艮','乾','坤','离','巽'],
  cai:['艮','艮','坤','坤','坎','坎','震','震','离','离'],
  fu:['坎','坤','乾','巽','艮','坎','坤','乾','巽','艮'],
  yg:['坤','坤','兑','乾','艮','坎','离','艮','震','巽'],
  yin:['艮','坎','乾','兑','坤','坤','艮','离','巽','震']
};
var JF_DIR={艮:'东北',乾:'西北',坤:'西南',离:'正南',巽:'东南',坎:'正北',震:'正东',兑:'正西'};
/* 日煞方位：申子辰日煞南、巳酉丑日煞东、寅午戌日煞北、亥卯未日煞西（日支三合局所冲之方） */
var SHA_DAY={0:'南',1:'东',2:'北',3:'西',4:'南',5:'东',6:'北',7:'西',8:'南',9:'东',10:'北',11:'西'};
function jiFangTxt(g){
  function f(k){ var p=JF_PALACE[k][g]; return p+'（'+JF_DIR[p]+'）'; }
  return '喜神'+f('xi')+'、财神'+f('cai')+'、福神'+f('fu')+'；阳贵神'+f('yg')+'、阴贵神'+f('yin');
}
function zheji(y,m,d,ask){
  var dg=dayGanZhi(y,m,d), g=dg[0],z=dg[1];
  var mz=monthZhiOfSolar(y,m,d);
  var jianchu=['建','除','满','平','定','执','破','危','成','收','开','闭'];
  var jc=jianchu[(z-mz+12)%12];
  var jcGood={建:'平',除:'吉',满:'吉',平:'平',定:'吉',执:'平',破:'凶',危:'凶',成:'吉',收:'吉',开:'吉',闭:'凶'};
  // 建除十二神本日所宜/所忌（《协纪辨方书》通行义例）——与具体日期相关，非固定文案
  var jcYi={建:'出行、赴任、求财',除:'除服、疗病、扫舍',满:'祭祀、祈福、开市',平:'修饰垣墙、平治道涂',定:'冠笄、嫁娶、宴请',执:'捕捉、结网、立约',破:'破屋、坏垣、求医',危:'安床、祭祀、祈福',成:'开市、嫁娶、入学',收:'纳财、进人口、开仓',开:'开市、嫁娶、入学',闭:'筑堤、埋穴、塞穴'};
  var jcJi={建:'动土、开仓',除:'求财、出行',满:'安葬、服药',平:'开渠、栽种',定:'诉讼、远行',执:'开市、搬家',破:'嫁娶、开市',危:'登高、行船',成:'诉讼、破土',收:'开市、远行',开:'安葬、破土',闭:'开市、出行'};
  // 当日神煞（依月支/日干支查得，临盘命中之日方列，非无条件罗列）
  var chong={0:6,1:7,2:8,3:9,4:10,5:11,6:0,7:1,8:2,9:3,10:4,11:5};
  var yuede={0:'壬',4:'壬',8:'壬',2:'丙',6:'丙',10:'丙',3:'甲',7:'甲',11:'甲',1:'庚',5:'庚',9:'庚'}; // 申子辰月壬、寅午戌月丙、亥卯未月甲、巳酉丑月庚
  var tiande={2:'丁',3:'申',4:'壬',5:'辛',6:'亥',7:'甲',8:'癸',9:'寅',10:'丙',11:'乙',0:'巳',1:'庚'};
  var season=(mz===2||mz===3||mz===4)?'春':(mz===5||mz===6||mz===7)?'夏':(mz===8||mz===9||mz===10)?'秋':'冬';
  var tianshe={春:'戊寅',夏:'甲午',秋:'戊申',冬:'甲子'}[season];
  // 值神十二神（月支起青龙顺行：寅申起子、卯酉起寅、辰戌起辰、巳亥起午、子午起申、丑未起戌）
  var zsQi={0:8,1:10,2:0,3:2,4:4,5:6,6:8,7:10,8:0,9:2,10:4,11:6}[mz];
  var zsName=['青龙','明堂','天刑','朱雀','金匮','天德','白虎','玉堂','天牢','玄武','司命','勾陈'];
  var zsIdx=(z-zsQi+12)%12, zs=zsName[zsIdx];
  var zsHd=[0,1,4,5,7,10].indexOf(zsIdx)>=0; // 黄道六神：青龙、明堂、金匮、天德、玉堂、司命
  // 太岁（立春换年）→ 岁破（日支冲太岁）、三煞方（申子辰煞南、寅午戌煞北、亥卯未煞西、巳酉丑煞东）
  var yearZ=preciseMonthYear(y,m,d).gz;
  var sansha=({0:'南',4:'南',8:'南',2:'北',6:'北',10:'北',3:'西',7:'西',11:'西',1:'东',5:'东',9:'东'})[yearZ];
  var sanshaZhi={南:'巳午未',北:'亥子丑',西:'申酉戌',东:'寅卯辰'}[sansha];
  var shen=[];
  if(yuede[mz]===GAN[g]) shen.push('月德');
  if(tiande[mz]===GAN[g]||tiande[mz]===ZHI[z]) shen.push('天德');
  if(tianshe===GAN[g]+ZHI[z]) shen.push('天赦');
  shen.push(zs+'值神·'+(zsHd?'黄道':'黑道'));
  if(chong[mz]===z) shen.push('月破');
  if(chong[yearZ]===z) shen.push('岁破');
  // 裁决：月破/岁破为大凶直断忌；余按 黄道/建除/吉神 计分，正宜负忌零平
  var hasJiShen=shen.indexOf('天德')>=0||shen.indexOf('月德')>=0||shen.indexOf('天赦')>=0;
  var isDaXiong=shen.indexOf('月破')>=0||shen.indexOf('岁破')>=0;
  var score=(zsHd?1:-1)+(jcGood[jc]==='吉'?1:(jcGood[jc]==='凶'?-1:0))+(hasJiShen?1:0);
  var verdict=isDaXiong?'忌':(score>0?'宜':(score<0?'忌':'平'));
  return {g:g,z:z,jc:jc,jcGood:jcGood[jc],yi:jcYi[jc].split('、'),ji:jcJi[jc].split('、'),shen:shen.map(function(s){return s;}),
          jf:jiFangTxt(g),
          richong:'冲'+ZHI_SX[(z+6)%12]+'（'+GAN[(g+6)%10]+ZHI[(z+6)%12]+'）· 煞'+SHA_DAY[z]+'方',
          yiTxt:jcYi[jc],jiTxt:jcJi[jc],sx:ZHI_SX[z],verdict:verdict,sansha:'三煞在'+sansha+'（'+sanshaZhi+'方，即'+({南:'正南及东南、西南',北:'正北及西北、东北',东:'正东及东北、东南',西:'正西及西南、西北'}[sansha])+'一带），'+sansha+'方忌动土、修造',
          askName:({jiaqu:'嫁娶',kaishi:'开市',chuxing:'出行',banjia:'搬家',dongtu:'动土',anzang:'安葬',zong:'祭祀'}[ask]||'通用')};
}

/* ================================================================
   紫微渲染
   ================================================================ */
/* 紫微圆形命盘图（SVG） */
function ziweiChart(b){
  var cx=200,cy=200,Rin=56,Rmid=138,Rout=192;
  var p=['<svg class="chart-svg xjs43" viewBox="0 0 400 400" role="img" aria-label="紫微斗数命盘圆图">'];
  p.push('<circle cx="200" cy="200" r="192" fill="#fdf6e3" stroke="#3a3025" stroke-width="1.2"/>');
  p.push('<circle cx="200" cy="200" r="138" fill="#faf1da" stroke="#3a3025" stroke-width=".7"/>');
  p.push('<circle cx="200" cy="200" r="56" fill="#f3e6c8" stroke="#3a3025" stroke-width=".7"/>');
  var ming=b.ming;
  for(var pos=0;pos<12;pos++){
    var deg=30*pos-90;                 // 中心角（pos0在顶部）
    var a0=(deg-15)*Math.PI/180, a1=(deg+15)*Math.PI/180, am=deg*Math.PI/180;
    var rel=(pos-ming+12)%12;
    var gname=GONGNAMES[rel];
    var isMing=(pos===ming), isShen=(pos===b.shen);
    // 中层星区扇形
    var m0x=cx+Rin*Math.cos(a0),m0y=cy+Rin*Math.sin(a0);
    var o0x=cx+Rmid*Math.cos(a0),o0y=cy+Rmid*Math.sin(a0);
    var o1x=cx+Rmid*Math.cos(a1),o1y=cy+Rmid*Math.sin(a1);
    var m1x=cx+Rin*Math.cos(a1),m1y=cy+Rin*Math.sin(a1);
    p.push('<path d="M'+m0x.toFixed(1)+' '+m0y.toFixed(1)+' L'+o0x.toFixed(1)+' '+o0y.toFixed(1)+' A'+Rmid+' '+Rmid+' 0 0 1 '+o1x.toFixed(1)+' '+o1y.toFixed(1)+' L'+m1x.toFixed(1)+' '+m1y.toFixed(1)+' A'+Rin+' '+Rin+' 0 0 0 '+m0x.toFixed(1)+' '+m0y.toFixed(1)+' Z" fill="'+(isMing?'#c0342a':'#fffbe9')+'" stroke="#3a3025" stroke-width=".7"/>');
    // 宫名（外层，径向）
    var nr=((deg%360)+360)%360; if(nr>90&&nr<270)deg+=180;
    var ox=cx+(Rmid+Rout)/2*Math.cos(am), oy=cy+(Rmid+Rout)/2*Math.sin(am);
    var label=(isMing&&isShen)?'命身':(isMing?'命宫':(isShen?'身宫':gname));
    p.push('<text x="'+ox.toFixed(1)+'" y="'+oy.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="'+(isMing?'#fff':'#3a3025')+'" transform="rotate('+deg+' '+ox.toFixed(1)+' '+oy.toFixed(1)+')">'+label+'</text>');
    // 该宫星曜（中层）
    var starsHere=[];
    for(var i=0;i<14;i++) if(b.stars[i]===pos) starsHere.push(i);
    var tx=cx+(Rin+Rmid)/2*Math.cos(am), ty=cy+(Rin+Rmid)/2*Math.sin(am);
    if(starsHere.length){
      var ss=[];
      starsHere.forEach(function(si){
        var hua=STAR[si]===b.sh.lu?'禄':STAR[si]===b.sh.quan?'权':STAR[si]===b.sh.ke?'科':STAR[si]===b.sh.ji?'忌':'';
        ss.push(STAR[si]+(hua?'·'+hua:''));
      });
      p.push('<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="10.5" font-weight="700" fill="'+(isMing?'#ffe9d0':'#5c4a35')+'" transform="rotate('+deg+' '+tx.toFixed(1)+' '+ty.toFixed(1)+')">'+ss.join(' ')+'</text>');
    }
    // 地支（外缘最外）
    var zx=cx+(Rout+12)*Math.cos(am), zy=cy+(Rout+12)*Math.sin(am);
    p.push('<text x="'+zx.toFixed(1)+'" y="'+zy.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#9a8a70" transform="rotate('+deg+' '+zx.toFixed(1)+' '+zy.toFixed(1)+')">'+GONG[pos]+'</text>');
  }
  // 中心
  p.push('<text x="200" y="194" text-anchor="middle" font-size="15" font-weight="800" fill="#a83228">'+GAN[b.gy]+ZHI[b.gz]+'</text>');
  p.push('<text x="200" y="212" text-anchor="middle" font-size="10" fill="#5c4a35">'+GONG[b.ming]+'宫起 · '+NAYIN_JU_NAMES[b.ju]+'局</text>');
  p.push('</svg>');
  return p.join('');
}

function doZiwei(toRef){
  var y=+el('zw_year').value,m=+el('zw_month').value,d=+el('zw_day').value,h=+el('zw_hour').value;
  if(!y||!m||!d){ toast('请填写完整出生信息'); return; }
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  // 紫微表单为农历年月日，先转公历（闰月由表单选择）
  var zwLeap='0'; try{ zwLeap=(el('zw_leap')&&el('zw_leap').value)||'0'; }catch(e){}
  var sol=lunar2solar(y,m,d,zwLeap==='1');
  if(!sol){ toast('农历日期无效'); return; }
  y=sol.y; m=sol.m; d=sol.d;
  // 真太阳时校正：将地支时辰中点转为24h，校正后再转回地支时辰索引
  var lon=lonOf('zw_lon',114.1);
  var midH=h*2+0.5; // 地支时辰中点(24h)
  var ts=trueSolarHour(y,m,d,midH,lon);
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); y=_sd.y; m=_sd.m; d=_sd.d; } // 跨日：紫微农历日随真太阳时偏移，命盘与时辰同源
  var hzT=hourZhi(ts.h);
  var b=buildZiwei(y,m,d,hzT);
  var rows=ziweiDuan(b);
  var html=head('紫','紫微斗数命盘');
  var zwInfo=[
    {k:'真太阳时校正',v:'东经'+lon+'°，'+ZHI[h]+'时→'+ZHI[hzT]+'时'+(h!==hzT?'（时辰已变）':'（时辰不变）')},
    {k:'生年',v:'农历'+GAN[b.gy]+ZHI[b.gz]+'年（紫微依正月初一换年、农历月按初一换月，八字依立春换年、节气换月——同一公历日在两页可能分属不同年/月，属口径差异）'},
    {k:'农历生日',v:(b.leap?'闰':'')+b.lMonth+'月'+b.lDay+'日'+(b.leap?'（闰月按本月计，主流排盘口径）':'')},
    {k:'五行局',v:NAYIN_JU_NAMES[b.ju]+'局（起限'+b.juN+'岁：五行局数即起限岁，命宫纳音'+b.nayin+'）'},
    {k:'紫微在',v:GONG[b.ziweiPos]+'宫'},
    {k:'命宫',v:'命宫（'+GONG[b.ming]+'）'},
    {k:'身宫',v:GONGNAMES[(b.shen-b.ming+12)%12]+'（'+GONG[b.shen]+'）'}
  ];
  /* 子时早晚口径：紫微表单只到「时辰」，子时跨 23:00-24:00（晚子）与 00:00-01:00（早子）两日，
     本盘一律按早子安日；晚子出生须自行把农历日加一天，否则紫微星与安星日会差一日 */
  if(h===0) zwInfo.push({k:'子时口径',v:'子时含早子（00:00-01:00）与晚子（23:00-24:00）：本盘按早子安日。若为晚子出生，请把农历日加一天再排（八字页/今日运势/合婚/互参已按「归次日」自动处理）'});
  html+='<div class="section">'+sec('命盘信息')+listBlock(zwInfo)+'</div>';
  // 命盘圆图
  html+='<div class="section">'+sec('命盘圆图')+'<div class="chart-wrap">'+ziweiChart(b)+'</div></div>';
  // 十二宫盘：4×4 外圈、中心 2×2 留空（按地支固定方位，命宫随盘移动）
  var ZW_POS=[[4,1],[3,1],[2,1],[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2]];
  html+='<div class="section">'+sec('十二宫星曜')+'<div class="ziwei-wrap"><div class="ziwei-grid">';
  for(var br=0;br<12;br++){
    var gong=br, pal=(gong-b.ming+12)%12;
    var starsHere=[];
    for(var s=0;s<14;s++){ if(b.stars[s]===gong)starsHere.push(s); }
    html+='<div class="zw-cell zw-p'+br+'"><div class="gong">'+GONG[br]+' · '+GONGNAMES[pal]+(pal===0?'（命）':'')+(gong===b.shen?'（身）':'')+'</div>';
    var huaOf=function(nm){ return nm===b.sh.lu?'(禄)':nm===b.sh.quan?'(权)':nm===b.sh.ke?'(科)':nm===b.sh.ji?'(忌)':''; };
    starsHere.forEach(function(si){
      var hua=huaOf(STAR[si]);
      var cls='star'+(si===0||si===6?' main':'')+(hua?' hua':'');
      html+='<div class="'+cls+'">'+STAR[si]+hua+'</div>';
    });
    // 辅星（含四化高亮：昌曲左右可被化科/忌）
    for(var a in b.aux){ if(b.aux[a]===gong){ var hua2=huaOf(a); html+='<div class="star aux'+(hua2?' hua':'')+'">'+a+hua2+'</div>'; } }
    html+='</div>';
  }
  html+='<div class="zw-center"><div class="n">'+NAYIN_JU_NAMES[b.ju]+'局</div><div class="sub">起限 '+b.juN+'岁</div><div class="sub">'+GAN[b.gy]+ZHI[b.gz]+'年生</div></div>';
  html+='</div><div class="zw-side">'+sec('命盘解读')+listBlock(rows.slice(0,3))+'</div></div></div>';
  // 其余断语
  html+='<div class="section">'+sec('分项断语')+listBlock(rows.slice(3))+'</div>';
  // 问事专项
  var ask=(el('zw_ask')&&el('zw_ask').value)||'';
  if(ask){ html+='<div class="section">'+sec('问事专项 · '+({shi:'事业',cai:'财运',hun:'婚姻',jian:'健康',xue:'学业',chu:'出行',guan:'官讼',jia:'家宅'}[ask]||ask))+'<div class="list">'+listRow('所问',ziweiAskDetail(b,ask))+'</div></div>'; }
  // 大限
  var zwGender=(el('zw_gender')&&el('zw_gender').value)||'male';
  var dx=ziweiDaxian(b,zwGender,y);
  html+='<div class="section">'+sec('大限运程（十年一步）')+'<div class="timeline">';
  for(var di=0;di<dx.length;di++){
    var it=dx[di];
    html+='<div class="tl-item"><div class="tl-dot"></div><div class="tl-body"><div class="tl-title">'+it.ji+'宫大限（'+it.ageS+'–'+it.ageE+'岁 / '+it.yearS+'–'+it.yearE+'）</div><div class="tl-sub">星曜：'+(it.stars.length?it.stars.join('、'):'无主星（借对宫）')+(it.hua.length?' · 四化：'+it.hua.join('、'):'')+'</div></div></div>';
  }
  html+='</div></div>';
  // 当前大限与流年宫（2026 视角：大限内逐年行一宫，方向与大限同）
  var curYear2=new Date().getFullYear();
  var curDx=null; for(var ci=0;ci<dx.length;ci++){ if(curYear2>=dx[ci].yearS&&curYear2<=dx[ci].yearE){ curDx=dx[ci]; break; } }
  if(curDx){
    var dir2=((b.gy%2===0&&zwGender==='male')||(b.gy%2===1&&zwGender==='female'))?1:-1;
    var off2=curYear2-curDx.yearS;
    var gongL=(curDx.gong+dir2*off2+120)%12;
    var lStars=[];
    for(var s2=0;s2<14;s2++) if(b.stars[s2]===gongL) lStars.push(STAR[s2]);
    for(var a2 in b.aux) if(b.aux[a2]===gongL) lStars.push(a2);
    var lHua=[];
    if(zwStarGong(b,b.sh.lu)===gongL) lHua.push('化禄');
    if(zwStarGong(b,b.sh.quan)===gongL) lHua.push('化权');
    if(zwStarGong(b,b.sh.ke)===gongL) lHua.push('化科');
    if(zwStarGong(b,b.sh.ji)===gongL) lHua.push('化忌');
    html+='<div class="section">'+sec('当前大限 · '+curYear2+'流年宫')+listBlock([
      {k:'当前大限',v:curDx.ji+'宫（'+curDx.ageS+'~'+curDx.ageE+'岁 / '+curDx.yearS+'~'+curDx.yearE+'年）· 星曜：'+(curDx.stars.length?curDx.stars.join('、'):'无主星（借对宫）')+(curDx.hua.length?' · 四化：'+curDx.hua.join('、'):'')},
      {k:curYear2+'流年宫',v:GONGNAMES[(gongL-b.ming+12)%12]+'宫（大限内顺行第'+(off2+1)+'年）· 星曜：'+(lStars.length?lStars.join('、'):'无主星（借对宫）')+(lHua.length?' · 四化：'+lHua.join('、'):'')}
    ])+'<div class="hint">此块按系统当前年份 '+curYear2+' 计算（跨年后自动更新），与八字页「推演年份」互不影响；要看指定年份请用流年运程模块。</div></div>';
  }
  html+=FOOT;
  show('zw_result',html);
  if(toRef) sendToHucan(y,m,d,h*2);
}

/* 紫微大限：命宫起，阳男阴女顺，阴男阳女逆，每十年一宫 */
function ziweiDaxian(b,gender,birthYear){
  var yangYear = b.gy % 2 === 0; // 阳干年(甲丙戊庚壬)
  var shun = (gender==='male' && yangYear) || (gender==='female' && !yangYear);
  var start=b.juN; // 起运岁
  var items=[];
  for(var i=0;i<8;i++){
    var gong = shun ? (b.ming+i)%12 : (b.ming-i+12*100)%12;
    var ageS=start+i*10, ageE=ageS+9;
    var yearS=birthYear+ageS, yearE=birthYear+ageE;
    var stars=[];
    for(var s=0;s<14;s++) if(b.stars[s]===gong) stars.push(STAR[s]);
    for(var a in b.aux) if(b.aux[a]===gong) stars.push(a);
    // 四化落入此大限宫
    var hua=[];
    if(zwStarGong(b,b.sh.lu)===gong) hua.push('化禄');
    if(zwStarGong(b,b.sh.quan)===gong) hua.push('化权');
    if(zwStarGong(b,b.sh.ke)===gong) hua.push('化科');
    if(zwStarGong(b,b.sh.ji)===gong) hua.push('化忌');
    var ji=GONGNAMES[(gong-b.ming+12)%12];
    items.push({gong:gong,ji:ji,ageS:ageS,ageE:ageE,yearS:yearS,yearE:yearE,stars:stars,hua:hua});
  }
  return items;
}
/* 八字合婚 */
function doHehun(){
  var my=+el('hh_m_year').value,mm=+el('hh_m_month').value,md=+el('hh_m_day').value,mh=+el('hh_m_hour').value;
  var fy=+el('hh_f_year').value,fm=+el('hh_f_month').value,fd=+el('hh_f_day').value,fh=+el('hh_f_hour').value;
  var ve1=validSolar(my,mm,md),ve2=validSolar(fy,fm,fd);
  if(ve1){toast('男方：'+ve1);return;} if(ve2){toast('女方：'+ve2);return;}
  var mlon=lonOf('hh_m_lon',114.1), flon=lonOf('hh_f_lon',120);
  var mts=trueSolarHour(my,mm,md,mh,mlon), fts=trueSolarHour(fy,fm,fd,fh,flon);
  // 真太阳时跨日 → 日期偏移，日柱与时辰一致（与八字单盘口径统一）
  var mdy=my,mdm=mm,mdd=md, fdy=fy,fdm=fm,fdd=fd;
  if(mts.dayOff){ var nd=new Date(Date.UTC(my,mm-1,md)); nd.setUTCDate(nd.getUTCDate()+mts.dayOff); mdy=nd.getUTCFullYear(); mdm=nd.getUTCMonth()+1; mdd=nd.getUTCDate(); }
  if(fts.dayOff){ var nd2=new Date(Date.UTC(fy,fm-1,fd)); nd2.setUTCDate(nd2.getUTCDate()+fts.dayOff); fdy=nd2.getUTCFullYear(); fdm=nd2.getUTCMonth()+1; fdd=nd2.getUTCDate(); }
  /* 晚子时归次日：与八字页同口径（原只做真太阳时跨日，23-24 点出生者日柱在此差一天） */
  var mlz=lateZiDate(mdy,mdm,mdd,mts.h), flz=lateZiDate(fdy,fdm,fdd,fts.h);
  mdy=mlz.y; mdm=mlz.m; mdd=mlz.d; fdy=flz.y; fdm=flz.m; fdd=flz.d;
  var pm=buildBazi(mdy,mdm,mdd,mts.h,'male'), pf=buildBazi(fdy,fdm,fdd,fts.h,'female');
  var score=0, details=[], parts=[];
  // 1 年柱纳音：同纳音或相生 +2，相克 0
  var nym=nayin5(pm.yearG,pm.yearZ), nyf=nayin5(pf.yearG,pf.yearZ);
  var sheng=((WXIDX[nym]+1)%5)===WXIDX[nyf], ke=((WXIDX[nym]+2)%5)===WXIDX[nyf];
  var s1=0;
  if(nym===nyf){s1=2;details.push('纳音根基|年柱纳音同为'+nym+'，根基相同，+2');}
  else if(sheng){s1=2;details.push('纳音根基|男方年纳音'+nym+'生女方'+nyf+'，男益女，+2');}
  else if(ke){details.push('纳音根基|男方年纳音'+nym+'克女方'+nyf+'，根基有损，+0');}
  else{s1=1;details.push('纳音根基|年柱纳音中性（'+nym+'/'+nyf+'），+1');}
  parts.push(['纳音根基',s1,2]); score+=s1;
  // 2 日柱天干五合
  var wuheMap={0:5,1:6,2:7,3:8,4:9,5:0,6:1,7:2,8:3,9:4}; // 甲己乙庚丙辛丁壬戊癸
  var s2=1;
  if(wuheMap[pm.dayG]===pf.dayG){s2=3;details.push('天干相合|日柱天干五合（'+GAN[pm.dayG]+GAN[pf.dayG]+'合），天赐良缘，+3');}
  else{details.push('天干相合|日干无五合（'+GAN[pm.dayG]+'/'+GAN[pf.dayG]+'），+1');}
  parts.push(['天干相合',s2,3]); score+=s2;
  // 3 日柱地支六合/三合/相冲
  var lhMap={0:1,1:0,2:11,3:10,4:9,5:8,6:7,7:6,8:5,9:4,10:3,11:2}; // 子丑寅亥...
  var chong={0:6,1:7,2:8,3:9,4:10,5:11,6:0,7:1,8:2,9:3,10:4,11:5};
  var s3=1;
  if(lhMap[pm.dayZ]===pf.dayZ){s3=2;details.push('地支关系|日支六合（'+ZHI[pm.dayZ]+ZHI[pf.dayZ]+'合），情意相投，+2');}
  else if(chong[pm.dayZ]===pf.dayZ){s3=0;details.push('地支关系|日支相冲（'+ZHI[pm.dayZ]+ZHI[pf.dayZ]+'冲），性格冲突，+0');}
  else{details.push('地支关系|日支无特殊关系，+1');}
  parts.push(['地支关系',s3,2]); score+=s3;
  // 4 五行互补：男方喜用是否为女方旺神，反之亦然（统一取 buildBazi 的 yongWx，避免解析 yongshen 字符串）
  var mYong=pm.yongWx.map(function(x){return WXN[x];}), fYong=pf.yongWx.map(function(x){return WXN[x];});
  var fMax=WXN[pf.wxPower.indexOf(Math.max.apply(null,pf.wxPower))]; // 女方旺神
  var mMax=WXN[pm.wxPower.indexOf(Math.max.apply(null,pm.wxPower))]; // 男方旺神
  var s4=0;
  if(mYong.indexOf(fMax)>=0){s4+=2;details.push('五行互补|男方喜用('+mYong.join('')+')恰为女方旺神('+fMax+')，女补男，+2');}
  if(fYong.indexOf(mMax)>=0){s4+=2;details.push('五行互补|女方喜用('+fYong.join('')+')恰为男方旺神('+mMax+')，男补女，+2');}
  if(s4===0){s4=0.5;details.push('五行互补|五行互补性一般，+0.5');}
  parts.push(['五行互补',s4,4]); score+=s4;
  // 5 十神配对：男命财星(妻星)、女命官星(夫星)
  /* hasShi 经 SHI_GROUP 展开：'财' 已含正财+偏财（原 ||hasShi(pm,'偏财') 冗余删除）；
     '官' 只含正官，女命夫星须兼看七杀，故 ||hasShi(pf,'杀') 保留 */
  var mCai=hasShi(pm,'财'), fGuan=hasShi(pf,'官')||hasShi(pf,'杀');
  var s5=0;
  if(mCai&&fGuan){s5=2;details.push('夫妻星|男有财星(妻星)、女有官星(夫星)，夫妻星明现，+2');}
  else if(mCai||fGuan){s5=1;details.push('夫妻星|一方夫妻星明现，+1');}
  else{details.push('夫妻星|双方夫妻星皆不显，姻缘宜后天经营，+0');}
  parts.push(['夫妻星',s5,2]); score+=s5;
  // 6 紫微互参（命宫主星五行相性 + 四化交集；满分2）
  var pmz=buildZiwei(mdy,mdm,mdd,hourZhi(mts.h)), pfz=buildZiwei(fdy,fdm,fdd,hourZhi(fts.h));
  var ZW_N=['紫微','天机','太阳','武曲','天同','廉贞','天府','太阴','贪狼','巨门','天相','天梁','七杀','破军'];
  var ZW_WX={'紫微':'土','天机':'木','太阳':'火','武曲':'金','天同':'水','廉贞':'火','天府':'土','太阴':'水','贪狼':'水','巨门':'水','天相':'水','天梁':'土','七杀':'金','破军':'水'};
  function zwStarIn(pan,r){ var out=[]; for(var zi=0;zi<14;zi++){ if(pan.stars[zi]===r) out.push(ZW_N[zi]); } return out; }
  var mmz=zwStarIn(pmz,pmz.ming), fming=zwStarIn(pfz,pfz.ming);
  var mhun=zwStarIn(pmz,(pmz.ming+2)%12), fhun=zwStarIn(pfz,(pfz.ming+2)%12);
  var s6=1;
  if(mmz.length&&fming.length){
    var mw=ZW_WX[mmz[0]], fw=ZW_WX[fming[0]], mi=WXIDX[mw], fi=WXIDX[fw];
    if(((mi+1)%5)===fi||((fi+1)%5)===mi){ s6=2; details.push('紫微互参|紫微命宫主星'+mmz.join('/')+'（'+mw+'）与'+fming.join('/')+'（'+fw+'）五行相生，+2'); }
    else if(mi===fi){ s6=1; details.push('紫微互参|紫微命宫主星同五行（'+mw+'/'+fw+'），+1'); }
    else { s6=0; details.push('紫微互参|紫微命宫主星五行相克（'+mw+'克'+fw+'），性格需磨合，+0'); }
  } else { s6=1; details.push('紫微互参|紫微命宫主星未成对，+1'); }
  parts.push(['紫微互参',s6,2]); score+=s6;
  // 四化交集：己方四化星落入对方命宫/夫妻宫为缘深之象
  var shCross=[];
  [['男方',pmz,pfz],['女方',pfz,pmz]].forEach(function(pair){
    [pair[1].sh.lu,pair[1].sh.quan,pair[1].sh.ke,pair[1].sh.ji].forEach(function(sn){
      var siN=ZW_N.indexOf(sn); if(siN<0) return;
      var pos=pair[1].stars[siN];
      if(pos===pair[2].ming){ shCross.push(pair[0]+sn+'化入对方命宫'); }
      else if(pos===((pair[2].ming+2)%12)){ shCross.push(pair[0]+sn+'化入对方夫妻宫'); }
    });
  });
  var hhZw='<div class="row2"><div><b>男方</b><br>命宫主星：'+(mmz.join('、')||'无主星')+'<br>夫妻宫：'+(mhun.join('、')||'无主星')+'</div><div><b>女方</b><br>命宫主星：'+(fming.join('、')||'无主星')+'<br>夫妻宫：'+(fhun.join('、')||'无主星')+'</div></div>'+(shCross.length?'<div class="xjs44">四化交集：'+shCross.join('；')+'（缘深之象）</div>':'');
  // 总分
  var total=Math.round(score*10)/10;
  var level = total>=11 ? {t:'天作之合',c:'good'} : total>=8 ? {t:'良缘可期',c:'good'} : total>=5 ? {t:'中平，需磨合',c:'mid'} : {t:'冲克较多，宜慎',c:'bad'};
  var html=head('婚','八字合婚报告');
  html+='<div class="section">'+sec('合婚评分')+'<div class="score-big"><span class="num">'+total+'</span><span class="max">/15</span> <span class="tag '+tagCls(level.c)+'">'+level.t+'</span></div></div>';
  html+='<div class="section xjs45">'+sec('六维契合雷达图')+hehunRadar(parts)+'</div>';
  html+='<div class="section">'+sec('双方命盘')+'<div class="row2"><div><b>男方</b><br>'+GAN[pm.yearG]+ZHI[pm.yearZ]+' '+GAN[pm.pillars[1].g]+ZHI[pm.pillars[1].z]+' '+GAN[pm.dayG]+ZHI[pm.dayZ]+' '+GAN[pm.pillars[3].g]+ZHI[pm.pillars[3].z]+'<br>日主'+GAN[pm.dayG]+WXN[pm.dw]+(pm.congGe?pm.congGe:(pm.strong?'身旺':'身弱'))+'，喜'+pm.yongshen+'</div><div><b>女方</b><br>'+GAN[pf.yearG]+ZHI[pf.yearZ]+' '+GAN[pf.pillars[1].g]+ZHI[pf.pillars[1].z]+' '+GAN[pf.dayG]+ZHI[pf.dayZ]+' '+GAN[pf.pillars[3].g]+ZHI[pf.pillars[3].z]+'<br>日主'+GAN[pf.dayG]+WXN[pf.dw]+(pf.congGe?pf.congGe:(pf.strong?'身旺':'身弱'))+'，喜'+pf.yongshen+'</div></div></div>';
  html+='<div class="section">'+sec('紫微互参')+hhZw+'</div>';
  html+='<div class="section">'+sec('分项评分')+'<div class="list">';
  for(var i=0;i<details.length;i++){
    var raw=details[i], sep=raw.indexOf('|');
    var pk=sep>0?raw.slice(0,sep):raw.split('，')[0];
    var pv=sep>0?raw.slice(sep+1):raw.split('，').slice(1).join('，');
    html+=listRow(pk,pv);
  }
  html+='</div></div>';
  html+='<div class="section">'+sec('综合建议')+listBlock([
    {k:'结论',v:level.t+'，综合得分'+total+'分（满分15分，八字五维+紫微互参）'},
    {k:'建议',v:total>=8?'双方根基契合、五行互补，宜把握缘分，相互扶持':'命盘冲克处较多，宜多沟通包容，以感情基础为重，可借风水、方位调和'}
  ])+'</div>';
  html+=FOOT;
  show('hh_result',html);
}
/* 合婚六维雷达图（SVG）：parts=[ [名,得分,满分], ... ] */
function hehunRadar(parts){
  var cx=170,cy=160,R=112,n=parts.length;
  function pt(i,r){ var a=(-90+i*360/n)*Math.PI/180; return [(cx+r*Math.cos(a)),(cy+r*Math.sin(a))]; }
  var p=['<svg viewBox="0 0 340 300" role="img" aria-label="合婚六维雷达图" class="xjs46">'];
  // 网格（4层）
  for(var g=1;g<=4;g++){
    var pts=[];
    for(var i=0;i<n;i++){ var q=pt(i,R*g/4); pts.push(q[0].toFixed(1)+','+q[1].toFixed(1)); }
    p.push('<polygon points="'+pts.join(' ')+'" fill="none" stroke-width="0.7" class="xjs32" />');
  }
  // 轴与标签
  for(var i2=0;i2<n;i2++){
    var o=pt(i2,R), v=pt(i2,R*parts[i2][1]/parts[i2][2]);
    p.push('<line x1="'+cx+'" y1="'+cy+'" x2="'+o[0].toFixed(1)+'" y2="'+o[1].toFixed(1)+'" stroke-width="0.7" class="xjs32" />');
    var lx=pt(i2,R+26);
    p.push('<text x="'+lx[0].toFixed(1)+'" y="'+lx[1].toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" class="xjs47">'+parts[i2][0]+'</text>');
    p.push('<text x="'+(lx[0]*0.94+cx*0.06).toFixed(1)+'" y="'+(lx[1]*0.94+cy*0.06).toFixed(1)+'" text-anchor="middle" font-size="9" class="xjs48">'+parts[i2][1]+'/'+parts[i2][2]+'</text>');
  }
  // 数据面
  var dp=[];
  for(var i3=0;i3<n;i3++){ var v3=pt(i3,R*parts[i3][1]/parts[i3][2]); dp.push(v3[0].toFixed(1)+','+v3[1].toFixed(1)); }
  p.push('<polygon points="'+dp.join(' ')+'" fill="rgba(168,50,40,.25)" stroke-width="1.6" class="xjs33" />');
  for(var i4=0;i4<n;i4++){ var v4=pt(i4,R*parts[i4][1]/parts[i4][2]); p.push('<circle cx="'+v4[0].toFixed(1)+'" cy="'+v4[1].toFixed(1)+'" r="3" class="xjs49" />'); }
  p.push('</svg>');
  return p.join('');
}
/* 六爻渲染
   ================================================================ */
function doLiuyao(){
  var a=+el('ly_a').value,b=+el('ly_b').value,c=+el('ly_c').value;
  if(!a||!b||!c){ toast('请填三个数字'); return; }
  var g=liuyaoGua(a,b,c);
  var ask=el('ly_ask').value; g.ask=ask;
  g.gender=el('ly_gender')?el('ly_gender').value:'male';    // 婚姻用神按性别取用
  var nowL=new Date();
  var lyY=+el('ly_year').value, lyM=+el('ly_month').value, lyD=+el('ly_day').value;
  g.dateY=lyY||nowL.getFullYear(); g.dateM=lyM||(nowL.getMonth()+1); g.dateD=lyD||nowL.getDate(); // 月建日辰依起卦日期（可指定，默认当日）
  if((lyY||lyM||lyD)&&!(lyY&&lyM&&lyD)){ toast('起卦日期需年、月、日全部填写，或全部留空；不接受半填日期。'); return; }
  var jx=GUA_JX[g.name]||'中平';
  var html=head('卦','六爻卦象');
  html+='<div class="section">'+sec('本卦 '+g.name+' · <span class="tag '+tagCls(jx)+'">'+jx+'</span>')+'<div class="gua-box"><div class="g-title">'+g.name+' · 属'+g.meta.wx+'宫 · 世'+g.meta.shi+'应'+g.meta.ying+' · 卦身'+ZHI[guaShenOf(g)]+'</div>';
  var nj=liuyaoNajia(g);
  // 六神：以起卦日期日干定（与月建日辰同一日期口径）
  var dayGan = dayGanZhi(g.dateY,g.dateM,g.dateD)[0];
  var ls=liuyaoLiushen(dayGan);
  for(var i=5;i>=0;i--){                       // 自上爻(6)向下渲染至初爻(1)，爻序自下而上符合传统
    var isYang=g.yang[i]===1;
    var dongYao=(i+1)===g.dong;
    var wei=(i+1)===g.meta.shi?'世':(i+1)===g.meta.ying?'应':'';
    var nji=nj[i];
    html+='<div class="yao"><div class="yao-mark">'+(isYang?'<div class="yang-line"></div>':'<div class="yin-line"><span></span><span></span></div>')+(dongYao?'<span class="dong">动</span>':'')+'</div><div class="info"><b>'+(i+1)+'爻</b> '+nji.qin+'·'+nji.zhi+nji.wx+(isYang?' 阳':' 阴')+(dongYao?'（动）':'')+'</div><div class="liushen">'+ls[i]+'</div>'+(wei?'<div class="weili">'+wei+'</div>':'')+'</div>';
  }
  html+='</div></div>';
  // 变卦（含六亲）
  html+='<div class="section">'+sec('变卦 '+g.bianName+' · 动爻变化')+'<div class="gua-box"><div class="g-title">'+g.bianName+' · 为事之结果</div><div class="list">'+listRow('动爻变化',liuyaoBianDuan(g))+'</div></div></div>';
  html+='<div class="section">'+sec('断卦')+listBlock(liuyaoDuan(g))+'</div>';
  html+='<div class="section">'+sec('所问')+listBlock([{k:'断语',v:duanLiuyao(ask,g.name,jx)}])+'</div>';
  html+=FOOT;
  show('ly_result',askEcho('ly_q')+html);
}
function duanLiuyao(ask,name,jx){
  var askName={cai:'财运',shi:'事业',hun:'婚姻',jian:'健康',xing:'出行',sw:'失物',qita:'其他'}[ask]||'所问';
  if(jx.indexOf('吉')>-1) return askName+'：卦象吉利，主'+askName+'顺遂，宜把握时机。';
  if(jx.indexOf('凶')>-1||jx.indexOf('险')>-1) return askName+'：卦象凶险，宜谨慎行事，防'+askName+'受阻。';
  return askName+'：卦象平顺，需耐心经营，'+askName+'稳步推进。';
}
function randomLiuyao(){
  /* 一事不二占：同一事反复起卦（尤其随机起卦）易得互相矛盾的卦，传统上一事一占、以初卦为准 */
  toast('随机起卦：一事不二占，同一事以初卦为准，反复求卦反致心乱');
  el('ly_a').value=Math.floor(Math.random()*9)+1;
  el('ly_b').value=Math.floor(Math.random()*9)+1;
  el('ly_c').value=Math.floor(Math.random()*9)+1;
  doLiuyao();
}

/* ================================================================
   梅花渲染
   ================================================================ */
function doMeihuaNum(){
  var other=el('mh_result'); if(other){ other.innerHTML=''; other.classList.add('hidden'); }
  var n1=+el('mh_n1').value, n2=+el('mh_n2').value, n3=+el('mh_n3').value;
  if(!n1||!n2||!n3){ toast('请填写三个数（1-999）'); return; }
  var g=meihuaNumGua(n1,n2,n3);
  var ask=el('mh_ask2').value;
  var html=head('梅','梅花易数 · 报数起卦');
  html+='<div class="section">'+sec('本卦 '+g.name+' · '+g.dong+'爻动')+'<div class="gua-box"><div class="g-title">'+g.name+'（'+n1+'数'+(n1%8===0?8:n1%8)+'为上卦，'+n2+'数'+(n2%8===0?8:n2%8)+'为下卦，'+n3+'数'+(n3%6===0?6:n3%6)+'爻动）</div></div>'
    +'<div class="list">'+listRow('互卦',g.huName)+listRow('变卦',g.bianName)
    +listRow('体卦',BAGUA_N[g.ti]+'（'+BAGUA_WX[g.ti]+'）')+listRow('用卦',BAGUA_N[g.yong]+'（'+BAGUA_WX[g.yong]+'）')+'</div></div>';
  html+='<div class="section">'+sec('断卦')+listBlock(meihuaDuan(g))+'</div>';
  html+='<div class="section">'+sec('所问（'+askName2(ask)+'）')+listBlock([{k:'断语',v:meihuaAskDuan(g,ask)}])+'</div>';
  html+=FOOT;
  show('mh_num_result',askEcho('mh_q2')+html);
}
function doMeihua(){
  var other=el('mh_num_result'); if(other){ other.innerHTML=''; other.classList.add('hidden'); }
  var year=+el('mh_year').value,m=+el('mh_month').value,d=+el('mh_day').value,h=+el('mh_hour').value;
  if(!year||!m||!d){ toast('请填写信息'); return; }
  var g=meihuaGua(year,m,d,h);
  var ask=el('mh_ask').value;
  var html=head('梅','梅花易数');
  html+='<div class="section">'+sec('本卦 '+g.name+' · '+g.dong+'爻动')+'<div class="gua-box"><div class="g-title">'+g.name+'</div></div>'
    +'<div class="list">'+listRow('互卦',g.huName)+listRow('变卦',g.bianName)
    +listRow('体卦',BAGUA_N[g.ti]+'（'+BAGUA_WX[g.ti]+'）')+listRow('用卦',BAGUA_N[g.yong]+'（'+BAGUA_WX[g.yong]+'）')+'</div></div>';
  html+='<div class="section">'+sec('断卦')+listBlock(meihuaDuan(g))+'</div>';
  html+='<div class="section">'+sec('所问（'+askName2(ask)+'）')+listBlock([{k:'断语',v:meihuaAskDuan(g,ask)}])+'</div>';
  html+=FOOT;
  show('mh_result',askEcho('mh_q')+html);
}
function mhNow(){
  var d=new Date(), sl=solar2lunar(d.getFullYear(),d.getMonth()+1,d.getDate());
  /* 年支随「农历年」（正月初一换年），与同页农历月/日同源；原用 sl.gzYear（立春换年）——
     春节与立春之间的窗口会得出「新年支 + 腊月」的混合口径，且与多法互参的梅花起卦年支不一致 */
  el('mh_year').value=yearGanZhi(sl.lYear)[1]+1;
  el('mh_month').value=sl.lMonth;
  el('mh_day').value=sl.lDay;
  el('mh_hour').value=hourZhi(d.getHours())+1;
  toast('已按当前时间填入农历年月日时（年支数='+el('mh_year').value+'）');
  doMeihua();
}

/* ================================================================
   奇门渲染
   ================================================================ */
/* 奇门九宫飞盘图（SVG） */
function qimenChart(j){
  // 九宫位置：巽4 离9 坤2 / 震3 中5 兑7 / 艮8 坎1 乾6
  // 显示坐标（3x3 grid）
  /* 宫索引→grid位置，统一取全局 QM_GONG_XY（宫序 巽离坤/震中兑/艮坎乾 行优先） */
  var gongXY=QM_GONG_XY;
  var cellW=120, cellH=80, offX=10, offY=10;
  var p=['<svg class="chart-svg xjs50" viewBox="0 0 380 260">'];
  p.push('<rect x="0" y="0" width="380" height="260" fill="#fdf6e3" rx="4"/>');
  var gongName=['巽四','离九','坤二','震三','中五','兑七','艮八','坎一','乾六'];
  for(var i=0;i<9;i++){
    var gx=offX+gongXY[i].x*cellW, gy=offY+gongXY[i].y*cellH;
    p.push('<rect x="'+gx+'" y="'+gy+'" width="'+cellW+'" height="'+cellH+'" fill="'+(i===4?'#f3e6c8':'#fffbe9')+'" stroke="#3a3025" stroke-width="0.8"/>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+14)+'" text-anchor="middle" font-size="11" fill="#6b5d4f" font-weight="700">'+gongName[i]+'</text>');
    if(i===4){ p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+cellH/2+4)+'" text-anchor="middle" font-size="13" fill="#a83228">'+j.qis[4]+'</text>'); continue; }
    var gd=j.tGods[i]||'', st=j.tStars[i]||'', gt=j.tGates[i]||'', tq=j.tQis[i]||'', dq=j.qis[i]||'';
    p.push('<text x="'+(gx+6)+'" y="'+(gy+28)+'" font-size="9" fill="#7a6a52">'+gd+'</text>');
    p.push('<text x="'+(gx+cellW-6)+'" y="'+(gy+28)+'" text-anchor="end" font-size="10" fill="#a83228" font-weight="700">'+st+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+48)+'" text-anchor="middle" font-size="11" fill="#2a5d3a" font-weight="600">'+gt+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+66)+'" text-anchor="middle" font-size="12" fill="#3a3025" font-weight="700">'+tq+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+76)+'" text-anchor="middle" font-size="8" fill="#999">地'+dq+'</text>');
  }
  p.push('</svg>');
  return p.join('');
}
function doQimen(){
  var y=+el('qm_year').value,m=+el('qm_month').value,d=+el('qm_day').value,h=+el('qm_hour').value;
  if(!y||!m||!d){ toast('请填写信息'); return; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); return; }
  // 真太阳时校正（与八字/紫微同口径）；晚子进位由 qimenJu 内 zishiAdvance 依校正后小时判定
  var lon=lonOf('qm_lon',120);
  var ts=trueSolarHour(y,m,d,h,lon);
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); y=_sd.y; m=_sd.m; d=_sd.d; } // 跨日：起局日期随真太阳时偏移，日柱与时辰同源
  h=ts.h;
  var pai=(el('qm_pai')&&el('qm_pai').value)||'zhuan';
  var j=(pai==='fei')?qimenJuFei(y,m,d,h):qimenJu(y,m,d,h);
  var ask=el('qm_ask').value;
  var html=head('遁','奇门遁甲（'+(pai==='fei'?'飞盘 · 演示级':'转盘')+'）');
  if(pai==='fei') html+='<div class="hint">飞盘奇门各家对禽星寄宫、中宫起法分歧较大，本工具为演示级实现，细节仅供参照，严谨排盘请以宗派定本为准。</div>';
  else html+='<div class="hint">转盘为主用盘；门迫/击刑/入墓为查表简判（仅列可确证的格局），与其他排盘工具可能有细节出入，供参考。</div>';
  html+='<div class="section">'+sec((j.yang?'阳遁':'阴遁')+j.ju+'局 · '+j.jieName+'·'+(['上','中','下'][j.yuan])+'元')
    +'<div class="qm-head">旬首'+j.xunName+'（遁'+j.xunYi+'）　值符'+j.zhiFuStar+'　值使'+j.zhiShiGate+'　'+j.shigan+ZHI[j.hz]+'时</div>'
    +'<div class="qm-grid">';
  for(var i=0;i<9;i++){
    if(i===4){ html+='<div class="qm-cell qm-center"><div class="qm-pos">中五</div><div class="qm-qi">'+j.qis[4]+'</div><div class="qm-di">寄坤二宫</div></div>'; continue; }
    var st=j.tStars[i], gt=j.tGates[i], gd=j.tGods[i];
    html+='<div class="qm-cell"><div class="qm-pos">'+QM_GONGNAMES[i]+'宫</div>'
      +(gd?'<div class="qm-god">'+gd+'</div>':'')
      +(st?'<div class="qm-star">'+st+'</div>':'')
      +(gt?'<div class="qm-gate">'+gt+'</div>':'')
      +'<div class="qm-qi">'+j.tQis[i]+'<span class="qm-di">地:'+j.qis[i]+'</span></div>'
      +'</div>';
  }
  html+='</div></div>';
  // 九宫飞盘图
  html+='<div class="section">'+sec('九宫飞盘图')+qimenChart(j)+'</div>';
  html+='<div class="section">'+sec('断局')+listBlock(qimenDuan(j,ask))+'</div>';
  html+=FOOT;
  show('qm_result',askEcho('qm_q')+html);
}

/* ================================================================
   大六壬渲染
   ================================================================ */
function doLiuren(){
  var y=+el('lr_year').value,m=+el('lr_month').value,d=+el('lr_day').value,hRaw=+el('lr_hour').value;
  if(!y||!m||!d){ toast('请填写信息'); return; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); return; }
  var oy=y,om=m,od=d; // 保留原始起课日期，供结果页展示校正三步
  // 真太阳时校正：时辰索引→中点24h→校正→回时辰索引（与八字/紫微同口径）
  var lon=lonOf('lr_lon',120);
  var midH=(hRaw===23?23.5:hRaw*2+0.5);   // 晚子(23)取23:30中点；原写 23*2+0.5=46.5，归一化后变成次日22:30（亥时），日柱/月将/天地盘全错
  var ts=trueSolarHour(y,m,d,midH,lon);
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); y=_sd.y; m=_sd.m; d=_sd.d; } // 跨日：起课日期随真太阳时偏移，日柱与月将同源
  var h=hourZhi(ts.h);
  var raw24=(ts.h>=23)?23:Math.floor(ts.h);       // 晚子判断用24h原值
  var k=liurenKe(y,m,d,h,raw24);
  var ask=el('lr_ask').value;
  var html=head('壬','大六壬');
  // 时间口径三步展示：原输入 → 真太阳时校正 → 最终起课日柱/月将
  var origTxt=hRaw===23?'晚子23:00-1:00':(hRaw===0?'子时(23-1)':ZHI[hRaw]+'时('+pad2(hRaw*2-1)+'-'+pad2(hRaw*2+1)+')');
  var tsTxt=pad2(Math.floor(ts.h))+':'+pad2(Math.round((ts.h-Math.floor(ts.h))*60));
  var dgz=dayGanZhi(y,m,d);
  html+='<div class="section">'+sec('时间口径')+listBlock([
    {k:'原输入',v:oy+'-'+om+'-'+od+' '+origTxt},
    {k:'真太阳时',v:tsTxt+'（经度'+lon+'°）'+(ts.dayOff?'，跨日'+(ts.dayOff>0?'+1':'-1'):'')},
    {k:'最终起课',v:y+'-'+m+'-'+d+' '+GAN[dgz[0]]+ZHI[dgz[1]]+'日 · '+k.jiang+'加'+ZHI[k.hz]+'时'}
  ])+'</div>';
  html+='<div class="section">'+sec('天地盘（'+k.jiang+'加'+ZHI[k.hz]+'时）')+'<div class="lr-grid">';
  var LR_LAYOUT=[5,6,7,8,4,-1,-1,9,3,-1,-1,10,2,1,0,11];
  var chuanSet={}; ['初','中','末'].forEach(function(t,i){ chuanSet[k.chuan[i]]=t; });
  for(var c=0;c<16;c++){
    var zi=LR_LAYOUT[c];
    if(zi<0){ html+='<div class="lr-cell lr-c"></div>'; continue; }
    var gg=k.gong[zi], badge=chuanSet[gg.shang]?'<span class="lr-chuan">'+chuanSet[gg.shang]+'</span>':'';
    html+='<div class="lr-cell"><div class="lr-j">'+gg.jiang+'</div><div class="lr-s">'+gg.shang+badge+'</div><div class="lr-d">'+gg.di+'</div></div>';
  }
  html+='</div></div>';
  html+='<div class="section">'+sec('断课')+listBlock(liurenDuan(k,ask))+'</div>';
  html+=FOOT;
  show('lr_result',askEcho('lr_q')+html);
}

/* ================================================================
   小六壬渲染
   ================================================================ */
/* 今日运势：今日日柱 × 命主日柱（六合/六冲/六害/十神/五行喜忌）+ 当日黄历宜忌；规则驱动可复算 */
/* 日支互动基础表（全站运势口径）：六合/六冲/六害/六破/三刑·自刑/天干五合
   六害：子未、丑午、寅巳、卯辰、申亥、酉戌；六破：子酉、丑辰、寅亥、卯午、巳申、未戌
   三刑：寅巳申（恃势）、丑戌未（无恩）组内任意两支相见为刑；子卯互刑（无礼）；自刑：辰午酉亥 */
var HZ6={0:1,1:0,2:11,3:10,4:9,5:8,6:7,7:6,8:5,9:4,10:3,11:2};
var CH6={0:6,1:7,2:8,3:9,4:10,5:11,6:0,7:1,8:2,9:3,10:4,11:5};
var HAI6={0:7,7:0,1:6,6:1,2:5,5:2,3:4,4:3,8:11,11:8,9:10,10:9};
var PO6={0:9,9:0,1:4,4:1,2:11,11:2,3:6,6:3,5:8,8:5,7:10,10:7};
function isXing(a,b){ if(a===b) return a===4||a===6||a===9||a===11; var g1={2:1,5:1,8:1},g2={1:1,10:1,7:1}; if(g1[a]&&g1[b]) return true; if(g2[a]&&g2[b]) return true; return (a===0&&b===3)||(a===3&&b===0); }
function xingName(a,b){ if(a===b) return '自刑'; var g1={2:1,5:1,8:1},g2={1:1,10:1,7:1}; if(g1[a]&&g1[b]) return '恃势之刑'; if(g2[a]&&g2[b]) return '无恩之刑'; return '无礼之刑'; }
function ganHe(g1,g2){ return (g1+5)%10===g2; }  // 天干五合：甲己、乙庚、丙辛、丁壬、戊癸
/* 旬空（空亡）：依日柱定旬——旬首甲之支=(z-g+12)%12，旬内余下两支为空。锚点：甲子旬戌亥空、甲戌旬申酉空、甲申旬午未空 */
function xunKongZhi(g,z){ var x0=(z-g+36)%12; return [(x0+10)%12,(x0+11)%12]; }
/* 彭祖百忌（《玉匣记》通行本固定口诀，无流派争议。锚点：甲子日=甲不开仓/子不问卜、戊午日=戊不受田/午不苫盖） */
var PZ_GAN=['甲不开仓，财物耗散','乙不栽植，千株不长','丙不修灶，必见灾殃','丁不剃头，头必生疮','戊不受田，田主不祥','己不破券，二比并亡','庚不经络，织机虚张','辛不合酱，主人不尝','壬不泱水，更难提防','癸不词讼，理弱敌强'];
var PZ_ZHI=['子不问卜，自惹祸殃','丑不冠带，主不还乡','寅不祭祀，神鬼不尝','卯不穿井，水泉不香','辰不哭泣，必主重丧','巳不远行，财物伏藏','午不苫盖，屋主更张','未不服药，毒气入肠','申不安床，鬼祟入房','酉不宴客，醉坐颠狂','戌不吃犬，作怪上床','亥不嫁娶，不利新郎'];
/* 今日/本月/未来7日共用：读表单建命主盘；非法输入 toast 并返回 null */
function jyBirth(){
  var y=+el('jy_year').value,m=+el('jy_month').value,d=+el('jy_day').value,h=+el('jy_hour').value;
  // 小时须显式校验：type=number 可被输入越界值（如 99），空串判断拦不住 → h=NaN/越界时 trueSolarHour 回退、zishiAdvance 失效，年月柱按时辰回退值、时柱按子时，全链静默错盘
  if(!y||!m||!d||el('jy_hour').value===''||!isFinite(h)||h<0||h>23){ toast('请填写完整出生信息（含出生时刻 0-23，子时填0）'); return null; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); return null; }
  var lon=lonOf('jy_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  var py=y,pm=m,pd=d;
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); py=_sd.y; pm=_sd.m; pd=_sd.d; }
  /* 晚子时归次日：与 doBazi 同走 zishiAdvance（原漏此步，真太阳时23-24点出生者的命主日柱比八字页差一天，日柱/十神/喜用/紫微全链皆偏） */
  if(zishiAdvance(ts.h)){ var nz=new Date(Date.UTC(py,pm-1,pd)); nz.setUTCDate(nz.getUTCDate()+1); py=nz.getUTCFullYear(); pm=nz.getUTCMonth()+1; pd=nz.getUTCDate(); }
  var p=buildBazi(py,pm,pd,ts.h,el('jy_gender').value);   // 真太阳时已在此前校正，无需再传已废弃的 lon 参数
  p.bY=py; p.bM=pm; p.bD=pd;   // 记录校正后的出生年月日，供「当前大运」定位
  return {p:p, gender:el('jy_gender').value, dayOff:ts.dayOff, tsH:ts.h, dst:ts.dst};   // y/m/d 原始输入不再返回（各入口用 p.bY/bM/bD 或所评日期，防同名不同义）
}
/* 当前所处大运（依出生年月日与所评日期计周岁，扣起运岁数定步；未起运返回 idx=-1） */
function dayunAt(p,ty,tm,td){
  if(!p||!p.bY||!p.dayun||!p.dayun.length) return null;
  var months=(ty-p.bY)*12+(tm-p.bM)-(td<p.bD?1:0);
  var startM=p.qiyun*12+(p.qiyunMon||0);
  if(months<startM) return {idx:-1,label:p.qiyun+'岁'+(p.qiyunMon||0)+'个月起运',g:-1,z:-1};
  var idx=Math.floor((months-startM)/120);
  if(idx>p.dayun.length-1) idx=p.dayun.length-1;
  var dy=p.dayun[idx];
  return {idx:idx,label:dy.label,g:dy.g,z:dy.z};
}
/* 某公历日对命主 p 的日运评分：日支互动（合→冲→刑→伏吟→害→破）+日干十神/五合+喜用+黄历+流年支；今日/未来7日共用同一口径 */
function jyDayEval(p,ty,tm,td,gender){
  var sl=solar2lunar(ty,tm,td,12);   // 传时刻(午时)使月柱/年柱按精确交节切分，与 buildBazi 同口径（原日期级，交节当天年/月柱可能差一柱）
  if(!sl){
    /* lunar table 仅覆盖 1900-01-31 之后；之前的日子（如 1900-01-01~30）用独立干支公式兜底，
       不影响吉凶评分（评分用日柱十神+互动，lYear/lMonth 仅显示用近似值） */
    var ddA=dayGanZhi(ty,tm,td);
    var gzY=toGanZhi(ty-4);
    var t3=getTerm(ty,3); if(Date.UTC(ty,tm-1,td)<Date.UTC(ty,1,t3)) gzY=toGanZhi(ty-5);
    var fn=getTerm(ty,tm*2-1);
    var mz0=tm%12, mzS=(td>=fn)?mz0:((mz0-1+12)%12);
    var gzM=GAN[monthGan(GAN.indexOf(gzY.charAt(0)),mzS)]+ZHI[mzS];
    sl={lYear:ty-1,lMonth:((tm-1+11)%12)+1,lDay:td,isLeap:false,leapMonth:0,gzYear:gzY,gzMonth:gzM,gzDay:GAN[ddA[0]]+ZHI[ddA[1]],_approx:true};   // 1900-01-31 前无农历对照，月/日为粗算，展示须标「约」
  }
  var gzY=sl.gzYear, gzM=sl.gzMonth;
  var gzD=String(sl.gzDay), dgn=GAN.indexOf(gzD.charAt(0)), dz=ZHI.indexOf(gzD.charAt(1));   // sl 两个分支都保证 gzDay 非空，原 else 兜底与重复 ddA 声明为死代码
  var zhe=zheji(ty,tm,td,'zong');   // ask 仅影响 askName，本处不用其文案，传 'zong' 保持语义
  var dw=p.dw, lw5=WXIDX[WX[dgn]], lz5=WXIDX[WX[GAN.indexOf(HIDDEN[dz][0])]];
  /* 五行序 木0火1土2金3水4：生=(x+1)%5、克=(x+2)%5。原判断把印/食伤、官杀/财整体写反，
     会出现「己土对辛金日主」被判食伤（实为印）、与同页十神栏（偏印）自相矛盾 */
  function wgr(rel){ if(rel===dw) return '比'; if((rel+1)%5===dw) return '印(生我)'; if((rel+4)%5===dw) return '食伤(我生)'; if((rel+2)%5===dw) return '官杀(克我)'; return '财(我克)'; }
  // 喜用神今日匹配（统一取 buildBazi 的 yongWx/jiWx，含从格/专旺，避免按 strong 重算导致取反）
  var yongIdx=p.yongWx, jiIdx=p.jiWx;
  function isYong(w){ return yongIdx.indexOf(w)>=0; } function isJi(w){ return jiIdx.indexOf(w)>=0; }
  var ganYong=isYong(lw5), ganJi=isJi(lw5), zhiYong=isYong(lz5), zhiJi=isJi(lz5);
  /* 今日喜/忌五行列表：勿与命局 p.jiWx（喜忌索引数组）混名，改名 todayYiWx/todayJiWx 防维护时误用 */
  var todayYiWx=[],todayJiWx=[];
  if(ganYong) todayYiWx.push(WXN[lw5]+'(干)'); if(zhiYong) todayYiWx.push(WXN[lz5]+'(支)');
  if(ganJi) todayJiWx.push(WXN[lw5]+'(干)'); if(zhiJi) todayJiWx.push(WXN[lz5]+'(支)');
  var useTxt=p.congGe?('命局属'+p.congGe+'，顺其旺势取用：喜'+p.yongWx.map(function(x){return WXN[x];}).join('、')+'，忌'+p.jiWx.map(function(x){return WXN[x];}).join('、'))
    :(p.strong?'身旺喜泄克耗(食伤财官杀)、忌印比':'身弱喜生扶(印比)、忌泄克耗');
  var xiji='今日干'+WXN[lw5]+'为日主之'+wgr(lw5)+'，今日支'+WXN[lz5]+'为日主之'+wgr(lz5)+'；'+useTxt
    +(todayYiWx.length?'。今日五行【'+todayYiWx.join('、')+'】为喜用，宜顺势进取':'')
    +(todayJiWx.length?'；【'+todayJiWx.join('、')+'】为忌，宜避讳收敛':'');
  var vScore=0, vd=[], det=[];
  /* 日支互动：合/冲各自独立互斥；刑/害/破/伏吟可并见（如寅巳既刑又害，传统同断），独立累计不再 else-if 短路——
     原单值 rel 只报优先级最高一种，刑害并见日漏报害（与 hunEval① 口径对齐） */
  var rels=[], heDaiXing=false;
  if(HZ6[p.dayZ]===dz){
    heDaiXing=isXing(p.dayZ,dz)||HAI6[p.dayZ]===dz||PO6[p.dayZ]===dz;   // 巳申/寅亥等合中带刑破（合处逢刑，先合后变）
    if(heDaiXing){ vScore+=1; vd.push('今日日支与你的日支'+ZHI[p.dayZ]+ZHI[dz]+'六合，但合中带'+(isXing(p.dayZ,dz)?'刑':(HAI6[p.dayZ]===dz?'害':'破'))+'，缘合而根基不稳，先合后变之象'); det.push('互动+1'); }
    else { vScore+=2; vd.push('今日日支与你的日支'+ZHI[p.dayZ]+ZHI[dz]+'六合，和合顺遂'); det.push('互动+2'); }
    rels.push('合');
  }
  else if(CH6[p.dayZ]===dz){ vScore-=2; rels.push('冲'); vd.push('今日日支'+ZHI[dz]+'冲你的日支'+ZHI[p.dayZ]+'，易有动荡变动'+(isXing(p.dayZ,dz)?('；与日支又相刑（'+xingName(p.dayZ,dz)+'），冲刑并见，动静加倍，尤忌争执与远行'):'')); det.push('互动-2'); }
  else {
    if(dz===p.dayZ&&!isXing(p.dayZ,dz)){ vScore-=0.5; rels.push('伏吟'); vd.push('今日日支与你的日支伏吟（同为'+ZHI[dz]+'），事多反复、心绪起伏，宜静守蓄力'); det.push('互动-0.5'); }
    if(isXing(p.dayZ,dz)){ vScore-=1.5; rels.push('刑'); vd.push('今日日支'+ZHI[dz]+'与你的日支'+ZHI[p.dayZ]+'相刑（'+xingName(p.dayZ,dz)+'），防无谓是非争执、磕碰小恙，宜忍让戒躁'); det.push('互动-1.5'); }
    if(HAI6[p.dayZ]===dz){ vScore-=1; rels.push('害'); vd.push('今日日支'+ZHI[dz]+'害你的日支'+ZHI[p.dayZ]+'，防暗损口舌'); det.push('互动-1'); }
    if(PO6[p.dayZ]===dz){ vScore-=0.5; rels.push('破'); vd.push('今日日支'+ZHI[dz]+'与你的日支'+ZHI[p.dayZ]+'相破，防小事龃龉、财物小损'); det.push('互动-0.5'); }
    if(!rels.length){ rels.push('平'); vd.push('今日日支与你的日支无冲合刑害，平稳'); det.push('互动0'); }
  }
  /* rel 供「今日建议」取主建议：多关系并见时取最重者（冲>刑>害>破>合>伏吟>平） */
  var rel=(rels.indexOf('冲')>-1)?'冲':(rels.indexOf('刑')>-1?'刑':(rels.indexOf('害')>-1?'害':(rels.indexOf('破')>-1?'破':(rels.indexOf('合')>-1?'合':(rels.indexOf('伏吟')>-1?'伏吟':'平')))));
  var ss=shishen(p.dayG,dgn);
  /* 十神只论吉神/凶神本性（吉+0.5/凶-0.5），喜忌由下方 ym 独立计——
     原写法 ssW 以「五行喜忌」为纲（喜用干吉神+1、忌神干凶神-1）再叠加 ym，「干为喜用/忌神」被计两次，评分虚高虚低 */
  var shenType={'正官':'ji','正印':'ji','正财':'ji','食神':'ji','偏财':'ji','七杀':'xiong','伤官':'xiong','劫财':'xiong','偏印':'xiong','比肩':'mid'};
  var stype=shenType[ss]||'mid', ssW=(stype==='ji'?0.5:(stype==='xiong'?-0.5:0));
  if(ssW!==0){ vScore+=ssW; vd.push('今日天干'+GAN[dgn]+'为你的'+ss+(ssW>0?'（吉神临干，加分）':'（凶神临干，减分）')); det.push('十神'+ssW); }
  else { vd.push('今日天干'+GAN[dgn]+'为你的'+ss+'（中性十神，不加不减）'); }   // 中性十神也须明示，否则「互动」行看起来像漏了天干
  if(ganHe(p.dayG,dgn)){
    vScore+=1;
    if(gender==='male'&&(ss==='正财'||ss==='偏财')) vd.push('今日天干'+GAN[dgn]+'与你的日主'+GAN[p.dayG]+'相合（财星来合我），财缘自来、亦利感情人缘');
    else if(gender==='female'&&(ss==='正官'||ss==='七杀')) vd.push('今日天干'+GAN[dgn]+'与你的日主'+GAN[p.dayG]+'相合（官星来合我），贵人扶持、亦利感情事业');
    else vd.push('今日天干'+GAN[dgn]+'与你的日主'+GAN[p.dayG]+'相合，人缘和顺、易得人相助');
    det.push('五合+1');
  }
  var ym=(ganYong?1:0)+(zhiYong?1:0)-(ganJi?1:0)-(zhiJi?1:0);
  if(ym>0){ vScore+=ym; vd.push('今日喜用当值，身心顺遂、做事有底'); }
  else if(ym<0){ vScore+=ym; vd.push('今日忌神当值，宜低调蓄力、避忌行之五行'); }
  else { vd.push('今日干支喜忌相当（一喜一忌），总体持平，宜取长避短'); }   // 干喜支忌/干忌支喜时原无任何说明，与 xiji 明细对不上
  det.push('喜用'+ym);
  if(zhe.verdict==='宜'){ vScore+=1; vd.push('黄历判宜，锦上添花'); }
  else if(zhe.verdict==='忌'){ vScore-=1; vd.push('黄历判忌，宜避讳行事'); }
  var ygz=ZHI.indexOf(gzY.charAt(1));
  if(HZ6[ygz]===dz){ vScore+=1; vd.push('今日支与流年支'+ZHI[ygz]+'六合，承流年之气'); }
  else if(CH6[ygz]===dz){ vScore-=1; vd.push('今日支冲流年支'+ZHI[ygz]+'，年内此日小有动荡'); }
  else if(isXing(ygz,dz)||HAI6[ygz]===dz){ vScore-=0.5; vd.push('今日支'+ZHI[dz]+'与流年支'+ZHI[ygz]+'相'+(isXing(ygz,dz)?'刑':'害')+'，年内此日防暗耗口舌'); }
  else if(PO6[ygz]===dz){ vScore-=0.25; vd.push('今日支'+ZHI[dz]+'与流年支'+ZHI[ygz]+'相破，年内此日防小事龃龉'); }
  /* 旬空参与评分：今日支落命主日柱旬空，谋事易虚、成中有败（原仅在提示行展示，不扣分） */
  var xkD=xunKongZhi(p.dayG,p.dayZ);
  if(xkD[0]===dz||xkD[1]===dz){ vScore-=0.5; vd.push('今日日支'+ZHI[dz]+'落你日柱旬空，事易虚、成中有败，宜守成勿强求'); det.push('旬空-0.5'); }
  /* 岁运基线：日运须放在「当前大运 + 流年」背景下读——同一命盘行喜用运与行忌神运，同日吉凶不应相同。
     大运干支各 ±0.5、流年干 ±0.5（流年支已由合冲体现，不重复计）；未起运不叠大运。 */
  var dy=dayunAt(p,ty,tm,td), dySc=0, lySc=0;
  if(dy&&dy.g>=0){
    var dyG5=WXIDX[WX[dy.g]], dyZ5=WXIDX[WX[GAN.indexOf(HIDDEN[dy.z][0])]];
    dySc=(isYong(dyG5)?0.5:isJi(dyG5)?-0.5:0)+(isYong(dyZ5)?0.5:isJi(dyZ5)?-0.5:0);
  }
  var lyg=GAN.indexOf(gzY.charAt(0)), ly5=WXIDX[WX[lyg]];
  lySc=isYong(ly5)?0.5:isJi(ly5)?-0.5:0;
  if(dySc!==0){
    vScore+=dySc;
    vd.push('当前行'+GAN[dy.g]+ZHI[dy.z]+'运，运'+(dySc>0?'干支为喜用，整体助力':'干支为忌神，整体耗力'));
    det.push('大运'+dySc);
  }
  if(lySc!==0){
    vScore+=lySc;
    vd.push('流年'+gzY+'，年干'+GAN[lyg]+'为'+(lySc>0?'喜用，承年运之助':'忌神，年运略压'));
    det.push('流年'+lySc);
  }
  var vLevel=vScore>=2?'吉':(vScore>-2?'平':'凶'); // 阈值原为 吉>=3 / 凶<-1：实测整年吉仅约10%、凶42%，吉凶与阈值不对称，改为对称带 ±2
  /* 感情综评随日运一次算好返回，今日/7日/前运三处共用，避免各入口重复调用 hunEval 后参数变动而不同步 */
  return {sl:sl,gzY:gzY,gzM:gzM,gzD:gzD,dgn:dgn,dz:dz,zhe:zhe,lw5:lw5,lz5:lz5,yongIdx:yongIdx,ss:ss,xiji:xiji,vScore:vScore,vd:vd,vLevel:vLevel,ym:ym,rel:rel,rels:rels,heDaiXing:heDaiXing,dayun:dy,dySc:dySc,lySc:lySc,lyg:lyg,hun:hunEval(p,dz,dgn,gender)};
}
/* 桃花运判定（咸池，依《三命通会》）：以日支查桃花位，结合「今日日支是否当值/与日支合冲」及命局喜忌定吉凶。
   判「旺」须三查俱足：①命局本带桃花 ②桃花支非命中忌神 ③命局无支冲桃花；缺一则降为「动」（忌神/逢冲者属桃花劫）。
   dz 为被评之日日支；抽为纯函数以便任意「命主×日支」组合可测。 */
function taoEval(p,dz){
  var tz=TAO[p.dayZ]!==undefined?TAO[p.dayZ]:-1;
  var nTao=0,wallTao=false,zhiTao=false;
  for(var ti=0;ti<4;ti++){ if(p.pillars[ti].z===tz){ nTao++; if(ti===2) zhiTao=true; else wallTao=true; } }
  var hongluan={0:'卯',1:'寅',2:'丑',3:'子',4:'亥',5:'戌',6:'酉',7:'申',8:'未',9:'午',10:'巳',11:'辰'};
  var tianxi={0:'酉',1:'申',2:'未',3:'午',4:'巳',5:'辰',6:'卯',7:'寅',8:'丑',9:'子',10:'亥',11:'戌'};
  var hlz=ZHI.indexOf(hongluan[p.yearZ]), txz=ZHI.indexOf(tianxi[p.yearZ]);
  var hasHongluan=hlz>=0&&(p.pillars[0].z===hlz||p.pillars[1].z===hlz||p.pillars[2].z===hlz||p.pillars[3].z===hlz);
  var hasTianxi=txz>=0&&(p.pillars[0].z===txz||p.pillars[1].z===txz||p.pillars[2].z===txz||p.pillars[3].z===txz);
  var manyTao=(nTao>=2||hasHongluan||hasTianxi);
  function taoFace(z){ var m={0:'身形挺拔修长、眉目清秀如画、气质温婉清雅，偏清丽书卷气',3:'五官精致立体、肤色白皙、气质冷艳干练、清贵而有距离感',6:'明艳大方、肤色红润、热情健谈、气场明亮有感染力，偏外向明丽',9:'清秀灵动、肤白细腻、眼神明亮带水光、气质聪慧含蓄，偏内敛温柔'}; return m[z]||'气质端正、落落大方'; }
  var rank,txt,caution=false,ct=null;
  if(tz>=0&&dz===tz){
    /* 桃花当值须三查：①命局本带桃花 ②桃花支非忌神 ③命局无支冲桃花 */
    var tz5=WXIDX[WX[GAN.indexOf(HIDDEN[tz][0])]];
    var taoJi=p.jiWx.indexOf(tz5)>=0;
    var taoChong=false,taoHe=false;
    for(var tj=0;tj<4;tj++){ var bz=p.pillars[tj].z; if(CH6[bz]===tz) taoChong=true; if(HZ6[bz]===tz) taoHe=true; }
    if(taoJi||taoChong){
      rank='动'; caution=true; ct='ji';
      txt='今日地支'+ZHI[dz]+'虽为你的桃花位，但'+(taoJi?'此支属你的忌神':'')+(taoJi&&taoChong?'，且':'')+(taoChong?'命局中有支相冲，桃花力散':'')+'——多为虚情应酬或露水情缘，宜守心自持，勿因情误事';
    }
    else if(nTao>0){
      rank='旺';
      txt='今日地支'+ZHI[dz]+'是你的桃花位，且命局本带桃花'+(taoHe?'、又被命局合住':'')+'，桃花当值有力，人缘与异性缘易得关注；所遇桃花对象多'+taoFace(tz);
      if(manyTao){ txt+=(zhiTao&&wallTao?'——且你命局墙内、墙外桃花皆备，今日缘动不止一处，正缘与露水须分辨，宜把持分寸':(wallTao?'——你另有墙外偏桃花，今日缘多需自持，勿见缘即许':'——你命带红鸾/天喜，桃花有喜庆之象，可顺势把握')); }
      else { txt+='；宜主动社交、易遇有缘人'; }
    }
    else {
      rank='动';
      txt='今日地支'+ZHI[dz]+'为你的桃花位，流日引动桃花，异性缘与人际易有起色；惟你命局本无桃花，此缘多属一时际遇，宜主动经营，不必强求';
    }
  }
  /* 全部分支必须在同一个 if/else if/else 链里，否则 A2 里设的 rank='旺'
     会被后面的独立 if/else 兜底覆盖为平（曾因此 bug 导致好桃花分支永远不触发）；
     B2 的进入条件必须含「今日支与桃花支确有冲合害破关系」——若只写 tz>=0，
     因桃花位对任何命主恒存在，B3/B4 将成永远执行不到的死代码（曾致合夫妻宫/冲红鸾日全判平） */
  else if(tz>=0&&(CH6[dz]===tz||HZ6[dz]===tz||HAI6[dz]===tz||PO6[dz]===tz||isXing(dz,tz))){
    var taoRel='';
    if(CH6[dz]===tz) taoRel='冲';
    else if(HZ6[dz]===tz) taoRel='合';
    else if(HAI6[dz]===tz) taoRel='害';
    else if(PO6[dz]===tz) taoRel='破';
    else taoRel='刑';
    rank='动';
    if(taoRel==='冲'){
      caution=true; ct='chong';
      txt='今日支'+ZHI[dz]+'冲你的桃花位('+ZHI[tz]+')，桃花被冲散，感情动荡、易有波折或分手之象，宜冷静处理、勿因情绪做决定';
      /* 桃花位与红鸾/天喜同支时，冲桃花即冲喜星——原 else-if 链使 B3 喜星被冲永不报出 */
      if(hlz>=0&&CH6[dz]===hlz) txt+='；且冲你命中红鸾('+ZHI[hlz]+')，喜星同伤，感情变故之象更重';
      else if(txz>=0&&CH6[dz]===txz) txt+='；且冲你命中天喜('+ZHI[txz]+')，喜星同伤，感情变故之象更重';
    } else if(taoRel==='刑'){
      caution=true; ct='xing';
      txt='今日支'+ZHI[dz]+'刑你的桃花位('+ZHI[tz]+')，桃花逢刑（无礼之刑），感情易有纠葛是非、因情生烦，宜守分寸';
    } else if(taoRel==='害'){
      caution=true; ct='hai';
      txt='今日支'+ZHI[dz]+'害你的桃花位('+ZHI[tz]+')，感情有暗损或口舌是非，防第三者介入或暧昧难明';
    } else if(taoRel==='破'){
      caution=true; ct='po';
      txt='今日支'+ZHI[dz]+'破你的桃花位('+ZHI[tz]+')，感情易有裂痕或小事龃龉，宜多加沟通、勿硬扛';
    } else {
      /* 合桃花位 ≠ 主动缘：若今日冲夫妻宫则合不住；若今日同时合夫妻宫，桃花聚合+姻缘和合双喜临门，升格为旺（与 hunEval 合桃花+0.5/合夫妻宫+1.5 同口径） */
      if(CH6[p.dayZ]===dz){
        rank='动'; caution=true; ct='hechong';
        txt='今日支'+ZHI[dz]+'合桃花但同时冲夫妻宫，姻缘合而不聚、动荡不安，感情有变之象';
      } else if(HZ6[p.dayZ]===dz){
        rank='旺';
        txt='今日支'+ZHI[dz]+'既合你的桃花位('+ZHI[tz]+')、又合你的夫妻宫('+ZHI[p.dayZ]+')，桃花聚合、姻缘和合双喜临门，利表白、约会与推进关系，宜主动把握';
      } else {
        txt='今日支'+ZHI[dz]+'合你的桃花位('+ZHI[tz]+')，异性缘有所聚集，但合住不代表长久，须看双方合得来再进一步';
      }
    }
  }
  /* 红鸾/天喜被今日冲（与 tz 独立，命主无桃花也可成立，故单独 else if） */
  else if((hlz>=0&&CH6[dz]===hlz)||(txz>=0&&CH6[dz]===txz)){
    rank='动'; caution=true; ct='xixing';
    var which=hlz>=0&&CH6[dz]===hlz?'红鸾':'天喜';
    txt='今日支'+ZHI[dz]+'冲你命中'+which+'('+ZHI[which==='红鸾'?hlz:txz]+')，喜星被冲散，感情易有变故或喜事受阻，宜低调处理';
  }
  else if(tz>=0 && (HZ6[p.dayZ]===dz||CH6[p.dayZ]===dz||isXing(p.dayZ,dz)||HAI6[p.dayZ]===dz||PO6[p.dayZ]===dz||dz===p.dayZ)){
    rank='动';
    /* 夫妻宫互动全关系：六合优先（与 hunEval① 对齐——寅亥合破并见、巳申刑合破三见皆从合论），
       非合时再按冲/刑/害/破定动荡；伏吟（今日支=日支）主缠绵反复、守旧多忧，中性偏弱不标烂桃花 */
    var palRel=HZ6[p.dayZ]===dz?'六合':(CH6[p.dayZ]===dz?'相冲':(isXing(p.dayZ,dz)?'相刑':(HAI6[p.dayZ]===dz?'相害':(PO6[p.dayZ]===dz?'相破':'伏吟'))));
    var isChongPalgong=(palRel!=='六合'&&palRel!=='伏吟');
    if(isChongPalgong){ caution=true; ct='gong'; }
    /* 六合亦须查合中带刑破（巳申/寅亥）：缘合而根基不稳，提示先合后变（与 hunEval①/jyDayEval 同口径） */
    var heXingPo=(palRel==='六合')&&(isXing(p.dayZ,dz)||HAI6[p.dayZ]===dz||PO6[p.dayZ]===dz);
    txt=(palRel==='伏吟'?'今日日支与你命主日支（夫妻宫）伏吟，感情易缠绵反复、旧事重提，宜静守不宜大动':'今日日支与你命主日支（夫妻宫）'+palRel+'，感情宫受引动'+(isChongPalgong?'，人际情感皆动荡，易有波折龃龉或分手之象，宜冷静处理、勿情绪化':(heXingPo?'，但合中带刑/破，缘合而根基不稳、易先合后变，宜见好就收、勿过度投入':'，人际际遇增多、感情易有变化，宜把握分寸')))+(manyTao?(wallTao?'；你命带墙外偏桃花，今日易有多方缘起，宜专一勿贪':'；你命带红鸾/天喜，此动或带喜庆'):'');
  }
  else { var hzIn=nTao>0; txt=(hzIn?'命局自带桃花（'+ZHI[tz]+'现于命盘'+(wallTao?'且主墙外桃花，人缘本旺':'')+'），今日人缘平稳、感情底子好，宜顺势经营':'今日未见桃花引动，感情平稳，宜专注当下，不强求'); rank='平'; }
  // 好烂桃花标签：caution（忌神/逢冲）=烂桃花、当值有力=好桃花、引动=缘动、无引动=平稳（供展示层直接标注，与判定同源防两处写偏）
  return {rank:rank,txt:txt,caution:caution,cautionType:ct,tz:tz,nTao:nTao,wallTao:wallTao,zhiTao:zhiTao,manyTao:manyTao,label:(caution?'烂桃花':(rank==='旺'?'好桃花':(rank==='动'?'缘动':'平稳')))};
}
/* 感情·婚姻综合判定（男以财为妻、女以官为夫，依《渊海子平》《三命通会》）：
   感情不顺/分手的命理信号通常不止一个，单看桃花或单看夫妻宫都容易漏判。本函数汇总所有感情相关维度加权合成——
     ① 夫妻宫（日支）被今日 冲/刑/害/破 → 重象（冲最重-2，害-1.5，刑-1，破-0.5）
     ② 今日冲/害/破命主桃花支 → 桃花劫信号（-1.5）
     ③ 今日冲红鸾/天喜 → 喜星被冲，感情破裂征兆（-1.5）
     ④ 今日冲原局财/官星（男财=妻、女官=夫） → 缘分之星被冲（-1）
     ⑤ 男命：今日天干为财且为忌 → 身弱不胜财，感情负担（-0.5）
        女命：今日天干为官且为忌 → 官多身弱，感情压力（-0.5）
     ⑥ 今日合夫妻宫/合桃花 → 和合信号（+1/+0.5）
     ⑦ 今日桃花当值有力 → 好缘分（+1/+0.5）
     ⑧ 天干五合且为缘星（男财女官）→ 缘星来合日主，缘定之象（+1.5）；非缘星五合（+0.5）
     ⑨ 今日支合红鸾/天喜 → 喜神被合起，喜事聚集（+0.5）——原只罚冲喜星、漏奖合喜星
     ⑩ 缘星透干且为喜用 → 感情缘动（+0.5）——原只罚缘星为忌、漏奖缘星为喜
   多个负面信号叠合总分 ≤-2 即判「感情动荡」，多个正面信号叠合总分 ≥+2 判「感情顺遂」，其余为平。
   纯函数，不针对特定日期写硬编码，通用覆盖所有「命主×日干支」组合。 */
function hunEval(p,dz,dgn,gender){
  var signals=[];    // {txt,score}
  var dayZ=p.dayZ;
  /* ① 夫妻宫（日支）互动：冲/合各自独立互斥；刑/害/破可并见（如寅巳既刑又害——无恩之刑兼六害，
     传统同断），故三者独立累计，不再 else-if 短路（原写法漏算寅巳日的害，导致刑害并见日评分偏低） */
  var palaceHurt=false;
  if(CH6[dayZ]===dz){ signals.push({txt:'今日日支'+ZHI[dz]+'冲你夫妻宫('+ZHI[dayZ]+')，感情根基动荡，易有波折或分手之象',score:-2}); palaceHurt=true; }
  else if(HZ6[dayZ]===dz){
    /* 六合优先，但须查合中带刑破（巳申刑合破三见、寅亥合破并见）：合处逢刑主先合后变，缘合而根基不稳——
       原一律 +1.5 不报刑破，这类日子被判得比实际更吉 */
    var hxp=isXing(dayZ,dz)?'刑':(HAI6[dayZ]===dz?'害':(PO6[dayZ]===dz?'破':''));
    if(hxp){ signals.push({txt:'今日日支'+ZHI[dz]+'合你夫妻宫('+ZHI[dayZ]+')，但'+ZHI[dayZ]+ZHI[dz]+'合中带'+hxp+'，缘合而根基不稳，易先合后变',score:0.5}); palaceHurt=true; }
    else signals.push({txt:'今日日支'+ZHI[dz]+'合你夫妻宫('+ZHI[dayZ]+')，夫妻宫被合动——未婚主感情萌动和合之事，已婚主夫妻恩爱，感情状态易有变化',score:1.5});
  }
  else {
    /* 伏吟（今日支=日支）：非自刑支主感情缠绵反复、守旧多忧（-0.5）；辰午酉亥自刑走下方刑支（-1） */
    if(dz===dayZ&&!isXing(dayZ,dz)) signals.push({txt:'今日日支'+ZHI[dz]+'与你夫妻宫伏吟，感情易缠绵反复、旧事重提，宜静守不宜大动',score:-0.5});
    if(isXing(dayZ,dz)){ signals.push({txt:'今日日支'+ZHI[dz]+'刑你夫妻宫('+ZHI[dayZ]+')，防口角是非、摩擦争执',score:-1}); palaceHurt=true; }
    if(HAI6[dayZ]===dz){ signals.push({txt:'今日日支'+ZHI[dz]+'害你夫妻宫('+ZHI[dayZ]+')，有暗损或暧昧难明',score:-1.5}); palaceHurt=true; }
    if(PO6[dayZ]===dz){ signals.push({txt:'今日日支'+ZHI[dz]+'破你夫妻宫('+ZHI[dayZ]+')，感情易有裂痕或小事龃龉',score:-0.5}); palaceHurt=true; }
  }
  /* ② 桃花支互动（不重复 taoEval A 分支的「今日=桃花位当值」，只补 B2 型的「今日与原局桃花的冲合害破」） */
  var tz=TAO[dayZ];
  if(tz!==undefined && tz>=0){
    if(CH6[dz]===tz) signals.push({txt:'今日日支'+ZHI[dz]+'冲你桃花位('+ZHI[tz]+')，桃花被冲散，易有感情动荡',score:-1.5});
    else if(HAI6[dz]===tz) signals.push({txt:'今日日支'+ZHI[dz]+'害你桃花位('+ZHI[tz]+')，感情有暗损或第三者介入之象',score:-1.5});
    else if(PO6[dz]===tz) signals.push({txt:'今日日支'+ZHI[dz]+'破你桃花位('+ZHI[tz]+')，感情易有裂痕',score:-1});
    else if(HZ6[dz]===tz) signals.push({txt:'今日日支'+ZHI[dz]+'合你桃花位('+ZHI[tz]+')，异性缘聚集，但合住不代表长久',score:0.5});
    /* 桃花逢刑（子卯无礼之刑），主感情纠葛、因色生非 */
    if(isXing(dz,tz)) signals.push({txt:'今日日支'+ZHI[dz]+'刑你桃花位('+ZHI[tz]+')，桃花逢刑，感情易有纠葛是非',score:-1});
  }
  /* ③ 红鸾/天喜被今日冲 */
  var hongluan={0:'卯',1:'寅',2:'丑',3:'子',4:'亥',5:'戌',6:'酉',7:'申',8:'未',9:'午',10:'巳',11:'辰'};
  var hlz=ZHI.indexOf(hongluan[p.yearZ]);
  var txz=(hlz>=0)?((hlz+6)%12):-1;
  if(hlz>=0&&CH6[dz]===hlz) signals.push({txt:'今日日支'+ZHI[dz]+'冲你命主红鸾('+ZHI[hlz]+')，喜星被冲散，感情易有变故',score:-1.5});
  if(txz>=0&&CH6[dz]===txz) signals.push({txt:'今日日支'+ZHI[dz]+'冲你命主天喜('+ZHI[txz]+')，喜星被冲散，感情易有变故',score:-1.5});
  /* ④ 冲原局财/官星（男以财为妻、女以官为夫）——遍历四柱找财/官星被今日支冲。
     跳过日支（pi=2）：日支即夫妻宫，其冲/刑/害/破已由规则①计分，星宫同支不重复扣（原日支坐财/官时被 ①+④ 双重扣分至-3） */
  var mateWx=(gender==='male')?(p.dw+2)%5:(p.dw+3)%5; // 男财=我克，女官=克我
  var mateName=(gender==='male')?'财星':'官星';
  for(var pi=0;pi<4;pi++){
    if(pi===2) continue;
    var pl=p.pillars[pi];
    var gWx=WXIDX[WX[pl.g]];
    var zWx=WXIDX[WX[GAN.indexOf(HIDDEN[pl.z][0])]];
    var posName=['年支','月支','日支','时支'][pi];
    if((gWx===mateWx||zWx===mateWx) && CH6[dz]===pl.z) signals.push({txt:'今日日支'+ZHI[dz]+'冲你命局'+mateName+'（'+ZHI[pl.z]+'位于'+posName+'），缘分之星被冲，感情易有动荡',score:-1});
    /* 缘星被刑/害/破同断（原只查冲，漏戌害酉财、子破酉财等） */
    else if((gWx===mateWx||zWx===mateWx) && (isXing(pl.z,dz)||HAI6[pl.z]===dz||PO6[pl.z]===dz)) signals.push({txt:'今日日支'+ZHI[dz]+(isXing(pl.z,dz)?'刑':(HAI6[pl.z]===dz?'害':'破'))+'你命局'+mateName+'（'+ZHI[pl.z]+'位于'+posName+'），缘分之星受损，感情易有暗耗',score:-0.5});
  }
  /* ⑤ 今日天干财/官且为忌神（身弱财多/官多身弱） */
  var ssNow=shishen(p.dayG,dgn);
  var mateJi=(gender==='male')?((ssNow==='正财'||ssNow==='偏财')&&p.jiWx.indexOf(mateWx)>=0):((ssNow==='正官'||ssNow==='七杀')&&p.jiWx.indexOf(mateWx)>=0);
  if(mateJi) signals.push({txt:'今日天干'+GAN[dgn]+'为你的'+mateName+'且为忌神，'+(gender==='male'?'身弱不胜财，感情易成负担':'官多身弱，感情易有压力')+'，宜慎思',score:-0.5});
  /* ⑧ 天干五合且为缘星（男财女官）：缘星来合日主为缘定之象（《渊海子平》男合财女合官主婚缘）；
     非缘星五合亦主人缘和合。复用全局 ganHe（甲己/乙庚/丙辛/丁壬/戊癸）。
     抑制规则——「宫伤则合不聚」：当日夫妻宫被冲/刑/害/破时，纵缘星来合亦难聚，⑧缘定加分整体抑制 */
  if(ganHe(p.dayG,dgn)&&!palaceHurt){
    var isMateStar=(gender==='male')?(ssNow==='正财'||ssNow==='偏财'):(ssNow==='正官'||ssNow==='七杀');
    if(isMateStar) signals.push({txt:'今日天干'+GAN[dgn]+'与你的日主'+GAN[p.dayG]+'相合，且为你的'+(gender==='male'?'妻星（财）':'夫星（官）')+'——缘星来合我，姻缘易定，利表白、确定关系、感情推进',score:1.5});
    else signals.push({txt:'今日天干'+GAN[dgn]+'与你的日主'+GAN[p.dayG]+'相合，人缘和合、易得人相助，感情互动顺',score:0.5});
  }
  /* ⑨ 今日支合红鸾/天喜：喜神被合起主喜事聚集（原只罚冲喜星-1.5，漏了合喜星的加分） */
  if(hlz>=0&&HZ6[dz]===hlz) signals.push({txt:'今日日支'+ZHI[dz]+'合你命主红鸾('+ZHI[hlz]+')，喜神被合起，感情易有喜事聚集',score:0.5});
  if(txz>=0&&HZ6[dz]===txz) signals.push({txt:'今日日支'+ZHI[dz]+'合你命主天喜('+ZHI[txz]+')，喜神被合起，感情易有喜事聚集',score:0.5});
  /* ⑩ 缘星透干且为喜用（原只罚缘星为忌-0.5，漏了缘星为喜的加分） */
  var mateYong=(gender==='male')?((ssNow==='正财'||ssNow==='偏财')&&p.yongWx.indexOf(mateWx)>=0):((ssNow==='正官'||ssNow==='七杀')&&p.yongWx.indexOf(mateWx)>=0);
  if(mateYong) signals.push({txt:'今日天干'+GAN[dgn]+'为你的'+mateName+'且为喜用，感情缘动，利表白与推进关系',score:0.5});
  /* ⑪ 喜用神当值加分（无其他信号时才给，避免与正/负面重复叠加） */
  var todayZ5=WXIDX[WX[GAN.indexOf(HIDDEN[dz][0])]];
  if(p.yongWx.indexOf(todayZ5)>=0 && signals.length===0) signals.push({txt:'今日日支为喜用五行为'+WXN[todayZ5]+'，感情无大碍，宜顺势经营',score:0.5});
  /* ⑫ 干支一气喜用（天干与地支本气五行相同且同为喜用）：择日学谓之「真气」，喜用干支一气为当日气场纯和，
     利所求之事顺遂；夫妻宫受伤时抑制（宫伤则气散，纵一气喜用亦不纯） */
  var g5=WXIDX[WX[dgn]];
  if(g5===todayZ5 && p.yongWx.indexOf(todayZ5)>=0 && !palaceHurt) signals.push({txt:'今日'+GAN[dgn]+ZHI[dz]+'干支一气皆为你的喜用（'+WXN[todayZ5]+'），气场纯和，利感情顺遂',score:0.5});
  /* ⑬ 桃花当值有力（taoEval A2/A3 分支：今日=桃花位 + 命局带桃花且非忌不冲） */
  if(tz>=0 && dz===tz){
    var tz5=WXIDX[WX[GAN.indexOf(HIDDEN[tz][0])]];
    var taoJi2=p.jiWx.indexOf(tz5)>=0;
    var taoChong2=false; for(var tj2=0;tj2<4;tj2++){ if(CH6[p.pillars[tj2].z]===tz) taoChong2=true; }
    if(!taoJi2 && !taoChong2){
      var nTao2=0; for(var i2=0;i2<4;i2++){ if(p.pillars[i2].z===tz) nTao2++; }
      if(nTao2>0) signals.push({txt:'今日桃花当值有力且为喜，异性缘旺、感情顺遂',score:1});
      else signals.push({txt:'今日桃花当值，流日引动，异性缘易有起色',score:0.5});
    }
  }
  /* ⑭ 红鸾/天喜当值（命主自带且今日支=红鸾/天喜位）。注：dz=txz 时③已按「冲红鸾」扣分，此处天喜当值照报（喜星被冲而动、当值仍显，两象并见） */
  if(hlz>=0 && dz===hlz) signals.push({txt:'今日红鸾当值（'+ZHI[hlz]+'），喜神临身，感情易有喜讯',score:0.5});
  if(txz>=0 && dz===txz) signals.push({txt:'今日天喜当值（'+ZHI[txz]+'），喜神临身，感情易有喜讯',score:0.5});
  /* 合成 */
  var total=0;
  for(var si=0;si<signals.length;si++) total+=signals[si].score;
  var rank,txt;
  if(total<=-2){
    rank='动荡';
    txt='感情易有波折——'+signals.filter(function(s){return s.score<0;}).map(function(s){return s.txt;}).join('；')+'；宜冷静沟通、勿情绪化，重大决定缓数日再议';
  } else if(total>=2){
    rank='顺遂';
    txt='感情顺遂——'+signals.filter(function(s){return s.score>0;}).map(function(s){return s.txt;}).join('；')+'；宜主动把握';
  } else if(signals.length){
    rank='平';
    txt='感情平稳，有引动但不足以成事——'+signals.map(function(s){return s.txt;}).join('；')+'；宜顺势经营，不必强求';
  } else {
    rank='平';
    txt='今日无感情相关引动，感情平稳如常，宜专注当下';
  }
  return {rank:rank,txt:txt,total:total,signals:signals};
}
/* 缘象：感情正面信号日，给出「向你靠近之人」的五行取象（依《渊海子平》五行形貌），
   供社交时留意——取象来源按优先级：缘星来合日主 > 合夫妻宫 > 合红鸾/天喜 > 缘星透干为喜用 > 桃花当值；
   夫妻宫受伤（冲刑害破）之日不论缘象（宫伤则遇非良缘），与 hunEval 抑制规则同口径 */
function yuanXiang(p,dgn,dz,gender){
  var WX_FACE=['身形偏高修长、发质浓黑，眉眼清正，气质直爽有主见（木型人）','面色红润、眉眼明艳，外向热情、打扮亮眼有气场（火型人）','身形敦厚匀称、五官端正厚重，气质温和务实、说话慢条斯理（土型人）','皮肤白皙、五官轮廓分明、骨相清秀，气质利落干练（金型人）','身形圆润匀称、皮肤细腻、眼神灵动，聪明健谈（水型人）'];
  var dayZ=p.dayZ;
  /* 宫伤判定与 hunEval① 同口径：冲/刑/害/破皆为伤——巳申合带刑破、寅亥合带破，纵有六合亦宫伤不出缘象（原六合优先一律不伤官，合中带刑破日仍出缘象） */
  var palaceHurt=(CH6[dayZ]===dz)||isXing(dayZ,dz)||(HAI6[dayZ]===dz)||(PO6[dayZ]===dz);
  if(palaceHurt) return '';
  var out=[];
  var ssN=shishen(p.dayG,dgn);
  var isMate=(gender==='male')?(ssN==='正财'||ssN==='偏财'):(ssN==='正官'||ssN==='七杀');
  /* 缘星须分喜忌：财/官为忌且来合，主因情耗财、因色受累，不能一律写「异性主动靠近」 */
  var mateWx=WXIDX[WX[dgn]], mateJi=p.jiWx.indexOf(mateWx)>=0;
  if(isMate && ganHe(p.dayG,dgn)) out.push({wx:mateWx,lead:(mateJi?'缘星为忌又来合，今日易因感情或钱财之事耗神，所遇之人多':'缘星来合，今日易有异性主动向你靠近，此人多')});
  else if(isMate && !mateJi && p.yongWx.indexOf(mateWx)>=0) out.push({wx:mateWx,lead:'缘星透干为喜，今日感情缘动，所遇之人多'});
  else if(isMate && mateJi) out.push({wx:mateWx,lead:'缘星透干为忌，今日感情之事易生牵累，所遇之人多'});
  if(HZ6[dayZ]===dz) out.push({wx:WXIDX[WX[GAN.indexOf(HIDDEN[dz][0])]],lead:'合动你夫妻宫，与你有缘之人多'});
  var hongluan={0:'卯',1:'寅',2:'丑',3:'子',4:'亥',5:'戌',6:'酉',7:'申',8:'未',9:'午',10:'巳',11:'辰'};
  var hlz=ZHI.indexOf(hongluan[p.yearZ]), txz=(hlz>=0)?((hlz+6)%12):-1;
  if(hlz>=0&&HZ6[dz]===hlz) out.push({wx:WXIDX[WX[GAN.indexOf(HIDDEN[hlz][0])]],lead:'红鸾被合起，带来喜讯之人多'});
  else if(txz>=0&&HZ6[dz]===txz) out.push({wx:WXIDX[WX[GAN.indexOf(HIDDEN[txz][0])]],lead:'天喜被合起，带来喜事之人多'});
  if(!out.length){
    var tz=TAO[dayZ];
    if(tz>=0&&dz===tz) out.push({wx:WXIDX[WX[GAN.indexOf(HIDDEN[tz][0])]],lead:'桃花当值，今日所遇桃花对象多'});
  }
  if(!out.length) return '';
  /* 最多取两个来源；五行相同去重，不同则「兼具」 */
  var a=out[0];
  if(out.length>1 && out[1].wx!==a.wx) return a.lead+WX_FACE[a.wx]+'，亦兼具'+WX_FACE[out[1].wx].replace(/（[^）]*）/,'');
  return a.lead+WX_FACE[a.wx];
}
/* 财运判定（《渊海子平》财星/财库）：财星临日须分喜忌——身旺（或从财）财为喜用才判「旺」；
   身弱财为忌神，见财反为财累（财多身弱），不得判旺，降为「动」并给守财警戒。
   ss=今日天干对日主的十神，dgn/dz=今日干支索引，lw5/lz5=今日干支五行索引。 */
function caiEval(p,ss,dgn,dz,lw5,lz5){
  var caiWx=(p.dw+2)%5;
  var ku={0:7,1:10,2:4,3:1,4:4}, caiKuZhi=ku[caiWx];
  var caiKuIn=false; for(var ci=0;ci<4;ci++){ if(p.pillars[ci].z===caiKuZhi) caiKuIn=true; }
  var caiYong=p.yongWx.indexOf(caiWx)>=0, caiJi=p.jiWx.indexOf(caiWx)>=0;
  var rank,txt;
  if(ss==='正财'||ss==='偏财'){
    if(caiYong){ rank='旺'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，财星透干且为喜用，财气临身，宜主动求财、谈合作谈项目'; }
    else if(caiJi){ rank='动'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，财星虽透却为忌神——身弱不胜财，易见财起意反为财累，宜守成节流、忌投机借贷与大额支出'; }
    else { rank='中'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，财星透干，财运平顺，宜按部就班求财'; }
  }
  else if(lz5===caiWx){
    if(caiYong){ rank='中'; txt='今日地支'+ZHI[dz]+'为财星（'+WXN[caiWx]+'）且为喜用，利求财，谈钱事宜易成，宜把握'; }
    else { rank='平'; txt='今日地支'+ZHI[dz]+'为财星（'+WXN[caiWx]+'）却为忌神，财来财去、得之亦耗，宜守财勿张扬'; }
  }
  /* 食伤分支按十神直判（原按五行算式 (lw5+1)%5===p.dw，那是「今日干生我」=印星，条件算印、文案写食伤，方向写反） */
  else if(ss==='食神'||ss==='伤官'){
    if(p.strong||p.congGe){ rank='中'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，食伤生财，凭才华、口才、技艺生财有利'; }
    else { rank='平'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，食伤泄身，身弱不宜过度耗神求财，宜量力而为'; }
  }
  else { rank='平'; txt='今日财星不显，财运平稳，宜守成节流，忌冲动消费与投机'; }
  if(caiKuIn){
    /* 只判财库支本身与今日支的关系——原循环遍历四柱，任一支被冲合即误报「财库被冲/合」 */
    if(CH6[caiKuZhi]===dz) txt+='；今日冲你财库('+ZHI[caiKuZhi]+')，财有流动，进财或破耗皆可，宜守财防漏';
    if(HZ6[caiKuZhi]===dz) txt+='；今日合你财库('+ZHI[caiKuZhi]+')，财气聚拢，利储财、议价与谈大额';
  }
  if(rank==='旺') txt+='；身能任财，求财可进、理财宜布局';
  else if(rank==='动') txt+='；力不胜财，宜稳守待机，大动作缓行';
  return {rank:rank,txt:txt};
}
/* 事业·学业判定（官杀=事业职权、印星=学业文书、食伤=才华表现，依《渊海子平》十神喜忌）：
   官印食伤吉凶一律以全局 yongWx/jiWx 为纲（与财运同口径）——喜用透干则业旺、忌神透干则业滞，
   从格已由 buildBazi 统一分派喜忌（从官杀格官为喜、从儿格官杀触怒为忌），此处仅取用不重复计算。
   学业并入印星维度：印为喜利读书应试、为忌须自律。ss=今日天干对日主的十神，dgn/dz=今日干支索引，lw5/lz5=今日干支五行索引。 */
function shiyeEval(p,ss,dgn,dz,lw5,lz5){
  var guanWx=(p.dw+3)%5;      // 官杀五行=克我
  var yinWx=(p.dw+4)%5;       // 印星五行=生我
  var shiWx=(p.dw+1)%5;       // 食伤五行=我生
  var guanYong=p.yongWx.indexOf(guanWx)>=0, guanJi=p.jiWx.indexOf(guanWx)>=0;
  var yinYong=p.yongWx.indexOf(yinWx)>=0, yinJi=p.jiWx.indexOf(yinWx)>=0;
  var rank,txt;
  if(ss==='正官'||ss==='七杀'){
    if(guanYong){ rank='旺'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，官星透干且为喜用，事业机会临身，利面试述职、汇报提案、争取项目与向上司展示成果，宜主动作为'; }
    else if(guanJi){ rank='滞'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，官星虽透却为忌神——压力与管束临身，易遇苛责、任务加压或规则掣肘，宜踏实做事、避与上司正面冲突'; }
    else { rank='中'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，官星透干，职场平稳，宜按部就班尽责'; }
  }
  else if(ss==='正印'||ss==='偏印'){
    if(yinYong){ rank='旺'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，印星透干且为喜用——印主学业文书，利复习备考、考试签约、学习培训，也利得长辈上司提携'; }
    else { rank='滞'; txt='今日天干'+GAN[dgn]+'为你的'+ss+'，印星透干却为忌神，易生依赖拖延、思路滞涩，文书合同细节宜多核，学业宜逼自己动笔实操'; }   // 文案语义即「滞」，原判「平」与官杀分支（官忌判滞）不对称
  }
  else if(lz5===guanWx){
    if(guanYong){ rank='中'; txt='今日地支'+ZHI[dz]+'为官星（'+WXN[guanWx]+'）且为喜用，利求职应聘、事务推进，宜把握机会'; }
    else { rank='平'; txt='今日地支'+ZHI[dz]+'为官星（'+WXN[guanWx]+'）却为忌神，职场多琐事牵制，宜低调做事、勿揽责冒进'; }
  }
  else if(lw5===shiWx){
    if(p.yongWx.indexOf(shiWx)>=0){ rank='中'; txt='今日天干为食伤且为喜用，才华口才得以发挥，利创意提案、面试展示与技艺表现'; }
    else { rank='平'; txt='今日天干为食伤却为忌神，言多必失、心浮气躁，学业事业均宜收敛锋芒、少说多做'; }
  }
  else { rank='平'; txt='今日官印之星不显，事业学业平稳，宜按计划推进、不冒进不拖延'; }
  // 学业基调附注（印星喜忌），主断语已论印时不再重复
  if(yinYong&&txt.indexOf('印')<0) txt+='；你印星为喜，利读书学习，备考应试可有小进';
  else if(yinJi&&txt.indexOf('印')<0) txt+='；你印星为忌，学业须靠自律督促，易分心拖延';
  if(rank==='旺') txt+='；宜趁势推进职场要事';
  else if(rank==='滞') txt+='；宜稳守本职，重大求职跳槽缓行';
  return {rank:rank,txt:txt};
}
/* 时辰评分（纯函数，择时依《协纪辨方书》日时关系）：
   ①时辰干支五行属喜用则加、属忌神则减（原「食伤财干+1」不分身强弱，身弱者反抬高忌神时）
   ②天乙贵人当值时 +2、与贵人六合 +1
   ③桃花时 +1（忌神桃花「桃花劫」不加）
   ④时支冲日支为「日破」，忌用 −2；时支六合日支为和，+1
   抽为纯函数以便任意「命主×时辰」组合对拍 */
function shiScore(yongIdx,jiIdx,dgn,dz,sh,guiZhi,tz,taoCaution){
  var shw=WXIDX[WX[GAN[hourGan(dgn,sh)]]], shz5=WXIDX[WX[GAN.indexOf(HIDDEN[sh][0])]];
  var sc=0;
  if(yongIdx.indexOf(shz5)>=0) sc+=2; else if(jiIdx.indexOf(shz5)>=0) sc-=1;
  if(guiZhi>=0){ if(sh===guiZhi) sc+=2; else if(HZ6[sh]===guiZhi) sc+=1; }   // 贵人当值权重原 +3，高于其他信号（±1~2）易一家独大，降为 +2
  if(tz>=0&&sh===tz&&!taoCaution) sc+=1;
  if(yongIdx.indexOf(shw)>=0) sc+=2; else if(jiIdx.indexOf(shw)>=0) sc-=2;
  if(CH6[dz]===sh) sc-=2; else if(HZ6[dz]===sh) sc+=1;
  return {s:sc,shw:shw,shz5:shz5};
}
/* 驿马/红鸾/天喜三神煞位（驿马依日支三合查、红鸾依年支查、天喜=红鸾对冲 (hlz+6)%12）。
   shenshaDay 断语与 jyWeek 逐日小标记共用此数据源，防止两处查表写偏 */
function shenshaZhi(p){
  var ma={0:'寅',4:'寅',8:'寅',2:'申',6:'申',10:'申',1:'亥',5:'亥',9:'亥',3:'巳',7:'巳',11:'巳'};
  var hongluan={0:'卯',1:'寅',2:'丑',3:'子',4:'亥',5:'戌',6:'酉',7:'申',8:'未',9:'午',10:'巳',11:'辰'};
  var hlz=ZHI.indexOf(hongluan[p.yearZ]);
  return {maZhi:ZHI.indexOf(ma[p.dayZ]),hlz:hlz,txz:(hlz+6)%12};
}
/* 命主神煞与今日日支的联动（驿马/红鸾/天喜，依《三命通会》）：
   冲=动荡、合=牵引、当值=该星之力最显（原仅判冲/合，漏「驿马当值主动象」「红鸾天喜当值主喜庆」两支）。
   冲分支仅驿马单列：红鸾/天喜互冲（txz=(hlz+6)%12），「冲红鸾」当日必为「天喜当值」（dz=txz 同支）、
   「冲天喜」当日必为「红鸾当值」，已由当值分支覆盖，不再重复报；感情维度的冲喜星扣分见 hunEval③。
   tag=断语时间前缀（默认「今日」；本月运势传「本月」复用同分支，避免月柱场景误写「今日」）。
   抽纯函数便于任意「命主×日支」对拍 */
function shenshaDay(p,dz,tag){
  if(tag===undefined) tag='今日';
  var sz=shenshaZhi(p), out=[];
  var maZhi=sz.maZhi, hlz=sz.hlz, txz=sz.txz;
  if(maZhi>=0){
    if(dz===maZhi) out.push(tag+'驿马当值（'+ZHI[maZhi]+'），主动象，利出行、走动办事、变动求财，静守反而不利');
    else if(CH6[maZhi]===dz) out.push(tag+'冲你驿马('+ZHI[maZhi]+')，出行防奔波、动中易生变，远行宜缓');
    else if(HZ6[maZhi]===dz) out.push(tag+'合你驿马('+ZHI[maZhi]+')，利出行、走动见喜');
  }
  if(dz===hlz) out.push(tag+'红鸾当值（'+ZHI[hlz]+'），主姻缘喜庆之讯，感情易有喜事，宜留意身边桃花');
  else if(dz===txz) out.push(tag+'天喜当值（'+ZHI[txz]+'），主喜庆临门，利谈婚论嫁、庆贺喜事');
  else if(HZ6[hlz]===dz) out.push(tag+'合你红鸾('+ZHI[hlz]+')，感情有讯、宜留意身边桃花与喜讯');
  else if(HZ6[txz]===dz) out.push(tag+'合你天喜('+ZHI[txz]+')，喜事易动、人情和合，宜留意身边机会');
  return out;
}
/* 7日速览/月运逐日逐月小标记：与 shenshaDay 同分支同口径压缩为2-3字（当值=星名、冲=冲X、合=合X、冲合=动X）。
   不变式约定：对任意(命主,日支)，本函数条目数与 shenshaDay 一一对应（test.html 全组合校验） */
function shenshaMarks(p,dz){
  var sz=shenshaZhi(p), mks=[];
  if(sz.maZhi>=0){
    if(dz===sz.maZhi) mks.push('驿马');
    else if(CH6[sz.maZhi]===dz) mks.push('冲马');
    else if(HZ6[sz.maZhi]===dz) mks.push('合马');
  }
  if(dz===sz.hlz) mks.push('红鸾');
  else if(dz===sz.txz) mks.push('天喜');
  else if(HZ6[sz.hlz]===dz) mks.push('动鸾');
  else if(HZ6[sz.txz]===dz) mks.push('动喜');
  return mks;
}
/* 天乙贵人昼夜分（通行口诀：甲戊庚牛羊、乙己鼠猴乡、丙丁猪鸡位、壬癸兔蛇藏、六辛逢马虎；
   昼（卯至申时）用阳贵/前支，夜（酉至寅时）用阴贵/后支。hzIdx=时辰索引0-11。
   抽纯函数：今日贵人方位与「命带贵人当值」判定共用同一口径——原命带贵人分支误用 0-23 小时数直接比较时辰区间 3..8，把凌晨3-8点当白天；
   2026-10 统一：shenSha/tianyiGui/LR_GUI 三处天乙表原互不一致（壬癸方向相反、丁癸昼夜颠倒），现全站统一为「壬癸昼卯夜巳」 */
function tianyiGui(dayG,hzIdx){
  var g2=tyGuiBranches(dayG,hzIdx); if(!g2) return -1;   // 表统一在 TY_GUI，勿在此另写一份
  return ZHI.indexOf(g2[0]);
}
/* 紫微命盘只随出生信息变化：今日/本月两入口各 buildZiwei 一次属重复安星，按出生键缓存 */
var _jyZwCache={key:'',val:null};
function jyHcZiwei(b,p){
  var key=p.bY+'-'+p.bM+'-'+p.bD+'-'+hourZhi(b.tsH);
  if(_jyZwCache.key!==key){ _jyZwCache={key:key,val:buildZiwei(p.bY,p.bM,p.bD,hourZhi(b.tsH))}; }
  return _jyZwCache.val;
}
function doJinyun(){
  var b=jyBirth(); if(!b) return;
  var p=b.p, gender=b.gender;
  var now=new Date();
  var ty=now.getFullYear(), tm=now.getMonth()+1, td=now.getDate();
  // 指定日查询：表单填 yyyy-mm-dd 则评该日（留空或等于今天则评今日）
  var qd=(el('jy_q_date')&&el('jy_q_date').value)||'';
  var isToday=true;
  if(qd && !/^\d{4}-\d{2}-\d{2}$/.test(qd)){ toast('查询日期格式应为 YYYY-MM-DD，请改正后再查'); return; }   // 原静默回退今日，用户易误以为查的是指定日
  if(/^\d{4}-\d{2}-\d{2}$/.test(qd)){
    var qp=qd.split('-'); ty=+qp[0]; tm=+qp[1]; td=+qp[2];
    var qve=validSolar(ty,tm,td); if(qve){ toast(qve); return; }
    isToday=(ty===now.getFullYear()&&tm===now.getMonth()+1&&td===now.getDate());
  }
  // 卜层起占时刻：今日按当前钟点（与原口径一致）；非今日固定午时，保证同一目标日结果可复现
  var ghGua=isToday?now.getHours():12;
  var ev=jyDayEval(p,ty,tm,td,gender);
  var sl=ev.sl, gzY=ev.gzY, gzM=ev.gzM, gzD=ev.gzD, dgn=ev.dgn, dz=ev.dz, zhe=ev.zhe;
  var lw5=ev.lw5, lz5=ev.lz5, ym=ev.ym, ss=ev.ss, yongIdx=ev.yongIdx, jiIdx=p.jiWx;
  var vScore=ev.vScore, vd=ev.vd, vLevel=ev.vLevel, xiji=ev.xiji;
  // ===== 多法互参 · 最终综合判定（命层八字+紫微；卜层梅花/六壬/奇门/六爻/小六壬，依此刻起占）=====
  // 与「多法互参」页共用 hucanCore，口径完全一致；所问维度驱动命层与卜层用神
  var askSel=(el('jy_ask')&&el('jy_ask').value)||'zong';
  var askTxt=(el('jy_ask_text')&&el('jy_ask_text').value.trim())||'';
  var hcB=jyHcZiwei(b,p);   // 紫微用真太阳时校正后的日期与时辰（跨日与 doZiwei 同口径），带缓存
  var hc=hucanCore(p,hcB,ty,tm,td,ghGua,askSel,gender,askTxt);
  var rec=hucanRec(hc.hDir,vLevel);
  // 五行可视化色标
  var wxColor={木:'#3f8f4f',火:'#c8443a',土:'#b07a2e',金:'#8a7a4f',水:'#3a6ea5'};
  function wxTag(w5){ return '<span class="wx-tag wx-'+w5+'">'+WXN[w5]+'</span>'; }
  var blocks={};   // 分项按语义键收集，渲染时不再靠 rows[0..4] 位置索引取回（插入新行不会整体错位）
  // ===== 桃花运（咸池，判定见全局 taoEval）+ 感情综评（多信号加权合成，见全局 hunEval）=====
  var te=taoEval(p,dz);
  var hun=ev.hun||hunEval(p,dz,dgn,gender);   // 日运已算好感情综评，直接取用（原前后两入口各调一次，参数变动易不同步）
  var taoTxt=te.txt, taoRank=te.rank, taoCaution=te.caution, manyTao=te.manyTao;
  var tz=te.tz;
  var hunTagCls=(hun.rank==='动荡')?'凶':((hun.rank==='顺遂')?'吉':'平');
  var yx=yuanXiang(p,ev.dgn,ev.dz,gender);
  /* 「烂桃花」按触发原因细分（原一律标烂桃花，冲红鸾与桃花被破严重度不同）；保留「烂桃花」熟词前缀便于识别 */
  var taoLabel=taoCaution?('烂桃花·'+({ji:'忌神当值',chong:'逢冲',xing:'逢刑',hai:'逢害',po:'逢破',hechong:'合中带冲',xixing:'喜星伤（冲红鸾/天喜）',gong:'宫伤缘浅'}[te.cautionType]||'综合')):te.label;
  /* 同一信号去重：桃花判与感情综评在「冲夫妻宫」等场景描述同一句，手机上本行会重复冗长——综评里重复的「冲你夫妻宫」句剔除（评分不受影响，仅展示层去重） */
  var hunTxt=hun.txt;
  if(taoTxt.indexOf('冲你夫妻宫')>-1&&hunTxt.indexOf('冲你夫妻宫')>-1){
    var hps=hunTxt.split('；').filter(function(sg){ return sg.indexOf('冲你夫妻宫')<0; });
    if(hps.length) hunTxt=hps.join('；');
  }
  blocks.tao={k:'感情·桃花',v:'<span class="tag '+tagCls(taoRank==='旺'?'吉':(taoCaution?'凶':'平'))+'">桃'+taoRank+'</span>【'+taoLabel+'】'+(taoCaution?' 桃花劫，'+taoTxt:(' '+taoTxt))+'　<span class="tag '+tagCls(hunTagCls)+'">综评'+hun.rank+'</span>　'+hunTxt+(yx?'<details class="fold xjs51"><summary>缘象</summary><b class="xjs52">缘象</b>　'+yx+'</details>':'')};
  // ===== 财运（财星=我克 + 财库冲合，依《渊海子平》财库；判定见全局 caiEval）=====
  var ce=caiEval(p,ss,dgn,dz,ev.lw5,ev.lz5);
  blocks.cai={k:'财运',v:'<span class="tag '+tagCls(ce.rank==='旺'?'吉':(ce.rank==='动'?'凶':(ce.rank==='中'?'吉':'平')))+'">'+ce.rank+'</span>　'+ce.txt};   // '动'=财星为忌（身弱不胜财）标凶；'中'=财星透干平顺，正面轻微标浅绿，与中性「平」区分
  // ===== 事业·学业（官杀=事业、印星=学业、食伤=才华，喜忌为纲；判定见全局 shiyeEval）=====
  var sye=shiyeEval(p,ss,dgn,dz,ev.lw5,ev.lz5);
  // ===== 贵人（方位 + 吉时 + 气质，依天乙贵人诀昼夜；昼夜分口径见 tianyiGui）=====
  var hzNow=hourZhi(ghGua);   // 昼夜贵人以所评日的起占时刻定（非今日查询为午时）；与全站 hourZhi 同口径
  var guiZhi=tianyiGui(dgn,hzNow);
  /* 方位/人物取象表提到 if 外：原在 if(guiZhi>=0) 内用 var 定义，靠变量提升在下方 adv 里引用，分支一改即可能取到 undefined */
  var gdir={0:'正北',1:'东北',2:'东北',3:'正东',4:'东南',5:'东南',6:'正南',7:'西南',8:'西南',9:'正西',10:'西北',11:'西北'};
  var gface={0:'温文尔雅、心思缜密的智慧型',1:'稳重踏实、诚信厚道的资源型',2:'机敏进取、善谋善断的进取型',3:'文质彬彬、温和有礼的文雅型',4:'厚道守信、踏实肯干的实干型',5:'聪慧灵活、长于应变的机灵型',6:'热情磊落、行事果决的魄力型',7:'敦厚包容、乐于助人的仁厚型',8:'通达圆融、交际广泛的人脉型',9:'干练正直、言出必行的能力型',10:'仗义豪爽、重情重义的豪爽型',11:'沉静深谋、长于策划的谋士型'};
  var guiTxt;
  if(guiZhi>=0){
    var jishi=[]; for(var jh=0;jh<12;jh++){ if(jh===guiZhi||HZ6[jh]===guiZhi){ jishi.push(ZHI[jh]+'时('+((jh*2+23)%24)+'-'+((jh*2+25)%24)+')'); } }   // 六合复用全局 HZ6（原另写 gy6 副本，易与主表脱节）
    var myGuiZhi=tianyiGui(p.dayG,hourZhi(b.tsH));   // 命带贵人按真太阳时辰索引分昼夜（原误用 0-23 小时数比较时辰区间，凌晨3-8点被判为昼）
    var mingHasGui=myGuiZhi>=0&&(p.pillars[0].z===myGuiZhi||p.pillars[1].z===myGuiZhi||p.pillars[2].z===myGuiZhi||p.pillars[3].z===myGuiZhi);
    guiTxt=gdir[guiZhi]+'方（'+ZHI[guiZhi]+'）有'+(gface[guiZhi]||'贵人')+'可依，利求人办事、逢凶化吉'+(jishi.length?'；今日贵人吉时：'+jishi.join('、'):'')+(mingHasGui?('；你命局带天乙贵人（'+ZHI[myGuiZhi]+'，按出生时辰分昼夜取），'+(myGuiZhi===guiZhi?'与今日当值贵人同支，遇难更易得助':'可与今日贵人方位并参，遇难多向长辈上司求助')):'');   // 原文案「命局带今日当值的贵人」把本命贵人误说成必与今日同支
  } else { guiTxt='今日贵人星不显，凡事靠己，宜独立应对'; }
  blocks.gui={k:'贵人',v:guiTxt};
  // ===== 今日吉时（喜用五行 + 天乙贵人 + 桃花 + 日时冲合，评分见 shiScore）=====
  var hzName=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  var scoreArr=[];
  for(let sh=0;sh<12;sh++){ scoreArr.push({h:sh,s:shiScore(yongIdx,jiIdx,dgn,dz,sh,guiZhi,tz,taoCaution).s}); }
  scoreArr.sort(function(a,b){return b.s-a.s;});
  var bestShi=[];
  for(var bi=0;bi<scoreArr.length&&bestShi.length<3;bi++){ if(scoreArr[bi].s>0){ bestShi.push(hzName[scoreArr[bi].h]+'时('+((scoreArr[bi].h*2+23)%24)+'-'+((scoreArr[bi].h*2+25)%24)+')'); } }
  blocks.shi={k:'吉时',v:bestShi.length?('今日较有利的时辰：'+bestShi.join('、')):'今日无特别吉时，宜随缘而动'};
  // ===== 命主神煞今日联动（驿马/红鸾/天喜：冲/合/当值，判定见全局 shenshaDay）=====
  var shenTxt=shenshaDay(p,dz);
  if(shenTxt.length) blocks.shen={k:'神煞联动',v:shenTxt.join('；')};
  // ===== 节气交接/跨日/夏令时提示（统一收进一对括号；交节比较用校正后的 p.bY/bM/bD，原用用户原始输入日期与校正后小时混算）=====
  var jqParts=[];
  if(b.dayOff) jqParts.push('经真太阳时校正，出生时辰跨日，命盘日柱已按校正日排');
  var myzJ=preciseMonthYear(p.bY,p.bM,p.bD,(typeof b.tsH==='number'?b.tsH:12));
  var jieH=Math.abs((myzJ.bJD-myzJ.startJD)*24);
  if(jieH<=48) jqParts.push('出生距'+TERM_NAME[myzJ.startN-1]+'交节仅约'+Math.round(jieH)+'小时，月柱对交节时刻敏感——本页月柱与八字排盘同取精确交节时刻，两处一致');
  if(b.dst) jqParts.push('出生日期处于夏令时期间，请确认所报时刻为标准时（若报的是夏令时钟点请先减1小时），否则时柱可能差一个时辰 <button class="btn btn-ghost xjs53" data-act="dstJy">按夏令时减1小时重算</button>');
  var jqTxt=jqParts.length?('（'+jqParts.join('；')+'）'):'';
  // ===== 行动建议汇总（按当日实际互动类型驱动，与评分细节呼应）=====
  var adv=[];
  if(ev.rel==='冲') adv.push('今日冲日支，宜避远行搬迁、大额决策与正面争执，签约会谈可另择他日');
  else if(ev.rel==='刑') adv.push('今日逢刑，忌争辩诉讼与冒险操作，遇事忍让、防磕碰小伤');
  else if(ev.rel==='害') adv.push('今日逢害，防小人暗损与口舌是非，重要信息勿轻泄');
  else if(ev.rel==='破') adv.push('今日逢破，忌拆改、临时变卦与借贷担保，小事勿较真');
  else if(ev.rel==='伏吟') adv.push('今日伏吟，事易反复，宜按旧章办事、勿强求突破');
  else if(ev.rel==='合'){
    adv.push('今日合日支，利合作洽谈、约见求人与感情互动');
    if(ev.heDaiXing) adv.push('今日合中带刑破，缘合而根基不稳，宜见好就收、勿过度投入');
  }
  /* 主建议只按最重关系给；刑/害/破并见时补一句，避免「互动行列两个关系、建议只给一个」 */
  if(ev.rel!=='刑'&&ev.rels.indexOf('刑')>-1) adv.push('又逢相刑，忌争辩诉讼、防磕碰小伤');
  if(ev.rel!=='害'&&ev.rels.indexOf('害')>-1) adv.push('又逢相害，防小人暗损与口舌');
  if(ev.rel!=='破'&&ev.rels.indexOf('破')>-1) adv.push('又逢相破，防小事龃龉与财物小损');
  if(taoRank==='旺') adv.push('桃花当值，宜主动社交、经营人缘'+(manyTao?'但缘多需分辨正偏':''));
  else if(taoCaution){
    /* 按桃花劫类型给文案（原一律「虚缘应酬」，对冲喜星/合中带冲等场景不精确） */
    var ctAdv={ji:'今日桃花虽动，但带忌或逢命局冲，多属虚缘应酬，宜守心自持、勿轻许诺',chong:'今日冲桃花，感情易起波澜，宜冷静处理、勿因情绪做决定',xing:'今日桃花逢刑，防因情生是非纠葛，宜守分寸',hai:'今日桃花被害，防暧昧暗损与第三者是非',po:'今日桃花被破，感情易有小裂痕，宜多沟通、勿硬扛',hechong:'今日合中带冲，姻缘看似有机却难聚，宜顺其自然、勿过度投入',xixing:'今日喜星（红鸾/天喜）受冲，喜事易散，感情事宜低调、勿冲动表白',gong:'今日夫妻宫受动，感情易有波折，宜冷静沟通、勿情绪化'}[te.cautionType];
    adv.push(ctAdv||'今日桃花虽动，但多属虚缘应酬，宜守心自持、勿轻许诺');
  }
  if(ce.rank==='旺') adv.push('财星临身且为喜用，宜主动求财、谈合作');
  else if(ce.rank==='动') adv.push('今日见财但为忌神，宜守财节流、勿投机借贷');
  else if(ce.rank==='中') adv.push('财运平顺，按部就班求财即可，忌冲动消费与高风险投入');   // 原「中」档无对应建议
  if(sye.rank==='旺') adv.push('官印喜用临身，利面试述职、考试签约等事业学业要事');
  else if(sye.rank==='滞') adv.push('官星为忌压力临身，宜踏实做事、避与上司正面冲突');
  // 互参分层结论驱动：分层不一（先凶后吉/先吉后慎）宜分步；与单法总评分歧宜留余地
  if(hc.hDir==='慎') adv.push('互参显示禀赋与时机分层，宜见好就收、待时而动，不宜一次押满');
  if(rec.split) adv.push('互参各派吉凶不一（'+hc.splitTxt+'），不宜强行定吉凶；宜按所问取对应之法（方位看奇门、事态看六爻、大势看梅花六壬），大事分步推进');
  else if(!rec.same) adv.push('多法互参与今日总评方向不一，说明此日变数较大，重大决定宜分步推进、勿孤注一掷');
  if(guiZhi>=0) adv.push('利向'+gdir[guiZhi]+'方求助办事');
  if(ym>0) adv.push('今日喜用当值，宜顺势推进要事');
  else if(ym<0) adv.push('今日忌神当值，宜低调守成');
  if(ev.dySc<0) adv.push('当前大运非喜用，宜稳扎稳打、勿逆势扩张');
  if(ev.dayun&&ev.dayun.g<0) adv.push('尚未起运（童限），运势重在成长环境与家庭抚养，不宜以成人标准强求');
  if(!adv.length) adv.push('今日平稳，宜守成蓄力、随缘而动');
  // ===== 渲染 =====
  var rowsFinal=[];
  rowsFinal.push({k:'今日',v:ty+'年'+tm+'月'+td+'日 · 农历'+(sl._approx?'约':'')+sl.lMonth+'月'+sl.lDay+'日 · '+gzY+'年 '+gzM+'月 '+gzD+'日（属'+ZHI_SX[dz]+'）'+(jqTxt)});   // 1900-01-31 前农历为粗算，标「约」
  rowsFinal.push({k:'黄历',v:'<span class="tag '+tagCls(zhe.verdict==='宜'?'吉':(zhe.verdict==='忌'?'凶':'平'))+'">'+zhe.verdict+'</span>　建除'+zhe.jc+'（'+zhe.jcGood+'）· 宜'+zhe.yiTxt+' · 忌'+zhe.jiTxt+' · 彭祖百忌：'+PZ_GAN[dgn]+'；'+PZ_ZHI[dz]});   // PZ_GAN 每条已含逗号，两段之间改分号防双逗号；补 verdict 标签（原只在「互动」行体现）
  // ===== 旬空提示：今日支落命主日柱旬空（空亡）时提示 =====
  var xk=xunKongZhi(p.dayG,p.dayZ);
  if(xk[0]===dz||xk[1]===dz){ rowsFinal.push({k:'旬空提示',v:'今日'+ZHI[dz]+'日落你日柱旬空（'+ZHI[xk[0]]+'、'+ZHI[xk[1]]+'空亡），谋事易虚、成中有败，签约求职等重大事项宜缓，宜守不宜进'}); }
  rowsFinal.push({k:'神煞',v:zhe.shen.join('、')+'；'+zhe.sansha});
  rowsFinal.push({k:'互动',v:vd.join('；')});
  rowsFinal.push({k:'五行喜忌',v:xiji+'　干'+wxTag(lw5)+' 支'+wxTag(lz5)});
  // ===== 岁运：当前大运 + 流年对日运的基线影响 =====
  var syTxt;
  if(ev.dayun&&ev.dayun.g>=0){
    syTxt='当前行'+GAN[ev.dayun.g]+ZHI[ev.dayun.z]+'运（'+ev.dayun.label+'）：'+(ev.dySc>0?'运干支属喜用，为整体助力':ev.dySc<0?'运干支属忌神，为整体耗力':'运干支喜忌偏平')+'；流年'+gzY+'年干'+GAN[ev.lyg]+(ev.lySc>0?'为喜用，承年运之助':ev.lySc<0?'为忌神，年运略压':'喜忌偏平');
  } else {
    syTxt='尚未起运（'+p.qiyun+'岁'+(p.qiyunMon||0)+'个月起运），属童限，运势重在家庭环境与成长抚养，暂不以大运论';
  }
  rowsFinal.push({k:'岁运',v:syTxt});
  // ===== 增运贴士（喜用五行→色/数/方：五色、河图数、五行方位固定映射，表驱动）=====
  var luckyWx={0:{c:'青/绿色',n:'3、8',dir:'东方'},1:{c:'红/紫色',n:'2、7',dir:'南方'},2:{c:'黄/褐色',n:'5、10',dir:'本地'},3:{c:'白/金色',n:'4、9',dir:'西方'},4:{c:'黑/蓝色',n:'1、6',dir:'北方'}};
  var lucky=ev.yongIdx.map(function(w5){ var lk=luckyWx[w5]; return WXN[w5]+'（'+lk.c+'衣饰 · 幸运数'+lk.n+' · 利'+lk.dir+'）'; });
  rowsFinal.push({k:'增运贴士',v:'你的喜用五行为'+ev.yongIdx.map(function(w){return WXN[w];}).join('、')+'：'+lucky.join('；')+'，衣饰配色与出行方位可参酌'});
  rowsFinal.push(blocks.tao);
  rowsFinal.push(blocks.cai);
  rowsFinal.push({k:'事业·学业',v:'<span class="tag '+tagCls(sye.rank==='旺'?'吉':(sye.rank==='滞'?'凶':(sye.rank==='中'?'吉':'平')))+'">'+sye.rank+'</span>　'+sye.txt});
  rowsFinal.push(blocks.gui);
  rowsFinal.push(blocks.shi);
  if(blocks.shen) rowsFinal.push(blocks.shen);
  rowsFinal.push({k:'总评',v:'（单法八字流日）<span class="tag '+tagCls(vLevel)+'">'+vLevel+'</span>（互动依据'+vd.length+'项；桃花/财运/事业/贵人为独立分项判读，与总评口径不同、不必一致）　'+(vLevel==='吉'?'宜乘势进取、办要紧事':(vLevel==='平'?'平稳过渡，宜守成蓄力':'宜谨慎收敛，避口舌争执'))});
  // ===== 互参总断（最终判定）+ 与单法总评的交叉校验 =====
  rowsFinal.push({k:'互参总断',v:'命层'+hc.mingLabel+'（均分'+hc.mingAvg.toFixed(2)+'）、卜层'+hc.buLabel+'（均分'+hc.buAvg.toFixed(2)+'），'+hc.consistency+'　'+hc.concl});
  rowsFinal.push({k:'互参校验',v:(rec.split
      ?'与今日单法总评（'+vLevel+'）不作方向比对——互参各层吉凶不一（'+hc.splitTxt+'），说明此日各法信息不一致、变数较大；宜按分歧点分别求证（方位看奇门、事态看六爻、大势看梅花六壬），重大决定分步推进'
      :(rec.same?'与今日单法总评（'+vLevel+'）方向一致，多法互证，可信度较高':'与今日单法总评（'+vLevel+'）方向不一——单法看'+vLevel+'，互参看'+(hc.hDir==='慎'?'禀赋与时机分层':hc.hDir)+'，说明此日变数较大，重大决定宜分步推进'))+'；所问：'+(askTxt?esc(askTxt):askName(askSel))});
  rowsFinal.push({k:'今日建议',v:adv.join('；')});
  var html=head('日','今日运势');
  html+=jyViewBar('今日');
  html+='<div class="hint">本页并列两种口径：「总评」为单法八字流日，「互参总断」为五术综合——<b>最终吉凶以互参总断为准</b>，单法总评作分项参考。互参标【分歧】时不强行归一，请按「方位看奇门、事态看六爻、大势看梅花六壬」分别求证。命层为 2 票（八字+紫微），单票波动较大、权重低于卜层 5 票，命层分歧属正常。紫微命盘闰月按本月计（与八字节气换月口径不同，两页月份可能差一月）。'+((isToday&&now.getHours()>=23)?'<br><b>当前已过23点</b>：卜层按「晚子时归次日」起占，起占日柱比所评今日晚一天（命层仍按今日），读卜层结论时请留意。':'')+'</div>';
  html+='<div class="section">'+sec('命主 · '+GAN[p.dayG]+ZHI[p.dayZ]+'日生，'+(p.congGe?p.congGe:(p.strong?'身旺':'身弱')))+listBlock(rowsFinal)+'</div>';
  // ===== 多法互参面板（两层投票 + 综合裁决 + 各派详解，供核对最终判定；本月运势共用同一渲染）=====
  html+=hucanPanelHTML('多法互参 · 最终综合判定（所问：'+(askTxt?esc(askTxt):askName(askSel))+'；卜层依 '+hc.guaTime+' 起占）',hc);
  html+=FOOT;
  show('jy_result',html);
}
function jyToday(){ if(el('jy_q_date')) el('jy_q_date').value=''; doJinyun(); }
/* 当前视图切换条：标明正在看哪一档，并可一键切回今日（原来点「本月」后结果被覆盖、无返回提示） */
function jyViewBar(cur){
  function b(v,label,f){ return '<button class="btn '+(cur===v?'':'btn-ghost')+'" data-act="'+f+'">'+label+'</button>'; }
  return '<div class="jy-viewbar"><span class="hint">当前查看：<b>'+cur+'</b></span>'+b('今日','今日','doJinyun')+b('本月','本月','jyMonth')+b('未来7日','未来7日','jyWeek')+'</div>';
}
function jyNow(){
  var b=getMyBirth();
  if(el('jy_year')){ el('jy_year').value=b.sY; el('jy_month').value=b.sM; el('jy_day').value=b.sD; }
  if(el('jy_hour')){ if(el('jy_hour').tagName==='SELECT') el('jy_hour').value=b.zhiHour; else el('jy_hour').value=b.hour; }
  if(el('jy_gender')) el('jy_gender').value=b.gender;
  if(el('jy_lon')) el('jy_lon').value=(typeof b.lon==='number'&&isFinite(b.lon))?b.lon:120;   // b.lon 为数值，0° 不能用 ||120 兜底
  doJinyun();
}
function jyMonth(){
  var b=jyBirth(); if(!b) return;
  var p=b.p, gender=b.gender;
  var now=new Date();
  var ty=now.getFullYear(), tm=now.getMonth()+1, monthFromQuery=false;
  /* 复用「查询日期」的年/月：填了日期即查该月，留空查当前月——原只能查当前月，与入口「本月运势」暗示可查任意月的体验不符 */
  var qd=(el('jy_q_date')&&el('jy_q_date').value)||'';
  if(/^\d{4}-\d{2}-\d{2}$/.test(qd)){
    var qp=qd.split('-'), qy=+qp[0], qm=+qp[1], qErr=validSolar(qy,qm,15);
    if(qErr){ toast(qErr+'（已按当前月处理）'); }
    else { ty=qy; tm=qm; monthFromQuery=true; }
  }
  /* 取月中 15 日午时定月柱：若 15 日当天午后才交节，午时仍属上一节气月，与「本月」语义差一个月——此时改取 20 日午时 */
  var mDay=15;
  var _tj=solarTermTime(ty,tm*2-1);
  if(_tj&&_tj.d===15&&(_tj.h>12||(_tj.h===12&&_tj.min>0))) mDay=20;
  var sl=solar2lunar(ty,tm,mDay,12);   // 传时刻使月柱/年柱按精确交节切分，与 buildBazi 同口径
  var gzM=sl.gzMonth, gzY=sl.gzYear;
  var mg=GAN.indexOf(gzM.charAt(0)), mz=ZHI.indexOf(gzM.charAt(1));
  var ss=shishen(p.dayG,mg);
  // 得令旺衰：月支五行与日主（同我 或 生我=印 为得令；生=(x+1)%5）
  var dw5=WXIDX[WX[p.dayG]], mz5=WXIDX[WX[GAN.indexOf(HIDDEN[mz][0])]];
  var mw=WXIDX[WX[mg]];
  // 喜用神本月匹配（统一取 buildBazi 的 yongWx/jiWx，含从格/专旺）
  var yongIdx2=p.yongWx, jiIdx2=p.jiWx;
  var ding=(mz5===dw5||(mz5+1)%5===dw5);   // 原写 (mz5+4)%5===dw5 即「日主生月支」=食伤泄身，方向写反（得令误判失令）
  var vScore=0, vd=[];
  /* 月干十神吉凶以五行喜忌为纲（同今日运势，原固定表不看喜忌） */
  var shenType={'正官':'ji','正印':'ji','正财':'ji','食神':'ji','偏财':'ji','七杀':'xiong','伤官':'xiong','劫财':'xiong','偏印':'xiong','比肩':'mid'};
  /* 十神只论吉凶本性（±0.5），喜忌由下方 mym 独立计——与日运同口径，原以喜忌为纲再叠加 mym 属重复加权 */
  var stype=shenType[ss]||'mid', ssW=(stype==='ji'?0.5:(stype==='xiong'?-0.5:0));
  if(ssW!==0){ vScore+=ssW; vd.push('本月天干'+GAN[mg]+'为你的'+ss+(ssW>0?'（吉神临干，加分）':'（凶神临干，减分）')); }
  else { vd.push('本月天干'+GAN[mg]+'为你的'+ss+'（中性十神，不加不减）'); }   // 中性十神也明示，与日运口径一致
  vd.push('月支'+ZHI[mz]+'('+WXN[mz5]+')'+(ding?((mz5===dw5?'与日主同气':'生扶日主')+'，得令（本月自身有力）'):'不扶日主，失令（本月宜借力而行）'));
  if(ding) vScore+=0.5; else vScore-=0.5;
  // 月支与命主日支互动（合冲刑害破伏吟，权重较日运减半取整）；mrel 供「本月建议」按互动类型驱动
  // 注：月运为月级粒度，互动只取最重一种（单值 mrel），与日运 rels 多关系数组有意不同，避免月运明细过长
  var mrel='平', mHeXing=false;
  if(HZ6[p.dayZ]===mz){
    mHeXing=isXing(p.dayZ,mz)||HAI6[p.dayZ]===mz||PO6[p.dayZ]===mz;   // 合中带刑破（巳申/寅亥），与日运同口径
    if(mHeXing){ vScore+=0.5; mrel='合'; vd.push('本月支'+ZHI[mz]+'与你的日支六合，但合中带'+(isXing(p.dayZ,mz)?'刑':(HAI6[p.dayZ]===mz?'害':'破'))+'，先合后变，宜见好就收'); }
    else { vScore+=1; mrel='合'; vd.push('本月支'+ZHI[mz]+'与你的日支六合，月令和合，办事多得助力'); }
  }
  else if(CH6[p.dayZ]===mz){ vScore-=1; mrel='冲'; vd.push('本月支'+ZHI[mz]+'冲你的日支，月内易有变动反复，重大决定宜缓'+(isXing(p.dayZ,mz)?('；与日支又相刑（'+xingName(p.dayZ,mz)+'），冲刑并见，更防是非往复'):'')); }
  else if(isXing(p.dayZ,mz)){ vScore-=1; mrel='刑'; vd.push('本月支'+ZHI[mz]+'与你的日支相刑（'+xingName(p.dayZ,mz)+'），月内防是非口舌、小恙'); }
  else if(p.dayZ===mz){ vScore-=0.5; mrel='伏吟'; vd.push('本月支与你的日支伏吟，月内事多反复，宜稳守'); }
  else if(HAI6[p.dayZ]===mz){ vScore-=0.5; mrel='害'; vd.push('本月支'+ZHI[mz]+'害你的日支，防暗中损耗、小人暗算'); }
  else if(PO6[p.dayZ]===mz){ vScore-=0.5; mrel='破'; vd.push('本月支'+ZHI[mz]+'与你的日支相破，防小事不遂、财物小损'); }
  // 岁干对月干（克=(x+2)%5）：岁克运（年干克月干）本月受压 -1；运克岁（月干克年干）主动可为 +1——
  // 原写 (x+3)%5，条件、文案、评分三者方向互反（把「月克年」当「年克月」且评分符号也反）
  var yg=GAN.indexOf(gzY.charAt(0));
  var yw=WXIDX[WX[yg]];
  if((yw+2)%5===mw){ vScore-=1; vd.push('流年干'+GAN[yg]+'克本月干'+GAN[mg]+'，年内此月略受压'); }
  else if((mw+2)%5===yw){ vScore+=1; vd.push('本月干'+GAN[mg]+'克流年干'+GAN[yg]+'，此月主动可为'); }
  var mym=(yongIdx2.indexOf(mw)>-1?1:0)+(yongIdx2.indexOf(mz5)>-1?1:0)-(jiIdx2.indexOf(mw)>-1?1:0)-(jiIdx2.indexOf(mz5)>-1?1:0);
  if(mym>0){ vScore+=mym; vd.push('本月喜用五行当值，顺势有为、易出成果'); }
  else if(mym<0){ vScore+=mym; vd.push('本月忌神五行当值，宜守拙蓄势、勿强行推进'); }
  /* 同 wgr：生=(x+1)%5、克=(x+2)%5，原表印/食伤、官杀/财写反 */
  function wgr2(rel){ if(rel===dw5) return '比'; if((rel+1)%5===dw5) return '印(生我)'; if((rel+4)%5===dw5) return '食伤(我生)'; if((rel+2)%5===dw5) return '官杀(克我)'; return '财(我克)'; }
  var vLevel=vScore>=1.5?'吉':(vScore>=-1?'平':'凶');
  var rows=[];
  rows.push({k:'本月',v:ty+'年'+tm+'月 · '+gzY+'年 '+gzM+'月（农历'+sl.lMonth+'月）'});
  rows.push({k:'互动',v:vd.join('；')});
  rows.push({k:'五行喜忌',v:'本月干'+WXN[mw]+'为日主之'+wgr2(mw)+'，本月支'+WXN[mz5]+'为日主之'+wgr2(mz5)+'；'+(p.congGe?('命局属'+p.congGe+'，顺其旺势，喜'+p.yongWx.map(function(x){return WXN[x];}).join('、')+'、忌'+p.jiWx.map(function(x){return WXN[x];}).join('、')):(p.strong?'身旺喜泄克耗、忌印比':'身弱喜生扶、忌泄克耗'))});
  // 月神煞联动：命主驿马/红鸾/天喜与本月支的冲合当值（复用 shenshaDay 同分支，前缀「本月」防误写「今日」）
  var mShen=shenshaDay(p,mz,'本月');
  if(mShen.length) rows.push({k:'月神煞联动',v:mShen.join('；')});
  // 本月建议：按本月实际互动类型＋喜忌当值＋月神煞联动驱动（与「今日建议」同口径，从既有判定提取不自由生成）
  var adv=[];
  if(mrel==='冲') adv.push('本月冲日支，重大决定、搬迁签约宜缓，防变动反复');
  else if(mrel==='刑') adv.push('本月逢刑，忌争辩诉讼，遇事忍让、防口舌小恙');
  else if(mrel==='害') adv.push('本月逢害，防小人暗损与口舌，重要信息勿轻泄');
  else if(mrel==='破') adv.push('本月逢破，忌借贷担保与临时变卦，小事勿较真');
  else if(mrel==='伏吟') adv.push('本月伏吟，事多反复，宜按旧章办事、勿强求突破');
  else if(mrel==='合') adv.push(mHeXing?'本月月令和合但带刑破，合作事宜宜见好就收、勿过度投入':'本月月令和合，利合作洽谈、推进重要计划');
  var mkJoin=mShen.join();
  if(mkJoin.indexOf('驿马当值')>-1) adv.push('驿马当值，本月利出行、走动办事与变动求财');
  else if(mkJoin.indexOf('冲你驿马')>-1) adv.push('本月冲驿马，远行宜缓、出行防奔波');
  if(mkJoin.indexOf('红鸾当值')>-1||mkJoin.indexOf('天喜当值')>-1) adv.push('红鸾天喜联动，本月可留意感情讯息与喜庆之事');
  if(mym>0) adv.push('本月喜用当值，宜顺势推进要事');
  else if(mym<0) adv.push('本月忌神当值，宜低调守成、勿强行扩张');
  if(!adv.length) adv.push('本月平稳，宜按部就班、蓄力而行');
  rows.push({k:'本月建议',v:adv.join('；')});
  rows.push({k:'总评',v:'（单法八字流月）<span class="tag '+tagCls(vLevel)+'">'+vLevel+'</span>　'+(vLevel==='吉'?'本月运势顺遂，宜推进重要计划':(vLevel==='平'?'本月平稳，宜按部就班':'本月偏紧，宜守成、避冲突'))});
  // ===== 多法互参 · 本月综合判定（起占取本月15日午时，避开节气边界；所问维度与今日运势共用 jy_ask）=====
  var askSel=(el('jy_ask')&&el('jy_ask').value)||'zong';
  var askTxt=(el('jy_ask_text')&&el('jy_ask_text').value.trim())||'';
  var hcB=jyHcZiwei(b,p);   // 与今日运势共用紫微缓存
  var hc=hucanCore(p,hcB,ty,tm,mDay,12,askSel,gender,askTxt,monthZhiOfSolar(ty,tm,mDay));
  var rec=hucanRec(hc.hDir,vLevel);
  rows.push({k:'互参总断',v:'本月命层'+hc.mingLabel+'（均分'+hc.mingAvg.toFixed(2)+'）、卜层'+hc.buLabel+'（均分'+hc.buAvg.toFixed(2)+'），'+hc.consistency+'　'+hc.concl});
  rows.push({k:'互参校验',v:(rec.split
      ?'与本月单法总评（'+vLevel+'）不作方向比对——互参各层吉凶不一（'+hc.splitTxt+'），本月各法信息不一致、变数较大；宜按分歧点分别求证，重要计划分步推进、勿一次押满'
      :(rec.same?'与本月单法总评（'+vLevel+'）方向一致，多法互证，可信度较高':'与本月单法总评（'+vLevel+'）方向不一——单法看'+vLevel+'，互参看'+(hc.hDir==='慎'?'禀赋与时机分层':hc.hDir)+'，本月变数较大，重要计划宜分步推进、勿一次押满'))+'；起占：'+ty+'年'+tm+'月'+mDay+'日午时；所问：'+(askTxt?esc(askTxt):askName(askSel))});
  var html=head('月',(monthFromQuery?(ty+'年'+tm+'月'):'本月')+'运势');   // 查任意月时标题直接标年月，避免误以为在看当前月
  html+=jyViewBar('本月');
  html+='<div class="section">'+sec('命主 · '+GAN[p.dayG]+ZHI[p.dayZ]+'日生，'+(p.congGe?p.congGe:(p.strong?'身旺':'身弱')))+listBlock(rows)+'</div>';
  html+='<div class="hint">'+(monthFromQuery?'已按查询日期 '+ty+'年'+tm+'月 计算；清空查询日期可回到当前月。<br>':'')+'月运与日运为两套评分：月运信号权重减半，阈值相应收窄（吉≥1.5、凶&lt;-1），与日运「吉≥2、凶≤-2」不宜直接比分数。</div>';
  html+=hucanPanelHTML('多法互参 · 本月综合判定（所问：'+(askTxt?esc(askTxt):askName(askSel))+'；卜层依 '+hc.guaTime+' 起占）',hc);
  html+=FOOT;
  show('jy_result',html);
}
/* 未来7日运势速览：复用 jyDayEval 同一评分口径，逐日给出吉凶与主因；
   行末小标记从 caiEval/taoEval/shenshaMarks 同源判定提取（仅取旺/动/当值/冲合联动），不自由生成 */
/* 行末小标记悬停释义（与底部图例同源，模块级常量，勿在循环内重建） */
var MK_SAY={'财旺':'今日财星为喜用且透干，求财顺利、财气得力','财忌':'今日财星为忌神当值，防因财受累、莫借贷担保','财中':'今日财星透干而喜忌偏平，财运平顺，宜按部就班求财','桃旺':'今日桃花当值有力且为喜，异性缘旺、感情顺','桃劫':'今日桃花为忌或逢冲破刑，属烂桃花，防感情纠葛是非','桃动':'今日桃花受引动（合/冲/刑/害/破夫妻宫或桃花位），人缘有起色、感情易有变化','情荡':'感情综评动荡：夫妻宫/桃花/红鸾天喜/缘星受冲破刑，防口角波折或分手之象','情顺':'感情综评顺遂：合夫妻宫/缘星来合/喜神被合起，利表白与推进关系','驿马':'驿马当值，主动象，利出行、走动办事、变动求财','冲马':'今日冲你驿马，出行防奔波，远行宜缓','合马':'今日合你驿马，利出行、走动见喜','红鸾':'红鸾当值，喜神临身，主感情喜讯、宜表白','天喜':'天喜当值，喜神临身，主喜事聚集','动鸾':'红鸾被今日支合起，感情有喜讯传来','动喜':'天喜被今日支合起，喜事易动、人情和合'};
function jyWeek(){
  var b=jyBirth(); if(!b) return;
  var p=b.p, gender=b.gender;
  var now=new Date();
  var rows=[];
  for(var i=0;i<7;i++){
    var dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);
    var ev=jyDayEval(p,dt.getFullYear(),dt.getMonth()+1,dt.getDate(),gender);
    var key=(i===0?'今天　':i===1?'明天　':'')+(dt.getMonth()+1)+'月'+dt.getDate()+'日 '+ev.gzD+'日';
    var brief=ev.vd.slice(0,2).join('；');
    // 逐日小标记：财运/桃花取 caiEval/taoEval 的 rank（旺=喜、动带 caution=劫），神煞取 shenshaMarks
    var mks=[];
    var ce=caiEval(p,ev.ss,ev.dgn,ev.dz,ev.lw5,ev.lz5);
    if(ce.rank==='旺') mks.push(['财旺','good']);
    else if(ce.rank==='动') mks.push(['财忌','bad']);
    else if(ce.rank==='中') mks.push(['财中','good']);   // 「中」是正面轻微（财星透干、财运平顺），与「平」（财星不显，中性）区分，标浅绿
    var te=taoEval(p,ev.dz);
    if(te.rank==='旺') mks.push(['桃旺','good']);
    else if(te.caution) mks.push(['桃劫','bad']);
    else if(te.rank==='动') mks.push(['桃动','mid']);
    var he=ev.hun||hunEval(p,ev.dz,ev.dgn,gender);   // 复用 jyDayEval 已算出的感情综评，避免参数变动后各入口不同步
    if(he.rank==='动荡') mks.push(['情荡','bad']);
    else if(he.rank==='顺遂') mks.push(['情顺','good']);
    var smk=shenshaMarks(p,ev.dz);
    for(var mi=0;mi<smk.length;mi++){ var w=smk[mi]; mks.push([w,(w==='冲马')?'bad':((w==='红鸾'||w==='天喜')?'good':'mid')]); }
    /* 缘象：正面感情信号日附对方五行取象（社交留意用） */
    var yxw=yuanXiang(p,ev.dgn,ev.dz,gender);
    var mkHtml='';
    if(mks.length){
      var parts=[];
      for(var mj=0;mj<mks.length;mj++){ var mkw=mks[mj][0]; parts.push('<span class="tag '+mks[mj][1]+'" title="'+(MK_SAY[mkw]||'')+'">'+mkw+'</span>'); }
      mkHtml='　'+parts.join(' ');
    }
    rows.push({k:key,v:'<span class="tag '+tagCls(ev.vLevel)+'">'+ev.vLevel+'</span>（'+ev.vScore+'分）　'+brief+mkHtml+(yxw?'<br><span title="今日向你靠近之人的五行取象（依《渊海子平》五行形貌）" class="xjs54"><b class="xjs52">缘象</b>　'+yxw+'</span>':'')});
  }
  var html=head('七','未来7日运势速览');
  html+=jyViewBar('未来7日');
  html+='<div class="section">'+sec('命主 · '+GAN[p.dayG]+ZHI[p.dayZ]+'日生，'+(p.congGe?p.congGe:(p.strong?'身旺':'身弱'))+' · 逐日吉凶')+listBlock(rows)+'</div>';
  html+='<div class="hint">评分口径与「今日运势」一致：日支互动（合冲刑害破伏吟）+日干十神/五合+喜用五行+黄历宜忌+流年支，规则驱动可复算。行末小标记图例：财旺=财星喜用透干、财忌=财星为忌防财累、财中=财星透干平顺、桃旺=桃花当值有力、桃劫=桃花带忌逢冲破刑（烂桃花）、桃动=桃花引动、情荡=感情综评动荡（夫妻宫/喜星/缘星受冲破）、情顺=感情综评顺遂（合宫/缘星来合）、驿马/红鸾/天喜=神煞当值、冲马=冲驿马远行宜缓、合马=合驿马利走动、动鸾=红鸾被合有喜讯、动喜=天喜被合喜事动。标记悬停可看释义，仅供参考。</div>';
  html+=FOOT;
  show('jy_result',html);
}
function doXiao(){
  var m=+el('xn_month').value,d=+el('xn_day').value,h=+el('xn_hour').value;
  if(!m||!d){ toast('请填写月日'); return; }
  var x=xiaoliunian(m,d,h);
  var r=x.res;
  var html=head('壬','小六壬');
  html+='<div class="section">'+sec('掌诀结果')+'<div class="zi-box"><div class="zi-char">'+r.name+'</div><div class="xjs22"><span class="tag '+tagCls(r.attr)+'">'+r.attr+'</span></div></div></div>';
  html+='<div class="section">'+sec('详解')+listBlock([
    {k:'属性',v:'五行'+r.wx+' · 色'+r.color+' · 方位'+r.dir},
    {k:'断语',v:r.desc},
    {k:'历程',v:'月→'+XLN[x.p1].name+'，日→'+XLN[x.p2].name+'，时→'+r.name}
  ])+'</div>';
  var askv=el('xn_ask').value;
  html+='<div class="section">'+sec('所问（'+xiaoAskName(askv)+'）')+listBlock([{k:'断语',v:xiaoAskDuan(x,askv)}])+(askv==='bing'?'<div class="hint">问事断语为传统口诀，不构成医疗建议；身体不适请及时就医。</div>':'')+'</div>';
  html+=FOOT;
  show('xn_result',askEcho('xn_q')+html);
}
function nowXiao(){
  var d=new Date();
  var hour=Math.floor((d.getHours()+1)/2)%12;
  var sl=solar2lunar(d.getFullYear(), d.getMonth()+1, d.getDate());
  if(sl){ el('xn_month').value=sl.lMonth; el('xn_day').value=sl.lDay; } // 小六壬按农历月日起课
  else { el('xn_month').value=d.getMonth()+1; el('xn_day').value=d.getDate(); }
  el('xn_hour').value=hour;
  doXiao();
}

/* ================================================================
   测字渲染
   ================================================================ */
/* 快捷入口：测字随机字 / 择日用今天 / 一掌经用当前时间 */
function randomChar(){ var keys=Object.keys(CZ_LIB); var s=keys[Math.floor(Math.random()*keys.length)]; el('cz_char').value=s; doCezi(); }
function todayZheji(){ var n=new Date(); el('zj_date').value=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'); doZheji(); }
function nowYizhang(){ var n=new Date(); el('yz_year').value=n.getFullYear(); el('yz_month').value=n.getMonth()+1; el('yz_day').value=n.getDate(); el('yz_hour').value=Math.floor((n.getHours()+1)/2)%12; doYizhang(); }
function nowKanyu(){ var n=new Date(); var sl=solar2lunar(n.getFullYear(),n.getMonth()+1,n.getDate()); el('ky_year').value=n.getFullYear(); el('ky_liunian').value=n.getFullYear(); el('ky_month').value=sl?sl.lMonth:(n.getMonth()+1); doKanyu(); }
function doCezi(){
  var ch=el('cz_char').value.trim();
  if(!ch){ toast('请输入一个字'); return; }
  var ask=(el('cz_ask')&&el('cz_ask').value)||'zong';
  var lib=CZ_LIB[ch];
  var html=head('字','测字解意');
  if(lib){
    var lv=lib[2]>=8?'good':(lib[2]>=6?'mid':'bad');
    html+='<div class="section">'+sec('「'+esc(ch)+'」字')+'<div class="zi-box"><div class="zi-char">'+esc(ch)+'</div><div class="xjs22"><span class="tag '+lv+'">'+lib[1]+'</span></div></div></div>';
    html+='<div class="section">'+sec('解意')+listBlock([{k:'字义',v:lib[1]},{k:'字义所指',v:lib[3]}])+'</div>';
    html+='<div class="section">'+sec('所问 · '+czAskName(ask))+listBlock([{k:'断语',v:CZ_ASK[ask][lv]}])+'</div>';
  } else {
    var manV=(el('cz_stroke')&&el('cz_stroke').value)||'';
    var manN=parseFloat(manV);
    var st=xmStroke(ch), fromManual=false;
    if(!st&&isFinite(manN)&&manN>0&&manN<=64){ st=Math.round(manN); fromManual=true; }   // 未收录字：允许手填康熙笔画补算数理
    html+='<div class="section">'+sec('「'+esc(ch)+'」字')+'<div class="zi-box"><div class="zi-char">'+esc(ch)+'</div><div class="xjs22"><span class="tag mid">未收录详解</span></div></div></div>';
    if(st){
      var slv=xmShuli(st)=== '凶'?'bad':(xmShuli(st)==='吉'?'good':'mid');
      html+='<div class="section">'+sec('解意（参考）')+listBlock([
        {k:'康熙笔画',v:(fromManual?'你手填 ':'')+st+' 画'},
        {k:'笔画数理',v:'<span class="tag '+slv+'">'+xmShuli(st)+'</span>　'+xmShuliDesc(st)},
        {k:'所问 · '+czAskName(ask),v:CZ_ASK[ask][slv]+'（仅据单字笔画作数理参考，未录入字义详解）'}
      ])+'</div>';
    } else {
      html+='<div class="section">'+sec('解意')+listBlock([{k:'提示',v:'该字既未录入字义详解库，也暂无康熙笔画数据。可手填该字的康熙笔画（非简体笔画）后按笔画数理作参考，或换测字库内常用字（如 福/财/成/顺/和）。'},{k:'所问 · '+czAskName(ask),v:'字未收录，本项暂不作断语。'}])+'</div>';
      html+='<div class="section">'+sec('手填康熙笔画')+'<div class="xjs55"><input type="number" id="cz_stroke" value="'+esc(manV)+'" min="1" max="64" placeholder="如 12" class="xjs56"><button class="btn" data-act="doCezi">按此笔画解</button></div><div class="hint">康熙笔画与简体笔画常有出入（如「说」简9、康熙14），不确定时可查《康熙字典》。</div></div>';
    }
  }
  html+=FOOT;
  show('cz_result',askEcho('cz_q')+html);
}

/* ================================================================
   择日渲染
   ================================================================ */
/* 整月黄历速览：逐日 干支/建除/宜忌/吉时数（支持只看宜/只看忌） */
var ZJ_MF='all';
function zjMonthFilter(f){ ZJ_MF=f; doZhejiMonth(); }
function doZhejiMonth(){
  var dateStr=el('zj_date').value;
  var ask=el('zj_ask').value;
  if(!dateStr){ toast('请先选择查询日期（取该年月生成整月）'); return; }
  var p=dateStr.split('-');
  var y=+p[0], m=+p[1];
  var days=new Date(y,m,0).getDate();
  var rows=[], cnt={宜:0,忌:0,平:0};
  for(var d=1;d<=days;d++){
    var z=zheji(y,m,d,ask);
    cnt[z.verdict]=(cnt[z.verdict]||0)+1;
    if(ZJ_MF!=='all' && z.verdict!==ZJ_MF) continue;
    var vt=z.verdict==='宜'?'good':(z.verdict==='忌'?'bad':'mid');
    var jsh=zhiShiJiXiong(z.z).filter(function(s){return s.good;}).length;
    rows.push({k:m+'月'+d+'日',v:GAN[z.g]+ZHI[z.z]+'日 · 建除'+z.jc+'（'+z.jcGood+'）<span class="tag '+vt+'">'+z.verdict+'</span> · 宜'+z.yiTxt+' · 忌'+z.jiTxt+' · 吉时'+jsh+'个'});
  }
  var html=head('历',y+'年'+m+'月 · 整月速览');
  var fbtn=function(f,label){ return '<button class="btn '+(ZJ_MF===f?'':'btn-ghost')+'" data-act="zjMonth" data-f="'+f+'">'+label+'</button>'; };
  html+='<div class="section">'+sec(y+'年'+m+'月（'+days+'天）每日宜忌')+
    '<div class="btn-row xjs57">'+fbtn('all','全部')+fbtn('宜','只看宜')+fbtn('忌','只看忌')+'</div>'+
    '<div class="hint">本月共 宜 '+cnt['宜']+' 天 · 忌 '+cnt['忌']+' 天 · 平 '+(cnt['平']||0)+' 天；当前显示 '+rows.length+' 天。</div>'+
    (rows.length?listBlock(rows):'<div class="hint">该筛选下本月无对应日期。</div>')+'</div>';
  html+=FOOT;
  show('zj_month_result',html);
}
/* 黄黑道吉凶时（十二神时）：青龙明堂天刑朱雀金匮天德白虎玉堂天牢玄武司命勾陈 12神；日支子起青龙、顺推12时辰 */
function zhiShiJiXiong(dayZ){
  var SEQ=['青龙','明堂','天刑','朱雀','金匮','天德','白虎','玉堂','天牢','玄武','司命','勾陈'];
  var GOOD={'青龙':1,'明堂':1,'金匮':1,'天德':1,'玉堂':1,'司命':1};
  var out=[];
  for(var t=0;t<12;t++){
    var nm=SEQ[(t+dayZ)%12];
    // 传统时辰写法：子时23-1、丑时1-3……每时辰跨两小时，首时辰跨日
    var r1=t===0?'23':pad2(t*2-1), r2=t===0?'1':pad2(t*2+1);
    out.push({h:t*2,good:!!GOOD[nm],name:nm,zhi:ZHI[t],rng:r1+'-'+r2});
  }
  return out;
}
function pad2(n){ return (n<10?'0':'')+n; }
function doZheji(){
  var dateStr=el('zj_date').value;
  var ask=el('zj_ask').value;
  if(!dateStr){
    var d=new Date();
    dateStr=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  }
  var p=dateStr.split('-');
  var y=+p[0],m=+p[1],d=+p[2];
  var z=zheji(y,m,d,ask);
  var html=head('历','黄历');
  var vTag=z.verdict==='宜'?'good':(z.verdict==='忌'?'bad':'mid');
  // 忌日原因只列真凶煞（月破/岁破/黑道值神/建除凶），不把天德、月德、天赦等吉神算作「日犯」
  var badWhy=z.shen.filter(function(s){ return s.indexOf('月破')>-1||s.indexOf('岁破')>-1||s.indexOf('黑道')>-1; });
  if(z.jcGood==='凶') badWhy.push('建除凶日（'+z.jc+'）');
  if(!badWhy.length) badWhy.push('综合评分偏低');
  html+='<div class="section">'+sec(y+'年'+m+'月'+d+'日')+listBlock([
    {k:'干支',v:GAN[z.g]+ZHI[z.z]+'日 · 属'+z.sx},
    {k:'建除',v:z.jc+'日 <span class="tag '+tagCls(z.jcGood)+'">'+z.jcGood+'</span>'},
    {k:'神煞',v:z.shen.length?z.shen.join('、'):'当日无临盘吉凶神煞'},
    {k:'三煞',v:z.sansha},
    {k:'日冲',v:z.richong+'　<span class="xjs6">（当日所冲生肖与煞方宜避，尤其动土、远行、嫁娶）</span>'},
    {k:'吉神方位',v:z.jf+'　<span class="xjs6">（依《协纪辨方书》按日干定；阳贵/阴贵神非「天乙贵人」）</span>'},
    {k:'宜',v:z.yiTxt},
    {k:'忌',v:z.jiTxt},
    {k:'所选·'+z.askName,v:(z.verdict==='宜'?'此日建除值'+z.jc+'，<span class="tag good">宜</span>　宜行'+z.askName+'，可另择吉时'
        :(z.verdict==='忌'?'<span class="tag bad">忌</span>　日犯'+badWhy.join('、')+'，宜避'+z.askName
        :'<span class="tag mid">平</span>　建除中平，'+z.askName+'可行但宜另择吉时与吉方'))},
    {k:'今日吉时',v:zhiShiJiXiong(z.z).map(function(s2){return '<span class="tag '+(s2.good?'good':'bad')+'">'+s2.zhi+'时('+s2.rng+') '+s2.name+'</span>';}).join(' ')}
  ])+'</div>';
  html+=FOOT;
  show('zj_result',html);
}

/* ================================================================
   多法互参引擎
   ================================================================ */
function sendToHucan(y,m,d,h,gender,lon){
  // 填入互参页并跳转（互参页可能是惰性挂载的，先挂载再写值）
  hydrateRoute('hucan');
  el('hc_year').value=y;el('hc_month').value=m;el('hc_day').value=d;
  el('hc_hour').value=(h===''?12:h); el('hc_gender').value=gender||'male';
  if(lon!==undefined&&el('hc_lon')) el('hc_lon').value=lon;
  location.hash='#hucan';
  doHucan();
}
/* 多法互参核心（命卜两层）——互参页与「今日运势」共用同一口径，防两处写偏：
   命层＝八字＋紫微，依出生信息看先天禀赋与终身趋向；
   卜层＝梅花/大六壬/奇门/六爻/小六壬，依起卦时辰看当下之机。
   全部为规则拼装，不做自由生成。p=buildBazi 命盘（含 yongWx/jiWx/congGe/dayun/qiyun），
   b=buildZiwei 盘；gy/gm/gd/gh=起卦公历与24小时（缺省取当前系统时间）；
   ask=所问维度（驱动命层与卜层用神），askText=自由问题（仅回显，不参与占断）；
   gender 用于六爻用神男女分断。 */
/* monthZhi（可选）：所评月支索引 0子..11亥。仅「本月运势」传，用于叠加流月喜忌 ±0.3；
   日运互参不传——日层已有当日信号，再叠流月会重复计分 */
function hucanCore(p,b,gy,gm,gd,gh,ask,gender,askText,monthZhi){
  // 起占时间缺省取当前系统时间；命层岁运与卜层起占共用同一「起占年」，避免两处时间口径不一
  var nowD0=new Date();
  if(!gy){ gy=nowD0.getFullYear(); } if(!gm){ gm=nowD0.getMonth()+1; }
  if(!gd){ gd=nowD0.getDate(); } if(!(gh>=0)){ gh=nowD0.getHours(); }
  // ===== 命层（八字+紫微）：依出生信息，看先天禀赋与终身趋向 =====
  var mingVotes=[];
  var bzScore=scoreBazi(p,ask);
  /* 大运流年修正：取「起占年」而非系统当前年（互参页可指定起卦时间，岁运须随之定位）。
     起占年按立春切分：元旦~立春前属上一流年（今日/本月/流年互参共用本条，原直接传公历年会差一年） */
  var cy=suiYear(gy,gm,gd);
  var sui=baziSuiyun(p,p.bY,cy,gm,gd); // 返回 [大运, 流年, 流月...]
  var dayunLine=sui[1]||'', liunianLine=sui[3]||'';
  /* 岁运喜忌改取 baziSuiyun 的结构化 meta（原匹配「喜用」文案，文案一改即失效，与已修复的 preQy 属同类脆弱）；
     兜底：若 sui.meta 缺失（如旧版缓存数据），回退字符串匹配，避免 undefined 被 !! 成 false 而把喜用运误判为忌神运 */
  var suiMeta=sui.meta||{};
  var dyYong=(typeof suiMeta.dyYong==='boolean')?suiMeta.dyYong:(dayunLine.indexOf('喜用')>-1);
  var lyYong=(typeof suiMeta.lyYong==='boolean')?suiMeta.lyYong:(liunianLine.indexOf('喜用')>-1);
  var preQy=(typeof suiMeta.preQy==='boolean')?suiMeta.preQy:(((cy-p.bY)*12) < (p.qiyun*12+(p.qiyunMon||0)));
  /* 喜用 +0.5 / 忌神 -0.3 为有意的不对称：岁运喜用属「可借之势」，忌神只是「不宜主动」，
     并非对等凶险；若改成对称，等于把「平运」整体推偏，故保留并在此说明（勿当笔误去改） */
  if(!preQy){ if(dyYong) bzScore+=0.5; else bzScore-=0.3; }
  if(lyYong) bzScore+=0.5; else bzScore-=0.3;
  /* 流月喜忌（仅月运传入）：月级权重取岁运的一半以下，避免把「某月不利」抬成整体凶判 */
  var mNote='';
  if(monthZhi!==undefined && suiMeta.mMap && typeof suiMeta.mMap[monthZhi]==='boolean'){
    bzScore+= suiMeta.mMap[monthZhi] ? 0.3 : -0.3;
    mNote='；本月（'+ZHI[monthZhi]+'月）'+(suiMeta.mMap[monthZhi]?'为喜用之月':'为忌神之月');
  }
  bzScore=Math.max(-2,Math.min(2,bzScore));
  var suiNote='当前'+dayunLine.replace(/^.*?·/,'')+'；'+liunianLine.replace(/^.*?——/,'')+mNote;
  mingVotes.push({name:'八字命理',score:bzScore,detail:baziAskDuan(p,ask)+'（岁运：'+suiNote+'）'});
  mingVotes.push({name:'紫微斗数',score:scoreZiwei(b,ask),detail:ziweiAskDuan(b,ask)});
  // ===== 卜层（梅花+大六壬+奇门+六爻+小六壬）：依问事时辰，看当下此事之机 =====
  /* 卜层日期分两路：
     ①奇门（qimenJu）与六壬（liurenKe）自身已按 zishiAdvance 处理晚子日柱，必须传原始日期，否则会重复进位一天；
     ②梅花/六爻/小六壬以「农历年支+农历月+农历日」起卦、自身不处理晚子，须用进位后的日期，
       否则 23-24 点起占仍按当日农历日，与命层/奇门日柱差一天 */
  var buD=lateZiDate(gy,gm,gd,gh);
  var slNow=solar2lunar(buD.y,buD.m,buD.d);
  var lm=slNow?slNow.lMonth:buD.m, ld=slNow?slNow.lDay:buD.d;
  var qh=hourZhi(gh);
  var buVotes=[];
  // 梅花（问事时间起卦：年支+农历月+农历日 上卦，加时辰 下卦）
  /* 年支取「农历年」（正月初一换年），原用公历年支 → 每年春节前起占整支错位（如 2024 年 1 月仍按辰年） */
  var yrIdx=slNow?yearGanZhi(slNow.lYear)[1]+1:yearGanZhi(gy)[1]+1;
  var mg=meihuaGua(yrIdx,lm,ld,qh+1);
  buVotes.push({name:'梅花易数',score:scoreMeihua(mg),detail:meihuaAskDuan(mg,ask)});
  // 大六壬（日柱与月将皆依公历；晚子进位由 liurenKe 内部按 rawHour 自行处理，此处传原始日期）
  var lk=liurenKe(gy,gm,gd,qh,gh);
  buVotes.push({name:'大六壬',score:scoreLiuren(lk),detail:liurenAskDuan(lk,ask)});
  // 奇门遁甲（三式之一，日柱/节气依公历，时辰传24小时制；晚子进位同由 qimenJu 内部处理）
  var qj=qimenJu(gy,gm,gd,gh);
  buVotes.push({name:'奇门遁甲',score:scoreQimen(qj,ask),detail:qimenAskDuan(qj,ask)});
  // 六爻（与梅花同源的时间起卦：年支序+农历月+农历日定上卦，再加时辰序数定下卦与动爻）
  var lqSum=yrIdx+lm+ld+(qh+1);
  var lq=liuyaoGua(((yrIdx+lm+ld)%8)||8,(lqSum%8)||8,lqSum);
  lq.ask=ask; lq.gender=gender; lq.dateY=buD.y; lq.dateM=buD.m; lq.dateD=buD.d;  // 用神/月建/日辰依起卦时间（含晚子进位）
  var curMZ=monthZhiOfSolar(buD.y,buD.m,buD.d);
  buVotes.push({name:'六爻',score:scoreLiuyao(lq,ask,curMZ),detail:liuyaoAskDuan(lq,ask)+'（按起占时刻自动成卦，非手摇）'});
  // 小六壬（依农历月日起）——所问维度接入六宫×七事分类断语表（XIAO_ASK，表驱动）
  var xn=xiaoliunian(lm,ld,qh);
  var xaAsk={cai:'cai',hun:'hun',chu:'chu',jian:'bing',guan:'gs'}[ask]||'';
  buVotes.push({name:'小六壬',score:scoreXiao(xn.res.attr),detail:xn.res.name+'：'+(xaAsk?xiaoAskDuan(xn,xaAsk):xn.res.desc)});
  var votes=mingVotes.concat(buVotes);
  function layerAvg(arr){ return arr.reduce(function(a,v){return a+v.score;},0)/arr.length; }
  function dirOf(avg){ return avg>0.3?'吉':(avg<-0.3?'凶':'平'); }
  // 同层吉凶对立检测：一层内既有偏吉派又有偏凶派即视为「分歧」，不以平均分掩盖（
  // 例：卜层3吉1凶1平，均值仍为吉，但结论若强行判吉就与「分歧提示」自相矛盾）
  function tally(arr){
    /* 「平」的计数变量命名 ping：原用 p 与外层形参 p（命盘）同名，虽作用域隔离不影响逻辑，但极易在维护时误用 */
    var j=0,x=0,ping=0;
    arr.forEach(function(v){ if(v.score>0.3) j++; else if(v.score<-0.3) x++; else ping++; });
    return {j:j,x:x,p:ping,split:(j>0&&x>0),txt:j+'吉'+x+'凶'+ping+'平'};
  }
  var mingAvg=layerAvg(mingVotes), buAvg=layerAvg(buVotes);
  var mingDir=dirOf(mingAvg), buDir=dirOf(buAvg);
  var mingT=tally(mingVotes), buT=tally(buVotes);
  var mingSplit=mingT.split, buSplit=buT.split, anySplit=mingSplit||buSplit;
  var mingLabel=mingSplit?'分歧':mingDir, buLabel=buSplit?'分歧':buDir;
  var splitTxt=(mingSplit?('命层'+mingT.txt):'')+((mingSplit&&buSplit)?'；':'')+(buSplit?('卜层'+buT.txt):'');
  var total=votes.reduce(function(a,v){return a+v.score;},0);
  var avg=total/votes.length;
  var stdDev=Math.sqrt(votes.reduce(function(a,v){return a+(v.score-avg)*(v.score-avg);},0)/votes.length);
  var consistency=stdDev<=0.8?'高度一致':(stdDev<=1.5?'基本一致':'分歧明显');
  // 同层出现吉凶对立时一致性必须标为分歧明显，避免「3吉1凶」仍显示高度一致
  if(anySplit) consistency='分歧明显';
  // 综合裁决：命×卜 交叉（六支与结论一一对应）；任一层内部分歧则总断为【分歧】，不强行归一
  var concl;
  if(anySplit){
    concl='【分歧】'+(mingSplit?('命层八字与紫微结论不一（'+mingT.txt+'）'):('命层'+mingDir))+'；'+(buSplit?('卜层五术吉凶不一（'+buT.txt+'）'):('卜层'+buDir))+'。'+askName(ask)+'各法未形成一致方向，不宜强行综合为吉凶——宜按分歧点分别求证：方位看奇门、事态看六爻、通象看梅花与六壬，并以与你实际经历更贴合的一法为主；重大决定分步推进，勿一次押满。';
  } else if(mingDir==='吉'&&buDir==='吉'){
    concl='【吉】命层先天禀赋佳，卜层当下时机亦顺，'+askName(ask)+'内外俱顺，可积极进取、把握良机。';
  } else if(mingDir==='凶'&&buDir==='凶'){
    concl='【凶】命层先天于此域偏弱，卜层当下又逢阻滞，'+askName(ask)+'内外皆蹇，宜退守蓄力、避其锋芒，勿强求。';
  } else if(mingDir==='吉'&&buDir==='凶'){
    concl='【先凶后吉】命层有此禀赋，但卜层显示当下时机未到，'+askName(ask)+'宜暂缓、待时而动，时机转好后自有发挥。';
  } else if(mingDir==='凶'&&buDir==='吉'){
    concl='【先吉后慎】命层先天偏弱，但卜层当下有机可乘，'+askName(ask)+'可借此时机行事，然须防后劲不足，见好即收、不可久贪。';
  } else if(mingDir==='平'){
    concl='命层中平，'+askName(ask)+'无先天大起大落，成败多取决于当下操作；卜层'+buDir+'，宜依卜断而行。';
  } else {
    concl='卜层中平，此事当下无明显吉凶，'+askName(ask)+'成败在人为；命层'+mingDir+'，宜顺命层之势而为之。';
  }
  // 归一方向（供「与单法总评」校验）：两层皆吉/皆凶取吉凶，一层平则取另一层，吉凶相反归「慎」；
  // 任一层内部吉凶对立则归「疑」——不参与吉凶比对，校验行改为「分歧」表述
  var hDir;
  if(anySplit) hDir='疑';
  else if(mingDir==='吉'&&buDir==='吉') hDir='吉';
  else if(mingDir==='凶'&&buDir==='凶') hDir='凶';
  else if(mingDir==='平') hDir=buDir;
  else if(buDir==='平') hDir=mingDir;
  else hDir='慎';
  // 白话解读（只保留「一句话结论 + 行动建议」，不再重复总断里的命层/卜层描述）
  var what=askText?('你问的「'+esc(askText)+'」'):askName(ask)+'这事';
  var brief=({吉:'大方向可成',凶:'大方向不利',慎:'有本事但时机未到',疑:'各派说法不一'})[hDir]||'整体中平';
  var act=hucanAct(mingDir,buDir,anySplit,splitTxt);
  var plain=what+'，'+brief+'。'+act;
  if(consistency==='分歧明显'&&!anySplit) plain+='不过各派整体离散度较大，说明这事变数大，建议多留个心眼、不要孤注一掷。';
  // 起卦时间核对文本（卜层依此时间起占）
  var zhiName=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'][qh];
  var guaTime='公历 '+gy+'年'+gm+'月'+gd+'日 '+gh+'时（'+zhiName+'时）';
  if(buD.y!==gy||buD.m!==gm||buD.d!==gd) guaTime+='，晚子归次日（'+buD.m+'月'+buD.d+'日）';
  if(slNow) guaTime+='；农历 '+slNow.gzYear+'年'+(slNow.isLeap?'闰':'')+lm+'月'+ld+'日';
  return {mingVotes:mingVotes,buVotes:buVotes,votes:votes,mingAvg:mingAvg,buAvg:buAvg,
    mingDir:mingDir,buDir:buDir,mingLabel:mingLabel,buLabel:buLabel,
    mingSplit:mingSplit,buSplit:buSplit,anySplit:anySplit,mingT:mingT.txt,buT:buT.txt,splitTxt:splitTxt,
    total:total,avg:avg,stdDev:stdDev,consistency:consistency,
    concl:concl,hDir:hDir,plain:plain,guaTime:guaTime,qh:qh,gzY:gy,gzM:gm,gzD:gd,gzH:gh,buD:buD};
}
/* 白话「行动建议」：按命层×卜层方向收束（抽为独立函数便于回归断言，避免分支遗漏）
   必须覆盖 9 种组合（吉/凶/平 × 吉/凶/平）——原漏「命层有方向 + 卜层平」，
   会让 brief「大方向可成」与 act「看不出明显吉凶」自相矛盾；两层皆平时原句又会把「平」说成「逆」 */
function hucanAct(mingDir,buDir,anySplit,splitTxt){
  if(anySplit){
    return '各派看法不一致（'+splitTxt+'），所以这里不硬给吉凶。建议别只信一个结果：挑你更信的那一派再细看（问方位看奇门、问事态看六爻、问大势看梅花六壬），大事分两步走，先小试再决定。';
  }
  if(mingDir==='吉'&&buDir==='吉') return '建议大胆去做，天时地利人和都在，把握机会。';
  if(mingDir==='凶'&&buDir==='凶') return '建议暂时别动，先积蓄力量、等时机好转再考虑。';
  if(mingDir==='吉'&&buDir==='凶') return '建议再等等，时机到了自然水到渠成。';
  if(mingDir==='凶'&&buDir==='吉') return '机会可以试试，但见好就收，别贪多。';
  if(mingDir==='平'&&buDir!=='平') return '主要看你自己怎么操作；按卜层的'+(buDir==='吉'?'顺':'逆')+'势来做就行。';
  if(mingDir==='平') return '命层与卜层都看不出明显吉凶，这事更适合先小规模试探、边做边看，不必等一个"该不该做"的结论。';
  return '命层'+(mingDir==='吉'?'有此禀赋':'于此域偏弱')+'，但卜层显示当下时机平平、各术不表态——宜按命层的方向稳扎稳打'+(mingDir==='吉'?'，不必等"绝对有利"的信号':'，别指望靠一时运气扳回')+'。';
}
/* 两层评分面板（互参页与今日运势共用，避免两处样式与取值写偏） */
function hucanLayerHTML(title,arr,avg,dir){
  var s='<div class="ref-panel xjs58"><div class="rp-title">'+title+'（均分 '+avg.toFixed(2)+'，'+dir+'）</div><div class="vote">';
  arr.forEach(function(v){
    var cls=v.score>0?'agree':(v.score<0?'oppose':'flat');
    var lab=v.score>0?'吉':(v.score<0?'凶':'平');
    s+='<div class="v-item"><div class="v-name">'+v.name+(v.name==='六爻'?'<span class="xjs59">（时间起卦）</span>':'')+'</div><div class="v-score '+cls+'">'+lab+'</div><div class="ref-bar"><span data-w="'+((Math.abs(v.score)/2)*50)+'"></span></div></div>';
  });
  return s+'</div></div>';
}
/* 互参面板（命卜两层 + 裁决 + 各派详解 + 口径说明）：今日运势/本月运势共用，避免两处样式与说明写偏 */
function hucanPanelHTML(title,hc){
  var s='<div class="section">'+sec(title);
  s+=hucanLayerHTML('命层 · 先天禀赋（八字+紫微）',hc.mingVotes,hc.mingAvg,hc.mingLabel);
  s+=hucanLayerHTML('卜层 · 当下之机（五术占断）',hc.buVotes,hc.buAvg,hc.buLabel);
  s+='<div class="conclusion">'+hc.concl+'</div>';
  s+='<details class="xjs22"><summary class="xjs60">各派详解</summary><div class="list">';
  hc.votes.forEach(function(v){ s+=listRow(v.name,v.detail); });
  s+='</div></details>';
  s+='<div class="hint">说明：命层依出生信息（不随时辰变；岁运随起占年定位），卜层依起占时刻（'+hc.guaTime+'）——<b>非今日查询一律固定为该时段中点午时起占</b>（日运取当日12:00、月运取该月15日12:00、流年取当年6月15日12:00），以保证同一目标时段结果可复现；今日查询才按当前钟点。同一时段换时辰起占结果可能不同，属正常。<b>时间口径</b>：命层（八字/紫微）按出生地经度作真太阳时校正，卜层起占用你填的<b>钟表时间</b>（不作真太阳时校正）——出生地经度偏离 120° 较多时，两层可能落在不同时辰，这是有意区分（占事以当下钟表时刻为机），不是算错。所问维度决定命层（八字/紫微）与奇门、六爻的取用，并切换小六壬的六宫问事断语；梅花（体用）、六壬（三传）属通象判断，评分不因所问改变。卜层为时间起卦：梅花/六壬/奇门/小六壬依传统以时起局，六爻此处按起占时刻自动成卦（非手摇铜钱、无起心动念），仅作交叉参考，重大事项建议到「六爻」页手动起卦。任一层内部吉凶不一，总断即标【分歧】，不强行平均成一个吉凶。<br><b>关于均分</b>：各派分值档位并不统一（梅花按体用生克取 2/1/-1/-2、小六壬按六宫吉凶取 2/1/0/-1/-2、奇门与六爻等另有 ±0.5 档），所以均分只作方向参考，不等于等权概率，也不必与单法分数直接比大小；<b>健康维度</b>为简化评分（印星与财星力量对比），仅示意方向，不作病情判断。<br><b>年支口径</b>：梅花、六爻、小六壬的年支随<b>农历年</b>（正月初一换年），与八字页的<b>立春换年</b>不同——在春节与立春之间起占时，两者可能相差一支，属各自体系的有意口径，不是错排。</div></div>';
  return s;
}
/* 互参归一方向与单法总评的校验（「疑」＝层内分歧，不做吉凶比对；「慎」＝命卜两层一吉一凶的分层冲突，不归入中平） */
function hucanRec(hDir,vLevel){
  function norm(d){ return d==='吉'?'吉':(d==='凶'?'凶':'平'); }
  if(hDir==='疑') return {same:false,txt:'分歧',split:true};
  /* 「慎」本质是「命层吉而卜层凶／命层凶而卜层吉」的分层冲突，并非「平」——原经 norm 归平后与单法「平」比对得 same=true，
     会把「内外不一、宜分层看待」误报成「多法互证一致」，故单独返回 same=false */
  if(hDir==='慎') return {same:false,txt:'分层（命卜不一）',split:false};
  var same=norm(hDir)===norm(vLevel);
  return {same:same,txt:same?'一致':'分歧',split:false};
}
function doHucan(){
  var y=+el('hc_year').value,m=+el('hc_month').value,d=+el('hc_day').value,h=+el('hc_hour').value;
  var gender=el('hc_gender').value;
  var ask=el('hc_ask').value;
  var askText=(el('hc_ask_text')&&el('hc_ask_text').value.trim())||'';
  if(!y||!m||!d){ toast('请填写完整出生信息'); return; }
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  // 真太阳时校正
  var lon=lonOf('hc_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  var tsH=ts.h;
  // 真太阳时跨日 → 日期偏移（命层八字与紫微同用校正后日期；卜层起占仍按原公历时刻）
  var py=y,pm0=m,pd0=d;
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); py=_sd.y; pm0=_sd.m; pd0=_sd.d; }
  // 晚子时归次日（与八字页/今日运势同口径；原漏此步，命层日柱差一天）
  var hlz2=lateZiDate(py,pm0,pd0,tsH); py=hlz2.y; pm0=hlz2.m; pd0=hlz2.d;
  // ===== 命层+卜层统一由 hucanCore 计算（与「今日运势」互参共用同一口径）=====
  var p=buildBazi(py,pm0,pd0,tsH,gender);
  p.bY=py; p.bM=pm0; p.bD=pd0;   // 记录校正后出生年月日，供岁运定位
  var b=buildZiwei(py,pm0,pd0,hourZhi(tsH));   // 紫微农历日随真太阳时跨日校正，与 doZiwei 同口径（原传未校正日期会与时辰错配）
  // 起卦时间：用户可手动指定（默认为当前系统时间），确保时间准确
  /* 起卦时留空须按「当前时间」处理：原直接 +'' 得 0，会被当成 0 点（子时）起占，
     与表单旁「默认为当前系统时间」的说明不符；空串传 -1 交给 hucanCore 兜底 */
  var gY=+el('hc_g_year').value, gM=+el('hc_g_month').value, gD=+el('hc_g_day').value;
  var gH=(el('hc_g_hour').value==='')?-1:+el('hc_g_hour').value;
  // 命层+卜层统一由 hucanCore 计算（与「今日运势」互参共用同一口径，防两处写偏）
  var hc=hucanCore(p,b,gY,gM,gD,gH,ask,gender,askText);
  var mingVotes=hc.mingVotes, buVotes=hc.buVotes, votes=hc.votes;
  var mingAvg=hc.mingAvg, buAvg=hc.buAvg;
  var stdDev=hc.stdDev, consistency=hc.consistency, concl=hc.concl, plain=hc.plain;

  var html=head('参','多法互参 · 命卜两层综合断');
  var askShown=askText?('「'+esc(askText)+'」'):('问'+askName(ask));
  html+='<div class="section">'+sec('命主 '+y+'年'+m+'月'+d+'日 '+h+'时 · '+askShown)+'</div>';

  // 起卦时间核对（卜层依此时间起占）
  html+='<div class="list xjs61">'+listRow('起卦时间',hc.guaTime)+'</div>';

  // 两层评分面板（hucanLayerHTML 与「今日运势」共用）
  html+=hucanLayerHTML('命层 · 先天禀赋（八字+紫微）',mingVotes,mingAvg,hc.mingLabel);
  html+=hucanLayerHTML('卜层 · 当下之机（五术占断）',buVotes,buAvg,hc.buLabel);

  // 一致性（层内吉凶对立时必为「分歧明显」，括号内附各层票型）
  html+='<div class="list xjs62">'+listRow('整体一致性',consistency+'（标准差 '+stdDev.toFixed(1)+(hc.splitTxt?'；'+hc.splitTxt+'':'')+'）')
    +listRow('命层','<span class="tag '+tagCls(hc.mingDir)+'">'+hc.mingLabel+'</span>　均分 '+mingAvg.toFixed(2)+'（'+hc.mingT+'）')
    +listRow('卜层','<span class="tag '+tagCls(hc.buDir)+'">'+hc.buLabel+'</span>　均分 '+buAvg.toFixed(2)+'（'+hc.buT+'）')+'</div>';

  // 综合裁决（由 hucanCore 按命×卜交叉统一得出）
  html+='<div class="conclusion">'+concl+'</div>';

  // 白话解读（规则拼装，与裁决分支同源，取自 hucanCore）
  html+='<div class="section xjs20">'+sec('白话解读')+'<div class="list">'+listRow('一句话',plain)+'</div></div>';

  // 证据链
  html+='<div class="section">'+sec('证据链 · 吉凶分判')+'<div class="list">'
    +listRow('吉象之派',votes.filter(function(v){return v.score>0;}).map(function(v){return v.name;}).join('、')||'（无）')
    +listRow('凶象之派',votes.filter(function(v){return v.score<0;}).map(function(v){return v.name;}).join('、')||'（无）')
    +listRow('中平之派',votes.filter(function(v){return v.score===0;}).map(function(v){return v.name;}).join('、')||'（无）')
    +'</div></div>';
  // 各派详解
  html+='<div class="section">'+sec('各派详解')+'<div class="list">';
  votes.forEach(function(v){ html+=listRow(v.name,v.detail); });
  html+='</div></div>';
  html+='<div class="section xjs6">说明：命层依出生信息推演终身趋向；卜层依问事当下时辰起占，反映此事当前之机。两层参看，方知"有无此命"与"此时可为否"。</div>';
  html+=FOOT;
  show('hc_result',html);
}
function askName(a){ var m={shi:'事业',cai:'财运',hun:'婚姻',jian:'健康',xue:'学业',chu:'出行',guan:'官讼',jia:'家宅',zong:'综合'}; return m[a]||'所问'; }

/* 六爻互参评分：卦吉凶 + 用神 + 月令旺衰
   monthZhi: 当月地支索引(0子..11亥)，用于判用神爻旺衰 */
function scoreLiuyao(g,ask,monthZhi){
  var s=0;
  var jx=GUA_JX[g.name]||'中平';
  if(jx==='大吉') s=1.5; else if(jx==='吉'||jx==='小吉') s=1;
  else if(jx==='中吉'||jx==='中平') s=0;
  else if(jx==='小凶') s=-1; else if(jx==='凶'||jx==='大凶'||jx==='险') s=-1.5; else s=0;
  // 动爻为吉位加成
  if(g.dong===g.meta.shi) s+=0.5; // 世动
  // 月令旺衰修正：依所问取用神六亲，看其爻地支五行在月令的旺相休囚死
  if(monthZhi!==undefined){
    /* 用神方向统一走 liuyaoYongMap（婚姻按性别、问病评分取子孙=医药）——原本函数另写一份表，
       且问病评分取子孙、详解取官鬼，两处方向相反却无一处说明 */
    var gen=g.gender||'male';
    var yongQin=liuyaoYongMap(ask,gen).scoreQin;
    var nj=liuyaoNajia(g); // [{zhi,wx,qin}]
    var wxIdx={木:0,火:1,土:2,金:3,水:4};
    // 当月旺之五行
    var mz=monthZhi, wangWx;
    if(mz===2||mz===3) wangWx=0;       // 寅卯木旺
    else if(mz===5||mz===6) wangWx=1;  // 巳午火旺
    else if(mz===8||mz===9) wangWx=3;  // 申酉金旺
    else if(mz===11||mz===0) wangWx=4; // 亥子水旺
    else wangWx=2;                      // 辰戌丑未土旺
    // 找用神爻的旺衰
    var yongWxList=[];
    /* 综合维度原固定取「兄弟」爻——卦中无兄弟时直接跳过旺衰修正（等于不加不减），且兄弟与占者吉凶无必然关系；
       改取世爻（占者自身）论旺衰，与 liuyaoYongshen 的「qita 以世爻代占」口径一致 */
    if(ask==='zong'||!yongQin){
      var shiIdx=(g.meta&&g.meta.shi)?g.meta.shi-1:-1;
      if(shiIdx>=0&&nj[shiIdx]) yongWxList=[wxIdx[nj[shiIdx].wx]];
    } else {
      nj.forEach(function(x){ if(x.qin===yongQin) yongWxList.push(wxIdx[x.wx]); });
    }
    if(yongWxList.length){
      var best=-1;
      yongWxList.forEach(function(yw){
        var lvl;
        if(yw===wangWx) lvl=2;                                    // 旺
        else if((wangWx+1)%5===yw) lvl=1;                         // 相(我生)
        else if((yw+1)%5===wangWx) lvl=0;                         // 休(生我)
        else if((wangWx+2)%5===yw) lvl=-2;                        // 死(令克之：用神被月令克)
        else lvl=-1;                                              // 囚(克令者：用神克月令)
        if(lvl>best) best=lvl;
      });
      if(best>=1) s+=0.5;       // 用神旺相，有力
      else if(best<=-1) s-=0.5;  // 用神休囚死，无力
    }
    /* ===== 世应 / 动爻化变 / 伏神 三象入分 =====
       原评分只有「卦吉凶 + 世爻动 + 用神月令旺衰」，六爻最核心的世应与动变完全不参，
       有应爻生世与应爻克世同分、化回头生与化回头克同分。此处各取 ±0.5（与既有档位一致）：
       ①世应：应为对方/所问之事，应生世得助、应克世受制（《增删卜易》）
       ②动变：动爻为世或用神时，化进神/回头生增力，化退神/回头克受阻
       ③伏神：用神不上卦为伏藏，事难立见；伏神得月令生扶者只是待时（与详解同判据） */
    if(g.meta&&g.meta.wx!==undefined&&g.yang&&g.meta.shi&&g.meta.ying){
      var shiY=nj[g.meta.shi-1], yingY=nj[g.meta.ying-1];
      if(shiY&&yingY){
        var sw=wxIdx[shiY.wx], yw2=wxIdx[yingY.wx];
        if((yw2+1)%5===sw) s+=0.5;
        else if((yw2+2)%5===sw) s-=0.5;
      }
      var bi=liuyaoBianInfo(g);
      var yongQin2=liuyaoYongMap(ask,gen).qin;
      if((g.dong===g.meta.shi)||(yongQin2&&nj[g.dong-1].qin===yongQin2)){
        if(bi.shengKe.indexOf('回头生')>-1||bi.jinTui.indexOf('进神')>-1) s+=0.5;
        else if(bi.shengKe.indexOf('回头克')>-1||bi.jinTui.indexOf('退神')>-1) s-=0.5;
      }
      if(yongQin){
        var dv=new Date();
        var dY=(g.dateY!==undefined)?g.dateY:dv.getFullYear();
        var dM=(g.dateM!==undefined)?g.dateM:dv.getMonth()+1;
        var dD=(g.dateD!==undefined)?g.dateD:dv.getDate();
        var yp=liuyaoYongPos(g,yongQin,dayGanZhi(dY,dM,dD)[1],monthZhi);
        if(yp.fu){
          var fw=wxIdx[yp.fu.wx], mwx=ZHI_WX_IDX[monthZhi];
          if(!(fw===mwx||(mwx+1)%5===fw)) s-=0.5;   // 伏神休囚（无月令生扶）
        }
      }
    }
  }
  return Math.max(-2,Math.min(2,s));
}
function liuyaoAskDuan(g,ask){
  var rows=liuyaoDuan(g);
  return rows[0].v+'。'+liuyaoYongshen(g);
}
/* 小六壬互参评分 */
function scoreXiao(attr){
  if(attr==='大吉') return 2;
  if(attr==='中吉') return 1;
  if(attr==='中凶') return -1;
  if(attr==='大凶') return -2;
  return 0;
}

/* 各派评分与断语 */
function scoreBazi(p,ask){
  var s=0;
  var dw=p.dw;
  // 喜用五行索引：统一取 buildBazi 结果（含从格/专旺），避免按 strong 重算在特殊格时取反
  var yongIdx=p.yongWx;
  function ganYong(g){ return yongIdx.indexOf(WXIDX[WX[g]])>-1; }
  // 统计各十神透出且是否为喜用
  function hasShiYong(name){
    var hit=false;
    p.pillars.forEach(function(pl){ if(pl.label!=='日柱'&&isShi(shishen(p.dayG,pl.g),name)){ if(ganYong(pl.g)){hit=true;} } });
    return hit;
  }
  if(ask==='cai'){ s+=hasShi(p,'财')?(hasShiYong('财')?1.5:0.5):-1; }
  if(ask==='shi'){ var hasG=hasShi(p,'官')||hasShi(p,'杀'); s+=hasG?((hasShiYong('官')||hasShiYong('杀'))?1.5:0.5):(hasShi(p,'印')?0:-1); }
  /* 女命以官杀为夫星：原只查正官，命局仅见七杀时会被判 -1（与「事业」维度已用 官||杀 的口径不一致） */
  if(ask==='hun'){
    var isMale=p.gender==='male';
    var hasXing=isMale?hasShi(p,'财'):(hasShi(p,'官')||hasShi(p,'杀'));
    var xingYong=isMale?hasShiYong('财'):(hasShiYong('官')||hasShiYong('杀'));
    s+=hasXing?(xingYong?1.5:0.5):-1;
  }
  if(ask==='jian'){ s+=p.wxPower[(dw+4)%5]>p.wxPower[(dw+2)%5]?1:-1; }
  if(ask==='xue'){ s+=(hasShi(p,'印')||hasShi(p,'食')||hasShi(p,'伤'))?(hasShiYong('印')||hasShiYong('食')||hasShiYong('伤')?1.5:0.5):-1; }
  if(ask==='chu'){ s+=(hasShi(p,'伤')||hasShi(p,'比')||hasShi(p,'劫'))?1:0; }
  if(ask==='guan'){ s+=(hasShi(p,'官')||hasShi(p,'杀'))?(p.strong?1:-1):0; s+=hasShi(p,'伤')?-0.5:0; }
  if(ask==='jia'){ s+=(hasShi(p,'印')||hasShi(p,'比')||hasShi(p,'劫'))?1:0; }
  if(ask==='zong'){ s+=p.strong?1:-1; s+=(hasShi(p,'官')||hasShi(p,'财'))?1:0; }
  return Math.max(-2,Math.min(2,Math.round(s*2)/2));
}
function baziAskDuan(p,ask){
  if(ask==='xue'||ask==='chu'||ask==='guan'||ask==='jia') return baziAskDetail(p,ask);
  var rows=baziDuan(p);
  var target={cai:'财运',shi:'事业',hun:'婚姻',jian:'健康'}[ask]||'事业';
  for(var i=0;i<rows.length;i++){ if(rows[i].k===target) return rows[i].v; }
  return '综合顺遂';
}
function scoreZiwei(b,ask){
  var s=0;
  var ming=b.ming;
  // 宫位偏移（相对命宫）：命0兄1夫2子3财4疾5迁6友7官8田9福10父11
  var GONG_OFF={cai:[4],shi:[8],hun:[2],jian:[5],xue:[8,0],chu:[6],guan:[8],jia:[9],zong:[0,8]};
  var targets=GONG_OFF[ask]||[0];
  // 命宫主星吉凶：b.stars[i] 存「第 i 颗主星的宫位」，须反查坐命之星的星序
  var mingMain=-1;
  for(var kk=0;kk<14;kk++){ if(b.stars[kk]===ming){ mingMain=kk; break; } }
  var goodStars=[0,1,4,6,10,11]; // 紫微天机天同天府天相天梁
  var badStars=[5,12,13]; // 廉贞七杀破军
  if(goodStars.indexOf(mingMain)>-1) s+=1; else if(badStars.indexOf(mingMain)>-1) s-=1;
  // 化忌入命或相关宫
  var jiPos=zwStarGong(b,b.sh.ji);
  if(jiPos===ming) s-=1;
  // 四化落相关宫位评分
  var luPos=zwStarGong(b,b.sh.lu), quanPos=zwStarGong(b,b.sh.quan), kePos=zwStarGong(b,b.sh.ke);
  for(var i=0;i<targets.length;i++){
    var tg=(ming+targets[i])%12;
    if(luPos===tg) s+=1;       // 化禄入：得财顺遂
    else if(quanPos===tg) s+=0.5; // 化权入：得势
    else if(kePos===tg) s+=0.5;   // 化科入：得名
    if(jiPos===tg) s-=1;          // 化忌入：有损
  }
  /* 庙旺：原只看命宫一颗主星的「星性」（破军庙旺与落陷同分），补亮度修正；
     另加命宫三方四正（财/官/迁）主星亮度合参——紫微以三方四正会照论强弱，单宫庙旺不足以定局 */
  if(mingMain>=0){ var mlv=zwBrightOf(STAR[mingMain],ming); if(mlv>=4) s+=0.5; else if(mlv<=1) s-=0.5; }
  var SAN_OFF=[4,8,6], brNet=0;
  SAN_OFF.forEach(function(off){
    var gp=(ming+off)%12;
    for(var si=0;si<14;si++){
      if(b.stars[si]===gp){ var lv=zwBrightOf(STAR[si],gp); if(lv>=4) brNet++; else if(lv<=1) brNet--; }
    }
  });
  if(brNet>=2) s+=0.25; else if(brNet<=-2) s-=0.25;   // 三方整体庙旺/落陷才计，避免单星抖动
  /* 辅星：六吉（辅弼昌曲魁钺禄存）与四煞+空劫原先完全不参与评分，有左右魁钺与没有同分；
     六吉四煞论「会照」，故除命宫与所问目标宫外，命宫三方四正（财/官/迁）也纳入。
     同一宫取最大权重只计一次（命宫 0.25 > 目标宫 0.2 > 三方 0.15），避免重复叠加 */
  var AUX_JI=['左辅','右弼','文昌','文曲','天魁','天钺','禄存'];
  var AUX_SHA=['擎羊','陀罗','火星','铃星','地空','地劫'];
  function auxAt(gong,scale){
    var a=0;
    AUX_JI.forEach(function(n){ if(b.aux[n]===gong) a+=scale; });
    AUX_SHA.forEach(function(n){ if(b.aux[n]===gong) a-=scale; });
    return Math.max(-2*scale,Math.min(2*scale,a));   // 同宫吉煞过多时截断，避免单宫主导
  }
  var auxW={};
  function markAux(gong,w){ var k=''+gong; if(auxW[k]===undefined||w>auxW[k]) auxW[k]=w; }
  markAux(ming,0.25);
  for(var ii=0;ii<targets.length;ii++){ var tgx=(ming+targets[ii])%12; if(tgx!==ming) markAux(tgx,0.2); }
  SAN_OFF.forEach(function(off){ var gx=(ming+off)%12; if(gx!==ming) markAux(gx,0.15); });
  for(var gk in auxW){ s+=auxAt(+gk,auxW[gk]); }
  // 财帛宫主星（武曲/太阴/天府=财星）
  if(ask==='cai'){ var cai=(ming+4)%12; if(b.stars[3]===cai||b.stars[7]===cai||b.stars[6]===cai) s+=0.5; }
  // 夫妻宫主星
  if(ask==='hun'){ var hun=(ming+2)%12; if(b.stars[8]===hun||b.stars[4]===hun) s+=0.5; else if(b.stars[12]===hun) s-=0.5; }
  // 迁移宫主星
  if(ask==='chu'){ var q=(ming+6)%12; if(b.stars[0]===q||b.stars[10]===q) s+=0.5; else if(b.stars[5]===q||b.stars[12]===q) s-=0.5; }
  return Math.max(-2,Math.min(2,Math.round(s*2)/2));
}
function ziweiAskDuan(b,ask){
  if(ask==='xue'||ask==='chu'||ask==='guan'||ask==='jia') return ziweiAskDetail(b,ask);
  var rows=ziweiDuan(b);
  var target={cai:'财运',shi:'官禄',hun:'婚姻',jian:'健康'}[ask]||'官禄';
  for(var i=0;i<rows.length;i++){ if(rows[i].k===target) return rows[i].v; }
  return '综合顺遂';
}
function scoreMeihua(g){
  var ti=g.ti, yong=g.yong;
  var tw=BAGUA_WX[ti], yw=BAGUA_WX[yong];
  var ti2=WXIDX[tw],y=WXIDX[yw];
  if((ti2+4)%5===y) return 2;
  if((ti2+2)%5===y) return 1;
  if(ti2===y) return 1;
  if((y+2)%5===ti2) return -1;
  return -2;
}
function meihuaAskDuan(g,ask){
  var r=scoreMeihua(g);
  return r>0?'体用相生/比和，'+askName2(ask)+'顺遂':'体用相克，'+askName2(ask)+'有阻，宜谨慎';
}
function askName2(a){ var m={cai:'财运',shi:'事业',hun:'婚姻',jian:'健康',chu:'出行'}; return m[a]||'所问'; }
function scoreLiuren(k){
  var s=0;
  var cj=LR_JIANG_JX[k.csJiang[0]]||'平';
  if(cj==='吉') s+=1; else if(cj==='凶'||cj==='大凶') s-=1;
  var cw=ZHI_WX_IDX[k.chuan[0]], dw=WXIDX[WX[k.tiangan]];
  if((cw+1)%5===dw||cw===dw) s+=1; else if((cw+2)%5===dw) s-=1;
  return Math.max(-2,Math.min(2,s));
}
/* 奇门互参评分：用神门吉凶 + 门宫生克 */
function scoreQimen(j,ask){
  /* 用神映射须覆盖互参的全部 ask 值域（zong/shi/cai/hun/jian/xue/chu/guan/jia）：
     原缺 jian/jia/zong → 全落默认「生门」，问病、问家宅、综合都按求财判，与奇门页 qm_ask 的 bing（疾病→天芮）不一致 */
  var use={cai:'生门',shi:'开门',chu:'开门',guan:'惊门',xue:'景门',he:'六合',hun:'六合',
    jian:'天芮',bing:'天芮',jia:'生门',zong:'开门',sw:'生门'}[ask]||'开门';
  var s=0;
  if(/门$/.test(use)){
    var pos=j.tGates.indexOf(use);
    if(pos>=0){
      var jx=QM_GATE_JX[use]||'平';
      if(jx==='大吉') s+=1.5; else if(jx==='吉') s+=1; else if(jx==='大凶') s-=1.5; else if(jx==='凶') s-=1;
      var gw=QM_GONG_WX[pos], mw=QM_GATE_WX[use];
      if(gw>=0&&mw>=0){
        if((gw+1)%5===mw) s+=0.5;        // 宫生门，得助
        else if((mw+2)%5===gw) s-=0.5;    // 门克宫为迫，受阻
        else if((gw+2)%5===mw) s-=0.5;    // 宫克门为制，牵制
      }
    }
  } else {
    var p2=QM_GOD.indexOf(use)>-1?j.tGods.indexOf(use):j.tStars.indexOf(use);
    if(use==='天芮'){
      /* 天芮为病星（五行属土，WXN 索引 2）：临宫只表示「病象显现」，本身不等于凶。
         原实现与其它星神一样无条件 +0.5（方向错）；仅改成恒 -0.5 又过度。按门与宫星生克分三档：
           ①同宫为开门/生门「且」宫生星（宫火生土）→ +0.5：吉门生扶，病有制
           ②同宫为死门/惊门，或 宫克星、星克宫 → -0.5：病势难制 / 医疗受阻
           ③其余（含用神未临天盘）→ 0：病象虽现，尚无明确顺逆，须合天心、乙奇与旬空再断 */
      if(p2>=0){
        var gw2=QM_GONG_WX[p2], gm2=j.tGates[p2]||'';
        var gongShengStar=(gw2>=0&&(gw2+1)%5===2);   // 宫生星（木0→火1→土2 之「火生土」等）
        var gongKeStar  =(gw2>=0&&(gw2+2)%5===2);     // 宫克星
        var starKeGong  =(gw2>=0&&(2+2)%5===gw2);     // 星克宫（土克水）
        if((gm2==='开门'||gm2==='生门')&&gongShengStar) s+=0.5;
        else if(gm2==='死门'||gm2==='惊门'||gongKeStar||starKeGong) s-=0.5;
      }
    } else if(p2>=0){ s+=0.5; }
  }
  if(j.shiftStar===0) s-=0.5;          // 伏吟迟滞
  else if(j.shiftStar===4) s-=0.3;     // 反吟反复
  return Math.max(-2,Math.min(2,s));
}
function qimenAskDuan(j,ask){
  return qimenJudge(j,ask);
}
function liurenAskDuan(k,ask){
  var s=scoreLiuren(k);
  return s>0?askName6(ask)+'临吉，可成':(s<0?askName6(ask)+'临凶，宜慎':askName6(ask)+'平顺');
}
function askName6(a){ var m={cai:'财运',shi:'事业',hun:'婚姻',jian:'健康',chu:'出行'}; return m[a]||'所问'; }
/* 常用字康熙笔画库（简体→康熙繁体笔画；未收录字回退简体笔画并提示） */
var XM_STROKE={
  '一':1,'二':2,'三':3,'四':5,'五':4,'六':4,'七':2,'八':2,'九':2,'十':2,
  '人':2,'大':3,'小':3,'中':4,'天':4,'地':6,'明':8,'王':4,'李':7,'张':11,'刘':15,
  '陈':16,'杨':13,'黄':12,'赵':14,'周':8,'吴':7,'徐':10,'孙':10,'胡':11,'朱':6,
  '高':10,'林':8,'何':7,'郭':15,'马':10,'罗':20,'梁':11,'宋':7,'郑':19,'谢':17,
  '韩':17,'唐':10,'冯':12,'于':3,'董':15,'萧':19,'程':12,'曹':11,'袁':10,'邓':19,
  '许':11,'傅':12,'沈':8,'曾':12,'彭':12,'吕':7,'苏':22,'卢':16,'蒋':17,'蔡':17,
  '贾':13,'丁':2,'魏':18,'薛':19,'叶':15,'阎':16,'余':7,'潘':16,'杜':7,'戴':18,
  '夏':10,'钟':17,'汪':8,'田':5,'任':6,'姜':9,'范':15,'方':4,'石':5,'姚':9,
  '谭':19,'廖':14,'邹':17,'熊':14,'金':8,'陆':16,'郝':14,'孔':4,'白':5,'崔':11,
  '康':11,'毛':4,'邱':12,'秦':10,'江':7,'史':5,'顾':21,'侯':9,'邵':12,'孟':8,
  '龙':16,'万':15,'段':9,'雷':13,'钱':16,'汤':13,'尹':4,'易':8,'黎':15,'常':11,
  '武':8,'乔':12,'贺':12,'赖':16,'龚':22,'文':4,'姓':11,'名':6,'男':7,'女':3,'严':20,'施':9,
  '子':3,'伟':11,'芳':10,'娜':10,'敏':11,'静':16,'丽':19,'强':11,'磊':15,'军':9,
  '洋':10,'海':11,'波':9,'涛':18,'峰':10,'辉':15,'平':5,'安':6,'宁':14,'华':14,
  '杰':12,'豪':14,'俊':9,'秀':7,'英':11,'花':10,'玲':10,'珍':10,'玉':5,'兰':23,
  '雪':11,'梅':11,'燕':16,'凤':14,'香':9,'红':9,'霞':17,'春':9,'秋':9,'冬':5,
  '月':4,'日':4,'星':9,'云':12,'雨':8,'风':9,'山':3,'水':4,'火':4,'土':3,
  '木':4,'鑫':24,'森':12,'炎':8,'勇':9,'志':7,'斌':12,
  '飞':9,'鹏':19,'虎':8,'阳':17,'光':6,'亮':9,'进':15,
  '东':8,'南':9,'西':6,'北':5,'国':11,'家':10,'福':14,'禄':13,'寿':14,
  '喜':12,'乐':15,'雅':12,'慧':15,'婷':12,'欣':8,'悦':11,
  '倩':10,'涵':12,'宇':6,'轩':10,'晨':11,'曦':20,'昊':8,'然':12,'航':10,
  '泽':17,'润':16,'浩':11,'霖':16,'皓':12,'桐':10,'楠':13,'彬':11,
  '楷':13,'瑞':14,'嘉':14,'宏':7,'博':12,'硕':14,'睿':14,'凡':3,'熙':13,
  '德':15,'道':16,'孝':7,'仁':4,'义':13,'礼':18,'智':12,'信':9,'忠':8,
  '清':12,'新':13,'健':11,'贵':12,'富':12,'荣':14,'耀':20,'彩':11,'宝':20,
  '琳':13,'珊':10,'琪':13,'瑶':15,'璇':16,'瑾':16,'璐':17,'莹':15,'蓉':16,
  '丹':4,'莲':17,'菊':14,'荷':13,'薇':19,'芸':12,
  '芷':10,'若':11,'梦':16,'晓':16,'心':4,'雯':12,'露':20,
  '霜':17,'冰':6,'竹':6,'松':8,'柏':9,'柳':9,'枫':13,'桃':10,
  '杏':7,'莉':13,'蕾':18,'莎':13,'妮':8,'媛':12,'婧':11,'妍':9,'婉':11,
  '依':8,'诗':13,'棋':12,'书':10,'画':12,'琴':13,
  '善':12,'美':9,'谦':17,'和':8,
  '欧':15
};
function xmStroke(ch){
  if(XM_STROKE[ch]) return XM_STROKE[ch];
  // 未收录字：返回 0（调用处按 1 画计并提示"未收录"），非按简体笔画估算
  return 0; // 未知
}
function xmUnknown(ch){ return !XM_STROKE[ch]; }
/* 手填笔画修正：输入框「笔画修正」按「字15,字17」格式覆盖未收录字（康熙笔画，避免生僻字被硬按1画） */
function xmManualFix(){
  var s=(el('xm_fix')&&el('xm_fix').value)||'', o={};
  s.split(/[,，;；\s]+/).forEach(function(t){ var m=t.match(/^(.)(\d{1,2})$/); if(m) o[m[1]]=+m[2]; });
  return o;
}
function xmStrokeOf(ch,fix){
  if(fix&&fix[ch]) return fix[ch];
  return xmStroke(ch);
}
/* 81数理吉凶简表（部分，含常见吉凶数） */
function xmShuli(n){
  var good=[1,3,5,6,7,8,11,13,15,16,17,18,21,23,24,25,29,31,32,33,35,37,39,41,45,47,48,52,57,61,63,65,67,68,81];
  var bad=[2,4,9,10,12,14,19,20,22,26,27,28,34,36,40,42,43,44,46,49,50,51,53,54,56,58,59,60,62,64,66,69,70,72,74,76,77,79,80];
  if(n>81)n=n%81||81;
  if(good.indexOf(n)>-1) return '吉';
  if(bad.indexOf(n)>-1) return '凶';
  return '半吉';
}
function xmShuliDesc(n){
  if(n>81)n=n%81||81;
  var m={1:'太极之数，万物开泰，富贵吉祥',2:'两仪之数，根基不固，一盛一衰',3:'三才之数，天地人和，大吉',4:'四象之数，残破不安，前途多舛',5:'五行之数，福寿绵长',6:'六爻之数，安稳吉昌',7:'七政之数，刚毅果断',8:'八卦之数，意志坚韧',9:'大成之数，吉凶参半，先天不足',10:'终结之数，黑暗无光，徒劳无功',11:'早苗逢雨，稳健发达',12:'掘井无泉，意志薄弱，孤立无援',13:'春日牡丹，智略超群',14:'破兆之数，家庭缘薄，沦落天涯',15:'福寿拱照，立身兴家',16:'厚重载德，安富尊荣',17:'刚强资性，权威显达',18:'有志竟成，功成名就',19:'多难之数，风云蔽日，成功虽早慎防亏空',20:'屋下藏金，非业破运，灾难重重',21:'明月中天，光风霁月',22:'秋草逢霜，怀才不遇，忧愁怨苦',23:'旭日东升，威震四方',24:'家门余庆，丰衣足食',25:'英俊豪迈，资性英敏',26:'变怪之数，波澜重叠，英雄运格',27:'增长之数，欲望无止，自我强则多受谤',28:'阔水浮萍，遭难之数，豪杰气概终世浮躁',29:'智谋兼备，成功可期',30:'非运之数，沉浮不定，凶吉难变（半吉）',31:'智勇得志，名利双收',32:'侥幸多望，贵人得助',33:'旭日升天，家门隆昌',34:'破家之数，见识短小，辛苦遭逢',35:'温和平安，仕途顺利',36:'波澜重叠，常陷穷困，动不如静',37:'权威显达，刚毅果断',38:'磨铁成针，技艺有成，刻意经营（半吉）',39:'富贵荣华，德望兼备',40:'退安之数，谨慎保安，豪胆迈进',41:'德高望重，事事如意',42:'寒蝉在柳，博识多能，专精尚可成',43:'散财之数，须防邪途，外祥内苦',44:'破家亡身，暗藏惨淡，事不如意',45:'新波将及，顺风扬帆',46:'浪里淘金，须防复失，离祖破家',47:'点石成金，花开富贵',48:'德智兼备，官贵之相',49:'转变之数，吉临则吉，凶临则凶，惟靠谨慎',50:'小舟入海，一成一败，吉凶参半',51:'沉浮之数，盛衰交加，天赐平安',52:'先见之明，出类拔萃',53:'曲卷难星，外祥内患，先富后贫',54:'石上栽花，多难悲运，难望成功',55:'善恶之数，外美内恶，忠信坚实（半吉）',56:'浪里行舟，历尽艰辛，四周障害',57:'寒雪青松，多才多艺',58:'晚行之数，先苦后甘，宽宏扬名',59:'寒蝉悲风，时运不济，多苦难言',60:'无谋之数，争名夺利，黑暗无光',61:'贵人相助，天赐福禄',62:'衰败之数，基础虚弱，信用渐失',63:'富甲一方，安稳吉祥',64:'骨肉分离，孤独悲愁，难得心安',65:'巨流归海，四方贵显',66:'岩头步马，进退维谷，艰难不堪',67:'利路亨通，福德兼备',68:'顺风吹火，智谋兼备',69:'非业之数，坐立不安，常陷逆境',70:'残菊逢霜，寂寞之象，晚景凄凉',71:'石上金花，内心劳苦，养神耐劳（半吉）',72:'劳苦之数，先甘后苦，惟靠勇气',73:'无勇之数，志高力微，奋斗不懈（半吉）',74:'残菊经霜，秋叶寂寞，智能不足',75:'退守之数，守则可安，发迹甚迟（半吉）',76:'倾覆之数，离散之数，防不测之祸',77:'家庭有悦，先苦后甘，乐极生悲',78:'晚苦之数，前运亨晚运弱（半吉）',79:'云头望月，挽回乏力，善不足庆',80:'凶星之数，一生困难，辛苦不绝',81:'还元之数，富贵尊荣'};
  return m[n]||('数理'+n+'，吉凶'+(xmShuli(n)));
}
/* 起名建议：姓氏数理 + 出生年五行补益 + 吉祥字库组合 */
/* 姓氏康熙笔画统一取自 XM_STROKE，避免两套笔画表相互冲突（同一姓氏天格只有一个值） */
var QM_LASTBX=(function(){ var o={},s='王李张刘陈杨黄吴赵周徐孙马朱胡郭何高林罗郑梁谢宋唐韩冯于董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康邱史顾侯邵孟秦严尹钱汤施'; for(var i=0;i<s.length;i++){ if(XM_STROKE[s[i]]!=null) o[s[i]]=XM_STROKE[s[i]]; } return o; })();
/* 常见复姓（五格按复姓公式计算：天格=姓两字和、人格=姓末字+名首） */
var FUXING=['欧阳','司马','上官','诸葛','东方','皇甫','尉迟','公孙','慕容','长孙','宇文','司徒','司空','令狐','夏侯','端木','西门','南宫','独孤','申屠','呼延','轩辕','钟离','万俟','闻人','赫连','拓跋','淳于','太叔','宗政','濮阳','单于','公冶','澹台','百里','东郭','南门','第五','谷梁','左丘','东门','梁丘','微生','羊舌','乐正'];
var QM_CHARS={
  '木':[['林',8],['森',12],['松',8],['柏',9],['杰',12],['楠',13],['荣',14],['若',11],['英',11],['芷',10],['芸',10],['茂',11],['桂',10],['梅',11],['嘉',14],['语',14]],
  '火':[['炎',8],['晗',11],['昕',8],['明',8],['旭',6],['智',12],['丹',4],['彤',7],['宁',14],['乐',15],['俊',9],['志',7],['昌',8],['昱',9],['晓',16],['南',9]],
  '土':[['宇',6],['安',6],['坤',8],['岳',8],['峰',10],['岚',12],['城',10],['玉',5],['磊',15],['永',5],['伟',11],['优',6],['培',11],['容',10],['轩',10],['辰',7]],
  '金':[['鑫',24],['铭',14],['锐',15],['钦',12],['钰',13],['世',5],['仙',5],['承',8],['正',5],['瑞',14],['成',7],['胜',9],['静',16],['峻',10],['青',8],['宗',8]],
  '水':[['涵',12],['沐',8],['泽',17],['洋',10],['润',16],['海',11],['涛',18],['清',12],['淳',12],['鸿',17],['文',4],['平',5],['冰',6],['雨',8],['霖',16],['泓',9]]
};
function doQiming(){
  var last=el('xm_last').value.trim();
  if(!last){ toast('请填写姓氏'); return; }
  var qfix=xmManualFix();
  var isFu=last.length===2&&FUXING.indexOf(last)>-1;
  var f1=0,f2=0,bx=0;
  if(isFu){
    // 复姓须两字笔画齐全（天格=姓两字之和，不加1；人格=姓末字+名首）
    f1=xmStrokeOf(last.charAt(0),qfix); f2=xmStrokeOf(last.charAt(1),qfix);
    if(!f1||!f2){ toast('复姓「'+last+'」中有字未收录康熙笔画，请在「笔画修正」按「字+画数」补齐（如 欧15,阳17）后重算'); return; }
    bx=f1+f2;
  } else {
    bx=QM_LASTBX[last]||xmStrokeOf(last,qfix);
  }
  if(!bx){ toast('暂未收录「'+last+'」的康熙笔画，请使用常见姓氏（王李张刘陈……施），或在「笔画修正」补填笔画'); return; }
  var y=+el('qiming_year').value, ty=+el('qiming_type').value;
  if(!y){ toast('请填写出生年份'); return; }
  var qmM=+((el('qiming_month')&&el('qiming_month').value)||0), qmD=+((el('qiming_day')&&el('qiming_day').value)||0), qmH=+((el('qiming_hour')&&el('qiming_hour').value)||0);
  var yg, mingWx, zhiWx, dw, good, alt, refNote;
  if(qmM&&qmD){
    var pQ=buildBazi(y,qmM,qmD,qmH,el('qiming_gender').value,120);
    yg=[pQ.pillars[0].g,pQ.pillars[0].z];
    mingWx=WX[yg[0]];
    zhiWx=WXN[WXIDX[WX[GAN.indexOf(HIDDEN[yg[1]][0])]]];
    dw=WXIDX[WX[yg[0]]];
    var wxN=pQ.yongshen.match(/[木火土金水]/g)||[];
    good=wxN.slice(0,2); alt=wxN.slice(2);
    /* 从格/专旺时 strong 被强制 false，若只写「身弱」会与实际格局矛盾，优先显示格局名 */
    refNote='依完整八字（'+pQ.pillars.map(function(x){return x.label+GAN[x.g]+ZHI[x.z];}).join(' ')+'）'+(pQ.congGe?pQ.congGe:('身'+(pQ.strong?'旺':'弱')))+'，喜用：'+pQ.yongshen;
  } else {
    yg=yearGanZhi(y);
    mingWx=WX[yg[0]]; zhiWx=['水','土','木','木','土','火','火','土','金','金','土','水'][yg[1]];
    dw=WXIDX[mingWx];
    good=[WXN[(dw+4)%5],WXN[dw]]; alt=[WXN[(dw+1)%5],WXN[(dw+2)%5]];
    refNote='未填月日时，暂以年干'+GAN[yg[0]]+'('+mingWx+')为准，推荐补益'+good[0]+'(印·生扶)与'+good[1]+'(比·同气)之字；若八字整体身旺，宜改取'+alt.join('、')+'之字（建议补全生辰按完整八字喜用）';
  }
  if(!good.length) good=['木'];              // 兜底取印（生扶日主之木）
  if(!good[1]) good[1]=good[0];             // 从格/专旺只剩 1 个五行时，五格仍按双五行名型筛选
  var tian=isFu?bx:(bx+1);   // 复姓天格=姓两字之和，不加1
  var pool=QM_CHARS[good[0]].concat(QM_CHARS[good[1]]);
  var results=[];
  var renBase=isFu?f2:bx;   // 复姓人格从姓末字起算，单姓从整个姓起算
  function ge2(n1,n2){ return {ren:renBase+n1,di:n1+n2,wai:(isFu?f1+n2:n2+1),zong:bx+n1+n2}; }
  function ge1(n){ return {ren:renBase+n,di:n+1,wai:(isFu?f1+1:2),zong:bx+n}; }
  function ok(g,strict){ return strict?(xmShuli(g.ren)==='吉'&&xmShuli(g.di)==='吉'&&xmShuli(g.zong)==='吉'&&xmShuli(g.wai)!=='凶'):(xmShuli(g.ren)!=='凶'&&xmShuli(g.zong)!=='凶'); }
  if(ty===2){
    for(var i=0;i<pool.length&&results.length<8;i++)for(var j=i+1;j<pool.length&&results.length<8;j++){
      var g2=ge2(pool[i][1],pool[j][1]);
      if(ok(g2,true)) results.push({name:pool[i][0]+pool[j][0],g:g2,full:true});
    }
    if(results.length<8){
      for(var i2=0;i2<pool.length&&results.length<8;i2++)for(var j2=i2+1;j2<pool.length&&results.length<8;j2++){
        var g3=ge2(pool[i2][1],pool[j2][1]);
        if(ok(g3,false)&&!results.some(function(r){return r.name===pool[i2][0]+pool[j2][0];})) results.push({name:pool[i2][0]+pool[j2][0],g:g3,full:false});
      }
    }
  } else {
    for(var i3=0;i3<pool.length&&results.length<8;i3++){
      var g1=ge1(pool[i3][1]);
      if(ok(g1,true)) results.push({name:pool[i3][0],g:g1,full:true});
    }
    for(var i4=0;i4<pool.length&&results.length<8;i4++){
      var g4=ge1(pool[i4][1]);
      if(ok(g4,false)&&!results.some(function(r){return r.name===pool[i4][0];})) results.push({name:pool[i4][0],g:g4,full:false});
    }
  }
  var html=head('名','起名建议 · '+esc(last)+'姓'+(ty===2?'双字':'单字'));
  html+='<div class="section">'+sec('五行补益分析')+listBlock([
    {k:'出生年',v:y+'年 · '+yg[0]+yg[1]+'（'+GAN[yg[0]]+'属'+mingWx+'、'+ZHI[yg[1]]+'属'+zhiWx+'）'},
    {k:'参考喜用',v:refNote},
    {k:'天格',v:'姓氏「'+esc(last)+'」'+bx+'画 → 天格'+tian+'（'+xmShuliDesc(tian)+'，天格为祖传，不计吉凶）'},
    {k:'字库',v:'候选字取自'+good.join('、')+'两组常用吉祥字（含笔画）'}
  ])+'</div>';
  html+='<div class="section">'+sec('推荐名（'+results.length+'个）'+(results.length<8?' · 组合较少':''))+'<div class="list">';
  if(!results.length) html+=listRow('提示','该姓氏笔画下五格全吉组合较少，请尝试更换名型或姓氏');
  results.forEach(function(r){
    html+=listRow('「'+r.name+'」','天格'+tian+'('+xmShuli(tian)+') · 人格'+r.g.ren+'('+xmShuli(r.g.ren)+') · 地格'+r.g.di+'('+xmShuli(r.g.di)+') · 外格'+r.g.wai+'('+xmShuli(r.g.wai)+') · 总格'+r.g.zong+'('+xmShuli(r.g.zong)+')'+(r.full?'':' · 数理尚可'));
  });
  html+='</div></div>';
  html+='<div class="section">'+sec('用法说明')+listBlock([
    {k:'优先级',v:'总格与人格为重，地格外格次之；三才配置（天人地五行生克）宜顺不宜战'},
    {k:'数理五行',v:'各格五行按尾数取：1,2木 3,4火 5,6土 7,8金 9,0水'},
    {k:'提醒',v:'本建议仅依年柱简化推演与数理生成，正式起名请结合完整八字喜用、家族辈分与字义音律综合考量'}
  ])+'</div>';
  html+=FOOT;
  show('xm_qm_result',html);
}
function doXingming(){
  var last=el('xm_last').value, mid=el('xm_mid').value, end=el('xm_end').value;
  if(!last||!end){ toast('请填写姓名'); return; }
  var unk=[]; var fix=xmManualFix();
  // 逐字检查（复姓须拆成单字查，原把「欧阳」当整体查，永远命中未收录）
  var allCh=last.split('').concat(mid?[mid]:[]).concat(end?[end]:[]);
  allCh.forEach(function(ch){ if(ch && xmStrokeOf(ch,fix)===0 && unk.indexOf(ch)<0) unk.push(ch); });
  // 未收录字不再硬按 1 画：1 画会让天/人/地/总格外格全偏，结论几乎无意义，改为明确阻断并指引补笔画
  if(unk.length){ toast('「'+unk.join('、')+'」未收录康熙笔画。按1画硬算会使五格结论失真，请在上方「笔画修正」按「'+unk[0]+'15」格式填写后重算'); return; }
  // 复姓识别：两字姓氏在复姓表内即按复姓五格计算（欧阳光15+阳17 等）
  var isFu = last.length===2 && FUXING.indexOf(last)>-1;
  var l1=last.length>1?(xmStrokeOf(last.charAt(0),fix)||1):0;
  var l2=isFu?(xmStrokeOf(last.charAt(1),fix)||1):0;
  var lB=isFu?(l1+l2):(xmStrokeOf(last,fix)||1);
  var mB=mid?xmStrokeOf(mid,fix)||1:0, eB=xmStrokeOf(end,fix)||1;
  // 五格（复姓：天格=姓两字和；人格=姓末字+名首；单姓：天格=姓+1）
  var hasMid=mid!=='';
  var tian = isFu ? (l1+l2) : (lB+1);
  var ren  = (isFu?l2:lB) + (hasMid?mB:eB);
  var di   = hasMid?(mB+eB):(eB+1);
  var zong = lB+mB+eB;
  var wai;
  if(isFu) wai = (zong-ren) + (hasMid?0:1);            // 复姓双名=姓首+名末；复姓单名=姓首+1
  else wai = hasMid ? (zong-ren+1) : 2;                  // 单姓双名=名末+1；单姓单名固定2
  var html=head('名','姓名学五格剖象'+(isFu?'（复姓）':''));
  var rows=[];
  var bihua = isFu
    ? ('复姓"'+esc(last)+'"（'+esc(last.charAt(0))+l1+'画＋'+esc(last.charAt(1))+l2+'画='+lB+'画）')
    : ('姓"'+esc(last)+'"'+lB+'画');
  if(hasMid) bihua += '，名首"'+esc(mid)+'"'+mB+'画';
  bihua += '，名末"'+esc(end)+'"'+eB+'画';
  if(unk.length) bihua += '（未收录：'+unk.join('、')+'，暂按1画计，数理结论仅供参考；可在上方「笔画修正」填「'+unk[0]+'15」格式后重算）';
  rows.push({k:'康熙笔画',v:bihua});
  rows.push({k:'天格',v:tian+'（祖运·父母）数理'+xmShuli(tian)+'：'+xmShuliDesc(tian)});
  rows.push({k:'人格',v:ren+'（主运·自身）数理'+xmShuli(ren)+'：'+xmShuliDesc(ren)});
  rows.push({k:'地格',v:di+'（前运·基础）数理'+xmShuli(di)+'：'+xmShuliDesc(di)});
  rows.push({k:'总格',v:zong+'（后运·一生）数理'+xmShuli(zong)+'：'+xmShuliDesc(zong)});
  rows.push({k:'外格',v:wai+'（副运·人际）数理'+xmShuli(wai)+'：'+xmShuliDesc(wai)});
  // 三才配置：天格人格地格五行组合吉凶
  function sancaiWx(n){ var g=n%10; return g===1||g===2?'木':g===3||g===4?'火':g===5||g===6?'土':g===7||g===8?'金':'水'; }
  var tw=sancaiWx(tian), rw=sancaiWx(ren), dw=sancaiWx(di);
  var sanDesc=function(a,b,c){
    var idx={'木':0,'火':1,'土':2,'金':3,'水':4};
    var ai=idx[a],bi=idx[b],ci=idx[c];
    function rel(x,y){ return x===y?'比和':(((x+1)%5)===y?'生':'克'); }
    var tr=rel(ai,bi), rb=rel(bi,ci);
    // 简化判定：天生人+人生地=大吉；天克人+人克地=大凶
    if(tr==='生'&&rb==='生') return {jx:'大吉',txt:'天地人三才相生，根基深厚，运势亨通，身心健康'};
    if(tr==='克'&&rb==='克') return {jx:'大凶',txt:'天地人三才相克，根基不稳，易遭挫折，宜注意健康与人际'};
    if(tr==='生'&&rb==='比和') return {jx:'吉',txt:'天生人、人地比和，得上辈荫庇，基础稳固'};
    if(tr==='比和'&&rb==='生') return {jx:'吉',txt:'天人比和、人生地，自主自立，前景光明'};
    if(tr==='克'&&rb==='比和') return {jx:'凶',txt:'天克人、人地比和，上压下，宜独立发展，少依赖'};
    if(tr==='比和'&&rb==='克') return {jx:'凶',txt:'天人比和、人克地，根基被耗，宜稳守勿冒进'};
    if(tr==='生'&&rb==='克') return {jx:'中',txt:'天生人、人克地，虽得助力但基础被耗，吉凶参半'};
    if(tr==='克'&&rb==='生') return {jx:'中',txt:'天克人、人生地，受压而能生，先苦后甘'};
    return {jx:'中吉',txt:'三才配置平和，无大起大落'};
  }(tw,rw,dw);
  rows.push({k:'三才',v:'天格'+tw+'·人格'+rw+'·地格'+dw+'（'+tw+rw+dw+'），三才'+sanDesc.jx+'：'+sanDesc.txt});
  // 综合
  var scores=[tian,ren,di,zong,wai].map(xmShuli);
  var goodN=scores.filter(function(s){return s==='吉';}).length;
  var badN=scores.filter(function(s){return s==='凶';}).length;
  var level=goodN>=4?'上等':goodN>=2?'中上':badN>=3?'中下':'中等';
  rows.push({k:'综合',v:'五格吉凶分布（吉'+goodN+'凶'+badN+'），三才'+sanDesc.jx+'，整体'+level+'，'+(level==='上等'&&sanDesc.jx.indexOf('吉')>-1?'此名数理与三才俱佳，主运昌隆，宜名实相符':'名之数理可配合五行调候及命主用神作微调')});
  html+='<div class="section">'+sec('五格数理')+listBlock(rows.slice(0,6))+'</div>';
  html+='<div class="section">'+sec('综合建议')+listBlock(rows.slice(6))+'</div>';
  html+=FOOT;
  show('xm_result',html);
}

/* ================================================================
   一掌经 · 达摩十二宫引擎
   ================================================================ */
var YZ_GONG=['天贵','天厄','天权','天破','天文','天福','天驿','天孤','天刃','天艺','天寿','天奸'];
var YZ_DESC={
  '天贵':'主贵气，福泽深厚，为人清贵，宜贵人相扶，一生少愁', 
  '天厄':'主磨难，多挫折，宜坚忍自持，逢凶化吉，贵人在逆境',
  '天权':'主权柄，有领导之才，果决有为，宜掌权行事',
  '天破':'主破耗，财来财去，宜节俭守成，防浪费与破财',
  '天文':'主文才，聪明好学，宜文墨技艺，名利可期',
  '天福':'主福禄，安稳富足，得长辈荫庇，一生较顺',
  '天驿':'主动荡，劳碌奔波，宜走四方谋发展，出外有成',
  '天孤':'主孤高，性情独立，六亲缘薄，宜自立自强',
  '天刃':'主刚烈，有决断，防口舌是非与血光，宜持重',
  '天艺':'主才艺，心灵手巧，宜技艺艺术，赖以谋生',
  '天寿':'主长寿，德高望重，安享晚年，福泽绵长',
  '天奸':'主机敏，善谋算，防猜忌，宜以诚待人'
};
function yizhangGong(y,m,d,hour){
  // 达摩一掌经三步顺数法：年支宫起正月，顺数至生月得月宫；月宫起初一，顺数至生日得日宫；日宫起子时，顺数至生时定命宫
  // 十二宫自子起：子天贵、丑天厄、寅天权、卯天破、辰天文、巳天福、午天驿、未天孤、申天刃、酉天艺、戌天寿、亥天奸
  var sl=solar2lunar(y,m,d,hour*2+1);   // 传时辰中点，月柱按精确交节时刻（与八字同源）
  var yearZ = sl? ZHI.indexOf(sl.gzYear[1]):yearGanZhi(y)[1];
  var dayZ = sl? ZHI.indexOf(sl.gzDay[1]):dayGanZhi(y,m,d)[1];
  var monZ = preciseMonthYear(y,m,d,hour*2+1).mz;      // 节气月支索引0-11（四柱月支，用于展示）
  var M = sl? sl.lMonth : m;              // 农历月数（正月=1）
  var D = sl? sl.lDay : d;                // 农历日数（初一=1）
  var mZ = hour;                          // 时辰地支索引0-11
  // 三步顺数累加：年支宫 + (农历月-1) + (农历日-1) + 时辰索引
  var pos=((yearZ + (M-1) + (D-1) + mZ)%12+12)%12;
  var gong=YZ_GONG[pos];
  return {gong:gong,desc:YZ_DESC[gong],yearZ:yearZ,monZ:monZ,dayZ:dayZ,lMon:M,lDay:D,mZ:mZ,pos:pos};
}
function yizhangDuan(k){
  var d=[];
  d.push({k:'命宫',v:k.gong+'宫，'+k.desc});
  d.push({k:'四柱地支',v:'年支'+ZHI[k.yearZ]+'、月支'+ZHI[k.monZ]+'、日支'+ZHI[k.dayZ]+'、时支'+ZHI[k.mZ]+'；顺数：年支宫起正月数至农历'+k.lMon+'月，月初一起数至初'+k.lDay+'，日宫起子时数至'+ZHI[k.mZ]+'时，落'+k.gong+'宫'});
  d.push({k:'事业',v:yizhangCareer(k)});
  d.push({k:'财运',v:yizhangCai(k)});
  d.push({k:'六亲',v:yizhangLiuqin(k)});
  d.push({k:'健康',v:yizhangJian(k)});
  return d;
}
function yizhangCareer(k){
  var m={'天贵':'宜贵人引路，走政商文教皆宜','天权':'宜掌权管事，领导管理之才','天文':'宜文墨、教育、研究','天艺':'宜技艺、艺术、专业','天福':'宜安稳守业，财禄随运','天驿':'宜流动行业、出外发展','天孤':'宜自立专业，独当一面','天刃':'宜武职、竞技、纪律'};
  return m[k.gong]||'依命宫五行与流年定，宜稳中求进';
}
function yizhangCai(k){
  var m={'天贵':'财源有贵人，藏财于德','天破':'防破财，宜早置恒产','天权':'财由权生，掌权则聚财','天福':'财禄稳定，安享','天驿':'财随奔波而来，宜勤','天艺':'财凭技艺，一技养身'};
  return m[k.gong]||'财运平稳，宜守成';
}
function yizhangLiuqin(k){
  var m={'天孤':'六亲缘薄，宜自立，待亲以诚','天厄':'早年家庭多磨，后渐顺','天贵':'得祖荫，父母有力','天福':'家庭和乐，妻贤子孝'};
  return m[k.gong]||'六亲平淡，宜多走动联络感情';
}
function yizhangJian(k){
  var m={'天厄':'防早年体弱与波折','天刃':'防血光外伤，宜注意安全','天破':'防肠胃与耗损之疾','天孤':'防情志抑郁，宜开朗','天驿':'防奔波劳顿，宜保养'};
  return m[k.gong]||'体质尚可，宜顺四时养之';
}
function doYizhang(){
  var y=+el('yz_year').value,m=+el('yz_month').value,d=+el('yz_day').value,h=+el('yz_hour').value;
  if(!y||!m||!d){ toast('请填写完整出生信息'); return; }
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  var k=yizhangGong(y,m,d,h);
  var rows=yizhangDuan(k);
  var html=head('掌','一掌经 · 达摩十二宫');
  html+='<div class="hint">定宫法：本盘用<b>顺数法</b>（年支宫起正月、顺数至生月，再顺数至生日、生时），与逆数法等流派起宫不同，对照他派排盘会有出入。</div>';
  html+='<div class="section">'+sec('命宫')+listBlock(rows.slice(0,2))+'</div>';
  html+='<div class="section">'+sec('分项断语')+listBlock(rows.slice(2))+'</div>';
  html+=FOOT;
  show('yz_result',html);
}

/* ================================================================
   称骨算命 · 袁天罡称骨歌（骨重表+歌诀依通行版；年柱按立春换年与八字口径一致，闰月按当月计）
   ================================================================ */
/* 年骨重（60甲子序，单位：钱；12=1两2钱，依甲子~癸亥） */
var CG_NIAN=[12,9,6,7,12,5,9,8,7,7,15,9,16,8,8,19,12,6,8,7,5,15,6,16,15,7,9,12,10,7,15,6,5,14,14,9,7,7,9,12,8,7,13,5,14,5,9,17,5,7,12,8,8,6,19,6,8,16,10,6];
/* 月骨重（农历正月~腊月） */
var CG_YUE=[6,7,18,9,5,16,9,15,18,8,9,5];
/* 日骨重（农历初一~三十） */
var CG_RI=[5,10,8,15,16,15,8,16,8,16,9,17,8,17,10,8,9,18,5,15,10,9,8,9,15,18,7,8,16,6];
/* 时骨重（子~亥） */
var CG_SHI=[16,6,7,10,9,16,10,8,8,9,6,6];
/* 称骨歌（总骨重 2两1~7两2，key=两*10+钱；依通行《袁天罡称骨歌》，个别字句各版本略有出入） */
var CG_GE={
21:'短命非业谓大空，平生灾难事重重，凶祸频临陷逆境，终世困苦事不成。',
22:'身寒骨冷苦伶仃，此命推来行乞人，劳劳碌碌无度日，中年打拱过平生。',
23:'此命推来骨肉轻，求谋做事事难成，妻儿兄弟实难靠，外出他乡做善人。',
24:'此命推来福禄无，门庭困苦总难荣，六亲骨肉皆无靠，流浪他乡作老翁。',
25:'此命推来祖业微，门庭营度似稀奇，六亲骨肉如冰炭，一世勤劳自把持。',
26:'平生衣禄苦中求，独自营谋事不休，离祖出门宜早计，晚来衣禄自无忧。',
27:'一生作事少商量，难靠祖宗作主张，独马单枪空做去，早年晚岁总无长。',
28:'一生作事似飘蓬，祖宗产业在梦中，若不过房并改姓，也当移徙二三通。',
29:'初年运限未曾亨，纵有功名在后成，须过四旬才可上，移居改姓更为良。',
30:'劳劳碌碌苦中求，东奔西走何日休，若使终身勤与俭，老来稍可免忧愁。',
31:'忙忙碌碌苦中求，何日云开见日头，难得祖基家可立，中年衣食渐无忧。',
32:'初年运蹇事难谋，渐有财源如水流，到得中年衣食旺，那时名利一齐收。',
33:'早年做事事难成，百计徒劳枉费心，半世自如流水去，后来运到得黄金。',
34:'此命福气果如何，僧道门中衣禄多，离祖出家方为妙，朝晚拜佛念弥陀。',
35:'生平福量不周全，祖业根基觉少传，营事生涯宜守旧，时来衣食胜从前。',
36:'不须劳碌过平生，独自成家福不轻，早有福星常照命，任君行去百般成。',
37:'此命般般事不成，弟兄少力自孤行，虽然祖业须微有，来得明时去不明。',
38:'一生骨肉最清高，早入黉门姓名标，待到年将三十六，蓝衫脱去换红袍。',
39:'此命终身运不通，劳劳作事尽皆空，苦心竭力成家计，到得那时在梦中。',
40:'平生衣禄是绵长，件件心中自主张，前面风霜多受过，后来必定享安康。',
41:'此命推来自不同，为人能干异凡庸，中年还有逍遥福，不比前年运未通。',
42:'得宽怀处且宽怀，何用双眉皱不开，若使中年命运济，那时名利一齐来。',
43:'为人心性最聪明，作事轩昂近贵人，衣禄一生天数定，不须劳碌过平生。',
44:'来事由天莫苦求，须知福禄赖人修，当年财帛难如意，晚景欣然便不忧。',
45:'福中取贵格求真，明敏才华志自伸，福禄寿全家道吉，桂兰毓秀晚荣臻。',
46:'东西南北尽皆通，出姓移居更觉隆，衣禄无穷无数定，中年晚景一般同。',
47:'此命推来旺末年，妻荣子贵自怡然，平生原有滔滔福，可有财源如水源。',
48:'幼年运道未曾亨，若是蹉跎再不兴，兄弟六亲皆无靠，一身事业晚年成。',
49:'此命推来福不轻，自成自立显门庭，从来富贵人钦敬，使婢差奴过一生。',
50:'为利为名终日劳，中年福禄也多遭，老来是有财星照，不比前番目下高。',
51:'一世荣华事事通，不须劳碌自亨通，兄弟叔侄皆如意，家业成时福禄宏。',
52:'一世亨通事事能，不须劳苦自然宁，宗族欣然心皆好，家业丰亨自称心。',
53:'此格推来福泽宏，兴家立业在其中，一生衣食安排定，却是人间一福翁。',
54:'此命推来厚且清，诗书满腹看功成，丰衣足食自然稳，正是人间有福人。',
55:'走马扬鞭争利名，少年作事费筹论，一朝福禄源源至，富贵荣华显六亲。',
56:'此格推来礼义通，一生福禄用无穷，甜酸苦辣皆尝过，滚滚财源稳且丰。',
57:'福禄丰盈万事全，一生荣耀显双亲，名扬威震人钦敬，处世逍遥似遇春。',
58:'平生福禄自然来，名利兼全福寿偕，雁塔题名为贵客，紫袍金带走金阶。',
59:'细推此格妙且清，必定才高礼义通，甲第之中应有分，扬鞭走马显威荣。',
60:'一朝金榜快题名，显祖荣宗立大功，衣食定然原欲足，田园财帛更丰盈。',
61:'不作朝中金榜客，定为世上大财翁，聪明天赋经书熟，名显高科自是荣。',
62:'此命生来福不穷，读书必定显亲宗，紫衣金带为卿相，富贵荣华皆可同。',
63:'命主为官福禄长，得来富贵实非常，名题雁塔传金榜，定显门庭个个良。',
64:'此格威权不可当，紫袍金带坐高堂，荣华富贵谁能及，积玉堆金满储仓。',
65:'细推此命福非轻，富贵荣华孰与争，定国安邦人极品，威声显赫震寰瀛。',
66:'此格人间一福人，堆金积玉满堂春，从来富贵由天定，正笏垂绅谒圣君。',
67:'此命生来福自宏，田园家业最高隆，平生衣禄盈丰足，一世荣华万事通。',
68:'富贵由天莫苦求，万金家计不须谋，十年不比前番事，祖业根基水上舟。',
69:'君是人间衣禄星，一生富贵众人钦，纵然福禄由天定，安享荣华过一生。',
70:'此命推来福不轻，不须愁虑苦劳心，荣华富贵已天定，正笏垂绅拜紫宸。',
71:'此命生成大不同，公侯卿相在其中，一生自有逍遥福，富贵荣华极品隆。',
72:'此格世界罕有生，十代积善产此人，天上紫微来照命，统治万民乐太平。'
};
function fmtCG(w){ var li=Math.floor(w/10), qi=w%10; return (li?li+'两':'')+(qi?qi+'钱':''); }
function chengGu(y,m,d,hour){
  var sl=solar2lunar(y,m,d);
  /* 年骨重须与年柱同口径（立春换年）：原按公历年 idxNian=((y-4)%60+60)%60，
     1–2 月未过立春者会出现「年柱显示上一年、骨重按本年」两处打架 */
  var gzN=sl?sl.gzYear:(GAN[yearGanZhi(y)[0]]+ZHI[yearGanZhi(y)[1]]);
  var idxNian=seq60(GAN.indexOf(gzN.charAt(0)),ZHI.indexOf(gzN.charAt(1)));
  var wNian=CG_NIAN[idxNian];
  var yue=sl?sl.lMonth:m, ri=sl?sl.lDay:d;
  var wYue=CG_YUE[(yue-1+12)%12], wRi=CG_RI[(ri-1+30)%30];
  var hz=hourZhi(hour), wShi=CG_SHI[hz];
  var total=wNian+wYue+wRi+wShi;
  var liang=Math.floor(total/10), qian=total%10;
  var ge=CG_GE[liang*10+qian];
  var deng=(total>=70?'极品·极贵格':total>=60?'上等·富贵格':total>=50?'中上·丰盈格':total>=40?'中等·安享格':total>=30?'中下·劳碌格':'下等·困顿格');
  return {gzNian:gzN,wNian:wNian,yue:yue,ri:ri,hz:hz,wYue:wYue,wRi:wRi,wShi:wShi,total:total,liang:liang,qian:qian,ge:ge,deng:deng};
}
function doChengGu(){
  var y=+el('cg_year').value,m=+el('cg_month').value,d=+el('cg_day').value,h=+el('cg_hour').value;
  if(!y||!m||!d){ toast('请填写完整出生信息'); return; }
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  var k=chengGu(y,m,d,h);
  // 五行补缺：以四柱明字计（干支各1，地支按主气藏干），供起名/方位/颜色参考
  /* 1900-01-31 之前 solar2lunar 返回 null；原直接取 slW.gzDay 会抛异常（badYmd 允许 1900 年起） */
  var slW=solar2lunar(y,m,d);
  var gzY2,gzM2,gzD2,slOk=!!slW;
  if(slW){ gzY2=slW.gzYear; gzM2=slW.gzMonth; gzD2=slW.gzDay; }
  else { var rg=dayGanZhi(y,m,d); gzD2=GAN[rg[0]]+ZHI[rg[1]]; gzY2=GAN[yearGanZhi(y)[0]]+ZHI[yearGanZhi(y)[1]]; gzM2=''; }
  var hgW=hourGan(GAN.indexOf(gzD2.charAt(0)),k.hz);
  var chars=[gzY2.charAt(0),gzY2.charAt(1),gzM2.charAt(0),gzM2.charAt(1),gzD2.charAt(0),gzD2.charAt(1),GAN[hgW],ZHI[k.hz]];
  var wcnt=[0,0,0,0,0];
  chars.forEach(function(ch){
    var gi=GAN.indexOf(ch);
    if(gi>=0){ wcnt[WXIDX[WX[gi]]]++; return; }
    var zi=ZHI.indexOf(ch);
    if(zi>=0){ wcnt[WXIDX[WX[GAN.indexOf(HIDDEN[zi][0])]]]++; }
  });
  var WXN5=['木','火','土','金','水'];
  var wxs=''; for(var wi2=0;wi2<5;wi2++){ wxs+=WXN5[wi2]+wcnt[wi2]+(wi2<4?'/':''); }
  var lack=[], over2=[];
  for(var wi3=0;wi3<5;wi3++){ if(wcnt[wi3]===0) lack.push(WXN5[wi3]); if(wcnt[wi3]>=3) over2.push(WXN5[wi3]); }
  var WXADV={'木':'名取木字旁/东方/青色','火':'名取火字旁/南方/红色','土':'名取土字旁/中位/黄色','金':'名取金字旁/西方/白色','水':'名取水字旁/北方/黑色'};
  var wxNote=!slOk?'⚠ 该日期早于 1900-01-31，超出内置农历表范围：农历月日无法换算（月/日骨重按公历近似），五行补缺不可用，结果仅供参考':'四柱明字计数：'+wxs+(lack.length?'；缺'+lack.join('、')+'——'+lack.map(function(w){return w+WXADV[w];}).join('；'):'；五行不缺')+(over2.length?'；'+over2.join('、')+'偏旺，宜泄耗（取其所克或所泄之字）':'');
  var rows=[];
  rows.push({k:'骨重',v:k.liang+'两'+k.qian+'钱（'+k.deng+'）'});
  rows.push({k:'分项',v:'年柱'+k.gzNian+'·'+fmtCG(k.wNian)+'　月'+k.yue+'月·'+fmtCG(k.wYue)+'　日'+k.ri+'日·'+fmtCG(k.wRi)+'　时'+ZHI[k.hz]+'时·'+fmtCG(k.wShi)});
  rows.push({k:'五行补缺',v:wxNote});
  rows.push({k:'称骨歌',v:k.ge});
  rows.push({k:'格局',v:cgDengDuan(k.deng)});
  var html=head('骨','称骨算命 · 袁天罡称骨歌');
  html+='<div class="section">'+sec('骨重与歌诀（歌诀为通行版）')+listBlock(rows)+'</div>';
  html+='<div class="hint">歌诀采用<b>通行版</b>《袁天罡称骨歌》，各版本字句略有出入，本工具不另作校勘；仅供娱乐参考，切勿全信。</div>';
  html+=FOOT;
  show('cg_result',html);
}
function cgDengDuan(deng){
  var m={'极品·极贵格':'骨重极高，通行称骨歌视为人间罕有之格，主贵气天成、得遇大运即显。','上等·富贵格':'骨重丰隆，主一生衣禄不缺、中年后渐入佳境，宜守正求成。','中上·丰盈格':'骨重充实，主才智可恃、家业可兴，顺逆皆能自持。','中等·安享格':'骨重中平，主衣食有度、平安即是福，宜稳健经营。','中下·劳碌格':'骨重偏轻，主成事多需亲身劳碌，宜勤勉积累、后运可期。','下等·困顿格':'骨重最轻，称骨歌视为早年多磨之格，宜早立自强之志、晚运渐开。'};
  return m[deng]||deng;
}

/* ================================================================
   流年运程 · 逐年评注（流年十神+刑冲合害+神煞+大运流年生克 规则驱动；流年按立春换年，岁数按年差计）
   ================================================================ */
var LN_CHONG=[[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];  // 子午、丑未、寅申、卯酉、辰戌、巳亥
var LN_LIUHE=[[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];  // 子丑、寅亥、卯戌、辰酉、巳申、午未
var LN_HAI=[[0,7],[1,6],[2,5],[3,4],[8,11],[9,10]];    // 子未、丑午、寅巳、卯辰、申亥、酉戌
var LN_SANHE=[[0,4,8],[2,6,10],[3,7,11],[1,5,9]];      // 申子辰、寅午戌、亥卯未、巳酉丑
var LN_XING=[[2,5,8],[1,10,7],[0,3],[9,9],[4,4],[6,6],[11,11]]; // 寅巳申、丑戌未、子卯、辰辰、午午、酉酉、亥亥
function liunianZhiQi(dayZ,nZ){
  var out=[];
  LN_CHONG.forEach(function(p){ if((p[0]===dayZ&&p[1]===nZ)||(p[1]===dayZ&&p[0]===nZ)) out.push('六冲'); });
  LN_LIUHE.forEach(function(p){ if((p[0]===dayZ&&p[1]===nZ)||(p[1]===dayZ&&p[0]===nZ)) out.push('六合'); });
  LN_HAI.forEach(function(p){ if((p[0]===dayZ&&p[1]===nZ)||(p[1]===dayZ&&p[0]===nZ)) out.push('六害'); });
  LN_SANHE.forEach(function(p){ if(dayZ!==nZ&&p.indexOf(dayZ)>-1&&p.indexOf(nZ)>-1) out.push('三合'); });
  LN_XING.forEach(function(p){ if(p.length===3){ if(dayZ!==nZ&&p.indexOf(dayZ)>-1&&p.indexOf(nZ)>-1) out.push('相刑'); } else { if(((p[0]===dayZ&&p[1]===nZ)||(p[1]===dayZ&&p[0]===nZ))&&dayZ!==nZ) out.push('相刑'); } });
  // 相破：复用全局 PO6 表（与本月运势同口径），供「流年建议」按破型驱动
  if(PO6[dayZ]===nZ&&dayZ!==nZ) out.push('相破');
  if(dayZ===nZ) out.push('伏吟');
  return out;
}
/* 流年支神煞（以日支为太极）：驿马/桃花/华盖/将星 */
function lnShenSha(dayZ,nZ){
  var out=[];
  var ma={0:'寅',4:'寅',8:'寅',2:'申',6:'申',10:'申',1:'亥',5:'亥',9:'亥',3:'巳',7:'巳',11:'巳'};
  var tao={0:'酉',4:'酉',8:'酉',2:'卯',6:'卯',10:'卯',1:'午',5:'午',9:'午',3:'子',7:'子',11:'子'};
  var hua={0:'辰',4:'辰',8:'辰',2:'戌',6:'戌',10:'戌',1:'丑',5:'丑',9:'丑',3:'未',7:'未',11:'未'};
  var jiang={0:'子',4:'子',8:'子',2:'午',6:'午',10:'午',1:'酉',5:'酉',9:'酉',3:'卯',7:'卯',11:'卯'};
  if(ma[dayZ]===ZHI[nZ]) out.push('驿马');
  if(tao[dayZ]===ZHI[nZ]) out.push('桃花');
  if(hua[dayZ]===ZHI[nZ]) out.push('华盖');
  if(jiang[dayZ]===ZHI[nZ]) out.push('将星');
  return out;
}
function liunianPingZhu(p,birthY,y){
  var myz=preciseMonthYear(y,6,15,12); /* 取年中保证在立春后，得该公历年之流年干支 */
  var lg=myz.gy, lz=myz.gz;
  var age=y-birthY;
  /* 大运定位与 baziSuiyun/dayunAt 同源（周岁到月，取年中 6/15）：原按 age=y-birthY 与 p.qiyun+i*10 直接比大小，
     交运年（起运月未到）会与八字页岁运、互参命层差一步，同一命主同一年两处显示不同大运 */
  var dy=null;
  if(p.dayun&&p.dayun.length){
    var da=(p.bY?dayunAt(p,y,6,15):null);
    if(da&&da.idx>=0) dy=p.dayun[da.idx];
    else { for(var i=0;i<p.dayun.length;i++){ var lo=p.qiyun+i*10; if(age>=lo&&age<lo+10){ dy=p.dayun[i]; break; } } }
  }
  var ss=shishen(p.dayG,lg);
  var qi=liunianZhiQi(p.dayZ,lz);
  var sx=lnShenSha(p.dayZ,lz);
  var score=0, parts=[];
  // 日主/流年干支五行序（喜忌判定前置：十神吉凶以全局喜忌为纲，与本月运势同口径）
  var dw5=WXIDX[WX[p.dayG]], lw5=WXIDX[WX[lg]], lz5=WXIDX[WX[GAN.indexOf(HIDDEN[lz][0])]];
  var WXN5=['木','火','土','金','水'];
  // 流年干十神吉凶改按全局喜忌加权（原固定表不看喜忌，身弱杀/身旺杀会与喜忌链自相矛盾）；
  // 权重口径与 jyMonth 完全一致：喜用=吉类+1/凶类+0.5，忌神=吉类-0.5/凶类-1
  var shenType={'正官':'ji','正印':'ji','正财':'ji','食神':'ji','偏财':'ji','七杀':'xiong','伤官':'xiong','劫财':'xiong','偏印':'xiong','比肩':'mid'};
  var stype=shenType[ss]||'mid', shiW=0;
  if(p.yongWx.indexOf(lw5)>-1) shiW=(stype==='ji'?1:0.5);
  else if(p.jiWx.indexOf(lw5)>-1) shiW=(stype==='ji'?-0.5:(stype==='xiong'?-1:-0.5));
  if(shiW!==0){ score+=shiW; parts.push('流年干'+GAN[lg]+'为'+ss+'（'+(shiW>0?'喜用得力，加分':'忌神当值，减分')+'）'); }
  if(qi.indexOf('六冲')>-1){ score-=2; parts.push('与日支六冲，动荡之象'); }
  else if(qi.indexOf('六害')>-1){ score-=1; parts.push('与日支六害，暗损之象'); }
  else if(qi.indexOf('相刑')>-1){ score-=1; parts.push('与日支相刑，是非之象'); }
  else if(qi.indexOf('伏吟')>-1){ score-=1; parts.push('流年支伏吟日支，迟滞之象'); }
  else if(qi.indexOf('六合')>-1){ score+=1; parts.push('与日支六合，和合之象'); }
  else if(qi.indexOf('三合')>-1){ score+=0.5; parts.push('与日支三合，得朋之象'); }
  if(sx.indexOf('驿马')>-1){ score+=0.5; parts.push('驿马，动象明显'); }
  if(sx.indexOf('将星')>-1){ score+=0.5; parts.push('将星，掌权竞争之机'); }
  if(dy){
    parts.push('行'+dy.label);
    var dI=WXIDX[WX[dy.g]], lI=WXIDX[WX[lg]];
    if((dI+3)%5===lI){ score-=1; parts.push('大运干克流年干（运克岁），流年受制'); }
    else if((lI+3)%5===dI){ score+=1; parts.push('流年干克大运干（岁克运），流年有力'); }
    else if(dI===lI){ score+=0.5; parts.push('大运流年干比和'); }
  }
  // 流年干支喜忌当值（与本月运势 mym 同口径：干支各计一次，喜+1/忌-1，计入总评分）
  var mym=(p.yongWx.indexOf(lw5)>-1?1:0)+(p.yongWx.indexOf(lz5)>-1?1:0)-(p.jiWx.indexOf(lw5)>-1?1:0)-(p.jiWx.indexOf(lz5)>-1?1:0);
  if(mym>0){ score+=mym; parts.push('流年喜用五行当值，顺势有为'); }
  else if(mym<0){ score+=mym; parts.push('流年忌神五行当值，宜守拙蓄势'); }
  var level=score>=2?'吉':(score>=-0.5?'平':'凶');
  var zy={'吉':'顺境居多，宜乘势进取','平':'平稳过渡，宜守成蓄力','凶':'波折偏多，宜谨慎收敛'}[level];
  var hint=[];
  if(sx.indexOf('驿马')>-1) hint.push('利于出行、变动、远行谋事');
  if(sx.indexOf('桃花')>-1) hint.push('人缘桃花萌动，社交增多');
  if(sx.indexOf('华盖')>-1) hint.push('宜静思独处，利学业艺术研究');
  if(sx.indexOf('将星')>-1) hint.push('有掌权统御之机');
  if(qi.indexOf('六冲')>-1) hint.push('家宅或根基易有变动，宜安内');
  if(qi.indexOf('六合')>-1||qi.indexOf('三合')>-1) hint.push('人事和顺，易得助力');
  /* rel 为对方五行序，与日主比较：生=(x+1)%5、克=(x+2)%5（原表印/食伤、官杀/财写反） */
  function wgRel(rel){
    if(rel===dw5) return '比';
    if((rel+1)%5===dw5) return '印(生我)';
    if((rel+4)%5===dw5) return '食伤(我生)';
    if((rel+2)%5===dw5) return '官杀(克我)';
    return '财(我克)';
  }
  // 喜忌判定统一取 mym 符号（干喜支忌时 mym=0 归平稳，与评分严格一致，杜绝文案与评分自相矛盾）
  var xiji='流年干'+WXN5[lw5]+'为日主之'+wgRel(lw5)+'，流年支'+WXN5[lz5]+'为日主之'+wgRel(lz5)+'；'+(p.congGe?('命局属'+p.congGe+'，顺其旺势，喜'+p.yongWx.map(function(x){return WXN5[x];}).join('、')+'、忌'+p.jiWx.map(function(x){return WXN5[x];}).join('、')):(p.strong?'身旺喜泄克耗（食财官）、忌印比生扶':'身弱喜生扶（印比）、忌泄克耗'))+'，此年宜'+(mym>0?'顺势进取（喜用当值）':(mym<0?'静守蓄力（忌神当值）':'平稳过渡，随运而动'));
  // 流年神煞联动：命主驿马/红鸾/天喜与流年支冲合当值（与本月运势同口径）；驿马当值与 sx 重复故滤除，动象由 sx+hint 呈现
  var lShenAll=shenshaDay(p,lz,'流年');
  var lShen=lShenAll.filter(function(s){ return s.indexOf('驿马当值')===-1; });
  // 流年建议：按互动类型＋喜忌当值＋神煞联动驱动（与「本月建议」同口径，从既有判定提取不自由生成）
  // lrel 与评分链同序取主象（冲>害>刑>伏吟>合>破）：寅亥合中带破、巳申刑合破并见，
  // 破置末位避免「评分按合加分、建议按破警示」的自相矛盾；纯破对（子酉/卯午/丑辰）不受影响
  var lrel='平';
  if(qi.indexOf('六冲')>-1) lrel='冲';
  else if(qi.indexOf('六害')>-1) lrel='害';
  else if(qi.indexOf('相刑')>-1) lrel='刑';
  else if(qi.indexOf('伏吟')>-1) lrel='伏吟';
  else if(qi.indexOf('六合')>-1||qi.indexOf('三合')>-1) lrel='合';
  else if(qi.indexOf('相破')>-1) lrel='破';
  var adv=[];
  if(lrel==='冲') adv.push('流年冲日支，家宅根基易有变动，重大决定、搬迁签约宜缓');
  else if(lrel==='刑') adv.push('流年逢刑，忌争辩诉讼，防口舌是非与小恙');
  else if(lrel==='害') adv.push('流年逢害，防暗中损耗与小人，重要信息勿轻泄');
  else if(lrel==='破') adv.push('流年逢破，忌借贷担保与仓促变卦，小事勿较真');
  else if(lrel==='伏吟') adv.push('流年伏吟，事多迟滞反复，宜稳守旧章、勿强求突破');
  else if(lrel==='合') adv.push('流年和合，利合作洽谈、推进重要计划');
  var lkJoin=lShenAll.join();
  if(lkJoin.indexOf('驿马当值')>-1) adv.push('驿马当值，流年利出行、走动办事与变动求财');
  else if(lkJoin.indexOf('冲你驿马')>-1) adv.push('流年冲驿马，远行宜缓、出行防奔波');
  if(lkJoin.indexOf('红鸾当值')>-1||lkJoin.indexOf('天喜当值')>-1) adv.push('红鸾天喜联动，流年可留意感情讯息与喜庆之事');
  if(mym>0) adv.push('流年喜用当值，宜顺势推进要事');
  else if(mym<0) adv.push('流年忌神当值，宜低调守成、勿强行扩张');
  if(!adv.length) adv.push('流年平稳，宜按部就班、蓄力而行');
  return {y:y,age:age,gz:GAN[lg]+ZHI[lz],ss:ss,qi:qi.length?qi.join('/'):'无冲合',sx:sx.join('、')||'无',dy:dy?GAN[dy.g]+ZHI[dy.z]+'运':'—',score:score,level:level,zy:zy,hint:hint.join('；'),xiji:xiji,parts:parts.join('；'),shen:lShen.join('；'),adv:adv.join('；'),lrel:lrel};
}
var LN_BUSY=0;
function doLiunian(force){
  var y=+el('ln_year').value,m=+el('ln_month').value,d=+el('ln_day').value,h=+el('ln_hour').value,g=el('ln_gender').value;
  var start=+el('ln_start').value, n=+el('ln_n').value;
  if(!y||!m||!d){ toast('请填写完整出生信息'); return; }
  if(badYmd(y,m,d)){ toast('日期需在1900-2100年间（月1-12、日1-31）'); return; }
  if(!start){ start=new Date().getFullYear(); }
  if(!n||n<1||n>20){ n=10; }
  // 逐年含五术互参，15 年以上明显耗时：先放占位提示再异步计算（常规 10 年仍同步出结果）
  // setTimeout 里以 force=true 重进本函数，跳过异步分支直接计算；finally 复位 LN_BUSY，避免死循环
  if(n>=15 && !LN_BUSY && !force){
    LN_BUSY=1;
    var lc=el('ln_result'); if(lc) lc.innerHTML='<div class="hint">正在逐年推演（含五术互参），共 '+n+' 年，请稍候…</div>';
    setTimeout(function(){ try{ doLiunian(true); }finally{ LN_BUSY=0; } },30);
    return;
  }
  /* 异步计算排队/进行期间再次点击：原会绕过 !LN_BUSY 分支落入下方同步计算，UI 卡顿且结果重复渲染；改为拦截 */
  if(LN_BUSY && !force){ toast('正在逐年推演，请稍候…'); return; }
  // 真太阳时（经度取表单 ln_lon，缺省东经120）；跨日则日期偏移，日柱与时辰一致
  var lon=lonOf('ln_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  var by=y,bm=m,bd=d;
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); by=_sd.y; bm=_sd.m; bd=_sd.d; }
  // 晚子时归次日（与八字页/今日运势同口径）
  var llz=lateZiDate(by,bm,bd,ts.h); by=llz.y; bm=llz.m; bd=llz.d;
  var p=buildBazi(by,bm,bd,ts.h,g,lon);
  p.bY=by; p.bM=bm; p.bD=bd;   // 记录校正后出生年月日，供互参命层岁运定位
  // 互参命层紫微盘：依出生信息一次安盘，逐年共用（起占年只影响岁运，不影响先天盘）
  var bLn=buildZiwei(by,bm,bd,hourZhi(ts.h));
  var rows=[{k:'命主',v:GAN[p.dayG]+ZHI[p.dayZ]+'日生，'+(p.congGe?p.congGe:(p.strong?'身旺':'身弱'))+'，起运'+p.qiyun+'岁；评注由规则驱动，仅供参考'}];
  // 大运总览（每步大运干支/十神/岁数范围；十神以日干对运干论）
  var dyRows=[];
  if(p.dayun&&p.dayun.length){ p.dayun.forEach(function(dy,di){
    var dlo=p.qiyun+di*10;
    dyRows.push({k:'第'+(di+1)+'步',v:dy.label+'（'+shishen(p.dayG,dy.g)+' · '+dlo+'~'+(dlo+9)+'岁）'});
  }); }
  for(var yy=start;yy<start+n;yy++){
    var z=liunianPingZhu(p,y,yy);
    // ===== 逐年互参（与今日/本月运势同源 hucanCore）：起占固定当年6月15日午时，取年中避开节气边界；
    // 流年页无「所问」控件，统一按综合维度取用；结论只作单法流年评注的交叉校验，不覆盖 z.level =====
    var hcY=hucanCore(p,bLn,yy,6,15,12,'zong',g,'');
    var recY=hucanRec(hcY.hDir,z.level);
    var hcDirTxt=hcY.hDir==='疑'?'分歧（不强行归一）':(hcY.hDir==='慎'?'慎（分层归因）':hcY.hDir);
    var hcSeg='。互参：命层'+hcY.mingLabel+'／卜层'+hcY.buLabel+'（'+hcY.consistency+'）→'+hcDirTxt+'，与单法【'+z.level+'】'+recY.txt;
    // 默认只显示「干支+十神+一句主因+吉凶」，详解放折叠里（原每行 200+ 字，手机一行占一屏）
    var brief='<span class="tag '+tagCls(z.level)+'">'+z.level+'</span>　'+z.gz+'（'+z.ss+'）·行'+z.dy+'　'+z.zy;
    var detail=z.parts+(z.shen?'。流年联动：'+z.shen:'')+(z.hint?'。'+z.hint:'')+(z.xiji?'。'+z.xiji:'')+(z.adv?'。流年建议：'+z.adv:'')+hcSeg;
    rows.push({k:z.y+'年',v:brief+'<details class="fold"><summary>展开详情</summary>'+detail+'</details>'});
  }
  var html=head('运','流年运程 · 逐年评注');
  html+='<div class="section">'+sec('命主概览')+listBlock(rows.slice(0,1))+'</div>';
  if(dyRows.length){ html+='<div class="section">'+sec('大运总览（每步十年）')+listBlock(dyRows)+'</div>'; }
  html+='<div class="section">'+sec(start+'~'+(start+n-1)+'年逐年评注')+listBlock(rows.slice(1))+'</div>';
  html+='<div class="hint">评分规则：十神吉凶以喜忌为纲（喜用得力加分、忌神当值减分）+刑冲合害破伏吟+神煞+流年干支喜忌当值+大运流年生克（岁克运吉/运克岁凶），吉≥2、凶&lt;-0.5，余为平。「流年联动」＝命主驿马/红鸾/天喜与流年支的冲合互动；「流年建议」＝按互动类型＋喜忌＋联动收敛的可执行项。「互参」＝该年再以八字+紫微（命层）与梅花/六壬/奇门/六爻/小六壬（卜层，依当年6月15日午时起占）交叉验证：两层方向与单法一致则更可信，分歧则说明该年变数较大、宜分步推进；任一层内部吉凶不一即标「分歧（不强行归一）」，不以平均分硬凑吉凶。互参只作校验，不覆盖单法流年吉凶。仅供参考，切勿全信。</div>';
  html+=FOOT;
  show('ln_result',html);
}

/* ================================================================
   堪舆风水 · 八宅命卦引擎（阳宅三要法）
   ================================================================ */
var KY_DIR=['正北(坎)','东北(艮)','正东(震)','东南(巽)','正南(离)','西南(坤)','正西(兑)','西北(乾)'];
var KY_GUA=['坎','坤','震','巽','中','乾','兑','艮','离'];
var KY_WX=['水','土','木','木','土','金','金','土','火'];
var KY_SIDONG={0:1,2:1,3:1,8:1,6:0,7:0,5:0,1:0}; // 东四命/西四命
/* 八命卦×八方 游星（方位序：北0东北1东2东南3南4西南5西6西北7）
   依《八宅》变爻法：伏位不变；生气变上爻；五鬼变中+上；延年三爻全变；
   六煞变下+上；祸害变下爻；天医变下+中；绝命变中爻。
   后天卦三爻(下→上)：坎010 坤000 震100 巽011 乾111 兑110 艮001 离101 */
var KY_YOUXING=[
  ['伏位','五鬼','天医','生气','延年','绝命','祸害','六煞'], //坎命（水）
  ['绝命','生气','祸害','五鬼','六煞','伏位','天医','延年'], //坤命（土）
  ['天医','六煞','伏位','延年','生气','祸害','绝命','五鬼'], //震命（木）
  ['生气','绝命','延年','伏位','天医','五鬼','六煞','祸害'], //巽命（木）
  ['伏位','五鬼','天医','生气','延年','绝命','祸害','六煞'], //中（不可达，兜底）
  ['六煞','天医','五鬼','祸害','绝命','延年','生气','伏位'], //乾命（金）
  ['祸害','延年','绝命','六煞','五鬼','天医','伏位','生气'], //兑命（金）
  ['五鬼','伏位','六煞','绝命','祸害','生气','延年','天医'], //艮命（土）
  ['延年','祸害','生气','天医','伏位','六煞','五鬼','绝命']  //离命（火）
];
var KY_JIXIONG={'生气':'吉(生气·聚财旺丁)','延年':'吉(延年·夫妻和合)','天医':'吉(天医·健康平安)','伏位':'吉(伏位·稳固守成)','绝命':'凶(绝命·破败损耗)','五鬼':'凶(五鬼·口舌是非)','六煞':'凶(六煞·劳碌奔波)','祸害':'凶(祸害·官非争斗)'};
var KY_SHIQIN={'坎':'坎水，智慧灵活，利智识、水利、流动之业','坤':'坤土，厚德包容，利地产、仓储、母性之业','震':'震木，奋发有为，利科技、教育、创新之业','巽':'巽木，柔顺文雅，利贸易、文职、策划之业','乾':'乾金，刚健果断，利领导、公职、金器之业','兑':'兑金，悦纳善言，利口才、演艺、金属之业','艮':'艮土，稳重守成，利地产、储藏、固定之业','离':'离火，光明华丽，利文化、照明、餐饮之业'};
function kanyuMingGua(year,gender){
  var n2=year%100;
  var num;
  if(year<2000){ num= gender==='male'? (100-n2):(n2-4); }
  else { num= gender==='male'? (99-n2):(n2+6); }
  num=((num%9)+9)%9; if(num===0)num=9;
  // 5寄坤(男寄坤? 八宅男5寄坤、女5寄艮)
  if(num===5){ return gender==='male'?1:7; } // 坤命/艮命
  return num-1; // 0坎..8离
}
function kanyuDuan(gua,gender){
  var d=[];
  var gname=KY_GUA[gua];
  var sidong=KY_SIDONG[gua];
  var you=KY_YOUXING[gua];
  d.push({k:'命卦',v:gname+'命（五行'+KY_WX[gua]+'），属'+(sidong?'东四命':'西四命')+'，'+KY_SHIQIN[gname]});
  // 吉方
  var ji=[],xiong=[];
  for(var i=0;i<8;i++){ if(you[i]==='生气'||you[i]==='延年'||you[i]==='天医'||you[i]==='伏位') ji.push(KY_DIR[i]+'('+you[i]+')'); else xiong.push(KY_DIR[i]+'('+you[i]+')'); }
  d.push({k:'吉方',v:ji.join('、')});
  d.push({k:'凶方',v:xiong.join('、')});
  d.push({k:'吉方宜用',v:ji[0]+'、'+ji[1]+'宜开门、安床、置灶，聚财旺宅；'+(sidong?'宜选坎离震巽坐向之宅':'宜选乾坤艮兑坐向之宅')});
  d.push({k:'凶方化解',v:xiong[0]+'、'+xiong[1]+'宜作卫浴、储物等低频空间，忌作卧室主位，可置化解物顺其气'});
  return d;
}
function doKanyu(){
  var y=+el('ky_year').value;
  var gender=el('ky_gender').value;
  if(!y){ toast('请填写出生年份'); return; }
  var gua=kanyuMingGua(y,gender);
  var rows=kanyuDuan(gua,gender);
  var html=head('宅','堪舆风水 · 八宅命卦');
  html+='<div class="section">'+sec('出生 '+y+'年 · '+(gender==='male'?'男命':'女命'))+'</div>';
  html+='<div class="section">'+sec('命卦与八方')+listBlock(rows)+'</div>';
  html+='<div class="section">'+sec('八宅游星表')+'<div class="kw-grid">';
  KY_DIR.forEach(function(dir,i){
    var yx=KY_YOUXING[gua][i];
    var cls=KY_JIXIONG[yx].indexOf('吉')>-1?'kw-good':(KY_JIXIONG[yx].indexOf('凶')>-1?'kw-bad':'kw-mid');
    html+='<div class="kw-cell '+cls+'"><div class="kw-dir">'+dir+'</div><div class="kw-yx">'+yx+'</div><div class="kw-jx">'+KY_JIXIONG[yx].split('(')[0]+'</div></div>';
  });
  html+='</div>'
    +'<div class="hint xjs22">四吉释义：生气（聚财旺丁、进取开拓）· 延年（夫妻和合、人际和睦）· 天医（健康平安、祛病）· 伏位（稳固守成、平顺）。<br>四凶释义：绝命（破败损耗）· 五鬼（口舌是非、小人）· 六煞（劳碌奔波、桃花困扰）· 祸害（官非争斗、耗损财物）。</div></div>';
  // 紫白飞星（流年）
  var ln=+((el('ky_liunian')&&el('ky_liunian').value)||y);
  var zb=zibaiFeixing(ln);
  html+='<div class="section">'+sec('紫白飞星 · '+ln+'年')+zibaiChart(zb)+'</div>';
  // 紫白月飞星（当月九星）——默认折叠，避免手机上两张 SVG 占两屏
  var lm=+((el('ky_month')&&el('ky_month').value)||(new Date().getMonth()+1));
  if(lm>=1&&lm<=12){
    var zbM=zibaiYueFeixing(ln,lm);
    html+='<div class="section"><details class="fold"><summary>紫白月星 · '+ln+'年 农历'+lm+'月（点击展开）</summary>'+zibaiChart(zbM)+'<div class="hint">月星按农历月（节气月）起：子午卯酉年正月八白、辰戌丑未年正月五黄、寅申巳亥年正月二黑。</div></details></div>';
  }
  html+=FOOT;
  show('ky_result',html);
}
/* 紫白飞星：流年九星入中宫顺飞 */
function zibaiFeixing(year){
  var zhong = ((11 - (year % 9)) % 9 + 9) % 9; if(zhong===0) zhong=9;
  var names=['','一白','二黑','三碧','四绿','五黄','六白','七赤','八白','九紫'];
  var jx={'一白':'吉(官贵文昌)','二黑':'凶(病符)','三碧':'凶(是非)','四绿':'吉(文昌)','五黄':'大凶(煞)','六白':'吉(官贵)','七赤':'凶(口舌)','八白':'吉(财运)','九紫':'吉(喜庆)'};
  // 洛书顺飞：中5→乾6→兑7→艮8→离9→坎1→坤2→震3→巽4
  var grid={}; // 宫索引→星
  var gongOfLuo={1:7,2:2,3:3,4:0,5:4,6:8,7:5,8:6,9:1}; // 洛书数→宫索引
  var flyOrder=[5,6,7,8,9,1,2,3,4]; // 顺飞洛书序
  for(var i=0;i<9;i++){
    var star=((zhong-1+i)%9)+1;
    grid[gongOfLuo[flyOrder[i]]]=star;
  }
  return {zhong:zhong,names:names,jx:jx,grid:grid};
}
/* 紫白月飞星：子午卯酉年正月八白、辰戌丑未年正月五黄、寅申巳亥年正月二黑，逐月+1星入中顺飞 */
function zibaiYueFeixing(year,month){
  var gzM=yearGanZhi(year), yzM=gzM[1];
  var zheng=(yzM===0||yzM===6||yzM===3||yzM===9)?8:(yzM===4||yzM===10||yzM===1||yzM===7)?5:2;
  var zhong=((zheng+month-2)%9)+1;
  var names=['','一白','二黑','三碧','四绿','五黄','六白','七赤','八白','九紫'];
  var jx={'一白':'吉(官贵文昌)','二黑':'凶(病符)','三碧':'凶(是非)','四绿':'吉(文昌)','五黄':'大凶(煞)','六白':'吉(官贵)','七赤':'凶(口舌)','八白':'吉(财运)','九紫':'吉(喜庆)'};
  var gongOfLuo={1:7,2:2,3:3,4:0,5:4,6:8,7:5,8:6,9:1};
  var flyOrder=[5,6,7,8,9,1,2,3,4];
  var grid={};
  for(var i=0;i<9;i++){
    var star=((zhong-1+i)%9)+1;
    grid[gongOfLuo[flyOrder[i]]]=star;
  }
  return {zhong:zhong,names:names,jx:jx,grid:grid};
}
/* 紫白飞星九宫图 */
function zibaiChart(zb){
  /* 同 qimenChart：宫序「巽离坤/震中兑/艮坎乾」行优先，统一取 QM_GONG_XY */
  var gongXY=QM_GONG_XY;
  var gongName=['巽','离','坤','震','中','兑','艮','坎','乾'];
  var cellW=120, cellH=80, offX=10, offY=10;
  var p=['<svg class="chart-svg xjs50" viewBox="0 0 380 260">'];
  p.push('<rect x="0" y="0" width="380" height="260" fill="#fdf6e3" rx="4"/>');
  for(var i=0;i<9;i++){
    var gx=offX+gongXY[i].x*cellW, gy=offY+gongXY[i].y*cellH;
    var star=zb.grid[i], sn=zb.names[star];
    var isBad=(star===2||star===3||star===5||star===7);
    p.push('<rect x="'+gx+'" y="'+gy+'" width="'+cellW+'" height="'+cellH+'" fill="'+(isBad?'#fde8e8':'#eaf7ea')+'" stroke="#3a3025" stroke-width="0.8"/>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+16)+'" text-anchor="middle" font-size="11" fill="#6b5d4f">'+gongName[i]+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+42)+'" text-anchor="middle" font-size="16" fill="'+(isBad?'#c62828':'#2e7d32')+'" font-weight="700">'+star+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+60)+'" text-anchor="middle" font-size="10" fill="'+(isBad?'#c62828':'#2e7d32')+'">'+sn+'</text>');
    p.push('<text x="'+(gx+cellW/2)+'" y="'+(gy+72)+'" text-anchor="middle" font-size="8" fill="#666">'+zb.jx[sn].split('(')[0]+'</text>');
  }
  p.push('</svg>');
  return p.join('');
}

/* ================================================================
   七政四余星命
   ================================================================ */
var QZ_XIU=['角','亢','氐','房','心','尾','箕','斗','牛','女','虚','危','室','壁','奎','娄','胃','昴','毕','觜','参','井','鬼','柳','星','张','翼','轸'];
var QZ_DU=[12,9,16,5,5,18,10,26,8,12,10,17,16,9,16,12,15,11,16,2,9,30,4,13,7,18,18,17]; // 各宿宿度（古制总和=361，映射到360°黄经时在 qzXiuOfLon 等比缩放）
var QZ_JXIU={'角':'吉','亢':'平','氐':'凶','房':'吉','心':'凶','尾':'吉','箕':'凶','斗':'吉','牛':'凶','女':'平','虚':'凶','危':'凶','室':'吉','壁':'吉','奎':'凶','娄':'吉','胃':'吉','昴':'凶','毕':'吉','觜':'吉','参':'凶','井':'吉','鬼':'凶','柳':'凶','星':'吉','张':'吉','翼':'凶','轸':'吉'};
function qzXiuOfLon(lon,jd){
  // 二十八宿沿黄经顺布，以角宿距星（Spica，J2000 黄经≈203.84°）加岁差定本时刻起点
  var start=spicaLon(jd);
  var l=(((lon-start)%360+360)%360)*361/360; // QZ_DU总度361，等比放大使末宿轸正好收在360°
  var acc=0;
  for(var i=0;i<28;i++){
    acc+=QZ_DU[i];
    if(l<acc) return {xiu:QZ_XIU[i],du:Math.round(l-(acc-QZ_DU[i])),jx:QZ_JXIU[QZ_XIU[i]]};
  }
  return {xiu:'轸',du:0,jx:'吉'};
}
/* —— 天文基础（真位置）：太阴 ELP2000 截断级数 + 五星开普勒地心黄经 —— */
/* 岁差改正（黄经，度）：p=5028.796195″/世纪·T + 1.1054348″/世纪²·T² */
function precessLon(T){ return (5028.796195*T+1.1054348*T*T)/3600; }
/* 太阴真黄经：Meeus《Astronomical Algorithms》47章 Table 47.A 主项（28项，残差<0.005°） */
function moonLonAstr(jd){
  var d=jd-2451545.0;
  var Lp=218.3164477+13.17639648*d, D=297.8501921+12.19074912*d, M=357.5291092+0.98560028*d;
  var Mp=134.9633964+13.06499295*d, F=93.2720950+13.22935024*d;
  function sr(x){ return Math.sin(x*Math.PI/180); }
  var lon=Lp
    +6.288774*sr(Mp)+1.274027*sr(2*D-Mp)+0.658314*sr(2*D)+0.213618*sr(2*Mp)
    -0.185116*sr(M)-0.114332*sr(2*F)+0.058793*sr(2*D-2*Mp)+0.057066*sr(2*D-M-Mp)
    +0.053322*sr(2*D+Mp)+0.045758*sr(2*D-M)-0.040923*sr(M-Mp)-0.034720*sr(D)
    -0.030383*sr(M+Mp)+0.015327*sr(2*D-2*F)-0.012528*sr(Mp+2*F)-0.010980*sr(Mp-2*F)
    +0.010675*sr(4*D-Mp)+0.010034*sr(3*Mp)+0.008548*sr(4*D-2*Mp)-0.007888*sr(2*D+M-Mp)
    -0.006766*sr(2*D+M)-0.005163*sr(D-Mp)+0.004987*sr(D+M)+0.004036*sr(2*D-M+Mp)
    +0.003994*sr(2*D+2*Mp)+0.003861*sr(4*D)+0.003665*sr(2*D-3*Mp)
    -0.002689*sr(M-2*Mp)-0.002602*sr(2*D-Mp+2*F)+0.002390*sr(2*D-M-2*Mp)
    -0.002348*sr(D+Mp)-0.002236*sr(2*D-2*M)+0.002120*sr(M+2*Mp);
  return ((lon%360)+360)%360;
}
/* 五星轨道根数（JPL 近似元素，1800–2050 有效）：a e I L ϖ Ω + 世纪变率 */
var QZ_PLANET_ELEM={
  '水星':[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593,0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
  '金星':[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255,0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],
  '火星':[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891,0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
  '木星':[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
  '土星':[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]
};
var QZ_EARTH_ELEM=[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0.0,0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0.0];
/* 轨道根数→日心黄道直角坐标（J2000 黄道系） */
/* 开普勒向量法求行星日心黄道直角坐标（J2000）。
   入参：el=轨道根数 [a半长轴AU, e, i°, L平黄经°, ϖ近日点黄经°, Ω升交点黄经°] + 后6项百年变率；T=J2000起儒略世纪数。
   流程：根数线性外推 → M=平近点角(L-ϖ) → 牛顿/不动点迭代解开普勒方程得偏近点角E → 轨道面坐标 →
   依次转角 w=ϖ-Ω、Ω、i 旋转到黄道坐标系。注意 ϖ 与 Ω 必须同为度数相减后再转弧度（混用单位即全错）。 */
function keplerVec(el,T){
  var a=el[0]+el[6]*T, e=el[1]+el[7]*T, inc=(el[2]+el[8]*T)*Math.PI/180;
  var L=el[3]+el[9]*T, wb=el[4]+el[10]*T, OmD=el[5]+el[11]*T; // OmD 保持度数，先做减法再统一转弧度
  var w=(wb-OmD)*Math.PI/180, Om=OmD*Math.PI/180;
  var M=((L-wb)%360+360)%360; if(M>180)M-=360; M*=Math.PI/180;
  var E=M; for(var k=0;k<10;k++) E=M+e*Math.sin(E);        // 不动点迭代（行星 e≤0.21 收敛极快）
  var xv=a*(Math.cos(E)-e), yv=a*Math.sqrt(1-e*e)*Math.sin(E);
  var cw=Math.cos(w), sw=Math.sin(w), cO=Math.cos(Om), sO=Math.sin(Om), ci=Math.cos(inc), si=Math.sin(inc);
  return {
    x:xv*(cw*cO-sw*sO*ci)+yv*(-sw*cO-cw*sO*ci),
    y:xv*(cw*sO+sw*cO*ci)+yv*(-sw*sO+cw*cO*ci),
    z:xv*sw*si+yv*cw*si
  };
}
/* 五星地心视黄经（J2000 直角坐标求差→黄经，加岁差至观测时刻） */
function planetGeoLon(name,jd){
  var T=(jd-2451545.0)/36525;
  var p=keplerVec(QZ_PLANET_ELEM[name],T), ea=keplerVec(QZ_EARTH_ELEM,T);
  var lam=((Math.atan2(p.y-ea.y,p.x-ea.x)*180/Math.PI)%360+360)%360;
  return ((lam+precessLon(T))%360+360)%360;
}
/* 地球轨道反推的太阳地心黄经（用于与 sunLon 交叉校验） */
function earthGeoSunLon(jd){
  var T=(jd-2451545.0)/36525;
  var ea=keplerVec(QZ_EARTH_ELEM,T);
  var lam=((Math.atan2(-ea.y,-ea.x)*180/Math.PI)%360+360)%360;
  return ((lam+precessLon(T))%360+360)%360;
}
/* 角宿距星（Spica）本时刻黄经：J2000≈203.841°+岁差 */
function spicaLon(jd){
  var T=(jd-2451545.0)/36525;
  return ((203.841+precessLon(T))%360+360)%360;
}
function buildQizheng(y,m,d,hour,lon){
  var jd=JD(y,m,d,hour);
  var sun=sunLon(jd);
  // 太阴：ELP2000 截断级数（Meeus 47章主项，真黄经，精度约±0.01°）
  var moon=moonLonAstr(jd);
  // 五星：JPL 近似轨道根数 → 开普勒方程 → 地心视黄经（含岁差改正），精度约±0.05°
  var jupiter=planetGeoLon('木星',jd), mars=planetGeoLon('火星',jd), saturn=planetGeoLon('土星',jd);
  var venus=planetGeoLon('金星',jd), mercury=planetGeoLon('水星',jd);
  // 四余：罗睺（白道升交点，退行）、计都（罗睺+180）、紫炁（月近地点）、月孛（月远地点=紫炁+180）
  var d0=jd-2451545.0;
  var luohou=((125.04-0.052954*d0)%360+360)%360;
  var jidu=(luohou+180)%360;
  var ziqi=((83.353+0.111404*d0)%360+360)%360;
  var yuebo=(ziqi+180)%360;
  var stars={
    '太阳':sun,'太阴':moon,'木星':jupiter,'火星':mars,'土星':saturn,'金星':venus,'水星':mercury,
    '罗睺':luohou,'计都':jidu,'紫炁':ziqi,'月孛':yuebo
  };
  // 命宫：以太阳所在宫位起，顺数至生时（生时地支序数）
  var sunGong=Math.floor(sun/30); // 0寅1卯... 实际命宫=太阳宫位-(生时-寅)
  var hz=hourZhi(hour);
  var mingGong=((sunGong-hz+12)%12); // 命宫地支
  return {stars:stars,mingGong:mingGong,sunLon:sun,moonLon:moon,jd:jd};
}
function qizhengDuan(qz){
  var d=[];
  d.push({k:'命宫',v:ZHI[qz.mingGong]+'宫（以太阳宫位顺推生时）'});
  // 各星落宿
  var xiuInfo=[];
  for(var name in qz.stars){
    var x=qzXiuOfLon(qz.stars[name],qz.jd);
    xiuInfo.push(name+'入'+x.xiu+'宿'+x.du+'度（'+x.jx+'）');
  }
  d.push({k:'星曜落宿',v:xiuInfo.join('、')});
  // 日生/夜生
  var sunX=qzXiuOfLon(qz.sunLon,qz.jd), moonX=qzXiuOfLon(qz.moonLon,qz.jd);
  d.push({k:'太阳',v:'入'+sunX.xiu+'宿'+sunX.du+'度（'+sunX.jx+'），太阳主官贵、父亲、事业'});
  d.push({k:'太阴',v:'入'+moonX.xiu+'宿'+moonX.du+'度（'+moonX.jx+'），太阴主妻财、母亲、田宅'});
  // 五星吉凶：星性×宿度合参（星吉宿吉为上，星凶宿吉则凶性得制，星吉宿凶则吉力打折，星凶宿凶为重）
  var jxMap={'木星':'吉星，主仁厚、富贵、福寿','火星':'凶星，主刑克、血光、急躁','土星':'凶星，主迟滞、疾病、孤寡','金星':'吉星，主礼仪、财帛、婚姻','水星':'吉星，主智慧、文采、变动'};
  var SX_JI={'木':1,'金':1,'水':1,'火':0,'土':0};
  var starRows=[];
  ['木','火','土','金','水'].forEach(function(n){
    var x=qzXiuOfLon(qz.stars[n+'星'],qz.jd);
    var ji=SX_JI[n], xj=(x.jx==='吉');
    var combo=ji?(xj?'星吉宿吉，吉上加吉':'星吉临凶宿，吉力打折'):(xj?'星凶临吉宿，凶性得制':'星凶临凶宿，凶重宜慎');
    starRows.push(n+'星'+jxMap[n+'星']+'，临'+x.xiu+'宿'+x.du+'度（宿'+x.jx+'），'+combo);
  });
  d.push({k:'五星',v:starRows.join('；')});
  d.push({k:'四余',v:'罗睺主是非、计都主暗曜、紫炁主清贵、月孛主淫佚，四余需看与七政的生克关系'});
  return d;
}
/* 七政四余星盘图（SVG 圆图）：外圈二十八宿、内圈十一星曜按黄经落位 */
var QZ_COLOR={'太阳':'#c0342a','太阴':'#556080','木星':'#2e7d4f','火星':'#b03030','土星':'#8a6d3b','金星':'#b8860b','水星':'#4a6fa5','罗睺':'#7a5a9a','计都':'#7a5a9a','紫炁':'#3a8a8a','月孛':'#3a8a8a'};
function qizhengChart(qz){
  var cx=210,cy=210;
  var p=['<svg class="chart-svg xjs63" viewBox="0 0 420 420" role="img" aria-label="七政四余星盘图">'];
  p.push('<circle cx="210" cy="210" r="202" fill="#fdf6e3" stroke="#3a3025" stroke-width="1.2"/>');
  p.push('<circle cx="210" cy="210" r="168" fill="none" stroke="#3a3025" stroke-width=".6"/>');
  // 二十八宿分隔（宿度不均分，角宿距星真实黄经随岁差定起点）
  var xiuStart=spicaLon(qz.jd);
  var acc=0;
  for(var i=0;i<28;i++){
    /* QZ_DU 总度为 361（古宿度体系），映射到黄经 360° 须乘 360/361；原用 360/365.25（按回归年天数）导致二十八宿累计偏约 4° */
    var a0=((xiuStart+acc*360/361)-90)*Math.PI/180;
    var mid=xiuStart+acc*360/361+QZ_DU[i]*180/361;
    var am=(mid-90)*Math.PI/180;
    var x0=cx+168*Math.cos(a0),y0=cy+168*Math.sin(a0);
    var x1=cx+202*Math.cos(a0),y1=cy+202*Math.sin(a0);
    p.push('<line x1="'+x0.toFixed(1)+'" y1="'+y0.toFixed(1)+'" x2="'+x1.toFixed(1)+'" y2="'+y1.toFixed(1)+'" stroke="#3a3025" stroke-width=".5"/>');
    var tx=cx+185*Math.cos(am),ty=cy+185*Math.sin(am);
    p.push('<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#7a6a52" transform="rotate('+((mid-90+360)%360).toFixed(1)+' '+tx.toFixed(1)+' '+ty.toFixed(1)+')">'+QZ_XIU[i]+'</text>');
    acc+=QZ_DU[i];
  }
  // 十一星曜：固定顺序输出（不依赖引擎对 for-in 的遍历顺序）
  var QZ_STAR_ORDER=['太阳','太阴','木星','火星','土星','金星','水星','罗睺','计都','紫炁','月孛'];
  for(var i=0;i<QZ_STAR_ORDER.length;i++){
    var name=QZ_STAR_ORDER[i];
    if(!(name in qz.stars)) continue;
    var lon=qz.stars[name]%360;
    var a=(lon-90)*Math.PI/180;
    var r1=100,r2=148;
    var xa=cx+r1*Math.cos(a),ya=cy+r1*Math.sin(a);
    var xb=cx+r2*Math.cos(a),yb=cy+r2*Math.sin(a);
    var c=QZ_COLOR[name]||'#555';
    p.push('<line x1="'+xa.toFixed(1)+'" y1="'+ya.toFixed(1)+'" x2="'+xb.toFixed(1)+'" y2="'+yb.toFixed(1)+'" stroke="'+c+'" stroke-width="1.6"/>');
    p.push('<circle cx="'+xb.toFixed(1)+'" cy="'+yb.toFixed(1)+'" r="3.2" fill="'+c+'"/>');
    var lx=cx+162*Math.cos(a),ly=cy+162*Math.sin(a);
    p.push('<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" fill="'+c+'">'+name+'</text>');
  }
  // 中心命宫
  p.push('<circle cx="210" cy="210" r="34" fill="#faf1da" stroke="#a83228" stroke-width="1"/>');
  p.push('<text x="210" y="204" text-anchor="middle" font-size="10" fill="#7a6a52">命宫</text>');
  p.push('<text x="210" y="222" text-anchor="middle" font-size="18" font-weight="700" fill="#a83228">'+GONG[qz.mingGong]+'</text>');
  p.push('<text x="210" y="390" text-anchor="middle" font-size="9" fill="#7a6a52">黄经0°居顶 · 顺时针布星 · 外圈为二十八宿</text>');
  p.push('</svg>');
  return p.join('');
}
function doQizheng(){
  var y=+el('qz_year').value,m=+el('qz_month').value,d=+el('qz_day').value,h=+el('qz_hour').value;
  if(!y||!m||!d){ toast('请填写出生信息'); return; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); return; }
  var lon=lonOf('qz_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); y=_sd.y; m=_sd.m; d=_sd.d; } // 跨日：星盘日期随真太阳时偏移，命宫与行星同源
  var qz=buildQizheng(y,m,d,ts.h,lon);
  var rows=qizhengDuan(qz);
  var html=head('星','七政四余星命盘');
  html+='<div class="xjs64">⚠ 算法级别：<b>演示级</b>。<span class="xjs28">命宫由太阳黄经按 30° 整宫近似取（未做传统「太阳过宫→十二宫」映射），宿度起点用近似岁差——与果老星宗等专业排盘可能相差一宫或数度；罗睺/计都/紫炁/月孛用简化公式（非月亮运动高阶项，误差可达数度），仅作参考。</span></div>';
  html+='<div class="section">'+sec('出生信息')+listBlock([{k:'真太阳时',v:y+'年'+m+'月'+d+'日 '+('0'+ts.hour).slice(-2)+':'+('0'+ts.min).slice(-2)+'（东经'+lon+'°）'},{k:'命宫',v:ZHI[qz.mingGong]+'宫'}])+'</div>';
  html+='<div class="section xjs45">'+sec('星盘图')+qizhengChart(qz)+'</div>';
  html+='<div class="section">'+sec('星曜宿度表')+'<div class="list">';
  for(var name in qz.stars){
    var x=qzXiuOfLon(qz.stars[name],qz.jd);
    var cls=x.jx==='吉'?'good':x.jx==='凶'?'bad':'mid';
    html+=listRow(name, x.xiu+'宿 '+x.du+'度 <span class="tag '+cls+'">'+x.jx+'</span>');
  }
  html+='</div></div>';
  html+='<div class="section">'+sec('星命解读')+listBlock(rows.slice(2))+'</div>';
  html+=FOOT;
  show('qz_result',html);
}

/* ================================================================
   前运校验：已知事件回算历史日运，输出 命中/未命中/无信号
   判定全部复用今日运势同源的纯函数（jyDayEval / hunEval / caiEval / shiyeEval），
   本模块只做「事件性质 vs 当日信号方向」的比对，不新增任何吉凶规则。
   ================================================================ */
var QY_TYPES={
  '婚恋':{src:'hun',pol:1},
  '分手':{src:'hun',pol:-1},
  '进财':{src:'cai',pol:1},
  '破财':{src:'cai',pol:-1},
  '事业':{src:'shi',pol:1},
  '官非':{src:'shi',pol:-1}
};
/* 单条事件回算：返回 {state,rank,txt,...}。state 由「当日判定方向 pol」与「事件性质 want」比对得出 */
function qianyunEval(p,gender,y,m,d,type){
  var def=QY_TYPES[type]; if(!def) return null;
  var ev=jyDayEval(p,y,m,d,gender), rank='', txt='', pol=0;
  if(def.src==='hun'){
    var he=ev.hun||hunEval(p,ev.dz,ev.dgn,gender);   // 复用 jyDayEval 已算出的感情综评，避免参数变动后各入口不同步
    rank=he.rank; txt=he.txt;
    pol=(rank==='顺遂')?1:((rank==='动荡')?-1:0);
  } else if(def.src==='cai'){
    var ce=caiEval(p,ev.ss,ev.dgn,ev.dz,ev.lw5,ev.lz5);
    rank=ce.rank; txt=ce.txt;
    pol=(rank==='旺'||rank==='中')?1:(rank==='动'?-1:0);
  } else {
    var sy=shiyeEval(p,ev.ss,ev.dgn,ev.dz,ev.lw5,ev.lz5);
    rank=sy.rank; txt=sy.txt;
    pol=(rank==='旺'||rank==='中')?1:(rank==='滞'?-1:0);
  }
  var state=(pol===0)?'无信号':(pol===def.pol?'命中':'未命中');
  return {state:state,rank:rank,txt:txt,pol:pol,want:def.pol,gz:ev.gzD,dgn:ev.dgn,dz:ev.dz,vLevel:ev.vLevel,rel:ev.rel,ym:ev.ym};
}
/* 事件行解析：日期 + 类型（支持 - / . 年月日 与 空白/中英文逗号/顿号/斜杠 分隔） */
function parseQianyunEvents(txt){
  var out=[],bad=[];
  String(txt||'').split(/\r?\n/).forEach(function(line,i){
    var s=line.trim(); if(!s) return;
    var m=s.match(/^(\d{4})[-\/年.](\d{1,2})[-\/月.](\d{1,2})日?[\s,，、;；:：]*([^\s,，、;；:：]+)/);   // 日期与类型间允许无分隔符（如 2024-05-20婚恋）
    if(!m){ bad.push('第'+(i+1)+'行格式无法识别：'+esc(s)); return; }   // bad 会进 listRow 的 innerHTML，用户原文须转义
    out.push({y:+m[1],m:+m[2],d:+m[3],type:m[4]});
  });
  return {list:out,bad:bad};
}
function qyBirth(){
  var y=+el('qy_year').value,m=+el('qy_month').value,d=+el('qy_day').value,h=+el('qy_hour').value;
  if(!y||!m||!d){ toast('请填写出生信息'); return null; }
  var ve=validSolar(y,m,d); if(ve){ toast(ve); return null; }
  var lon=lonOf('qy_lon',114.1);
  var ts=trueSolarHour(y,m,d,h,lon);
  var py=y,pm=m,pd=d;
  if(ts.dayOff){ var _sd=shiftDate(y,m,d,ts.dayOff); py=_sd.y; pm=_sd.m; pd=_sd.d; }
  var p=buildBazi(py,pm,pd,ts.h,el('qy_gender').value,lon);
  p.bY=py; p.bM=pm; p.bD=pd;
  return {p:p,gender:el('qy_gender').value,tsH:ts.h,dayOff:ts.dayOff};
}
function doQianyun(){
  var b=qyBirth(); if(!b) return;
  var parsed=parseQianyunEvents(el('qy_events').value);
  if(!parsed.list.length){ toast('请至少填写一条已知事件（日期 + 类型）'); return; }
  var rows=[], ok=0, miss=0, none=0, bad=parsed.bad.slice();
  parsed.list.forEach(function(e){
    if(!QY_TYPES[e.type]){ bad.push(e.y+'-'+e.m+'-'+e.d+' 未知类型「'+esc(e.type)+'」'); return; }   // 类型为用户原文，进 innerHTML 须转义
    if(e.y<1900||e.y>2100){ bad.push(e.y+'-'+e.m+'-'+e.d+' 超出 1900-2100'); return; }
    var ve=validSolar(e.y,e.m,e.d); if(ve){ bad.push(e.y+'-'+e.m+'-'+e.d+' '+ve); return; }
    var r=qianyunEval(b.p,b.gender,e.y,e.m,e.d,e.type);
    if(r.state==='命中') ok++; else if(r.state==='未命中') miss++; else none++;
    rows.push({e:e,r:r});
  });
  var total=ok+miss+none;
  var rate=total?Math.round(ok/total*100):0;
  var eff=(ok+miss)?Math.round(ok/(ok+miss)*100):0;
  var note;
  if(!total){ note='没有可校验的有效事件，请检查日期与类型填写'; }
  else if(!(ok+miss)){ note='本批事件当日判定均为中性（无信号），模型未给出方向性提示，无法检验命中与否；可补充更多事件观察'; }
  else if(eff>=70){ note='方向一致率偏高，说明该批事件与日运口径大体吻合；但样本仅 '+(ok+miss)+' 条，须累积更多事件再判断'; }
  else if(eff>=50){ note='接近随机水平（50%），仅可作弱参考；宜核对出生时辰是否准确、事件类型是否归到对应维度'; }
  else { note='低于随机水平，说明该批事件与模型的日运口径不符——常见原因为出生时辰有误、事件归类不当，或事件本非由日运层面驱动（属大运/流年层面）'; }
  var html=head('验','前运校验');
  var samp=(ok+miss);
  var sampTxt=samp<5?'<span class="tag mid">样本不足</span> 仅 '+samp+' 条有明确方向，命中率波动极大，务必补足更多事件再判断。':'';
  html+='<div class="sum-card"><div class="sum-title">校验汇总</div>'
    +'<div class="sum-row"><span class="sum-k">事件数</span><span class="sum-v">'+total+' 条（命中 '+ok+' · 未命中 '+miss+' · 无信号 '+none+'）</span></div>'
    +'<div class="sum-row"><span class="sum-k">命中率</span><span class="sum-v">'+(sampTxt?sampTxt+'<br>':'')+'全口径 '+rate+'%；剔除无信号后有效命中率 '+eff+'%（'+samp+' 条有明确方向）</span></div>'
    +'<div class="sum-row"><span class="sum-k">解读</span><span class="sum-v">'+note+'</span></div></div>';
  html+='<div class="section">'+sec('命主 · '+GAN[b.p.dayG]+ZHI[b.p.dayZ]+'日生，'+(b.p.congGe?b.p.congGe:(b.p.strong?'身旺':'身弱'))+(b.dayOff?'（真太阳时校正后出生日跨日，命盘已按校正日排）':''))+'</div>';
  html+='<div class="section">'+sec('逐条回算')+'<div class="list">';
  rows.forEach(function(x){
    var e=x.e,r=x.r;
    var s=e.y+'-'+('0'+e.m).slice(-2)+'-'+('0'+e.d).slice(-2);
    var cls=r.state==='命中'?'good':(r.state==='未命中'?'bad':'mid');
    var dir=r.state==='无信号'?'（当日'+r.rank+'为中性，无方向）':'（当日'+r.rank+'，应'+(r.want>0?'顺':'逆')+'）';
    html+=listRow(s+' '+e.type,'<span class="tag '+cls+'">'+r.state+'</span> 当日'+GAN[r.dgn]+ZHI[r.dz]+'日（属'+ZHI_SX[r.dz]+'）、'+r.rel+'日，单法总评'+r.vLevel+'；'+r.txt+'　'+dir);
  });
  if(bad.length) html+=listRow('未采用',bad.join('；'));
  html+='</div></div>';
  html+='<div class="section">'+sec('判定口径与局限')+'<div class="list">'
    +listRow('判定口径','婚恋／分手用 hunEval（感情综合判定，与今日运势「感情·桃花」同源）；进财／破财用 caiEval；事业／官非用 shiyeEval。三者均取全局喜用神/忌神体系，与今日、本月、流年运势同一口径，本模块不改写任何吉凶规则。')
    +listRow('三态口径','命中＝事件性质与当日信号方向一致；未命中＝方向相反；无信号＝当日该类判定为「平」或「中」，本身不构成明确指向。无信号既非命中亦非失败，故另计有效命中率。')
    +listRow('局限','事件类型为粗粒度归类，且只取日柱层面（日干十神、日支互动、喜忌、黄历）；若事件主要由大运或流年驱动，日运层面本就未必有用信号，偏低不等于命理错误。单条样本不足以论准确率。')
    +'</div></div>';
  html+=FOOT;
  show('qy_result',html);
}
/* 整年/区间逐日扫描：按事件类型统计「正 / 负 / 无信号」天数。
   「正信号占比」＝正信号天数 ÷ 全部有信号天数。单盘偏一侧属正常——喜用神是命局定死的，
   真正要看的是三个不同命盘是否同向偏移；三盘同向才说明评分规则本身有偏置。
   只做诊断，不改权重（权重调整须人工确认，避免黑箱调参）。 */
function qyCalibScan(p,gender,year,fromM,toM){
  var ty={}; ['婚恋','分手','进财','破财','事业','官非'].forEach(function(t){ ty[t]={h:0,m:0,n:0}; });
  var days=0,nan=0,m0=fromM||1,m1=toM||12;
  for(var mo=m0;mo<=m1;mo++){
    var dm=new Date(year,mo,0).getDate();
    for(var da=1;da<=dm;da++){
      days++;
      var ev=jyDayEval(p,year,mo,da,gender);
      if(!ev||!isFinite(ev.dgn)||!isFinite(ev.dz)){ nan++; continue; }
      var he=ev.hun||hunEval(p,ev.dz,ev.dgn,gender);
      var ce=caiEval(p,ev.ss,ev.dgn,ev.dz,ev.lw5,ev.lz5);
      var sy=shiyeEval(p,ev.ss,ev.dgn,ev.dz,ev.lw5,ev.lz5);
      var pH=(he.rank==='顺遂')?1:((he.rank==='动荡')?-1:0);
      var pC=(ce.rank==='旺'||ce.rank==='中')?1:(ce.rank==='动'?-1:0);
      var pS=(sy.rank==='旺'||sy.rank==='中')?1:(sy.rank==='滞'?-1:0);
      bump(ty['婚恋'],pH); bump(ty['分手'],-pH);
      bump(ty['进财'],pC); bump(ty['破财'],-pC);
      bump(ty['事业'],pS); bump(ty['官非'],-pS);
    }
  }
  function bump(o,pol){ if(pol>0) o.h++; else if(pol<0) o.m++; else o.n++; }
  return {ty:ty,days:days,nan:nan};
}
/* 判读：r1/r2/r3 = 本盘/参照A/参照B 的正信号占比（null=无方向性信号），noneRate = 本盘无信号天数占比。
   优先级：无信号 → 三盘同向（规则偏置）→ 无信号偏多 → 单盘方向单一 → 均衡。
   三盘同向必须先于「无信号多」判定：无信号只是样本少，同向才是规则问题；两者并见应同时说明。 */
function calibVerdict(r1,r2,r3,noneRate){
  var allHigh=(r1!==null&&r2!==null&&r3!==null&&r1>=65&&r2>=65&&r3>=65);
  var allLow=(r1!==null&&r2!==null&&r3!==null&&r1<=35&&r2<=35&&r3<=35);
  if(r1===null) return {bad:false,txt:'该维度整年无方向性信号，日运层不具备判别力'};
  if(allHigh||allLow) return {bad:true,txt:'<b>三盘同向偏移</b>（都偏'+(allHigh?'吉':'凶')+'），说明该维度很可能存在单向偏置（如负面事件权重过重、或正向阈值过严），与本命盘无关，需人工核查规则'
    +(noneRate>=60?'（无信号占 '+noneRate+'%，已从分母剔除；即只在有信号的日子同向）':'')};
  if(noneRate>=60) return {bad:false,txt:'无信号占 '+noneRate+'%，该维度多数日子不表态，仅少数日子可参考'};
  if(Math.abs(r1-50)>=15) return {bad:false,txt:'方向单一（偏'+(r1>50?'吉':'凶')+'）：该维度喜忌在你命局中是固定的，有信号的日子自然只往一侧判，属正常，不必改'};
  return {bad:false,txt:'正负信号大体均衡'};
}
function doQyCalib(){
  var b=qyBirth(); if(!b) return;
  var box=el('qy_calib'); if(!box) return;
  var y0=+el('qy_calib_year').value; if(!y0||y0<1900||y0>2100) y0=new Date().getFullYear()-1;
  box.classList.remove('hidden');
  box.innerHTML='<div class="hint">正在逐日扫描 '+y0+' 全年 × 3 个命盘，请稍候…</div>';
  setTimeout(function(){
    try{
      var cur=qyCalibScan(b.p,b.gender,y0,1,12);
      var ra=qyCalibScan(buildBazi(1990,6,15,10,'male'),'male',y0,1,12);
      var rb=qyCalibScan(buildBazi(1995,7,20,6,'female'),'female',y0,1,12);
      /* 确定性复算：同参数两次调用必须一致（评分链不得含随机/时间依赖） */
      var x1=qianyunEval(b.p,b.gender,y0,6,1,'进财'), x2=qianyunEval(b.p,b.gender,y0,6,1,'进财');
      var det=(x1.state===x2.state&&x1.pol===x2.pol&&x1.rank===x2.rank);
      var types=['婚恋','分手','进财','破财','事业','官非'];
      function ratio(o){ var s=o.h+o.m; return s?Math.round(o.h/s*100):null; }
      var html=head('校','回测校准台 · '+y0+'年逐日扫描');
      html+='<div class="sum-card"><div class="sum-title">扫描概览</div>'
        +'<div class="sum-row"><span class="sum-k">扫描天数</span><span class="sum-v">'+cur.days+' 天 × 3 个命盘（'+ra.days+' / '+rb.days+' 天）</span></div>'
        +'<div class="sum-row"><span class="sum-k">确定性复算</span><span class="sum-v">'+(det?'<span class="tag good">一致</span> 同参数两次调用结果相同（无随机性）':'<span class="tag bad">不一致</span> 同一输入得到不同结果，属缺陷，需排查')+'</span></div>'
        +'<div class="sum-row"><span class="sum-k">异常样本</span><span class="sum-v">'+cur.nan+' 条（干支索引非数字即计异常）</span></div></div>';
      html+='<div class="section">'+sec('正信号占比（单盘天然偏喜忌一侧，重点看三盘是否同向）')+'<div class="list">';
      types.forEach(function(t){
        var a=cur.ty[t], a2=ra.ty[t], a3=rb.ty[t];
        var r1=ratio(a), r2=ratio(a2), r3=ratio(a3);
        var noneRate=Math.round((a.n/(cur.days||1))*100);
        function cell(r,o){ return (r===null)?'全无信号':(r+'%（正 '+o.h+' / 负 '+o.m+' / 无 '+o.n+'）'); }
        var vd=calibVerdict(r1,r2,r3,noneRate);
        var verdict=vd.txt, isBad=vd.bad;
        var cls=isBad?'bad':'mid';
        html+=listRow(t,'<span class="tag '+cls+'">'+(r1===null?'无信号':r1+'%')+'</span> 你：'+cell(r1,a)+'<br><span class="xjs6">参照A：'+cell(r2,a2)+'　参照B：'+cell(r3,a3)+'</span><br><span class="xjs4">'+verdict+'</span>');
      });
      html+='</div></div>';
      html+='<div class="section">'+sec('怎么用这张表')+'<div class="list">'
        +listRow('它不是准确率','整年扫描没有"真值"可对照，占比只说明方向分布，不等于准不准。要谈准确率，必须到上方「前运校验」录入已发生事件。')
        +listRow('为什么单盘会偏一边','喜用神是命局定死的：财星为喜，则财维度全年只会作正向判；官星为忌，则事业只会偏滞。所以"你 100% / 破财 0%"这类结果大多是命局使然而非缺陷，不要据此改权重。')
        +listRow('什么才值得改','只有<b>三盘同向</b>（红色标记）才是规则系统性问题——不同日主喜忌各异，若仍然都偏同一侧，说明权重或阈值本身失衡。')
        +listRow('改权重的前提','任何调整后都要重跑本表（确认三盘同向消失或减弱）、重跑前运校验（确认命中率未下降）、再跑全量回归。三者有任一退步即回退。')
        +listRow('不自动改权重','本台只报告现象。权重调整一律人工确认并记录，避免变成黑箱调参。')
        +'</div></div>';
      html+=FOOT;
      show('qy_calib',html);
    }catch(err){
      box.innerHTML='<div class="hint xjs65">校准扫描异常：'+esc(err.message||String(err))+'</div>';
    }
  },30);
}
function qyDemo(){
  if(!el('qy_events')) return;
  // 示例按当前命主出生年推后 18~22 年，避免「2005 年生却填 2024 婚恋」这类与年龄不符的样本
  var by=+el('qy_year').value||2005;
  el('qy_events').value=(by+19)+'-05-20 进财\n'+(by+20)+'-08-15 事业\n'+(by+21)+'-03-02 破财\n'+(by+22)+'-11-08 官非';
  toast('已按你的出生年（'+by+'）填入示例，仅演示格式，请替换为真实事件');
}
function qyNow(){
  var b=getMyBirth();
  if(el('qy_year')){ el('qy_year').value=b.sY; el('qy_month').value=b.sM; el('qy_day').value=b.sD; }
  if(el('qy_hour')) el('qy_hour').value=b.hour;
  if(el('qy_gender')) el('qy_gender').value=b.gender;
  if(el('qy_lon')) el('qy_lon').value=(typeof b.lon==='number'&&isFinite(b.lon))?b.lon:120;   // b.lon 为数值，0° 不能用 ||120 兜底
}

