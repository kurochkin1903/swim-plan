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
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  dn:'<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M6 10.500L1 3h10z"/></svg>',
  up:'<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M6 1.500L11 9H1z"/></svg>',
  play2:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15l12-7.500z"/></svg>',
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/></svg>',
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
  TESTS.forEach(t => { const l = o(r.tests)[t.id]; if(Array.isArray(l)) tests[t.id] = l.filter(e => e && isDate(e.d) && num(e.v, t.min, t.max)).map(e => ({d:e.d, v:e.v})).sort((a, b) => a.d < b.d ? -1 : 1); });
  const swims = (Array.isArray(r.swims) ? r.swims : []).filter(x => x && Swim.ev(x.e) && isDate(x.d) && num(x.v, Swim.ev(x.e).min, Swim.ev(x.e).max)).slice(-3000)
    .map(x => ({e:x.e, d:x.d, v:x.v, c:x.c === 50 ? 50 : 25, n:String(x.n || "").slice(0, 60)})).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const wk = Object.fromEntries(Object.entries(o(r.wk)).filter(([k, v]) => isDate(k) && [-1, 0, 1, 2, 3, 4].includes(v)));
  const flags = v => Object.fromEntries(Object.entries(o(v)).filter(([k, x]) => x && /^[\w:.-]+$/.test(k)).map(([k]) => [k, 1]));
  return {
    gear:{band:gear.band !== false, bar:gear.bar === true, asked:gear.asked === true},
    set:{theme:["auto","light","dark"].includes(set.theme) ? set.theme : "auto", pal:PALS.some(p => p[0] === set.pal) ? set.pal : "pool", sound:set.sound !== false, voice:set.voice === true, home:set.home === true, vib:set.vib !== false},
    adj:[-1, 0, 1].includes(r.adj) ? r.adj : 0, adjAt:num(r.adjAt, 0, 1e6) ? r.adjAt : 0,
    cycle:isDate(r.cycle) ? Plan.monday(r.cycle) : Plan.cycleStart(today),
    camp:isDate(r.camp) ? r.camp : null, cyclePrev:isDate(r.cyclePrev) ? r.cyclePrev : null,
    chk:flags(r.chk), done:flags(r.done), tests, swims, wk, bak:isDate(r.bak) ? r.bak : null,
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
/* Где пловец был при прошлой отрисовке: оттуда он и доплывает */
const lastP = {};
function lanes(){
  const list = view.mode === "camp" ? CAMP : WEEK;
  return list.map((d, i) => {
    const p = preview() ? 0 : progress(d), dt = dateOf(d), now = dt === today && !d.daily && (!isCamp(d) || campOn());
    const min = Plan.minutes(blocksOf(d)), done = p === 1;
    const name = isCamp(d) ? "День " + (i + 1) : d.name;
    const label = `${name}${now ? ", сегодня" : ""}: ${d.title}, ${minText(min)}, ${done ? "выполнено" : "готово " + Math.round(p * 100) + "%"}`;
    return `<button class="lane${now ? " tod" : ""}" data-day="${d.id}" aria-pressed="${view.sel === d.id}" aria-label="${esc(label)}" style="--p:${preview() ? 0 : lastP[d.id] || 0}" data-p="${p}"><span class="block">${isCamp(d) ? i + 1 : d.dow}</span><span class="wtr"><span class="ln">${d.lane}</span><span class="lt${now ? " now" : ""}">${done ? "готово" : now ? "сегодня" : min + " мин"}</span><span class="fl"></span><span class="wk"></span>${swimmer}</span></button>`;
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
/* Safari стирает данные сайтов, которые не открывали неделю. У иконки на экране «Домой» такого ограничения нет */
const iosTab = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) && !navigator.standalone && !matchMedia("(display-mode: standalone)").matches;
function advice(){
  if(S.gear.asked && !S.set.home && iosTab()) return `<div class="note"><h2>Сначала вынеси сайт на экран</h2><p>Открой его в Safari, нажми «Поделиться», потом «На экран „Домой“». Дальше заходи с иконки: в обычной вкладке записи могут стереться, если не открывать сайт неделю. Сделай это сразу, потому что из вкладки в иконку они сами не перейдут.</p><div class="cta"><button class="btn" data-act="home-ok">Понятно</button></div></div>`;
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
  return `<p class="when">${when}${d.when && !d.daily ? ". " + d.when : ""}</p><h1>${d.title}</h1><p class="meta"><b>${minText(Plan.minutes(blocks))}</b>, нагрузка ${d.lvl === "старты" ? "соревновательная" : d.lvl === "отдых" ? "минимальная" : d.lvl}${d.pool ? ". Потом бассейн в 19:30" : ""}</p>${d.daily ? "" : `<button class="foodb" data-act="food">${I.food}<span>Что съесть ${dt === today ? "сегодня" : "в этот день"}</span></button>`}${d.lvl === "старты" ? `<button class="btn addsw" data-act="swim-add">${I.plus}Записать время со стартов</button>` : ""}<div class="cta">${cta}</div>${gearNote()}${rows}`;
}
function gearNote(){
  if(S.gear.asked) return "";
  return `<div class="note"><h2>Что есть дома?</h2><p>План подставит подходящие упражнения.</p><label class="opt"><span>Резинка-эспандер<small>нет — будут бутылки с водой</small></span><input type="checkbox" class="tgl" data-gear="band"${S.gear.band ? " checked" : ""}></label><label class="opt"><span>Турник<small>нет — будет тяга полотенца лёжа</small></span><input type="checkbox" class="tgl" data-gear="bar"${S.gear.bar ? " checked" : ""}></label><p style="margin-top:14px"><button class="btn go" data-act="gear-ok">Сохранить</button></p></div>`;
}
function renderPlan(){
  const el = $("#v-plan"), a = document.activeElement, sel = a && el.contains(a) ? ["day", "mode", "week", "act"].map(n => a.dataset[n] ? `[data-${n}="${a.dataset[n]}"]` : "").join("") : "";
  el.innerHTML = `<div class="left"><div class="deck">${deck()}</div><div class="pool" role="group" aria-label="Дорожки: дни плана">${lanes()}</div></div><div class="work" id="work">${advice()}${work()}</div>`;
  if(sel){ const f = $(sel, el) || $("#work h1"); if(f.tagName === "H1") f.tabIndex = -1; f.focus({preventScroll:true}); }
  if(!preview()) requestAnimationFrame(() => requestAnimationFrame(() => $$("#v-plan .lane").forEach(swimTo)));
}
function swimTo(l){
  const id = l.dataset.day, p = +l.dataset.p;
  if(p === 1 && lastP[id] !== undefined && lastP[id] < 1 && !calm()){ l.classList.add("hit"); setTimeout(() => l.classList.remove("hit"), 1900); }
  lastP[id] = p; l.style.setProperty("--p", p);
}
function paintLane(d){
  const l = $(`.lane[data-day="${d.id}"]`); if(!l) return;
  const t = document.createElement("div"); t.innerHTML = lanes();
  const n = $(`.lane[data-day="${d.id}"]`, t);
  l.dataset.p = n.dataset.p; swimTo(l); l.setAttribute("aria-label", n.getAttribute("aria-label"));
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

/* ================= Прогресс: сезон, заплывы, суша ================= */
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const valText = (t, v) => t.u === "time" ? Swim.text(v) : `${v} ${t.u}`;
function parseVal(t, str){
  const s = str.trim();
  if(!s) return {err:"Впиши результат."};
  if(!/^\d+$/.test(s)) return {err:"Нужно целое число."};
  if(+s < t.min || +s > t.max) return {err:`Проверь число: ожидается от ${valText(t, t.min)} до ${valText(t, t.max)}.`};
  return {v:+s};
}
const bestOf = t => (S.tests[t.id] || []).reduce((b, e) => !b || e.v > b.v ? e : b, null);
function addTest(t, v){
  const b = bestOf(t), old = b ? b.v : null, l = S.tests[t.id] = S.tests[t.id] || [], same = l.find(e => e.d === today);
  if(same && v < same.v){ toast(`Сегодня уже есть результат лучше: ${valText(t, same.v)}`); return; }
  if(same) same.v = v; else l.push({d:today, v});
  save();
  toast(old !== null && v > old ? `Новый рекорд: ${valText(t, v)}` : `Записано: ${valText(t, v)}`);
}
const real = () => S.log.filter(e => e.id !== "eve");
const MSH = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const span = (a, b) => { const x = Plan.parse(a), y = Plan.parse(b); return x.getMonth() === y.getMonth() ? `${x.getDate()}–${y.getDate()} ${MSH[y.getMonth()]}` : `${x.getDate()} ${MSH[x.getMonth()]} – ${y.getDate()} ${MSH[y.getMonth()]}`; };

const secs = v => v < 60 ? Swim.text(v) + " с" : Swim.text(v);

/* ---------- недели сезона ---------- */
/* Прошедшие недели помнят, какими они были: цикл потом мог сдвинуться */
function snap(){ S.wk[Plan.monday(today)] = campOn() ? 0 : pos().before ? -1 : pos().week; }
const seasonEnd = () => { const x = Plan.parse(today); return x.getFullYear() + (x.getMonth() > 5 ? 1 : 0) + "-06-30"; };
function seasonStart(){
  const jul = Plan.monday(+seasonEnd().slice(0, 4) - 1 + "-07-01");
  const first = [today, S.cycle, S.camp, ...S.log.map(e => e.d)].filter(Boolean).map(Plan.monday).sort()[0];
  return first > jul ? first : jul;
}
function phase(m){
  if(m < Plan.monday(today) && S.wk[m] !== undefined) return S.wk[m];
  if(S.camp && (m === Plan.monday(S.camp) || m === Plan.monday(today) && campOn())) return 0;
  const p = Plan.position(S.cycle, m); return p.before ? -1 : p.week;
}
const phaseName = n => n === 0 ? "Без бассейна" : n < 0 ? "Подготовка" : CYCLE[n - 1].n;
const planCache = new Map();
function planOf(n, cycle){
  const k = [n, cycle > 1, S.adj, S.gear.band, S.gear.bar].join(); let v = planCache.get(k);
  if(!v){ v = (n === 0 ? CAMP.slice(0, 7) : WEEK.filter(d => !d.daily)).map(d => ({d, min:Plan.minutes(Plan.resolve(d, {week:Math.max(1, n), cycle:n === 0 ? 1 : cycle, adj:S.adj, gear:S.gear}))})); planCache.set(k, v); }
  return v;
}
function season(){
  const out = [], end = seasonEnd(), log = real(), cur = Plan.monday(today);
  /* Номер цикла считаем по порядку и сверяем с текущим: сдвиг плана не меняет подписи прошлых недель */
  let no = 0, col = 9;
  for(let m = seasonStart(); m <= end; m = Plan.addDays(m, 7)){
    const n = phase(m); if(n > 0){ if(n <= col) no++; col = n; }
    out.push({m, n, no, to:Plan.addDays(m, 6), now:m === cur});
  }
  const live = out.find(w => w.m >= cur && w.n > 0), shift = live ? Plan.position(S.cycle, live.m).cycle - live.no : 0;
  out.forEach(w => {
    w.cycle = Math.max(1, w.no + shift); w.days = planOf(w.n, w.cycle); w.plan = w.days.reduce((a, x) => a + x.min, 0);
    w.log = log.filter(e => e.d >= w.m && e.d <= w.to); w.min = w.log.reduce((a, e) => a + e.min, 0);
    w.dates = new Set(w.log.map(e => e.d)); w.swims = S.swims.filter(x => x.d >= w.m && x.d <= w.to);
  });
  return out;
}
function weeksInRow(){
  const n = {}; real().forEach(e => { const m = Plan.monday(e.d); (n[m] = n[m] || new Set()).add(e.d); });
  let m = Plan.monday(today), c = 0;
  if((n[m] || new Set()).size < 4) m = Plan.addDays(m, -7);
  while(n[m] && n[m].size >= 4){ c++; m = Plan.addDays(m, -7); }
  return c;
}
function metrics(){
  const log = real(), min = log.reduce((a, e) => a + e.min, 0), first = log.map(e => e.d).sort()[0];
  const days = first ? Plan.diffDays(first, today) + 1 : 0, pct = days ? Math.min(100, Math.round(new Set(log.map(e => e.k)).size / days * 100)) : 0;
  const h = Math.round(min / 6) / 10, row = weeksInRow(), meets = Swim.meets(S.swims), rec = Swim.records(S.swims) + TESTS.reduce((a, t) => { let b = null; return a + (S.tests[t.id] || []).filter(e => { const up = b !== null && e.v > b; if(b === null || e.v > b) b = e.v; return up; }).length; }, 0);
  return [
    [log.length, plural(log.length, "тренировка", "тренировки", "тренировок")],
    [min < 60 ? min : String(h).replace(".", ","), min < 60 ? "минут на суше" : "часов на суше"],
    [pct + "%", "плана сделано"],
    [row, plural(row, "неделя", "недели", "недель") + " подряд"],
    [meets, plural(meets, "соревнование", "соревнования", "соревнований")],
    [rec, plural(rec, "рекорд побит", "рекорда побито", "рекордов побито")]
  ];
}
function wave(el, weeks){
  const W = Math.max(280, el.clientWidth || 340), H = 196, T = 46, B = 24, n = weeks.length, st = W / n, bw = Math.max(3, Math.min(26, st - 2)), top = Math.max(...weeks.map(w => Math.max(w.plan, w.min)), 1);
  const x = i => i * st + (st - bw) / 2, h = v => v / top * (H - T - B), y0 = H - B, bar = (i, v, cls) => { const hh = Math.max(v ? 3 : 0, h(v)), r = Math.min(4, bw / 2, hh); return hh ? `<path class="${cls}" style="--i:${i}" d="M${x(i).toFixed(1)} ${y0}V${(y0 - hh + r).toFixed(1)}q0-${r} ${r}-${r}h${(bw - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${y0}z"/>` : ""; };
  let last = -1, lx = -99;
  const mon = weeks.map((w, i) => { const q = Plan.parse(w.m).getMonth(); if(q === last) return ""; last = q; const px = i * st; if(px - lx < 26 || px > W - 20) return ""; lx = px; return `<text class="ch-t" x="${px.toFixed(1)}" y="${H - 6}">${MSH[q] === "мая" ? "май" : MSH[q]}</text>`; }).join("");
  const c = weeks.findIndex(w => w.now), cx = Math.min(W - 18, Math.max(18, c * st + st / 2)), cy = y0 - h(Math.max(weeks[c].plan, weeks[c].min)) - 12;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Нагрузка по неделям до конца июня. Сейчас неделя ${span(weeks[c].m, weeks[c].to)}: ${weeks[c].min} из ${weeks[c].plan} минут. Подробно в расписании выше.">${weeks.map((w, i) => bar(i, w.plan, "wv-p") + bar(i, w.min, "wv-d") + (w.swims.length ? `<path class="wv-f" d="M${(i * st + st / 2 - 5).toFixed(1)} 6h10l-5 9z"/>` : "")).join("")}<path class="ch-g" d="M0 ${y0}H${W}"/>${mon}<g class="wv-s" transform="translate(${(cx - 16).toFixed(1)} ${(cy - 9).toFixed(1)})"><path class="bd" d="M3 9.500H18M17 9.500L22 3.500 29 5"/><circle class="hd" cx="20.500" cy="10" r="5"/></g></svg><div class="tipbox" hidden></div>`;
  tips($("svg", el), el, W, px => { const i = Math.min(n - 1, Math.max(0, Math.floor(px / st))), w = weeks[i]; return [i * st + st / 2, `${span(w.m, w.to)}: ${w.m > today ? "план " + w.plan : w.min + " из " + w.plan} мин`]; });
}
function tips(svg, el, W, f){
  const tip = $(".tipbox", el);
  const move = ev => { const r = svg.getBoundingClientRect(), [x, t] = f((ev.clientX - r.left) / r.width * W); tip.textContent = t; tip.hidden = false; const h = tip.offsetWidth / 2; tip.style.left = Math.min(r.width - h, Math.max(h, x / W * r.width)) + "px"; };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move); el.addEventListener("pointerleave", ev => { if(ev.pointerType === "mouse") tip.hidden = true; });
}
/* Бассейн сезона: строка — цикл, столбец — неделя цикла. Недели без бассейна занимают всю дорожку */
function seasonRows(weeks){
  const rows = []; let r = null, col = 0, last = 0;
  weeks.forEach(w => {
    if(w.n < 1){ rows.push({solo:w}); r = null; return; }
    if(!r || w.n <= col){ r = {c:w.cycle === last ? 0 : w.cycle, w:[]}; last = w.cycle; rows.push(r); }
    r.w[w.n - 1] = w; col = w.n;
  });
  return rows;
}
function seasonPool(weeks){
  const cell = w => {
    const st = w.now ? "сейчас" : w.m > today ? `по плану ${minText(w.plan)}` : `тренировок ${w.dates.size} из 7`;
    return `<button class="cl${w.now ? " now" : ""}${w.to < today ? " past" : ""}" data-wk="${w.m}" aria-label="${span(w.m, w.to)}, ${phaseName(w.n).toLowerCase()}: ${st}${w.swims.length ? ", есть заплывы" : ""}"><span class="cd">${w.n < 1 ? phaseName(w.n) + ", " + span(w.m, w.to) : Plan.parse(w.m).getDate() + " " + MSH[Plan.parse(w.m).getMonth()]}${w.swims.length ? '<svg class="wf" viewBox="0 0 10 9" aria-hidden="true"><path class="wv-f" d="M0 0h10L5 9z"/></svg>' : ""}</span><span class="dots" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${w.dates.has(Plan.addDays(w.m, i)) ? "y" : ""}"></i>`).join("")}</span>${w.now ? swimmer : ""}</button>`;
  };
  return `<div class="ph" aria-hidden="true"><span></span>${CYCLE.map((c, i) => `<span>${i === 3 ? "Разгрузка" : c.n}</span>`).join("")}</div><div class="pool sp">${seasonRows(weeks).map(x => `<div class="lane"><span class="block">${x.solo || !x.c ? "" : x.c}</span>${x.solo ? `<span class="cs solo">${cell(x.solo)}</span>` : `<span class="cs">${[0, 1, 2, 3].map(i => x.w[i] ? cell(x.w[i]) : "<span></span>").join("")}</span>`}</div>`).join("")}</div>`;
}
function openWeek(m){
  const w = season().find(x => x.m === m); if(!w) return;
  const rows = w.days.map(({d, min}, i) => { const dt = Plan.addDays(m, i), e = w.log.filter(x => x.d === dt), ok = e.length; return `<li><span><b>${ok ? esc(e.map(x => x.t).join(", ")) : d.title}</b><small>${DOW[Plan.parse(dt).getDay()]}, ${dateText(dt)}</small></span><span class="num${ok ? " okk" : ""}">${ok ? I.tick + e.reduce((a, x) => a + x.min, 0) + " мин" : dt < today ? '<small>не отмечено</small>' : min + " мин"}</span></li>`; }).join("");
  openSheet(span(w.m, w.to), `<p class="dim">${w.n === 0 ? "Неделя без бассейна." : w.n < 0 ? "Подготовка: разучивай новые упражнения до начала цикла." : `Цикл ${w.cycle}, неделя ${w.n}. ${CYCLE[w.n - 1].d}`} ${w.m > today ? `По плану ${w.plan} минут.` : `Сделано ${w.min} из ${w.plan} минут.`}</p><ul class="log wkl">${rows}</ul>${w.swims.length ? `<h3>Заплывы</h3><ul class="log">${w.swims.map(x => `<li><span>${Swim.ev(x.e).n}<small>${dateText(x.d)}${x.n ? ", " + esc(x.n) : ""}, бассейн ${x.c} м</small></span><b class="num">${Swim.text(x.v)}</b></li>`).join("")}</ul>` : ""}`);
}

/* ---------- карта тела ---------- */
const ZONE = {arms:"arms", core:"core", legs:"legs", breast:"legs", stretch:"flex", warm:"flex", rest:"flex"};
function zones(){
  const from = Plan.addDays(today, -27), z = {arms:0, core:0, legs:0, flex:0}, log = real().filter(e => e.d >= from && e.d <= today);
  const add = (d, n) => Plan.steps(Plan.resolve(d, {week:Math.max(1, n), cycle:1, adj:S.adj, gear:S.gear})).forEach(s => { if(s.type === "work") z[ZONE[cats(s.id)[0]]] += Plan.stepSeconds(s); });
  if(log.length) log.forEach(e => { const n = S.wk[Plan.monday(e.d)]; add(dayBy(e.id), n === undefined ? 1 : n); });
  else planOf(1, 1).forEach(x => add(x.d, 1));
  return {z, own:log.length > 0};
}
function body(){
  const {z, own} = zones(), max = Math.max(...Object.values(z), 1), k = n => Math.round(18 + z[n] / max * 82), m = n => Math.round(z[n] / 60), T = [["arms", "Руки и плечи"], ["core", "Корпус"], ["legs", "Ноги"], ["flex", "Гибкость и разминка"]];
  return `<section class="sec"><h2>Куда ушла работа</h2><p class="dim">${own ? "Чистая работа за последние 4 недели, без отдыха." : "Пока показан план первой недели. После первой тренировки здесь будет твоя работа."}</p>
    <svg class="bodymap" viewBox="0 0 340 92" aria-hidden="true"><path class="bw" d="M4 14q28-9 56 0t56 0 56 0 56 0 56 0 56 0M4 80q28-9 56 0t56 0 56 0 56 0 56 0 56 0"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="z" style="--k:${k("legs")}%" stroke-width="16" d="M214 40L296 36M214 54L296 58"/><path class="z" style="--k:${k("legs")}%" stroke-width="9" d="M300 36L326 33M300 58L326 61"/><path class="z" style="--k:${k("arms")}%" stroke-width="11" d="M118 36L78 40 24 44M118 58L78 54 24 50"/></g>
      <path class="z f" style="--k:${k("core")}%" d="M112 27q46 2 98 6v28q-52 4-98 6-9-20 0-40z"/><path class="z f" style="--k:${k("arms")}%" d="M106 26q18-3 24 2v38q-6 5-24 2-8-21 0-42z"/><path fill="var(--trunk)" d="M196 31q14 0 24 3v26q-10 3-24 3z"/><circle cx="92" cy="47" r="14" fill="var(--cap)"/><path d="M92 33v28" stroke="var(--panel)" stroke-width="2" opacity=".55"/></svg>
    <ul class="zn">${T.map(([n, t]) => `<li><span>${t}</span><b>${m(n)}<small> мин</small></b><i style="--w:${z[n] / max}"></i></li>`).join("")}</ul></section>`;
}

/* ---------- заплывы ---------- */
const sel = {st:"", m:50, c:0};
function pickSel(){
  if(!sel.c){ const l = S.swims[S.swims.length - 1]; sel.c = l ? l.c : 25; }
  if(sel.st && Swim.best(S.swims, sel.st + sel.m, sel.c)) return;
  const l = S.swims.filter(x => x.c === sel.c).pop(), e = l && Swim.ev(l.e); sel.st = e ? e.st : ""; if(e) sel.m = e.m;
}
const A = {
  fr:'<path class="sk" d="M31 25l5-9-3-10M21 25l-4 9 2 9"/><path class="sk" d="M24 42l-1 14M28 42l2 13"/>',
  bk:'<path class="sk" d="M31 25l4-9 0-11M21 25l-5 8-1 9"/><path class="sk" d="M24 42l-2 13M28 42l1 14"/>',
  br:'<path class="sk" d="M31 26l10-5-4-9M21 26l-10-5 4-9"/><path class="sk" d="M24 42l-9 4 2 9M28 42l9 4-2 9"/>',
  fl:'<path class="sk" d="M31 25l9-6 9 6M21 25l-9-6-9 6"/><path class="sk" d="M25 42l0 15M27.500 42l0 15"/>'
};
const strokeIcon = st => st === "im"
  ? '<svg class="stk" viewBox="0 0 52 60" aria-hidden="true"><g fill="none" stroke-width="6.500" stroke-linecap="round"><path stroke="var(--cap)" d="M29 9a21 21 0 0 1 18 18"/><path stroke="var(--deep)" d="M47 34a21 21 0 0 1-18 17"/><path stroke="var(--wake)" d="M23 51a21 21 0 0 1-18-17"/><path stroke="var(--yellow)" d="M5 27a21 21 0 0 1 18-18"/></g><path d="M18 30h16M29 24.500l5.500 5.500-5.500 5.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  : `<svg class="stk" viewBox="0 0 52 60" aria-hidden="true"><path class="tr" d="M26 26v14"/>${A[st]}<path class="sh" d="M21.500 36h9l-.5 8h-8z"/><circle cx="26" cy="17" r="6.500" fill="var(--cap)"/>${st === "bk" ? '<path d="M20 18.500a6.500 6.500 0 0 0 12 0z" fill="var(--skin)"/>' : ""}</svg>`;
function racer(st){
  const two = st === "br" || st === "fl";
  return `<svg class="rcr${two ? " two" : ""}" viewBox="0 0 58 34" aria-hidden="true"><path class="ft" d="M16 14L4 12M16 20L4 22"/><path class="bd2" d="M16 17H34"/><path class="sh2" d="M13 12.500h9v9h-9z"/><path class="ar a1" d="M34 13L46 7"/><path class="ar a2" d="M34 21L46 27"/><circle cx="42" cy="17" r="5.500" fill="var(--cap)"/></svg>`;
}
function matrix(){
  const ds = [...new Set([50, 100, 200, ...S.swims.filter(x => x.c === sel.c).map(x => Swim.ev(x.e).m)])].sort((a, b) => a - b);
  return `<table class="mx"><caption class="sr">Личные рекорды, бассейн ${sel.c} м</caption><thead><tr><td></td>${STYLES.map(s => `<th scope="col">${strokeIcon(s.id)}<span>${s.s}</span></th>`).join("")}</tr></thead><tbody>${ds.map(m => `<tr><th scope="row">${m}</th>${STYLES.map(s => { if(!s.dist.includes(m)) return "<td></td>"; const b = Swim.best(S.swims, s.id + m, sel.c), on = sel.st === s.id && sel.m === m; return `<td><button data-cell="${s.id}:${m}"${b ? ` aria-pressed="${on}"` : ""} class="${!b || b.v < 60 ? "" : b.v < 600 ? "lng" : "xlg"}" aria-label="${Swim.ev(s.id + m).n}: ${b ? "рекорд " + Swim.text(b.v) : "добавить результат"}">${b ? Swim.text(b.v) : I.plus}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
}
function diffText(x){
  if(x.diff === null) return '<span class="dim">первый</span>';
  if(!x.diff) return '<span class="dim">так же</span>';
  return x.diff < 0 ? `<span class="up">${I.dn}быстрее<br>на ${Swim.text(-x.diff)}</span>` : `<span class="dw">${I.up}медленнее<br>на ${Swim.text(x.diff)}</span>`;
}
function race(e, h){
  const best = h.reduce((a, b) => b.v < a.v ? b : a), first = h[0], last = h[h.length - 1], L = [["Рекорд", best]];
  if(last !== best) L.push(["Последний", last]); if(first !== best && first !== last) L.push(["Первый", first]);
  if(L.length < 2 || L.every(x => x[1].v === best.v)) return "";
  const slow = L.reduce((a, b) => b[1].v > a[1].v ? b : a), g = Swim.gap(e.m, best.v, slow[1].v);
  return `<div class="race" data-st="${e.st}"><p class="rh"><b>Заплыв с самим собой</b><button class="btn" data-act="race">${I.play2}Старт</button></p><div class="rp">${L.map(([n, x]) => `<div class="rl" data-v="${x.v}"><span class="rn">${n}</span><span class="rt num">${Swim.text(x.v)}</span><span class="rk" style="--at:${(best.v / x.v).toFixed(4)}">${racer(e.st)}</span></div>`).join("")}</div>
    <p class="rf">${g >= .1 ? `Рекордный заплыв опередил бы ${slow[0] === "Первый" ? "первый" : "последний"} на <b>${String(g).replace(".", ",")}\u00a0м</b>.` : "Разница меньше длины ладони."}</p></div>`;
}
function runRace(){
  const box = $(".race"); if(!box || calm() || box.classList.contains("go")) return;
  const ls = $$(".rl", box), min = Math.min(...ls.map(l => +l.dataset.v)), D = 4200; box.classList.add("go");
  let left = ls.length; const t0 = performance.now();
  ls.forEach(l => { const k = $(".rk", l), r = $(".rcr", l), t = $(".rt", l), v = +l.dataset.v, dur = D * v / min; l.classList.remove("in");
    r.animate([{transform:"translateX(0)"}, {transform:`translateX(${k.clientWidth - r.clientWidth}px)`}], {duration:dur, easing:"linear", fill:"both"});
    const tick = now => { if(!box.isConnected) return; const q = Math.min(1, Math.max(0, now - t0) / dur); t.textContent = Swim.text(v * q); if(q < 1) requestAnimationFrame(tick); else { l.classList.add("in"); if(!--left){ box.classList.remove("go"); setTimeout(() => { ls.forEach(z => { const a = $(".rcr", z).getAnimations(); a.forEach(y => y.cancel()); }); }, 1600); } } };
    requestAnimationFrame(tick); });
}
function swimView(){
  const add = `<button class="btn go plus" data-act="swim-add">${I.plus}Добавить результат</button>`;
  if(!S.swims.length) return `<h1>Заплывы</h1><p>Записывай время после каждого старта. Сайт сам построит таблицу рекордов, график и покажет, где ты стал быстрее.</p>${add}<div class="emp">${STYLES.map(s => `<button data-new="${s.id}">${strokeIcon(s.id)}<span>${s.n}</span></button>`).join("")}</div>`;
  pickSel();
  const both = [25, 50].map(c => `<button data-course="${c}" aria-pressed="${c === sel.c}">Бассейн ${c} м</button>`).join("");
  const e = sel.st ? Swim.ev(sel.st + sel.m) : null, h = e ? Swim.history(S.swims, e.id, sel.c) : [], b = h.length ? h.reduce((x, y) => y.v < x.v ? y : x) : null, l = h[h.length - 1];
  const tot = h.length > 1 ? Math.round((h[0].v - b.v) * 100) / 100 : 0;
  return `<h1>Заплывы</h1>${add}<section class="sec"><h2>Таблица рекордов</h2><div class="seg" role="group" aria-label="Длина бассейна">${both}</div>${matrix()}<p class="dim small">Нажми на время, чтобы открыть график. Плюс — добавить дистанцию.</p></section>
    ${!e ? `<p style="margin-top:20px">В бассейне ${sel.c} м результатов пока нет.</p>` : `<section class="sec" id="evt"><h2>${e.n}</h2>
      <div class="board"><span class="bl">Личный рекорд</span><b class="num" style="--n:${Swim.text(b.v).length}">${Swim.text(b.v)}</b><span class="bs">${dateText(b.d)}${b.n ? ", " + esc(b.n) : ""}${tot > 0 ? `<br>На ${secs(tot)} быстрее первого результата` : ""}</span></div>
      ${race(e, h)}${Swim.daily(h).length > 1 ? `<h3 class="gh">Как менялось время</h3><p class="dim small">Линия идёт вниз — плывёшь быстрее.</p><div class="chart" id="swch"></div><p class="lg"><span class="a">стал быстрее</span><span class="b">стал медленнее</span></p>` : ""}
      <h3 class="gh">Все результаты</h3><table class="tb"><thead><tr><th scope="col">Дата</th><th scope="col">Время</th><th scope="col">К прошлому</th><td></td></tr></thead><tbody>${h.map(x => `<tr${x === b ? ' class="rec"' : ""}><td>${dateText(x.d)} ${x.d.slice(0, 4)}${x.n ? `<small>${esc(x.n)}</small>` : ""}</td><td class="num"><b>${Swim.text(x.v)}</b>${x === b ? "<small>рекорд</small>" : ""}</td><td>${diffText(x)}</td><td><button class="ico" data-swim="${S.swims.indexOf(x.src)}" aria-label="Исправить результат за ${dateText(x.d)}">${I.pen}</button></td></tr>`).reverse().join("")}</tbody></table></section>`}`;
}

/* Плюс → стиль → дистанция → время. Дату, бассейн и название помним для следующей дистанции */
const lastSat = () => Plan.addDays(today, -((Plan.parse(today).getDay() + 1) % 7));
const form = {st:"", m:0, c:25, d:"", n:"", edit:-1};
function openSwim(o = {}){
  const x = o.edit >= 0 ? S.swims[o.edit] : null, l = S.swims[S.swims.length - 1], e = x || o.e ? Swim.ev(x ? x.e : o.e) : null;
  Object.assign(form, {st:e ? e.st : o.st || "", m:e ? e.m : 0, edit:x ? o.edit : -1});
  if(x) Object.assign(form, {c:x.c, d:x.d, n:x.n}); else if(!o.more) Object.assign(form, {c:o.c || (l ? l.c : 25), d:lastSat(), n:""});
  openSheet(x ? "Исправить результат" : "Новый результат", `<form id="sf" novalidate>
    <h3>Стиль</h3><div class="sts" role="group" aria-label="Стиль">${STYLES.map(s => `<button type="button" data-fst="${s.id}" aria-pressed="${s.id === form.st}">${strokeIcon(s.id)}<span>${s.n}</span></button>`).join("")}</div>
    <div id="s2"></div>
    <div id="s3"${form.m ? "" : " hidden"}><h3>Время</h3><label class="board in"><span class="bl" id="bev"></span><input id="sv" inputmode="numeric" autocomplete="off" placeholder="0,00" aria-label="Время, только цифры" aria-describedby="sh se" value="${x ? Swim.text(x.v) : ""}"><span class="bs" id="sh">Пиши только цифры: 3210 — это 32,10</span></label><p class="err" id="se" role="alert"></p>
      <div class="two"><label class="fld">Дата<input type="date" id="sd" min="2015-01-01" max="${today}" value="${form.d}"></label><div class="fld">Бассейн<div class="seg" role="group" aria-label="Длина бассейна">${[25, 50].map(c => `<button type="button" data-fc="${c}" aria-pressed="${c === form.c}">${c} м</button>`).join("")}</div></div></div>
      <label class="fld nm">Соревнование, если хочешь подписать<input id="sn" maxlength="60" autocomplete="off" placeholder="Например, Кубок школы" value="${esc(form.n)}"></label>
      <button class="btn go" style="width:100%">${x ? "Сохранить" : "Записать"}</button>${x ? '<button type="button" class="btn warn" id="sdel" style="width:100%;margin-top:10px">Удалить результат</button>' : ""}</div></form>`);
  const f = $("#sf"), step = go => {
    const s = STYLES.find(q => q.id === form.st); $("#s2").innerHTML = s ? `<h3>Дистанция</h3><div class="dst" role="group" aria-label="Дистанция">${s.dist.map(m => `<button type="button" data-fm="${m}" aria-pressed="${m === form.m}">${m}<small> м</small></button>`).join("")}</div>` : "";
    if(s && !s.dist.includes(form.m)) form.m = 0;
    $("#s3").hidden = !form.m; if(form.m){ $("#bev").textContent = Swim.ev(form.st + form.m).n; if(go) $("#sv").focus(); }
    if(go) (form.m ? $("#s3") : $("#s2")).scrollIntoView({block:"nearest", behavior:calm() ? "auto" : "smooth"});
  };
  step(!!o.focus);
  f.addEventListener("click", ev => { const b = ev.target.closest("button"); if(!b) return; const q = b.dataset;
    if(q.fst){ form.st = q.fst; $$("[data-fst]", f).forEach(z => z.setAttribute("aria-pressed", z === b)); step(true); }
    if(q.fm){ form.m = +q.fm; step(true); }
    if(q.fc){ form.c = +q.fc; $$("[data-fc]", f).forEach(z => z.setAttribute("aria-pressed", z === b)); } });
  $("#sv").addEventListener("input", ev => { ev.target.value = Swim.mask(ev.target.value); $("#se").textContent = ""; });
  if(x) $("#sdel").addEventListener("click", () => { const old = S.swims.splice(form.edit, 1)[0]; save(); afterClose = () => { renderAll(); toast("Результат удалён", "Вернуть", () => { S.swims.push(old); sortSwims(); save(); renderAll(); }); }; back(); });
  f.addEventListener("submit", ev => { ev.preventDefault();
    const e2 = Swim.ev(form.st + form.m); if(!e2) return; const p = Swim.parse($("#sv").value, e2), d = $("#sd").value;
    if(p.err){ $("#se").textContent = p.err; $("#sv").focus(); return; }
    if(!isDate(d) || d > today || d < "2015-01-01"){ $("#se").textContent = "Проверь дату: будущие дни не подходят."; $("#sd").focus(); return; }
    form.d = d; form.n = $("#sn").value.trim();
    const was = Swim.best(S.swims, e2.id, form.c), row = {e:e2.id, d, v:p.v, c:form.c, n:form.n};
    if(form.edit >= 0) S.swims[form.edit] = row; else S.swims.push(row);
    sortSwims(); save();
    Object.assign(sel, {st:e2.st, m:e2.m, c:form.c}); prog = "swim"; const upd = form.edit >= 0;
    if(tab() === "progress") renderProgress();
    if(upd){ afterClose = () => toast("Исправлено"); back(); } else result(e2, row, was);
  });
}
const sortSwims = () => S.swims.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
function result(e, row, was){
  const pb = was && row.v < was.v, d = was ? Math.round(Math.abs(row.v - was.v) * 100) / 100 : 0;
  openSheet(pb ? "Личный рекорд!" : "Записано", `<div class="board big2${pb ? " win" : ""}"><span class="bl">${e.n}, бассейн ${row.c} м</span><b class="num" id="cnt" style="--n:${Swim.text(row.v).length}">${Swim.text(row.v)}</b><span class="bs">${!was ? "Первый результат на этой дистанции. Теперь есть с чем сравнивать." : pb ? `Быстрее прежнего рекорда на ${secs(d)}` : d ? `До рекорда ${Swim.text(was.v)} не хватило ${secs(d)}` : "Повторил свой рекорд"}</span></div><div class="cta one"><button class="btn go" data-act="swim-more">${I.plus}Ещё дистанция</button><button class="btn" data-act="swim-done">Готово</button></div>`);
  count($("#cnt"), row.v); if(pb) beads(sheet);
}
function count(el, v){
  if(calm() || !el) return; const t0 = performance.now(), D = 800;
  const f = () => { if(!el.isConnected) return; const q = Math.min(1, (performance.now() - t0) / D); el.textContent = Swim.text(v * (1 - Math.pow(1 - q, 3))); if(q < 1) requestAnimationFrame(f); else el.textContent = Swim.text(v); }; requestAnimationFrame(f);
}
/* Салют из поплавков дорожки */
function beads(box){
  if(calm() || !box || !box.animate) return; const w = document.createElement("div"); w.className = "beads"; w.setAttribute("aria-hidden", "true");
  w.innerHTML = Array.from({length:34}, (_, i) => `<i class="b${i % 4}" style="left:${(i * 37 % 100)}%"></i>`).join(""); box.append(w);
  [...w.children].forEach((b, i) => b.animate([{transform:"translateY(-30px) rotate(0)", opacity:1}, {transform:`translate(${(i * 53 % 80) - 40}px, ${box.clientHeight + 40}px) rotate(${(i * 97 % 720) - 360}deg)`, opacity:1}], {duration:1500 + i * 67 % 900, delay:i * 23 % 420, easing:"cubic-bezier(.3,.1,.7,1)", fill:"both"}));
  setTimeout(() => w.remove(), 3000);
}

/* ---------- разделы прогресса ---------- */
let prog = "season";
function landView(){
  const R = ["легко", "в самый раз", "тяжело"], cnt = [0, 1, 2].map(k => S.log.filter(e => e.r === k).length), rated = cnt.reduce((a, b) => a + b, 0);
  return `<h1>Суша</h1><section class="sec"><h2>Рекорды силы</h2><p class="dim">Проверяй на четвёртой неделе цикла, на свежие силы.</p><ul class="recs">${TESTS.filter(t => !t.need || S.gear[t.need] || (S.tests[t.id] || []).length).map(t => {
    const b = bestOf(t), l = S.tests[t.id] || [], d = b && l.length > 1 ? b.v - l[0].v : 0;
    return `<li><button data-test="${t.id}"><b>${t.n}<small>${d ? `+${d} ${t.u} к первому разу` : b ? dateText(b.d) : "пока нет результата"}</small></b>${spark(t)}<span class="v">${b ? valText(t, b.v) : '<small style="color:var(--deep);font-weight:600">Записать</small>'}</span></button></li>`; }).join("")}</ul></section>
    ${body()}
    ${rated ? `<section class="sec"><h2>Как давались тренировки</h2><div class="feel" role="img" aria-label="${R.map((n, k) => n + ": " + cnt[k]).join(", ")}">${cnt.map((n, k) => n ? `<i class="q${k}" style="flex:${n}"></i>` : "").join("")}</div><ul class="fl3">${R.map((n, k) => `<li><i class="q${k}"></i>${n} <b>${cnt[k]}</b></li>`).join("")}</ul></section>` : ""}
    <section class="sec"><h2>Последние тренировки</h2>${S.log.length ? `<ul class="log">${S.log.slice(-10).reverse().map(e => `<li><span>${esc(e.t)}<small>${dateText(e.d)}${e.r !== null ? ", " + R[e.r] : ""}</small></span><b class="num">${e.min} мин</b></li>`).join("")}</ul>` : '<p class="dim">Пока пусто. Заверши первую тренировку, и она появится здесь.</p>'}</section>`;
}
function spark(t){
  const l = (S.tests[t.id] || []).slice(-12); if(l.length < 2) return "<span></span>";
  const vs = l.map(e => e.v), lo = Math.min(...vs), hi = Math.max(...vs), y = v => hi === lo ? 17 : 29 - (v - lo) / (hi - lo) * 24, x = i => 4 + i * 82 / (l.length - 1);
  return `<svg class="spark" viewBox="0 0 92 34" aria-hidden="true"><path class="ch-l" d="M${l.map((e, i) => x(i).toFixed(1) + " " + y(e.v).toFixed(1)).join("L")}"/><circle class="ch-d" cx="${x(l.length - 1)}" cy="${y(vs[vs.length - 1])}" r="4.500"/></svg>`;
}
function seasonView(weeks){
  const left = weeks.filter(w => w.m > today).length, old = !S.bak || Plan.diffDays(S.bak, today) > 30, need = old && S.log.length + S.swims.length > 7;
  return `<h1>Сезон до июня</h1><p class="dim">${left ? `Впереди ещё ${left} ${plural(left, "неделя", "недели", "недель")}. ` : "Последняя неделя сезона. "}Каждая строка — цикл из четырёх недель, в конце разгрузка и тесты.</p>
    ${seasonPool(weeks)}<p class="lg sl"><span class="y">день с тренировкой</span><span class="f">соревнование</span></p><p class="dim small">Нажми на неделю, чтобы увидеть её дни.</p>
    <section class="sec"><h2>Что уже сделано</h2><dl class="mt">${metrics().map(([v, n]) => `<div><dd>${v}</dd><dt>${n}</dt></div>`).join("")}</dl></section>
    <section class="sec"><h2>Нагрузка по неделям</h2><p class="dim">Минуты на суше. Пловец показывает, где ты сейчас.</p><div class="chart wv" id="wave"></div><p class="lg"><span class="p">по плану</span><span class="d">сделано</span><span class="f">соревнование</span></p></section>
    <section class="sec"><h2>Не потеряй записи</h2><p class="dim">${need ? "Пора сохранить копию: записей уже много, а хранятся они только на этом устройстве." : "Всё хранится только на этом устройстве. Раз в месяц сохраняй копию: с ней записи переедут и на новый телефон."}</p><div class="btns"><button class="btn${need ? " go" : ""}" data-act="export">Сохранить копию</button><button class="btn" data-act="import">Загрузить копию</button><button class="btn" data-act="share">Поделиться прогрессом</button></div></section>`;
}
function renderProgress(){
  const seg = `<div class="seg" role="group" aria-label="Что показать">${[["season", "Сезон"], ["swim", "Заплывы"], ["land", "Суша"]].map(([k, n]) => `<button data-prog="${k}" aria-pressed="${k === prog}">${n}</button>`).join("")}</div>`, weeks = prog === "season" ? season() : null;
  $("#v-progress").innerHTML = seg + (prog === "season" ? seasonView(weeks) : prog === "swim" ? swimView() : landView());
  if(weeks) wave($("#wave"), weeks);
  const c = $("#swch"); if(c){ const e = Swim.ev(sel.st + sel.m); chart(c, e, Swim.daily(Swim.history(S.swims, e.id, sel.c))); }
}
function finStats(d){
  const n = real().length, m = Plan.monday(today), days = new Set(real().filter(e => e.d >= m).map(e => e.d)), ex = new Set(blocksOf(d).flatMap(b => b.items.map(i => i.id))).size;
  return `<div class="fs"><p><b>${ex}</b>${plural(ex, "упражнение", "упражнения", "упражнений")}</p><p><b>${n}</b>${plural(n, "тренировка", "тренировки", "тренировок")} всего</p></div><p class="fd" role="img" aria-label="Дней с тренировкой на этой неделе: ${days.size} из 7">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${days.has(Plan.addDays(m, i)) ? "y" : ""}">${WEEK[i].dow}</i>`).join("")}</p>`;
}
function shareText(){
  const p = pos(), n = new Set(real().filter(e => e.d >= Plan.monday(today)).map(e => e.k)).size, out = [`Сухое плавание. Цикл ${p.cycle}, неделя ${p.week}: ${CYCLE[p.week - 1].n.toLowerCase()}.`, `Тренировок на этой неделе: ${n}. Всего: ${real().length}.`];
  TESTS.forEach(t => { const b = bestOf(t); if(b) out.push(`${t.n}: ${valText(t, b.v)} (${dateText(b.d)})`); });
  Swim.EV.forEach(e => [25, 50].forEach(c => { const b = Swim.best(S.swims, e.id, c); if(b) out.push(`${e.n}, бассейн ${c} м: ${Swim.text(b.v)} (${dateText(b.d)})`); }));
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
  S.bak = today; save();
  a.download = `plavanie-${today}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importData(){
  const f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json";
  f.addEventListener("change", async () => {
    let raw; try{ raw = JSON.parse(await f.files[0].text()); }catch(e){}
    if(!raw || raw.app !== "dryswim"){ toast("Это не копия плана. Выбери файл plavanie-….json"); return; }
    const n = clean(raw);
    confirmSheet("Загрузить копию?", `В копии ${n.log.length} ${plural(n.log.length, "тренировка", "тренировки", "тренировок")} и ${n.swims.length} ${plural(n.swims.length, "заплыв", "заплыва", "заплывов")}. Они заменят всё, что записано на этом устройстве.`, "Загрузить", () => { S = n; prune(); save(); theme(); resetView(); renderAll(); toast("Копия загружена"); });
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
    <li><b>Заплывы и рекорды</b><span class="dim">После стартов открой «Прогресс», «Заплывы» и нажми плюс: стиль, дистанция, время. Таблица, график и рекорды обновятся сами.</span></li>
    <li><b>Иконка на экране</b><span class="dim">На iPhone открой сайт в Safari, нажми «Поделиться», потом «На экран „Домой“». На Android в меню Chrome выбери «Добавить на главный экран». План будет открываться без интернета, а записи сохранятся надёжнее, чем в обычной вкладке.</span></li></ul></section>`;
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
  const t = TESTS.find(x => x.id === id), l = S.tests[id] || [], b = bestOf(t);
  openSheet(t.n, `<form id="tf" novalidate><label class="fld">${t.u === "см" ? "Результат в сантиметрах" : t.u === "с" ? "Результат в секундах" : "Сколько раз"}<input id="tv" inputmode="numeric" autocomplete="off" placeholder="${b ? b.v : ""}" aria-describedby="te"></label><p class="err" id="te" role="alert"></p><button class="btn go" style="width:100%">Записать</button></form>
    ${t.ex ? `<p style="margin-top:10px"><button class="link" data-ex="${t.ex}">Как правильно делать</button></p>` : ""}${l.length > 1 ? `<h3>Как меняется</h3><div class="chart" id="chart"></div>` : ""}
    ${l.length ? `<h3>Все результаты</h3><ul class="log">${l.map((e, i) => `<li><span>${dateText(e.d)} ${e.d.slice(0, 4)}${b === e ? "<small>лучший</small>" : ""}</span><span><b class="num">${valText(t, e.v)}</b> <button class="link small" data-del="${id}:${i}" aria-label="Удалить результат за ${dateText(e.d)}" style="margin-left:12px">Удалить</button></span></li>`).reverse().join("")}</ul>` : ""}`);
  $("#tf").addEventListener("submit", ev => { ev.preventDefault(); const r = parseVal(t, $("#tv").value); if(r.err){ $("#te").textContent = r.err; $("#tv").focus(); return; } addTest(t, r.v); renderProgress(); openTest(id); });
  if(l.length > 1) chart($("#chart"), t, l);
}
function chart(el, t, l){
  const time = t.u === "time", W = Math.max(260, el.clientWidth || 540), H = 200, L = 58, Rr = 16, T = 28, B = 26, vs = l.map(e => e.v), mn = Math.min(...vs), mx = Math.max(...vs), pad = (mx - mn) * .15 || Math.max(1, vs[0] * .05), lo = mn - pad, hi = mx + pad;
  const t0 = Plan.parse(l[0].d), t1 = Plan.parse(l[l.length - 1].d), x = e => L + (Plan.parse(e.d) - t0) / (t1 - t0 || 1) * (W - L - Rr), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const mid = mn === mx ? [mn] : [mn, mx], last = l[l.length - 1], at = e => x(e).toFixed(1) + " " + y(e.v).toFixed(1), pts = l.map(at).join("L"), best = l.reduce((a, b) => (t.low ? b.v < a.v : b.v > a.v) ? b : a);
  const line = time ? l.slice(1).map((e, i) => `<path class="ch-l ${e.v < l[i].v ? "fst" : e.v > l[i].v ? "slw" : ""}" d="M${at(l[i])}L${at(e)}"/>`).join("") : `<path class="ch-l" d="M${pts}"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="График: от ${valText(t, vs[0])} до ${valText(t, last.v)}, лучший результат ${valText(t, best.v)}">${mid.map(v => `<path class="ch-g" d="M${L} ${y(v)}H${W - Rr}"/><text class="ch-t" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${time ? Swim.text(v) : v}</text>`).join("")}<path class="ch-a" d="M${pts}L${x(last)} ${H - B}L${L} ${H - B}Z"/>${line}${l.map(e => `<circle class="ch-d${e === best ? " bst" : ""}" cx="${x(e)}" cy="${y(e.v)}" r="${e === best ? 7 : 5}"/>`).join("")}<text class="ch-t" x="${L}" y="${H - 6}">${dateText(l[0].d)}</text><text class="ch-t" x="${W - Rr}" y="${H - 6}" text-anchor="end">${dateText(last.d)}</text></svg><div class="tipbox" hidden></div>`;
  tips($("svg", el), el, W, px => { const e = l.reduce((a, b) => Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a); return [x(e), `${valText(t, e.v)}, ${dateText(e.d)}`]; });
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
    player.innerHTML = `<div class="pl"><div class="fin"><h2>${day ? "Финиш!" : "Готово!"}</h2><p class="big num">${time}</p>${day ? `<p class="cue">${day.title}</p>${finStats(day)}` : ""}${ext}<div class="pb" style="grid-template-columns:1fr"><button class="main" data-pl="close">Закрыть</button></div></div></div>`;
    $("[data-pl=close]", player).focus({preventScroll:true}); beads($(".pl", player));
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
  const c = pos().cycle; S.cycle = Plan.addDays(Plan.monday(today), -7 * ((c - 1) * 4 + n - 1)); S.cyclePrev = null; view.week = n; snap(); save();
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
    S.camp = today; snap(); save(); resetView(); renderPlan(); toast("Первый день — сегодня"); },
  "camp-stop"(){ confirmSheet("Закончить неделю без бассейна?", "План вернётся к обычной неделе. Выполненные тренировки останутся в журнале.", "Закончить", () => { if(S.cyclePrev && campDay() < 3) S.cycle = S.cyclePrev; S.camp = S.cyclePrev = null; snap(); save(); resetView(); renderPlan(); }); },
  "swim-add"(){ openSwim(); }, race:runRace,
  "swim-more"(){ openSwim({more:1}); },
  "swim-done"(){ afterClose = () => { if(tab() !== "progress") location.hash = "#progress"; }; back(); },
  food(){ openFood(dayBy(view.sel)); },
  "home-ok"(){ S.set.home = true; save(); renderPlan(); },
  "gear-ok"(){ S.gear.asked = true; save(); renderPlan(); },
  "find-reset"(){ lib.q = ""; lib.cat = "all"; renderEx(); },
  share, export:exportData, import:importData,
  wipe(){ confirmSheet("Удалить все записи?", "Пропадут отметки, журнал, рекорды и заплывы на этом устройстве. Вернуть их можно будет только из сохранённой копии.", "Удалить", () => { const keep = {gear:S.gear, set:S.set}; S = clean(keep); save(); resetView(); renderAll(); toast("Записи удалены"); }); }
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
  if(d.prog){ prog = d.prog; renderProgress(); $(`[data-prog="${d.prog}"]`).focus({preventScroll:true}); return; }
  if(d.wk){ openWeek(d.wk); return; }
  if(d.cell){ const [st, m] = d.cell.split(":"); if(Swim.best(S.swims, st + m, sel.c)){ sel.st = st; sel.m = +m; renderProgress(); $("#evt").scrollIntoView({block:"start", behavior:calm() ? "auto" : "smooth"}); } else openSwim({e:st + m, c:sel.c}); return; }
  if(d.new){ openSwim({st:d.new, focus:1}); return; }
  if(d.course){ sel.c = +d.course; pickSel(); renderProgress(); $(`[data-course="${d.course}"]`).focus({preventScroll:true}); return; }
  if(d.swim){ openSwim({edit:+d.swim}); return; }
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
function newDay(){ const n = Plan.iso(new Date()); if(n === today || player.open) return; today = n; prune(); resetView(); snap(); save(); renderAll(); }
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") newDay(); });
setInterval(newDay, 30000);

$("#nostore").hidden = store;
resetView(); snap(); save(); route();
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if("serviceWorker" in navigator && isSecureContext && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
