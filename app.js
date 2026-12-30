/* Интерфейс: план, режим тренировки, каталог, прогресс, настройки */
"use strict";
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const I = {
  tick:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  prev:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 5.500v13L8.500 12zM5 5.500h2.500v13H5z"/></svg>',
  next:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5.500v13L15.500 12zM16.500 5.500H19v13h-2.500z"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18v14H3zM10 8.500v7l5.500-3.500z" fill-rule="evenodd"/></svg>',
  yt:'<svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6.500" fill="#e62117"/><path fill="#fff" d="M13.500 6.500v11l9.500-5.500z"/></svg>',
  food:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8c-2-2-7-1.500-7 4 0 5 3.500 8.500 5.500 8.500.8 0 1-.5 1.500-.5s.7.5 1.500.5c2 0 5.500-3.500 5.500-8.500 0-5.500-5-6-7-4zM12 8c0-2 1-4 3-4.500"/></svg>',
  flag:'<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fc" d="M6 4h13l-4 4.500 4 4.500H6z"/><path d="M6 3v18" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
  page:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 3.500h14v17H5zM8.500 8h7M8.500 12h7M8.500 16h4"/></svg>'
};
const DOW = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
const MON = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
const dateText = d => { const x = Plan.parse(d); return x.getDate() + " " + MON[x.getMonth()]; };
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
const minText = n => n + " " + plural(n, "минута", "минуты", "минут");
const cats = id => [].concat(EX[id].c);

/* ================= Состояние ================= */
const KEY = "dryswim_v2";
const PALS = [["pool", "Бассейн"], ["sea", "Море"], ["sunset", "Закат"], ["final", "Финал"]];
const num = (v, lo, hi) => typeof v === "number" && isFinite(v) && v >= lo && v <= hi;
const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Plan.parse(s));
let store = true;
let today = Plan.iso(new Date());

/* Любые данные из памяти или из файла копии приводятся к правильному виду */
function clean(raw){
  const r = raw && typeof raw === "object" ? raw : {}, o = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const gear = o(r.gear), set = o(r.set), tests = {};
  [...TESTS, ...SWIMS].forEach(t => { const l = o(r.tests)[t.id]; if(Array.isArray(l)) tests[t.id] = l.filter(e => e && isDate(e.d) && num(e.v, t.min, t.max)).map(e => ({d:e.d, v:e.v})).sort((a, b) => a.d < b.d ? -1 : 1); });
  const flags = v => Object.fromEntries(Object.entries(o(v)).filter(([k, x]) => x && /^[\w:.-]+$/.test(k)).map(([k]) => [k, 1]));
  return {
    gear:{band:gear.band !== false, bar:gear.bar === true, asked:gear.asked === true},
    set:{theme:["auto","light","dark"].includes(set.theme) ? set.theme : "auto", pal:PALS.some(p => p[0] === set.pal) ? set.pal : "pool", sound:set.sound !== false, voice:set.voice === true, vib:set.vib !== false},
    adj:[-1, 0, 1].includes(r.adj) ? r.adj : 0, adjAt:num(r.adjAt, 0, 1e6) ? r.adjAt : 0,
    cycle:isDate(r.cycle) ? Plan.monday(r.cycle) : Plan.cycleStart(today),
    camp:isDate(r.camp) ? r.camp : null, cyclePrev:isDate(r.cyclePrev) ? r.cyclePrev : null,
    chk:flags(r.chk), done:flags(r.done), tests,
    log:(Array.isArray(r.log) ? r.log : []).filter(e => e && isDate(e.d) && typeof e.k === "string" && [...WEEK, ...CAMP].some(d => d.id === e.id))
      .map(e => ({d:e.d, k:e.k, id:e.id, t:String(e.t || "").slice(0, 80), min:num(e.min, 1, 600) ? Math.round(e.min) : 1, r:[0, 1, 2].includes(e.r) ? e.r : null})),
    run:r.run && typeof r.run === "object" && typeof r.run.k === "string" && num(r.run.i, 0, 1e4) ? {k:r.run.k, sig:String(r.run.sig), i:Math.floor(r.run.i), ms:num(r.run.ms, 0, 3.6e7) ? r.run.ms : 0} : null
  };
}
let S;
function load(){
  let raw = null, old = null;
  try{ raw = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  try{ old = localStorage.getItem("dryswim_theme"); }catch(e){}
  S = clean(raw);
  if(!raw && (old === "dark" || old === "light")) S.set.theme = old;
  try{ localStorage.setItem(KEY + "_t", "1"); localStorage.removeItem(KEY + "_t"); }catch(e){ store = false; }
}
function prune(){
  /* Отметки старше двух месяцев не нужны: история хранится в журнале */
  const lim = Plan.addDays(today, -62);
  [S.chk, S.done].forEach(m => Object.keys(m).forEach(k => { const d = k.slice(1, 11); if(isDate(d) && d < lim) delete m[k]; }));
}
function save(){ if(!store) return; try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ store = false; $("#nostore").hidden = false; } }
load(); prune();

/* ================= Тема ================= */
const mq = matchMedia("(prefers-color-scheme: dark)");
function theme(){
  const t = S.set.theme === "auto" ? (mq.matches ? "dark" : "light") : S.set.theme;
  document.documentElement.setAttribute("data-theme", t);
  document.documentElement.setAttribute("data-pal", S.set.pal);
  $$(".pal").forEach(b => { b.dataset.theme = t; });
  $("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--tile").trim();
}
mq.addEventListener("change", theme); theme();

/* ================= Где мы сейчас ================= */
const campDay = () => S.camp ? Plan.diffDays(S.camp, today) : -1;
const campOn = () => campDay() >= 0 && campDay() < 8;
const pos = () => Plan.position(S.cycle, today);
const dowIndex = () => (Plan.parse(today).getDay() + 6) % 7;
const view = {mode:"week", sel:"mon", week:1};
function resetView(){
  view.mode = campOn() ? "camp" : "week";
  view.sel = campOn() ? CAMP[campDay()].id : WEEK[dowIndex()].id;
  view.week = pos().week;
}
const dayBy = id => [...WEEK, ...CAMP].find(d => d.id === id);
const isCamp = d => CAMP.includes(d);
const preview = () => view.mode === "week" && view.week !== pos().week;
const opts = (d, week = isCamp(d) ? 1 : view.week) => ({week, cycle:isCamp(d) ? 1 : pos().cycle, adj:S.adj, gear:S.gear});
const blocksOf = (d, week) => Plan.resolve(d, opts(d, week));
/* Отметки привязаны к неделе, к дате (вечер) или к началу каникул: сами обнуляются */
const scope = d => isCamp(d) ? "c" + (campOn() ? S.camp : Plan.monday(today)) : d.daily ? "e" + today : "w" + Plan.monday(today);
const keyOf = d => scope(d) + ":" + d.id;
function progress(d){
  if(S.done[keyOf(d)]) return 1;
  const items = blocksOf(d, isCamp(d) ? 1 : pos().week).flatMap(b => b.items);
  return items.filter(i => S.chk[keyOf(d) + ":" + i.key]).length / items.length;
}
const dateOf = d => isCamp(d) ? (campOn() ? Plan.addDays(S.camp, CAMP.indexOf(d)) : null) : d.daily ? today : Plan.addDays(Plan.monday(today), WEEK.indexOf(d));

/* ================= План ================= */
const swimmer = '<svg class="sw" viewBox="0 0 32 17" aria-hidden="true"><path class="bd" d="M3 9.500H18M17 9.500L22 3.500 29 5"/><circle class="hd" cx="20.500" cy="10" r="5"/></svg>';
let firstPaint = true;
function lanes(){
  const list = view.mode === "camp" ? CAMP : WEEK;
  return list.map((d, i) => {
    const p = preview() ? 0 : progress(d), dt = dateOf(d), now = dt === today && !d.daily && (!isCamp(d) || campOn());
    const min = Plan.minutes(blocksOf(d)), done = p === 1;
    const name = isCamp(d) ? "День " + (i + 1) : d.name;
    const label = `${name}${now ? ", сегодня" : ""}: ${d.title}, ${minText(min)}, ${done ? "выполнено" : "готово " + Math.round(p * 100) + "%"}`;
    return `<button class="lane" data-day="${d.id}" aria-pressed="${view.sel === d.id}" aria-label="${esc(label)}" style="--p:${firstPaint ? 0 : p}" data-p="${p}"><span class="block">${isCamp(d) ? i + 1 : d.dow}</span><span class="wtr"><span class="ln">${d.lane}</span><span class="lt${now ? " now" : ""}">${done ? "готово" : now ? "сегодня" : min + " мин"}</span><span class="fl"></span><span class="wk"></span>${swimmer}</span></button>`;
  }).join("");
}
function deck(){
  const seg = `<div class="seg" role="group" aria-label="Какой сейчас режим"><button data-mode="week" aria-pressed="${view.mode === "week"}">Обычная неделя</button><button data-mode="camp" aria-pressed="${view.mode === "camp"}">Без бассейна</button></div>`;
  if(view.mode === "camp"){
    const t = campOn() ? `<b>День ${campDay() + 1} из 8</b><p>До ${dateText(Plan.addDays(S.camp, 7))} включительно.</p>` : "<b>8 дней без воды</b><p>На каникулы или когда закрыт бассейн. Нажми «Начать», и дни встанут по датам.</p>";
    return seg + `<div class="cyc"><div>${t}</div><button class="btn" data-act="${campOn() ? "camp-stop" : "camp-start"}">${campOn() ? "Закончить" : "Начать"}</button></div>`;
  }
  const p = pos(), c = CYCLE[view.week - 1];
  const sub = p.before && view.week === 1 ? `Цикл начнётся ${dateText(S.cycle)}. Пока разучивай новые упражнения.` : c.d;
  return seg + `<div class="cyc"><div><b>Неделя ${view.week}: ${c.n.toLowerCase()}</b><p>${sub}${p.cycle > 1 ? ` Цикл ${p.cycle}.` : ""}</p></div><div class="weeks" role="group" aria-label="Неделя цикла">${[1, 2, 3, 4].map(n => `<button data-week="${n}" class="${n === p.week ? "now" : ""}" aria-pressed="${n === view.week}" aria-label="Неделя ${n}${n === p.week ? ", текущая" : ""}">${n}</button>`).join("")}</div></div>`;
}
function howText(b){
  if(b.k === "c") return `${b.rounds} ${plural(b.rounds, "круг", "круга", "кругов")}${b.rounds > 1 ? `, между кругами ${b.rest} с отдыха` : ""}${b.gap ? `, между упражнениями ${b.gap} с` : b.items.length > 1 ? ", внутри круга без пауз" : ""}`;
  if(b.k === "s") return b.items.length > 1 || b.items[0].d.sets > 1 ? `Между подходами ${b.rest} с отдыха` : "Один подход, но на полную";
  return "Подряд, в спокойном темпе";
}
function advice(){
  const hard = S.log.filter(e => { const d = dayBy(e.id); return d && d.lvl === "тяжёлая" && e.r !== null; });
  if(hard.length < 2 || S.log.length <= S.adjAt) return "";
  const [a, b] = hard.slice(-2);
  if(a.r === 2 && b.r === 2 && S.adj > -1) return `<div class="note"><h2>Две тяжёлые подряд</h2><p>Ты отметил, что две последние силовые дались с трудом. Можно убавить повторы, пока не восстановишься.</p><div class="cta"><button class="btn go" data-adj="${S.adj - 1}">Убавить</button><button class="btn" data-adj="${S.adj}">Оставить</button></div></div>`;
  if(a.r === 0 && b.r === 0 && S.adj < 1) return `<div class="note"><h2>Пора прибавить</h2><p>Две последние силовые были лёгкими. Можно поднять повторы и время под нагрузкой.</p><div class="cta"><button class="btn go" data-adj="${S.adj + 1}">Прибавить</button><button class="btn" data-adj="${S.adj}">Оставить</button></div></div>`;
  return "";
}
function work(){
  const d = dayBy(view.sel), blocks = blocksOf(d), k = keyOf(d), dt = dateOf(d), done = !!S.done[k] && !preview(), pv = preview();
  let when = "";
  if(d.daily) when = d.when;
  else if(dt && (!isCamp(d) || campOn())) when = (dt === today ? "Сегодня, " : dt === Plan.addDays(today, 1) ? "Завтра, " : "") + DOW[Plan.parse(dt).getDay()] + " " + dateText(dt);
  else when = "День " + (CAMP.indexOf(d) + 1);
  when = when[0].toUpperCase() + when.slice(1);
  const run = S.run && S.run.k === k && !done ? S.run : null;
  let cta;
  if(pv) cta = `<p class="dim">Это неделя ${view.week}, сейчас идёт ${pos().week}-я.</p><button class="btn go" data-week="${pos().week}">К текущей неделе</button><button class="btn" data-act="set-week">Перейти на неделю ${view.week}</button>`;
  else if(done) cta = `<p class="done-line">${I.tick}Тренировка выполнена</p><button class="btn" data-act="undone">Снять отметку</button>`;
  else cta = `<button class="btn go" data-act="start">${run ? "Продолжить тренировку" : "Начать тренировку"}</button><button class="btn" data-act="done">Отметить выполненной</button>`;
  const rows = blocks.map((b, bi) => `<section class="blk"><h2>${b.t}</h2><p class="how">${howText(b)}</p><ul class="rows">${b.items.map(it => {
    const id = k + ":" + it.key, on = !pv && !!S.chk[id];
    return `<li class="row${on ? " on" : ""}"><button class="rx" data-ex="${it.id}"><span class="thumb">${Figure.still(it.id)}</span><span class="rn">${EX[it.id].n}${it.note ? `<small>${it.note}</small>` : ""}</span></button><span class="dose">${Plan.doseText(it.d)}</span>${pv ? "" : `<label class="ck"><input type="checkbox" data-chk="${id}"${on ? " checked" : ""} aria-label="Сделано: ${esc(EX[it.id].n)}"><span>${I.tick}</span></label>`}</li>`;
  }).join("")}</ul>${b.tip ? `<p class="tip">${b.tip}</p>` : ""}</section>`).join("");
  return `<p class="when">${when}${d.when && !d.daily ? ". " + d.when : ""}</p><h1>${d.title}</h1><p class="meta"><b>${minText(Plan.minutes(blocks))}</b>, нагрузка ${d.lvl === "старты" ? "соревновательная" : d.lvl === "отдых" ? "минимальная" : d.lvl}${d.pool ? ". Потом бассейн в 19:30" : ""}</p>${d.daily ? "" : `<button class="foodb" data-act="food">${I.food}<span>Что съесть ${dt === today ? "сегодня" : "в этот день"}</span></button>`}<div class="cta">${cta}</div>${gearNote()}${rows}`;
}
function gearNote(){
  if(S.gear.asked) return "";
  return `<div class="note"><h2>Что есть дома?</h2><p>План подставит подходящие упражнения.</p><label class="opt"><span>Резинка-эспандер<small>нет — будут бутылки с водой</small></span><input type="checkbox" class="tgl" data-gear="band"${S.gear.band ? " checked" : ""}></label><label class="opt"><span>Турник<small>нет — будет тяга полотенца лёжа</small></span><input type="checkbox" class="tgl" data-gear="bar"${S.gear.bar ? " checked" : ""}></label><p style="margin-top:14px"><button class="btn go" data-act="gear-ok">Сохранить</button></p></div>`;
}
function renderPlan(){
  const el = $("#v-plan"), a = document.activeElement, sel = a && el.contains(a) ? ["day", "mode", "week", "act"].map(n => a.dataset[n] ? `[data-${n}="${a.dataset[n]}"]` : "").join("") : "";
  el.innerHTML = `<div class="left"><div class="deck">${deck()}</div><div class="pool" role="group" aria-label="Дорожки: дни плана">${lanes()}</div></div><div class="work" id="work">${advice()}${work()}</div>`;
  if(sel){ const f = $(sel, el) || $("#work h1"); if(f.tagName === "H1") f.tabIndex = -1; f.focus({preventScroll:true}); }
  if(firstPaint){ firstPaint = false; requestAnimationFrame(() => requestAnimationFrame(() => $$(".lane").forEach(l => l.style.setProperty("--p", l.dataset.p)))); }
}
function paintLane(d){
  const l = $(`.lane[data-day="${d.id}"]`); if(!l) return;
  const t = document.createElement("div"); t.innerHTML = lanes();
  const n = $(`.lane[data-day="${d.id}"]`, t);
  l.style.setProperty("--p", n.dataset.p); l.setAttribute("aria-label", n.getAttribute("aria-label"));
  $(".lt", l).textContent = $(".lt", n).textContent;
}
function setDone(d, on, min){
  const k = keyOf(d);
  if(on){
    if(!S.done[k]) S.log.push({d:today, k, id:d.id, t:d.title, min:min || Plan.minutes(blocksOf(d, isCamp(d) ? 1 : pos().week)), r:null});
    S.done[k] = 1;
    if(S.run && S.run.k === k) S.run = null;
  } else { delete S.done[k]; S.log = S.log.filter(e => e.k !== k); Object.keys(S.chk).forEach(c => { if(c.startsWith(k + ":")) delete S.chk[c]; }); }
  save();
}

/* ================= Упражнения и видео ================= */
const lib = {cat:"all", q:""};
const found = () => { const q = lib.q.trim().toLowerCase().replace(/ё/g, "е"); return Object.keys(EX).filter(id => (lib.cat === "all" || cats(id).includes(lib.cat)) && (!q || (EX[id].n + " " + EX[id].w + " " + (EX[id].q || "")).toLowerCase().replace(/ё/g, "е").includes(q))); };
function libList(){
  const ids = found();
  return ids.length ? `<p class="dim small" role="status">${ids.length} ${plural(ids.length, "упражнение", "упражнения", "упражнений")}</p><ul class="lib">${ids.map(id => `<li><button data-ex="${id}"><span class="pic">${Figure.still(id)}</span><b>${EX[id].n}</b><small>${cats(id).map(c => CAT[c]).join(", ")}</small></button></li>`).join("")}</ul>` : '<p style="margin:24px 0" role="status">Ничего не нашлось. Попробуй другое слово или <button class="link" data-act="find-reset">покажи все упражнения</button>.</p>';
}
function renderEx(){
  const el = $("#v-ex");
  el.innerHTML = `<h1>Упражнения</h1><p class="dim">В каждой карточке движение показано прямо здесь, рядом кнопка с видео.</p><label><span class="sr">Найти упражнение</span><input class="find" type="search" id="find" placeholder="Найти: планка, плечи, старт" value="${esc(lib.q)}" autocomplete="off"></label><div class="chips" role="group" aria-label="Раздел">${[["all", "Все"], ...Object.entries(CAT)].map(([k, n]) => `<button class="chip" data-cat="${k}" aria-pressed="${k === lib.cat}">${n}</button>`).join("")}</div><div id="liblist">${libList()}</div>`;
}
/* Сначала ролик к каждому упражнению, потом комплексы и статьи */
function renderVid(){
  const row = (u, t, d) => `<a class="vid" href="${u}" target="_blank" rel="noopener">${/youtu/.test(u) ? I.yt : /rutube/.test(u) ? I.play : I.page}<span><b>${t}</b><span class="dim">${d}</span></span></a>`;
  $("#v-vid").innerHTML = `<h1>Видео</h1><p class="dim">Ролик к каждому упражнению плана, а ниже комплексы целиком и статьи.</p><section class="vgr"><h2>Техника упражнений</h2>${Object.entries(CAT).map(([c, n]) => {
    const ids = Object.keys(EX).filter(id => [].concat(EX[id].c)[0] === c);
    return ids.length ? `<details class="vd"><summary>${n}<span class="dim">${ids.length}</span></summary>${ids.map(id => row(ytUrl(id), EX[id].n, ytMeta(id))).join("")}</details>` : "";
  }).join("")}</section>` + VIDEOS.map(g => `<section class="vgr"><h2>${g.g}</h2>${g.note ? `<p class="dim">${g.note}</p>` : ""}${g.items.map(v => row(v.u, v.t, v.s + (v.d ? ". " + v.d : ""))).join("")}</section>`).join("");
}

/* ================= Прогресс ================= */
const swimText = v => { const c = Math.round(v * 100), m = Math.floor(c / 6000), s = String(Math.floor(c % 6000 / 100)), h = String(c % 100).padStart(2, "0"); return m ? `${m}:${s.padStart(2, "0")},${h}` : `${s},${h}`; };
const valText = (t, v) => t.u === "time" ? swimText(v) : `${v} ${t.u}`;
function parseVal(t, str){
  const s = str.trim().replace(",", ".");
  if(!s) return {err:"Впиши результат."};
  let v;
  if(t.u === "time"){ const m = /^(?:(\d{1,2}):)?(\d{1,3}(?:\.\d{1,2})?)$/.exec(s); if(!m || (m[1] && +m[2] >= 60)) return {err:"Формат: 32,45 или 1:12,30."}; v = Math.round(((+m[1] || 0) * 60 + +m[2]) * 100) / 100; }
  else { if(!/^\d+$/.test(s)) return {err:"Нужно целое число."}; v = +s; }
  if(v < t.min || v > t.max) return {err:`Проверь число: ожидается от ${valText(t, t.min)} до ${valText(t, t.max)}.`};
  return {v};
}
const bestOf = t => { const l = S.tests[t.id] || []; return l.length ? l.reduce((b, e) => (t.low ? e.v < b.v : e.v > b.v) ? e : b) : null; };
function addTest(t, v){
  const b = bestOf(t), old = b ? b.v : null, l = S.tests[t.id] = S.tests[t.id] || [], same = l.find(e => e.d === today), better = x => t.low ? v < x : v > x;
  if(same && !better(same.v)){ if(v !== same.v){ toast(`Сегодня уже есть результат лучше: ${valText(t, same.v)}`); return; } }
  else if(same) same.v = v; else l.push({d:today, v});
  save();
  const rec = old !== null && better(old);
  toast(rec ? `Новый рекорд: ${valText(t, v)}` : `Записано: ${valText(t, v)}`);
}
function spark(t){
  const l = (S.tests[t.id] || []).slice(-12); if(l.length < 2) return "<span></span>";
  const vs = l.map(e => e.v), lo = Math.min(...vs), hi = Math.max(...vs), y = v => hi === lo ? 17 : 29 - (v - lo) / (hi - lo) * 24, x = i => 4 + i * 82 / (l.length - 1);
  return `<svg class="spark" viewBox="0 0 92 34" aria-hidden="true"><path class="ch-l" d="M${l.map((e, i) => x(i).toFixed(1) + " " + y(e.v).toFixed(1)).join("L")}"/><circle class="ch-d" cx="${x(l.length - 1)}" cy="${y(vs[vs.length - 1])}" r="4.500"/></svg>`;
}
function recRows(list){
  return `<ul class="recs">${list.filter(t => !t.need || S.gear[t.need] || (S.tests[t.id] || []).length).map(t => {
    const b = bestOf(t), l = S.tests[t.id] || [], d = b && l.length > 1 ? Math.abs(b.v - l[0].v) : 0;
    const diff = d ? t.low ? `быстрее на ${swimText(d)} с` : `+${d} ${t.u} к первому разу` : b ? dateText(b.d) : "пока нет результата";
    return `<li><button data-test="${t.id}"><b>${t.n}<small>${diff}</small></b>${spark(t)}<span class="v">${b ? valText(t, b.v) : '<small style="color:var(--deep);font-weight:600">Записать</small>'}</span></button></li>`;
  }).join("")}</ul>`;
}
const real = () => S.log.filter(e => e.id !== "eve");
function weeksInRow(){
  const n = {}; real().forEach(e => { const m = Plan.monday(e.d); (n[m] = n[m] || new Set()).add(e.d); });
  let m = Plan.monday(today), c = 0;
  if((n[m] || new Set()).size < 4) m = Plan.addDays(m, -7);
  while(n[m] && n[m].size >= 4){ c++; m = Plan.addDays(m, -7); }
  return c;
}
function renderProgress(){
  const log = real(), min = log.reduce((a, e) => a + e.min, 0), wk = weeksInRow(), days = new Set(S.log.map(e => e.d)), p = pos();
  const start = Plan.addDays(S.cycle, (p.cycle - 1) * 28);
  const head = log.length ? `${log.length} ${plural(log.length, "тренировка", "тренировки", "тренировок")}` : "Прогресс";
  const sub = log.length ? `${min >= 60 ? Math.floor(min / 60) + " ч " : ""}${min % 60} мин работы на суше.${wk > 1 ? ` ${wk} ${plural(wk, "неделя", "недели", "недель")} подряд без провалов.` : ""}` : "Здесь появятся тренировки и рекорды. Заверши первую, и клетка в календаре закрасится.";
  const cell = d => { const y = days.has(d), t = d === today; return `<i class="${y ? "y" : ""}${t ? " t" : ""}" role="img" title="${dateText(d)}" aria-label="${dateText(d)}: ${y ? "есть тренировка" : d > today ? "впереди" : "нет тренировки"}">${y ? I.tick : ""}</i>`; };
  const cal = `<div class="grid"><span></span>${WEEK.slice(0, 7).map(d => `<span aria-hidden="true">${d.dow}</span>`).join("")}${[0, 1, 2, 3].map(w => `<span class="wl">${w + 1}. ${CYCLE[w].n.split(" ")[0]}</span>${[0, 1, 2, 3, 4, 5, 6].map(i => cell(Plan.addDays(start, w * 7 + i))).join("")}`).join("")}</div>`;
  const R = ["легко", "в самый раз", "тяжело"];
  $("#v-progress").innerHTML = `<h1>${head}</h1><p>${sub}</p>
    <section class="sec"><h2>Этот цикл</h2><p class="dim">${dateText(start)} — ${dateText(Plan.addDays(start, 27))}</p>${cal}</section>
    <section class="sec"><h2>Рекорды на суше</h2><p class="dim">Проверяй на четвёртой неделе цикла, на свежие силы.</p>${recRows(TESTS)}</section>
    <section class="sec"><h2>Результаты в воде</h2><p class="dim">Записывай после субботних стартов.</p>${recRows(SWIMS)}</section>
    <section class="sec"><h2>Последние тренировки</h2>${S.log.length ? `<ul class="log">${S.log.slice(-10).reverse().map(e => `<li><span>${esc(e.t)}<small>${dateText(e.d)}${e.r !== null ? ", " + R[e.r] : ""}</small></span><b class="num">${e.min} мин</b></li>`).join("")}</ul>` : '<p class="dim">Пока пусто.</p>'}
    <div class="btns"><button class="btn" data-act="share">Поделиться прогрессом</button><button class="btn" data-act="export">Сохранить копию</button><button class="btn" data-act="import">Загрузить копию</button></div><p class="dim small" style="margin-top:10px">Всё хранится только на этом устройстве. Копия нужна, если меняешь телефон.</p></section>`;
}
function shareText(){
  const p = pos(), week = Plan.monday(today), n = new Set(real().filter(e => e.d >= week).map(e => e.k)).size, out = [`Сухое плавание. Цикл ${p.cycle}, неделя ${p.week}: ${CYCLE[p.week - 1].n.toLowerCase()}.`, `Тренировок на этой неделе: ${n}. Всего: ${real().length}.`];
  [...TESTS, ...SWIMS].forEach(t => { const b = bestOf(t); if(b) out.push(`${t.n}: ${valText(t, b.v)} (${dateText(b.d)})`); });
  return out.join("\n");
}
async function share(){
  const text = shareText();
  if(navigator.share){ try{ await navigator.share({text}); }catch(e){} return; }
  try{ await navigator.clipboard.writeText(text); toast("Скопировано. Вставь в сообщение."); }
  catch(e){ openSheet("Прогресс", `<p class="dim">Выдели и скопируй текст.</p><pre style="white-space:pre-wrap;font:inherit;user-select:all">${esc(text)}</pre>`); }
}
function exportData(){
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({app:"dryswim", ...S}, null, 1)], {type:"application/json"}));
  a.download = `plavanie-${today}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importData(){
  const f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json";
  f.addEventListener("change", async () => {
    let raw; try{ raw = JSON.parse(await f.files[0].text()); }catch(e){}
    if(!raw || raw.app !== "dryswim"){ toast("Это не копия плана. Выбери файл plavanie-….json"); return; }
    const n = clean(raw);
    confirmSheet("Загрузить копию?", `В копии ${n.log.length} ${plural(n.log.length, "тренировка", "тренировки", "тренировок")}. Она заменит всё, что записано на этом устройстве.`, "Загрузить", () => { S = n; prune(); save(); theme(); resetView(); renderAll(); toast("Копия загружена"); });
  });
  f.click();
}

/* ================= Еда и правила ================= */
const foodOf = d => FOOD.days[d.lvl === "старты" ? "race" : d.pool ? "pool" : "dry"];
const pairs = list => `<ul class="rules">${list.map(r => `<li><b>${r[0]}</b><span class="dim">${r[1]}</span></li>`).join("")}</ul>`;
function openFood(d){ const f = foodOf(d); openSheet(f.t, pairs(f.rows) + '<p class="dim small" style="margin-top:14px">Что ещё важно и какие продукты мешают — в разделе «Еда».</p>'); }
let foodSeg = "flags";
function renderFood(){
  const seg = `<div class="seg" role="group" aria-label="Что показать">${[["flags", "Зло пловца"], ["menu", "Что и когда есть"]].map(([k, n]) => `<button data-food="${k}" aria-pressed="${k === foodSeg}">${n}</button>`).join("")}</div>`;
  const flags = () => `<h1>Зло пловца</h1><p class="dim">Что мешает плыть быстро, что можно и сколько. Один бургер результат не сломает, ломают привычки и пустой желудок.</p>
    <div class="jump">${FLAGS.map(g => `<button data-jump="${g.id}" class="f-${g.id}">${I.flag}${g.c}</button>`).join("")}</div>
    ${FLAGS.map(g => `<section class="flg f-${g.id}" id="f-${g.id}"><div class="pen" aria-hidden="true"></div><h2 tabindex="-1">${g.t}</h2><p class="dim">${g.d}</p><ul>${g.items.map(([n, why, norm, swap]) => `<li><b>${n}</b><span class="dim">${why}</span><span class="nrm"><i>Норма</i><span>${norm}</span></span>${swap ? `<span class="nrm"><i>Вместо</i><span>${swap}</span></span>` : ""}</li>`).join("")}</ul></section>`).join("")}
    <p class="dim small" style="margin-top:22px">Норма сахара — рекомендация Всемирной организации здравоохранения. Остальные нормы — простые ориентиры, а не строгий закон. Если есть аллергия или болезнь, слушай врача.</p>`;
  const menu = () => `<h1>Что и когда есть</h1><p class="dim">Открой свой день. Эта же подсказка есть в плане, под названием тренировки.</p>${Object.values(FOOD.days).map((f, i) => `<details class="vd"${i ? "" : " open"}><summary>${f.t}</summary>${pairs(f.rows)}</details>`).join("")}<section class="sec"><h2>Главные правила</h2>${pairs(FOOD.base)}</section>`;
  $("#v-food").innerHTML = seg + (foodSeg === "flags" ? flags() : menu());
}
function renderRules(){
  $("#v-rules").innerHTML = `<h1>Правила</h1>${pairs(RULES)}
    <section class="sec"><h2>Что понадобится</h2><ul class="kit">${KIT.map(k => `<li>${k[0]}</li>`).join("")}</ul></section>
    <section class="sec"><h2>Как пользоваться</h2><ul class="rules">
    <li><b>Режим тренировки</b><span class="dim">Кнопка «Начать тренировку» ведёт по шагам: показывает упражнение, считает время и отдых, сама ставит отметки. Можно выйти и продолжить с того же места.</span></li>
    <li><b>Дорожки бассейна</b><span class="dim">Одна дорожка — один день. Пловец доплывает до конца, когда всё сделано. С понедельника отметки обнуляются сами, история остаётся в «Прогрессе».</span></li>
    <li><b>Иконка на экране</b><span class="dim">На iPhone открой сайт в Safari, нажми «Поделиться», потом «На экран „Домой“». На Android в меню Chrome выбери «Добавить на главный экран». План будет открываться без интернета, а записи не сотрутся.</span></li></ul></section>`;
}

/* ================= Окна ================= */
const sheet = $("#sheet"), player = $("#player"), stack = [];
let stopFig = () => {}, afterClose = null;
function show(d){ if(d.open) return; d.showModal(); stack.push(d); history.pushState({n:stack.length}, ""); }
const back = () => { if(stack.length) history.back(); };
function closeTop(){
  const d = stack.pop(); d.close();
  if(d === sheet){ stopFig(); stopFig = () => {}; sheet.innerHTML = ""; R.release(); }
  if(d === player) R.leave();
}
/* Кнопка «Назад» телефона закрывает окно, а не сайт */
addEventListener("popstate", e => { const n = (e.state && e.state.n) || 0; while(stack.length > n) closeTop();
  /* следующее окно открываем только после того, как закрылись все лишние */
  if(afterClose && !sheet.open){ const f = afterClose; afterClose = null; f(); }
});
[sheet, player].forEach(d => {
  d.addEventListener("cancel", e => { e.preventDefault(); if(d === sheet) afterClose = null; back(); });
  d.addEventListener("close", () => { const i = stack.indexOf(d); if(i > -1 && !d.open){ stack.push(stack.splice(i, 1)[0]); closeTop(); } });
});
sheet.addEventListener("click", e => { if(e.target === sheet){ const r = sheet.getBoundingClientRect(); if(e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) back(); } });
function openSheet(title, html){
  stopFig(); stopFig = () => {};
  sheet.setAttribute("aria-label", title.replace(/<[^>]+>/g, ""));
  sheet.innerHTML = `<div class="sh"><h2 tabindex="-1">${title}</h2><button class="ico" data-act="close" aria-label="Закрыть">${I.x}</button></div>${html}`;
  show(sheet); sheet.scrollTop = 0; $(".sh h2", sheet).focus({preventScroll:true});
}
function confirmSheet(title, text, yes, fn){
  openSheet(title, `<p>${text}</p><div class="cta"><button class="btn go" id="yes">${yes}</button><button class="btn" data-act="close">Отмена</button></div>`);
  $("#yes").addEventListener("click", () => { afterClose = fn; back(); });
}
let toastT;
function toast(text, act, fn){
  const t = $("#toast"), pop = !!t.showPopover; clearTimeout(toastT);
  t.textContent = text;
  if(act){ const b = document.createElement("button"); b.textContent = act; b.addEventListener("click", () => { hide(); fn(); }); t.append(b); }
  const hide = () => { if(pop){ if(t.matches(":popover-open")) t.hidePopover(); } else t.hidden = true; };
  if(pop){ hide(); t.showPopover(); } else t.hidden = false;
  toastT = setTimeout(hide, act ? 7000 : 3500);
}
if(!$("#toast").showPopover) $("#toast").hidden = true;

const ytUrl = id => "https://www.youtube.com/watch?v=" + YT[id][0];
const ytMeta = id => `${YT[id][1]}, ${YT[id][2]}${YT[id][3] ? ". " + YT[id][3][0].toUpperCase() + YT[id][3].slice(1) : ""}`;
function openEx(id){
  const e = EX[id], q = encodeURIComponent(e.q || e.n), used = view.mode === "camp" ? CAMP : WEEK;
  const days = used.filter(d => blocksOf(d).some(b => b.items.some(i => i.id === id))).map(d => isCamp(d) ? "день " + (CAMP.indexOf(d) + 1) : d.name);
  const li = a => a.map(x => `<li>${x}</li>`).join("");
  openSheet(e.n, `<div class="stage" id="stage"></div><div class="watch"><a class="btn yt wide" href="${ytUrl(id)}" target="_blank" rel="noopener">${I.yt}<span><b>Смотреть видео</b><small>${ytMeta(id)}</small></span></a>${(e.v || []).map(v => `<a class="btn wide ext" href="${v.u}" target="_blank" rel="noopener">${/youtu|rutube/.test(v.u) ? I.play : I.page}<span>${v.t}</span></a>`).join("")}<a class="btn" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Ещё на YouTube</a><a class="btn" href="https://rutube.ru/search/?query=${q}" target="_blank" rel="noopener">Ещё на RuTube</a></div><p>${e.w}</p>${days.length ? `<p class="dim small" style="margin-top:6px">В плане: ${days.join(", ")}</p>` : ""}
    <h3>Как делать</h3><ol>${li(e.h)}</ol>${e.k ? `<h3>Следи за этим</h3><ul class="bul">${li(e.k)}</ul>` : ""}
    ${e.e ? `<h3>Легче</h3><p>${e.e}${e.ez ? ` <button class="link" data-ex="${e.ez}">Показать</button>` : ""}</p>` : ""}${e.x ? `<h3>Сложнее</h3><p>${e.x}</p>` : ""}`);
  stopFig = Figure.play($("#stage"), id);
}
function openTest(id){
  const t = [...TESTS, ...SWIMS].find(x => x.id === id), l = S.tests[id] || [], b = bestOf(t);
  openSheet(t.n, `<form id="tf" novalidate><label class="fld">${t.u === "time" ? "Время: секунды или минуты:секунды" : t.u === "см" ? "Результат в сантиметрах" : t.u === "с" ? "Результат в секундах" : "Сколько раз"}<input id="tv" inputmode="${t.u === "time" ? "text" : "numeric"}" autocomplete="off" placeholder="${t.u === "time" ? "1:12,30" : b ? b.v : ""}" aria-describedby="te"></label><p class="err" id="te" role="alert"></p><button class="btn go" style="width:100%">Записать</button></form>
    ${t.ex ? `<p style="margin-top:10px"><button class="link" data-ex="${t.ex}">Как правильно делать</button></p>` : ""}${l.length > 1 ? `<h3>Как меняется${t.low ? " (меньше — лучше)" : ""}</h3><div class="chart" id="chart"></div>` : ""}
    ${l.length ? `<h3>Все результаты</h3><ul class="log">${l.map((e, i) => `<li><span>${dateText(e.d)} ${e.d.slice(0, 4)}${b === e ? "<small>лучший</small>" : ""}</span><span><b class="num">${valText(t, e.v)}</b> <button class="link small" data-del="${id}:${i}" aria-label="Удалить результат за ${dateText(e.d)}" style="margin-left:12px">Удалить</button></span></li>`).reverse().join("")}</ul>` : ""}`);
  $("#tf").addEventListener("submit", ev => { ev.preventDefault(); const r = parseVal(t, $("#tv").value); if(r.err){ $("#te").textContent = r.err; $("#tv").focus(); return; } addTest(t, r.v); renderProgress(); openTest(id); });
  if(l.length > 1) chart($("#chart"), t, l);
}
function chart(el, t, l){
  const W = Math.max(260, el.clientWidth || 540), H = 190, L = 58, Rr = 16, T = 26, B = 26, vs = l.map(e => e.v), pad = (Math.max(...vs) - Math.min(...vs)) * .15 || Math.max(1, vs[0] * .05), lo = Math.min(...vs) - pad, hi = Math.max(...vs) + pad;
  const t0 = Plan.parse(l[0].d), t1 = Plan.parse(l[l.length - 1].d), x = e => L + (Plan.parse(e.d) - t0) / (t1 - t0 || 1) * (W - L - Rr), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const mid = [Math.min(...vs), Math.max(...vs)].filter((v, i, a) => !i || v !== a[0]), last = l[l.length - 1], pts = l.map(e => x(e).toFixed(1) + " " + y(e.v).toFixed(1)).join("L");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="График: от ${valText(t, vs[0])} до ${valText(t, last.v)}">${mid.map(v => `<path class="ch-g" d="M${L} ${y(v)}H${W - Rr}"/><text class="ch-t" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${t.u === "time" ? swimText(v) : v}</text>`).join("")}<path class="ch-a" d="M${pts}L${x(last)} ${H - B}L${L} ${H - B}Z"/><path class="ch-l" d="M${pts}"/>${l.map(e => `<circle class="ch-d" cx="${x(e)}" cy="${y(e.v)}" r="5"/>`).join("")}<text class="ch-t" x="${L}" y="${H - 6}">${dateText(l[0].d)}</text><text class="ch-t" x="${W - Rr}" y="${H - 6}" text-anchor="end">${dateText(last.d)}</text></svg><div class="tipbox" hidden></div>`;
  const svg = $("svg", el), tip = $(".tipbox", el);
  const move = ev => { const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W, e = l.reduce((a, b) => Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a); tip.textContent = `${valText(t, e.v)}, ${dateText(e.d)}`; tip.hidden = false; const c = x(e) / W * r.width, h = tip.offsetWidth / 2; tip.style.left = Math.min(r.width - h, Math.max(h, c)) + "px"; };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move); el.addEventListener("pointerleave", () => { tip.hidden = true; });
}

function openSettings(){
  const seg = (name, list, cur) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-${name}="${v}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join("")}</div>`;
  const tgl = (k, n, d, on, a = "set") => `<label class="opt"><span>${n}${d ? `<small>${d}</small>` : ""}</span><input type="checkbox" class="tgl" data-${a}="${k}"${on ? " checked" : ""}></label>`;
  openSheet("Настройки", `
    <h3>Тема</h3><div class="pals" role="group" aria-label="Цветовая тема">${PALS.map(([k, n]) => `<button data-pal="${k}" data-theme="${document.documentElement.dataset.theme}" class="pal" aria-pressed="${k === S.set.pal}"><span class="pv"><i></i></span>${n}</button>`).join("")}</div><div class="opt"><span>Яркость</span>${seg("theme", [["auto", "Авто"], ["light", "Светлая"], ["dark", "Тёмная"]], S.set.theme)}</div>
    <h3>Нагрузка</h3><div class="opt"><span>Повторы и время<small>Прыжки не меняются</small></span>${seg("load", [[-1, "Легче"], [0, "План"], [1, "Больше"]], S.adj)}</div>
    <div class="opt"><span>Сейчас неделя</span>${seg("setweek", [[1, 1], [2, 2], [3, 3], [4, 4]], pos().week)}</div>
    <h3>Что есть дома</h3>${tgl("band", "Резинка-эспандер", "Нет — будут бутылки с водой", S.gear.band, "gear")}${tgl("bar", "Турник", "Нет — будет тяга полотенца лёжа", S.gear.bar, "gear")}
    <h3>Во время тренировки</h3>${tgl("sound", "Звуковые сигналы", "На iPhone выключи беззвучный режим", S.set.sound)}${tgl("voice", "Голос", "Называет упражнение и отдых", S.set.voice)}${navigator.vibrate ? tgl("vib", "Вибрация", "", S.set.vib) : ""}
    <h3>Данные</h3><p class="dim small">Копию можно сохранить в разделе «Прогресс».</p><div class="btns"><button class="btn warn" data-act="wipe">Удалить все записи</button></div>`);
}
const PRESET = [["Планка",45,30,3],["Контур",45,15,7],["Табата",20,10,8],["Растяжка",40,5,10]];
function openTimer(){
  openSheet("Таймер", `<div class="chips" style="margin:6px -18px 0;padding-inline:18px">${PRESET.map((p, i) => `<button class="chip" data-pre="${i}">${p[0]} ${p[1]}/${p[2]} × ${p[3]}</button>`).join("")}</div>
    <form id="tmf" novalidate><div class="fields"><label>Работа, с<input id="tw" inputmode="numeric" value="45"></label><label>Отдых, с<input id="tr" inputmode="numeric" value="15"></label><label>Раунды<input id="tn" inputmode="numeric" value="7"></label></div><p class="err" id="tme" role="alert"></p><button class="btn go" style="width:100%">Запустить</button></form>`);
  $("#tmf").addEventListener("submit", ev => {
    ev.preventDefault();
    const v = s => /^\d+$/.test($(s).value.trim()) ? +$(s).value : -1, w = v("#tw"), r = v("#tr"), n = v("#tn");
    const bad = w < 5 || w > 600 ? "Работа: от 5 до 600 секунд." : r < 0 || r > 600 ? "Отдых: от 0 до 600 секунд." : n < 1 || n > 50 ? "Раунды: от 1 до 50." : "";
    if(bad){ $("#tme").textContent = bad; return; }
    const st = [{type:"prep", sec:5}];
    for(let i = 1; i <= n; i++){ st.push({type:"work", sec:w, title:"Работа", of:`Раунд ${i} из ${n}`}); if(i < n && r) st.push({type:"rest", sec:r}); }
    R.audio(); afterClose = () => R.open(st, null); back();
  });
}

/* ================= Режим тренировки ================= */
const R = (() => {
  let st = [], day = null, i = 0, ms = 0, seg = 0, paused = false, endAt = 0, left = 0, tick = null, lastS = -1, stop = () => {}, lock = null, ac = null, mode = "", watch = 0, held = false;
  const now = () => Date.now();
  const total = () => ms + (seg ? now() - seg : 0);
  function audio(){ if(!S.set.sound) return; try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if(ac.state !== "running") ac.resume(); }catch(e){ ac = null; } }
  function beep(f, d){ if(!ac || !S.set.sound) return; try{ const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d + .03); }catch(e){} }
  const buzz = p => { if(S.set.vib && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} };
  function say(text){ if(!S.set.voice || !window.speechSynthesis) return; try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, "")); u.lang = "ru-RU"; speechSynthesis.speak(u); }catch(e){} }
  async function wake(){ try{ if(!lock && navigator.wakeLock && player.open && document.visibilityState === "visible"){ lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); if(!player.open) lock.release(); } }catch(e){ lock = null; } }
  const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const nextWork = from => st.slice(from).find(s => s.type === "work");
  const title = s => s.title || EX[s.id].n;
  const dose = s => s.sec ? clock(s.sec) : Plan.doseText({...s.reps, sets:1});
  const testOf = s => s.id && s.block && day && blocksOf(day, isCamp(day) ? 1 : pos().week).some(b => b.test && b.t === s.block) ? TESTS.find(t => t.ex === s.id) : null;

  function open(steps, d){
    st = steps; day = d; i = 0; ms = 0; mode = "";
    if(d && S.run && S.run.k === keyOf(d) && S.run.sig === sig() && S.run.i < st.length){ i = S.run.i; ms = S.run.ms; }
    player.setAttribute("aria-label", d ? d.title : "Таймер");
    show(player); seg = now(); audio(); wake(); enter();
    clearInterval(tick); tick = setInterval(loop, 200);
  }
  /* Если поменялся инвентарь, неделя или нагрузка, старое место в тренировке не подходит */
  const sig = () => st.length + "." + st.map(s => (s.id || s.type[0]) + (s.sec || (s.reps ? s.reps.n : ""))).join("").split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  function remember(){ if(!day || mode === "end") return; S.run = !i ? null : {k:keyOf(day), sig:sig(), i, ms:total()}; save(); }
  function leave(){ remember(); clearInterval(tick); tick = null; stop(); seg = 0; mode = ""; if(lock) lock.release(); if(window.speechSynthesis) speechSynthesis.cancel(); player.innerHTML = ""; if(day) renderAll(); }

  function enter(){
    const s = st[i]; paused = held = false; lastS = -1; watch = 0; if(!seg) seg = now();
    if(s.sec) endAt = now() + s.sec * 1000;
    if(s.type === "work"){ beep(990, .35); buzz(220); say(`${title(s)}. ${s.side || ""} ${s.sec ? s.sec + " секунд" : s.reps.max ? "на максимум" : s.reps.n}`); }
    else { beep(520, .3); buzz(110); const n = nextWork(i); say(s.type === "rest" ? `Отдых. Дальше ${n ? title(n) : ""}` : `Приготовься. ${n ? title(n) : ""} ${n && n.side || ""}`); }
    remember(); draw();
  }
  function draw(){
    const s = st[i], w = s.type === "work" ? s : nextWork(i) || st[st.length - 1], n = nextWork(i + 1), t = s.type === "work" ? testOf(s) : null, e = w.id ? EX[w.id] : null;
    player.dataset.p = s.type;
    const stopwatch = t && t.u === "с", input = t && !stopwatch;
    let big, main;
    if(s.sec){ big = `<p class="big" id="big" role="timer">${clock(s.sec)}</p>`; main = "Пауза"; }
    else if(stopwatch){ big = '<p class="big" id="big" role="timer">0:00</p>'; main = "Старт"; }
    else if(input){ big = `<p style="margin:16px 0 6px"><label class="sr" for="pin">Результат</label><input class="pin" id="pin" inputmode="numeric" autocomplete="off" placeholder="${t.u}"></p>`; main = "Дальше"; }
    else { big = `<p class="big txt">${s.reps.plus ? s.reps.n + " + " + s.reps.plus : s.reps.n}${s.reps.side ? `<small>/ ${s.reps.side}</small>` : s.reps.unit === "r" ? `<small>${plural(s.reps.n, "раз", "раза", "раз")}</small>` : ""}</p>`; main = "Готово"; }
    const cue = s.type === "rest" ? "Дыши глубже, встряхни руки и ноги." : w.note || (e && (e.k || e.h)[0]) || "";
    const nx = s.type === "work" ? (n ? `Дальше: <b>${title(n)}</b>` : "Последнее") : `${w.of || ""}`;
    stop();
    player.innerHTML = `<div class="pl"><div class="pt"><button class="ico" data-pl="close" aria-label="Свернуть тренировку">${I.x}</button><span class="trk" role="img" aria-label="Пройдено ${Math.round(i / st.length * 100)}%"><i style="width:${i / st.length * 100}%"></i></span><span class="num" id="tot">${clock(total() / 1000)}</span>${w.id ? `<button class="vp" data-ex="${w.id}" aria-label="Видео и техника: ${EX[w.id].n}">${I.yt}Видео</button>` : ""}</div>
      <div class="pg" id="pg"></div><div class="pm"><p class="of">${s.type === "rest" ? "Отдых" : s.type === "prep" ? "Приготовься" : [w.block, w.of].filter(Boolean).join(", ").replace(/, (Круг|Подход)/, (_, a) => ", " + a.toLowerCase())}</p><h2>${s.type === "rest" ? "Дальше: " + title(w).replace(/^[А-ЯЁ](?=[а-яё])/, c => c.toLowerCase()) : title(w)}</h2>${w.side ? `<p class="side">${w.side}</p>` : ""}${big}<p class="cue">${cue}</p></div>
      <p class="nx">${nx}</p><div class="pb"><button data-pl="prev" aria-label="Назад"${i ? "" : " disabled"}>${I.prev}</button><button class="main" data-pl="main" id="pmain">${main}</button>${s.type === "rest" ? '<button data-pl="more" aria-label="Ещё 15 секунд отдыха">+15</button>' : `<button data-pl="next" aria-label="Пропустить">${I.next}</button>`}</div></div>`;
    if(s.type === "rest") $("#pmain").textContent = "Готов, дальше";
    stop = w.id ? Figure.play($("#pg"), w.id) : () => {};
    if(!sheet.open) $("#pmain").focus({preventScroll:true});
  }
  function loop(){
    if(mode === "end" || !st[i]) return;
    const tot = $("#tot"); if(tot) tot.textContent = clock(total() / 1000);
    const s = st[i], b = $("#big");
    if(watch && b){ b.textContent = clock((now() - watch) / 1000); return; }
    if(!s.sec || paused || !b) return;
    const l = Math.ceil((endAt - now()) / 1000);
    if(l !== lastS){ lastS = l; b.textContent = clock(l); if(l > 0 && l <= 3) beep(660, .09); }
    if(l <= 0) go(1);
  }
  function mark(s){ if(day && s.last){ S.chk[keyOf(day) + ":" + s.key] = 1; } }
  function go(d, skip){
    if(d > 0 && !skip && st[i].type === "work") mark(st[i]);
    if(i + d < 0) return;
    i += d;
    /* назад: сразу к предыдущему упражнению, минуя отдых */
    if(d < 0) while(i > 0 && st[i].type !== "work") i--;
    if(i >= st.length) finish(); else enter();
  }
  function main(){
    const s = st[i]; audio();
    if(s.type === "rest"){ go(1); return; }
    if(s.sec){
      if(paused){ endAt = now() + left; paused = false; seg = now(); $("#pmain").textContent = "Пауза"; }
      else { left = Math.max(0, endAt - now()); paused = true; ms = total(); seg = 0; $("#pmain").textContent = "Продолжить"; }
      return;
    }
    const t = testOf(s);
    if(t && t.u === "с"){
      if(!watch){ watch = now(); $("#pmain").textContent = "Стоп"; beep(990, .3); return; }
      const v = Math.round((now() - watch) / 1000); watch = 0; if(v >= t.min && v <= t.max) addTest(t, v); else toast(`Не записано: считается от ${t.min} до ${t.max} с`); go(1); return;
    }
    if(t){ const val = $("#pin").value; if(val.trim()){ const r = parseVal(t, val); if(r.err){ $(".cue", player).textContent = r.err; $("#pin").focus(); return; } addTest(t, r.v); } }
    go(1);
  }
  function finish(){
    const min = Math.max(1, Math.round(total() / 60000)), time = clock(total() / 1000); seg = 0; mode = "end"; stop(); stop = () => {};
    beep(990, .2); setTimeout(() => beep(1320, .5), 240); buzz([200, 100, 300]); player.dataset.p = "end";
    let ext = "";
    if(day){
      setDone(day, true, min); say("Финиш. Тренировка закончена.");
      ext = `<p>Как прошло?</p><div class="rate" role="group" aria-label="Как прошло">${["Легко", "В самый раз", "Тяжело"].map((n, k) => `<button data-rate="${k}" aria-pressed="false">${n}</button>`).join("")}</div>`;
    }
    player.innerHTML = `<div class="pl"><div class="fin"><h2>${day ? "Финиш!" : "Готово!"}</h2><p class="big num">${time}</p>${day ? `<p class="cue">${day.title}</p>` : ""}${ext}<div class="pb" style="grid-template-columns:1fr"><button class="main" data-pl="close">Закрыть</button></div></div></div>`;
    $("[data-pl=close]", player).focus({preventScroll:true});
  }
  player.addEventListener("click", ev => {
    const b = ev.target.closest("[data-pl]"), r = ev.target.closest("[data-rate]");
    if(r && day){ const e = S.log.filter(x => x.k === keyOf(day)).pop(); if(e){ e.r = +r.dataset.rate; save(); } $$("[data-rate]", player).forEach(x => x.setAttribute("aria-pressed", x === r)); return; }
    if(!b) return;
    ({close:back, main, next:() => go(1, true), prev:() => go(-1), more:() => { endAt += 15000; loop(); }})[b.dataset.pl]();
  });
  player.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.id === "pin"){ e.preventDefault(); main(); } });
  document.addEventListener("visibilitychange", () => { if(player.open && document.visibilityState === "visible"){ wake(); if(ac && ac.state !== "running") ac.resume(); loop(); } });
  /* Подсказка поверх тренировки: время на паузе, пока читаешь */
  function hold(){
    const s = st[i]; if(!player.open || !s || !s.sec || paused || mode === "end") return;
    if(s.type === "rest"){ left = Math.max(0, endAt - now()); paused = held = true; } else main();
  }
  /* Отдых сам идёт дальше, когда подсказку закрыли */
  function release(){ if(!held) return; held = paused = false; endAt = now() + left; loop(); }
  return {open, leave, audio, hold, release};
})();

/* ================= Разделы ================= */
const TABS = {plan:renderPlan, ex:renderEx, vid:renderVid, progress:renderProgress, food:renderFood, rules:renderRules};
const tab = () => { const h = location.hash.slice(1); return TABS[h] ? h : "plan"; };
let shown = "";
function route(){
  const t = tab(); if(t === shown) return; shown = t;
  Object.keys(TABS).forEach(k => { $("#v-" + k).hidden = k !== t; });
  $$(".tabs a").forEach(a => a.dataset.tab === t ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  TABS[t](); scrollTo(0, 0);
}
function renderAll(){ TABS[tab()](); }
addEventListener("hashchange", route);

/* ================= События ================= */
function setWeek(n){
  /* сдвигаем начало цикла так, чтобы сейчас шла неделя n */
  const c = pos().cycle; S.cycle = Plan.addDays(Plan.monday(today), -7 * ((c - 1) * 4 + n - 1)); S.cyclePrev = null; view.week = n; save();
}
const ACT = {
  close:back,
  start(){ const d = dayBy(view.sel), run = () => R.open(Plan.steps(blocksOf(d)), d); R.audio();
    const dt = dateOf(d); if(!d.daily && dt && dt > today && (!isCamp(d) || campOn())) confirmSheet("Это тренировка на другой день", `${d.name ? "На " + d.name.replace(/а$/, "у") : "День " + (CAMP.indexOf(d) + 1)}, ${dateText(dt)}. Начать её сейчас?`, "Начать сейчас", run); else run(); },
  done(){ const d = dayBy(view.sel); setDone(d, true); renderPlan(); toast("Тренировка отмечена", "Отменить", () => { setDone(d, false); renderPlan(); }); },
  undone(){ const d = dayBy(view.sel), copy = JSON.stringify(S); setDone(d, false); renderPlan(); toast("Отметка снята", "Вернуть", () => { S = clean(JSON.parse(copy)); save(); renderPlan(); }); },
  "set-week"(){ const n = view.week; setWeek(n); renderPlan(); toast(`Теперь идёт неделя ${n}`); },
  "camp-start"(){
    /* Неделю цикла, которую заняли каникулы, проходим после них */
    const next = pos().before ? Plan.cycleStart(Plan.addDays(today, 8)) : Plan.addDays(S.cycle, 7);
    if(next > S.cycle){ S.cyclePrev = S.cycle; S.cycle = next; }
    S.camp = today; save(); resetView(); renderPlan(); toast("Первый день — сегодня"); },
  "camp-stop"(){ confirmSheet("Закончить неделю без бассейна?", "План вернётся к обычной неделе. Выполненные тренировки останутся в журнале.", "Закончить", () => { if(S.cyclePrev && campDay() < 3) S.cycle = S.cyclePrev; S.camp = S.cyclePrev = null; save(); resetView(); renderPlan(); }); },
  food(){ openFood(dayBy(view.sel)); },
  "gear-ok"(){ S.gear.asked = true; save(); renderPlan(); },
  "find-reset"(){ lib.q = ""; lib.cat = "all"; renderEx(); },
  share, export:exportData, import:importData,
  wipe(){ confirmSheet("Удалить все записи?", "Пропадут отметки, журнал и рекорды на этом устройстве. Вернуть их можно будет только из сохранённой копии.", "Удалить", () => { const keep = {gear:S.gear, set:S.set}; S = clean(keep); save(); resetView(); renderAll(); toast("Записи удалены"); }); }
};
document.addEventListener("click", ev => {
  const t = ev.target.closest("button,a"); if(!t) return; const d = t.dataset;
  if(d.tab){ if(d.tab === tab()){ ev.preventDefault(); scrollTo({top:0, behavior:"smooth"}); } return; }
  if(d.act){ if(ACT[d.act]) ACT[d.act](); return; }
  if(d.ex){ R.hold(); openEx(d.ex); return; }
  if(d.food){ foodSeg = d.food; renderFood(); $(`[data-food="${d.food}"]`).focus(); return; }
  if(d.jump){ const g = $("#f-" + d.jump); g.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); $("h2", g).focus({preventScroll:true}); return; }
  if(d.day){ view.sel = d.day; renderPlan(); return; }
  if(d.mode){ view.mode = d.mode; if(d.mode === "camp"){ view.sel = campOn() ? CAMP[campDay()].id : "c1"; } else { view.sel = WEEK[dowIndex()].id; view.week = pos().week; } renderPlan(); return; }
  if(d.week){ view.week = +d.week; renderPlan(); return; }
  if(d.adj){ S.adj = +d.adj; S.adjAt = S.log.length; save(); renderPlan(); return; }
  if(d.cat){ lib.cat = d.cat; $$(".chip[data-cat]").forEach(c => c.setAttribute("aria-pressed", c === t)); $("#liblist").innerHTML = libList(); return; }
  if(d.test){ openTest(d.test); return; }
  if(d.del){ const [id, i] = d.del.split(":"); S.tests[id].splice(+i, 1); save(); renderProgress(); openTest(id); return; }
  if(d.pre){ const p = PRESET[d.pre]; $("#tw").value = p[1]; $("#tr").value = p[2]; $("#tn").value = p[3]; $("#tme").textContent = ""; return; }
  const press = () => $$("button", t.parentElement).forEach(b => b.setAttribute("aria-pressed", b === t));
  if(d.load){ S.adj = +d.load; S.adjAt = S.log.length; save(); press(); renderAll(); return; }
  if(d.setweek){ setWeek(+d.setweek); press(); renderAll(); return; }
  if(d.pal){ S.set.pal = d.pal; save(); theme(); press(); return; }
  if(d.theme){ S.set.theme = d.theme; save(); theme(); press(); }
});
$("#bTimer").addEventListener("click", openTimer);
$("#bSet").addEventListener("click", openSettings);
document.addEventListener("input", ev => { if(ev.target.id === "find"){ lib.q = ev.target.value; $("#liblist").innerHTML = libList(); } });
document.addEventListener("change", ev => {
  const c = ev.target, d = c.dataset;
  if(d.chk){
    const day = dayBy(view.sel), k = keyOf(day);
    if(c.checked) S.chk[d.chk] = 1; else delete S.chk[d.chk];
    c.closest(".row").classList.toggle("on", c.checked); save();
    const all = $$("[data-chk]").every(x => x.checked);
    if(all && !S.done[k]){ setDone(day, true); renderPlan(); toast("Всё сделано, тренировка выполнена"); }
    else if(!c.checked && S.done[k]){ delete S.done[k]; S.log = S.log.filter(e => e.k !== k); save(); renderPlan(); }
    else paintLane(day);
  } else if(d.gear){ S.gear[d.gear] = c.checked; if(sheet.open) S.gear.asked = true; save(); if(sheet.open) renderAll(); }
  else if(d.set){ S.set[d.set] = c.checked; save(); }
});
/* Другая вкладка с этим же сайтом поменяла данные */
addEventListener("storage", e => { if(e.key === KEY && !player.open){ load(); theme(); renderAll(); } });
/* Страница могла пролежать открытой до следующего дня */
function newDay(){ const n = Plan.iso(new Date()); if(n === today || player.open) return; today = n; prune(); resetView(); renderAll(); }
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") newDay(); });
setInterval(newDay, 30000);

$("#nostore").hidden = store;
resetView(); save(); route();
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if("serviceWorker" in navigator && isSecureContext && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
