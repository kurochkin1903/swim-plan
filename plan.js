/* Логика плана: дозы, недели цикла, шаги тренировки, длительность. Без обращения к странице. */
"use strict";

const Plan = (() => {
  const SIDES = {"нога":["левая нога","правая нога"],"рука":["левая рука","правая рука"],"сторона":["левая сторона","правая сторона"]};
  const PREP = 5, MOVE = 6;

  function parseDose(str, week){
    const parts = str.split("|"), s = parts[Math.min(week, parts.length) - 1];
    const m = /^(?:(\d+)x)?(max|\d+)(?:\+(\d+))?(с|м)?(?:\/(.+))?$/.exec(s);
    if(!m) throw new Error("Непонятная доза: " + str);
    return {sets:+(m[1] || 1), n:m[2] === "max" ? 0 : +m[2], plus:+(m[3] || 0), max:m[2] === "max",
      unit:m[4] === "с" ? "s" : m[4] === "м" ? "m" : "r", side:m[5] || ""};
  }
  /* Прыжки, разминка, растяжка и тесты не масштабируются */
  function scale(d, id, block, f){
    if(f === 1 || block.w || block.test || d.max || EX[id].j) return d;
    const n = d.unit === "s" ? Math.max(10, Math.round(d.n * f / 5) * 5) : Math.max(1, Math.round(d.n * f));
    return {...d, n};
  }
  function doseText(d){
    const each = d.side ? " / " + d.side : "";
    if(d.max) return "максимум";
    const v = d.unit === "s" ? d.n + " с" : d.unit === "m" ? d.n + " мин" : d.plus ? d.n + " + " + d.plus : String(d.n);
    return (d.sets > 1 ? d.sets + " × " : "") + v + each;
  }
  const byWeek = (v, week) => { const p = String(v).split("|"); return +p[Math.min(week, p.length) - 1]; };

  /* o: {week 1–4, cycle 1.., adj -1|0|1, gear:{band,bar}} */
  function factor(o){ return [1, 1, 1.06, 1.1][Math.min(o.cycle || 1, 3)] * (o.adj === -1 ? .8 : o.adj === 1 ? 1.12 : 1); }
  function resolve(day, o){
    const f = factor(o), out = [];
    day.blocks.forEach((b, bi) => {
      if(b.only && b.only !== o.week) return;
      if(b.not && b.not === o.week) return;
      const items = [];
      b.items.forEach((it, ii) => {
        const v = Array.isArray(it) ? it : (o.gear[it.need] ? it.a : it.b);
        if(!v) return;
        const d = scale(parseDose(v[1], o.week), v[0], b, f);
        items.push({id:v[0], d, note:v[2] || "", key:bi + ":" + ii});
      });
      out.push({t:b.t, k:b.k, tip:b.tip || "", w:!!b.w, test:!!b.test, rounds:b.k === "c" ? byWeek(b.r, o.week) : 1, gap:b.gap || 0, rest:b.rest || 0, items});
    });
    return out;
  }

  function workSteps(it, extra){
    const base = {type:"work", id:it.id, key:it.key, note:it.note, ...extra};
    if(it.d.unit === "r" || it.d.max) return [{...base, reps:it.d}];
    const sec = it.d.unit === "m" ? it.d.n * 60 : it.d.n;
    return it.d.side ? SIDES[it.d.side].map(side => ({...base, sec, side})) : [{...base, sec}];
  }
  /* Полная последовательность: работа, отдых, подготовка */
  function steps(blocks){
    const out = [];
    const rest = sec => { if(sec > 0) out.push({type:"rest", sec}); };
    const work = list => list.forEach(s => {
      const prev = out[out.length - 1];
      if(s.sec && (!prev || prev.type !== "rest")) out.push({type:"prep", sec:PREP});
      out.push(s);
    });
    blocks.forEach((b, i) => {
      if(b.k === "c"){
        for(let r = 1; r <= b.rounds; r++){
          b.items.forEach((it, ii) => {
            work(workSteps(it, {block:b.t, of:b.rounds > 1 ? `Круг ${r} из ${b.rounds}` : ""}));
            if(ii < b.items.length - 1) rest(b.gap);
          });
          if(r < b.rounds) rest(b.rest);
        }
      } else b.items.forEach((it, ii) => {
        for(let s = 1; s <= it.d.sets; s++){
          work(workSteps(it, {block:b.t, of:it.d.sets > 1 ? `Подход ${s} из ${it.d.sets}` : ""}));
          if(b.k === "s" && (s < it.d.sets || ii < b.items.length - 1)) rest(b.rest);
        }
      });
      if(!b.w && i < blocks.length - 1 && !blocks[i + 1].w) rest(Math.min(60, Math.max(b.rest, 45)));
    });
    /* отметка последнего шага каждого упражнения */
    const seen = new Set();
    for(let i = out.length - 1; i >= 0; i--) if(out[i].key && !seen.has(out[i].key)){ seen.add(out[i].key); out[i].last = true; }
    return out;
  }
  function stepSeconds(s){
    if(s.type !== "work") return s.sec;
    if(s.sec) return s.sec;
    if(s.reps.max) return 60;
    return (s.reps.n + s.reps.plus) * (s.reps.side ? 2 : 1) * (TEMPO[s.id] || 2.5) + MOVE;
  }
  const seconds = blocks => steps(blocks).reduce((a, s) => a + stepSeconds(s), 0);
  /* К чистому времени добавляем смену положения в растяжке и паузы между блоками */
  const minutes = blocks => Math.max(5, Math.round((seconds(blocks) + blocks.reduce((a, b) => a + 30 + (b.w ? b.items.length * 8 : 0), 0)) / 60));
  /* Приземления за тренировку: контроль ударной нагрузки */
  const LAND = {broad_up:2, burpee_streamline:1, skater:1};
  function landings(blocks){
    return steps(blocks).reduce((a, s) => {
      if(s.type !== "work" || !["broad_up","broad_jump","tuck_jump","jump_squat","sumo_jump","frog_jump","skater","burpee_streamline","jump_lunge"].includes(s.id)) return a;
      const n = s.reps ? s.reps.n * (s.reps.side ? 2 : 1) : Math.round(s.sec / (s.id === "burpee_streamline" ? 4 : 1.3));
      return a + n * (LAND[s.id] || 1);
    }, 0);
  }

  /* ---------- даты ---------- */
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const monday = s => { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  /* Цикл начинается с понедельника; во вторник ещё успеваем, позже — со следующей недели */
  function cycleStart(today){ const m = monday(today); return diffDays(m, today) <= 1 ? m : addDays(m, 7); }
  function position(start, today){
    const w = Math.floor(diffDays(start, monday(today)) / 7);
    return w < 0 ? {week:1, cycle:1, before:true} : {week:w % 4 + 1, cycle:Math.floor(w / 4) + 1, before:false};
  }
  return {parseDose, doseText, resolve, steps, stepSeconds, seconds, minutes, landings, factor, iso, parse, addDays, monday, diffDays, cycleStart, position};
})();
if(typeof module !== "undefined") module.exports = Plan;
