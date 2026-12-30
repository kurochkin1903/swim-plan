/* Результаты в воде и сезон: чистая логика без обращения к странице */
"use strict";
const Swim = (() => {
  const EV = STYLES.flatMap(s => s.dist.map(m => ({id:s.id + m, st:s.id, m, n:`${m} м ${s.low}`, min:Math.round(m * 36) / 100, max:m * 6, u:"time", low:1})));
  const ev = id => EV.find(e => e.id === id);
  const text = v => { const c = Math.round(v * 100), m = Math.floor(c / 6000), s = String(Math.floor(c % 6000 / 100)), h = String(c % 100).padStart(2, "0"); return m ? `${m}:${s.padStart(2, "0")},${h}` : `${s},${h}`; };
  /* Вводим только цифры: 3210 это 32,10, а 11230 это 1:12,30 */
  const digits = str => String(str).replace(/\D/g, "").replace(/^0+/, "").slice(0, 6);
  function mask(str){
    const d = digits(str); if(!d) return "";
    const p = d.padStart(3, "0"), h = p.slice(-2), s = p.slice(-4, -2), m = p.slice(0, -4);
    return m ? `${m}:${s},${h}` : `${s},${h}`;
  }
  function parse(str, e){
    const d = digits(str); if(!d) return {err:"Впиши время."};
    const n = +d, h = n % 100, s = Math.floor(n / 100) % 100, m = Math.floor(n / 10000);
    if(m && s > 59) return {err:"Секунд не бывает больше 59. Проверь время."};
    const v = m * 60 + s + h / 100;
    if(v < e.min || v > e.max) return {err:`Для ${e.n} похоже на опечатку: ${text(v)}. Проверь время.`};
    return {v:Math.round(v * 100) / 100};
  }
  /* По порядку: разница с прошлым заплывом и отметка рекорда */
  function history(all, id, c){
    let best = null, prev = null;
    return all.filter(x => x.e === id && x.c === c).map(x => {
      const r = {...x, src:x, diff:prev === null ? null : Math.round((x.v - prev) * 100) / 100, pb:best === null || x.v < best, first:best === null};
      if(r.pb) best = x.v; prev = x.v; return r;
    });
  }
  const best = (all, id, c) => all.filter(x => x.e === id && x.c === c).reduce((b, x) => !b || x.v < b.v ? x : b, null);
  /* Для графика: лучшее время каждого дня */
  function daily(list){ const m = new Map(); list.forEach(x => { const o = m.get(x.d); if(!o || x.v < o.v) m.set(x.d, x); }); return [...m.values()]; }
  const records = all => { let n = 0; const seen = {}; all.forEach(x => { const k = x.e + x.c; if(seen[k] !== undefined && x.v < seen[k]) n++; if(seen[k] === undefined || x.v < seen[k]) seen[k] = x.v; }); return n; };
  /* Соседние дни считаем одним соревнованием */
  const day = d => { const [y, m, n] = d.split("-").map(Number); return Date.UTC(y, m - 1, n) / 864e5; };
  const meets = all => [...new Set(all.map(x => day(x.d)))].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1).length;
  /* На сколько метров быстрый опередил бы медленного */
  const gap = (m, fast, slow) => Math.round(m * (1 - fast / slow) * 10) / 10;
  return {EV, ev, text, mask, parse, history, best, daily, records, meets, gap};
})();
if(typeof module !== "undefined") module.exports = Swim;
