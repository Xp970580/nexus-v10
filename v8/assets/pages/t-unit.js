/* NEXUS V9 · tools/unit.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const K = {
    length: { label:'长度', units:{ m:['米',1], km:['千米',1000], cm:['厘米',0.01], mm:['毫米',0.001], inch:['英寸',0.0254], ft:['英尺',0.3048], mi:['英里',1609.344] } },
    mass: { label:'质量', units:{ kg:['千克',1], g:['克',0.001], mg:['毫克',0.000001], t:['吨',1000], lb:['磅',0.45359237], oz:['盎司',0.028349523125] } },
    data: { label:'数据', units:{ B:['字节',1], KB:['KiB',1024], MB:['MiB',1048576], GB:['GiB',1073741824], TB:['TiB',1099511627776], bit:['bit',0.125] } },
    speed: { label:'速度', units:{ 'm/s':['米/秒',1], 'km/h':['千米/时',0.2777777778], 'mph':['英里/时',0.44704], 'kn':['节',0.5144444444] } }
  };
  const kind = $('unitKind'), value = $('unitValue'), from = $('unitFrom'), to = $('unitTo'), out = $('unitOut'), status = $('unitStatus');
  function fill(){
    const spec = K[kind.value];
    from.innerHTML = ''; to.innerHTML = '';
    Object.keys(spec.units).forEach(function(key){
      [from,to].forEach(function(sel){ const o = document.createElement('option'); o.value = key; o.textContent = key + ' · ' + spec.units[key][0]; sel.appendChild(o); });
    });
    if (kind.value === 'temp') {
      from.innerHTML = '<option value="C">°C 摄氏度</option><option value="F">°F 华氏度</option><option value="K">K 开尔文</option>';
      to.innerHTML = from.innerHTML;
      to.value = 'F';
    } else {
      to.selectedIndex = Math.min(2, to.options.length - 1);
    }
  }
  function convertTemp(v, a, b){
    let c = a === 'C' ? v : a === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
    return b === 'C' ? c : b === 'F' ? c * 9 / 5 + 32 : c + 273.15;
  }
  function run(all){
    const v = Number(value.value);
    if (!isFinite(v)){ status.textContent = '先输入一个有效数值。'; status.style.color = 'var(--v9-danger)'; return; }
    if (kind.value === 'temp') {
      const result = convertTemp(v, from.value, to.value);
      out.value = v + ' ' + from.value + ' = ' + Number(result.toFixed(4)) + ' ' + to.value;
    } else {
      const spec = K[kind.value];
      const base = v * spec.units[from.value][1];
      if (all) {
        out.value = Object.keys(spec.units).map(function(key){
          return key + ' (' + spec.units[key][0] + ') = ' + Number((base / spec.units[key][1]).toPrecision(10));
        }).join('\n');
      } else {
        out.value = v + ' ' + from.value + ' = ' + Number((base / spec.units[to.value][1]).toPrecision(10)) + ' ' + to.value;
      }
    }
    status.textContent = K[kind.value].label + '换算完成。';
    status.style.color = 'var(--v9-ok)';
    if (window.Nexus && !run._credited){ run._credited = true; window.Nexus.addExp(8, '使用单位换算工具'); }
  }
  kind.addEventListener('change', function(){ fill(); run(false); });
  $('unitRun').addEventListener('click', function(){ run(false); });
  $('unitAll').addEventListener('click', function(){ run(true); });
  fill(); run(false);
});
