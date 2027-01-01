// 画面の切りかえと各ページ
import { $, $$, esc, rich, codeHTML, icon, toast, ask, copy, saveFile, fmtTime, ansHTML, tabs, tabOf, setTab } from './ui/dom.js';
import { UNITS, UNIT, GEN, EX, EXNO, LABS, KIND, CALC, TRACE, WAZA, WAZA_BY_ID, LINES, LV, MOCKS, SPRINT, BOOKS, TOTAL, COUNT, HARD, BASIC, JR, byLine, linksOf, baseOf, nextOf, wazaOf, wazaUnit, makeMock, makeSet, newSeed, problem, choose, unitKeys, valid, validItem, pages, bookItem, norm, cut } from './core/bank.js';
import * as store from './core/store.js';
import * as player from './ui/player.js';
import * as WK from './core/weak.js';
import * as plan from './ui/plan.js';
import { pull } from './core/share.js';
import { FIGS, loadProg } from './ui/figs.js';
import * as learn from './ui/learn.js';
import { VER, check, watch } from './ui/update.js';
import { installHTML, promptInstall, standalone, onInstallChange } from './ui/install.js';
const st = store.state, main = $('#main'), nav = $('#nav');
const ST = ['未学習', '学習中', 'もう少し', '定着'], L3 = BASIC, LA = Object.keys(LINES);
const basics = () => L3;
/** ふだんの画面に出す分野。設定で中学の土台を足せる */
const subs = () => st().settings.jr ? [...basics(), JR] : basics();
const myUnits = () => UNITS.filter(u => subs().includes(u.line));
const neigh = u => { const a = byLine[u.line], i = a.indexOf(u); return [a[i - 1], a[i + 1]]; };
export const go = h => { if (location.hash === '#' + h) route(); else location.hash = '#' + h; };
const theme = () => { const t = st().settings.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
const split = k => { const [a, b] = k.split('#'); return { k: a, seed: +b }; };
const wrongs = () => store.wrongList().filter(k => validItem(split(k))), favs = () => store.favList().filter(k => validItem(split(k)));

/* ---------- ホーム ---------- */
/** 次におすすめの単元 */
function nextUnit() {
  const last = UNIT[st().last]; if (last && subs().includes(last.line)) { if (store.level(last) < 3) return last; const L = byLine[last.line], n = L.slice(L.indexOf(last)).find(u => store.level(u) < 3); if (n) return n; }
  return myUnits().find(u => store.level(u) < 3) || myUnits()[0];
}
function home() {
  const s = st(), u = nextUnit(), d = s.days[store.today()] || { n: 0 }, goal = s.settings.goal, nr = store.dueSkills().filter(valid).length + wrongs().length, ses = player.hasSession(), sk = store.streak(), cards = Object.values(s.cards).filter(c => c.due <= Date.now()).length;
  const Q = [['復習', 'review', 'data-act="review"', nr], ['用語カード', 'card', 'data-go="cards"', cards], ['弱点', 'diag', 'data-go="weak"'], ['計画', 'cal', 'data-go="plan"'], ['問題集', 'book', 'data-go="b"'], ['共テ対策', 'clock', 'data-go="top"'], ['動かす', 'run', 'data-go="z-run"'], standalone() ? ['計算', 'calc', 'data-go="calc"'] : ['アプリ追加', 'phone', 'data-go="app"']];
  main.innerHTML = `<div class="hero home"><div class="wrap"><div class="brand"><b><span class="wm">Cipher</span><small>情報Ⅰ</small></b><p class="day"><b>${d.n}</b>/${goal}問${sk ? `<small>${sk}日連続</small>` : ''}</p><button class="ib" data-go="search" aria-label="単元・用語をさがす">${icon('search')}</button></div><div class="dayb" role="img" aria-label="きょうの目標${goal}問のうち${d.n}問"><i style="width:${Math.min(100, d.n / goal * 100)}%"></i></div>
    <div class="next l-${u.line}"><a href="#u-${u.id}"><small>${LINES[u.line]}線　${u.era}　${ST[store.level(u)]}</small><b>${esc(u.name)}</b></a>${store.learned(u.id) || store.level(u) ? `<button class="btn pri" data-start="${u.id}">解く</button>` : `<button class="btn pri" data-learn="${u.id}">学ぶ</button>`}</div></div></div>
  <div class="wrap board2">
    ${ses ? `<button class="resume" data-go="play"><b>${esc(ses.title)}の続きから</b><span>${ses.more ? `${ses.i + 1}問目` : `${ses.i + 1} / ${ses.items.length}問目`}${ses.limit ? `　残り ${fmtTime(Math.max(0, ses.limit - ses.used))}` : ''}</span></button>` : ''}
    ${learn.homeCard()}<div class="quick">${Q.map(([n, ic, a, c]) => `<button ${a}>${icon(ic)}<span>${n}</span>${c ? `<em>${c > 99 ? '99+' : c}</em>` : ''}</button>`).join('')}</div>
    ${plan.homeCard()}${tewaza()}<section class="full"><h2>土台と仕上げ</h2><div class="figl">${lk('jr', JR, 'review', '中学の土台', `${byLine[JR].length}単元。技術・家庭の情報と、情報Ⅰで使う数学`)}${lk('top', 'n', 'clock', '共通テスト対策', `本番と同じ60分・100点の模試5回分と、大問${LABS.length}題`)}</div></section>
    <section class="full"><h2>路線図</h2>${maps()}</section></div>`;
}
/** 日替わりの奥の手 */
function tewaza() { const P0 = WAZA.filter(w => subs().includes(UNIT[w.unit].line)), n = Math.floor(Date.now() / 864e5) * 2; return `<section><h2>きょうの奥の手</h2><div class="shelf wz2">${[n, n + 1].map(i => wzCard(P0[i % P0.length])).join('')}</div></section>`; }
/** 横に走る路線図 */
function railmap(l) {
  const A = byLine[l], er = [...new Set(A.map(u => u.era))];
  return `<div class="hmap" tabindex="0" role="region" aria-label="${LINES[l]}の路線図。横に動かせます"><div class="hm-in" style="grid-template-columns:repeat(${A.length},var(--sw))">${er.map(e => `<b class="hg" style="grid-column:span ${A.filter(u => u.era === e).length}"><span>${e}</span></b>`).join('')}${A.map((u, i) => `<a href="#u-${u.id}" class="hs l-${l}${i ? '' : ' a'}${i === A.length - 1 ? ' z' : ''}"><i class="st s${store.level(u)}"></i><span>${esc(u.name)}</span></a>`).join('')}</div></div>`;
}
function maps() { const S = subs(); return `<div class="legend">${S.map(l => `<span class="l-${l}"><i class="ln"></i>${LINES[l]}</span>`).join('')}<span>${[0, 1, 2, 3].map(i => `<i class="st s${i}"></i>`).join('')} 右ほど定着</span></div><div class="hm2">${S.map(railmap).join('')}</div>`; }

/* ---------- 単元 ---------- */
const topbar = (t = '') => `<div class="brand"><button class="ib" data-act="back" aria-label="戻る">${icon('back')}</button><b>${esc(t)}</b><button class="ib" data-go="search" aria-label="さがす">${icon('search')}</button></div>`;
const tile = (h, t, d, l = '') => `<a class="tile ${l ? 'l-' + l : ''}" href="#${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a>`;
const head = (t, d = '') => `<div class="phead"><div class="wrap"><h1>${esc(t)}</h1>${d ? `<p>${esc(d)}</p>` : ''}</div></div>`;
const lk = (h, l, ic, t, d) => `<a class="mapb l-${l}" href="#${h}">${icon(ic)}<span><b>${esc(t)}</b><span>${esc(d)}</span></span>${icon('right')}</a>`;
const uLinks = L => `<p class="pre">${L.map(u => `<a class="l-${u.line}" href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${esc(u.name)}</a>`).join('')}</p>`;
/** 単元で使う図解。単元の見出しの1つと、図解の側から指したもの */
const figsOf = u => [...(u.fig ? [u.fig] : []), ...Object.keys(FIGS).filter(k => FIGS[k].unit === u.id)];
const figBtn = f => `<a class="mapb l-${FIGS[f].line}" href="#z-${f}">${icon('run')}<span><b>${esc(FIGS[f].name)}</b><span>${esc(FIGS[f].note)}</span></span>${icon('right')}</a>`;
const termList = (L, k = x => x) => `<dl class="trm">${L.map(x => { const t = k(x); return `<div class="l-${x.u?.line || ''}"><dt>${rich(t.n)}${t.alt.length ? `<small>${rich(t.alt.join('、'))}</small>` : ''}</dt><dd>${rich(t.d)}</dd></div>`; }).join('')}</dl>`;
const ordHTML = o => `<div class="ordv"><h3>${esc(o.name)}</h3><ol>${o.s.map(x => `<li>${rich(x)}</li>`).join('')}</ol></div>`;
function unit(id) {
  const u = UNIT[id]; if (!u) return home(); st().last = id; store.save(); const wz = wazaUnit(id), ln = linksOf(id).filter(([x]) => subs().includes(x.line)), xs = EX.filter(e => e.u === u), red = !!st().settings.red;
  const T = [['learn', '学ぶ'], ['read', '解説'], ['term', `用語<small>${u.terms.length}</small>`], ['ex', `例題<small>${xs.length}</small>`], ['go', '演習']], tb = T.some(t => t[0] === tabOf('u', '')) ? tabOf('u', '') : store.learned(id) || store.level(u) ? 'read' : 'learn';
  const body = {
    learn: () => learn.html(u),
    read: () => `${figsOf(u).map(figBtn).join('')}${u.line === JR ? '' : `<div class="base"><b>土台になる中学の単元</b>${uLinks(baseOf(id))}</div>`}<div class="sheetbar"><h2>ポイント</h2><button class="chip" data-act="red" aria-pressed="${red}">赤シート</button></div><section class="rs"><div class="shelf read">${u.pts.map(([t, b], i) => `<article class="pt"><h3><small>${i + 1}/${u.pts.length}</small>${esc(t)}</h3><p>${rich(b)}</p></article>`).join('')}</div></section>
    ${u.tabs.length ? `<section class="rs"><h2>比べる</h2>${u.tabs.map(t => `<h3 class="cmph">${rich(t.name)}</h3>${player.tableHTML([['', ...t.cols], ...t.rows], 'l-' + u.line)}`).join('')}</section>` : ''}
    ${u.ords.length ? `<section><h2>順番と流れ</h2><div class="ordvs">${u.ords.map(ordHTML).join('')}</div></section>` : ''}
    <section class="rs"><h2>まちがえやすい所</h2><ul class="ngl g2">${u.ng.map(t => `<li>${rich(t)}</li>`).join('')}</ul></section>${wz.length ? `<section><h2>奥の手</h2><div class="wzs">${wz.map(wzCard).join('')}</div></section>` : ''}${ln.length ? `<section><h2>ほかの分野とのつながり</h2><ul class="lnk">${ln.map(([x, t]) => `<li class="l-${x.line}"><a href="#u-${x.id}"><b>${esc(x.name)}</b><span>${esc(t)}</span></a></li>`).join('')}</ul></section>` : ''}${u.line === JR ? `<section><h2>この先の、高校の単元</h2>${uLinks(nextOf(id))}</section>` : ''}`,
    term: () => `<div class="row"><button class="btn pri" data-go="cards-${id}">カードで覚える</button><button class="btn" data-skill="${id}.w">書いて確かめる</button></div>${termList(u.terms)}`,
    ex: () => `<section>${exRows(xs)}</section>`,
    go: () => `<div class="quick q3"><button data-start="${id}">${icon('drill')}<span>おまかせ</span></button><button data-act="ten" data-u="${id}">${icon('clock')}<span>10問テスト</span></button><button data-go="b-1-${id}">${icon('book')}<span>問題集</span></button></div>${u.calc.length ? `<section><h2>計算</h2>${calcRows(u.calc)}</section>` : ''}${u.trace.length ? `<section><h2>プログラムを追う</h2>${traceRows(u.trace)}</section>` : ''}${u.labs.length ? `<section><h2>共通テスト型の大問</h2>${labRows(u.labs)}</section>` : ''}${u.hard.length ? `<section><h2>満点ねらい</h2>${hardRows(u.hard)}</section>` : ''}<section><h2>種類をしぼる</h2><ul class="skills">${u.gens.filter(g => !g.ex && !g.calc && !g.trace && !g.lab && !g.hard).map(g => { const k = st().skills[u.id + '.' + g.id]; return `<li><button data-skill="${u.id}.${g.id}"><span class="lvt v${g.lv}">${LV[g.lv]}</span><b>${esc(g.name)}</b><span class="mt" aria-label="定着度${Math.round((k?.s || 0) * 100)}%"><i style="width:${(k?.s || 0) * 100}%"></i></span><em>${k ? `${k.ok}/${k.n}` : '未'}</em></button></li>`; }).join('')}</ul></section>`,
  };
  main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${u.line}"><p><i class="st s${store.level(u)}"></i>${esc(LINES[u.line])}線　${u.era}</p><h1>${esc(u.name)}</h1><button class="btn lt" data-start="${id}">解く</button></div><div class="nbs">${neigh(u).map((x, i) => x ? `<a href="#u-${x.id}">${i ? '' : icon('left')}<span>${esc(x.name)}</span>${i ? icon('right') : ''}</a>` : '<span></span>').join('')}</div></div></div>${tabs('u', T, tb)}<div class="wrap unit l-${u.line}">${body[tb]()}</div>`;
}
const mt = k => { const x = st().skills[k]; return `<span class="mt" aria-label="定着度${Math.round((x?.s || 0) * 100)}%"><i style="width:${(x?.s || 0) * 100}%"></i></span>`; };
/** 計算の1つの型に、「式だけ」と「答えまで」の2つのボタン */
const calcRows = L => `<ul class="clc">${L.map(c => { const u = UNIT[c.unit], f = `${c.unit}.f_${c.id}`, n = `${c.unit}.n_${c.id}`; return `<li class="l-${u.line}"><b>${esc(c.name)}</b><span>${esc(u.name)}</span><div>${GEN[f] ? `<button class="btn" data-skill="${f}">式だけ選ぶ</button>` : ''}<button class="btn" data-skill="${n}">答えまで</button></div>${mt(n)}</li>`; }).join('')}</ul>`;
const traceRows = L => `<ul class="clc">${L.map(c => { const k = `${c.unit}.k_${c.id}`; return `<li class="l-${UNIT[c.unit].line}"><b>${esc(c.name)}</b><span>${esc(UNIT[c.unit].name)}</span><div><button class="btn" data-skill="${k}">トレースする</button></div>${mt(k)}</li>`; }).join('')}</ul>`;
const labRows = L => `<ul class="hard">${L.map(x => { const u = UNIT[x.unit], ok = x.qs.filter((_, j) => store.bkMark(`${x.unit}.l_${x.id}_${j + 1}`, 0) === 2).length; return `<li><a href="#l-${x.id}" class="l-${u.line}"><span class="stars">${x.qs.length}問</span><b>${esc(x.t)}</b><span class="hm">${esc(u.name)}</span><em class="${ok === x.qs.length ? 'ok' : ''}">${ok === x.qs.length ? '○' : ok ? `${ok}/${x.qs.length}` : ''}</em></a></li>`; }).join('')}</ul>`;
const hardRows = L => `<ul class="hard">${L.map(x => { const k = `${x.unit}.${x.id}`, m = store.bkMark(k, 0); return `<li><button data-skill="${k}" class="l-${UNIT[x.unit].line}"><span class="stars">難問</span><b>${rich(cut(x.q.split('\n')[0], 46))}</b><span class="hm">${esc(UNIT[x.unit].name)}</span><em class="${m === 2 ? 'ok' : ''}">${['', '×', '○'][m]}</em></button></li>`; }).join('')}</ul>`;
const startUnit = id => { const u = UNIT[id], keys = unitKeys(u), never = !store.mastery(u).tried, lvs = never ? [1, 2] : store.level(u) >= 2 ? [1, 2, 3, 4] : [1, 2, 3], k = choose(keys, never ? [1] : lvs); player.start({ title: u.name, back: 'u-' + id, more: { keys, lvs }, items: [{ k, seed: newSeed(k) }] }); };

/* ---------- 例題集 ---------- */
const MK = ['', '×', '△', '○'], no3 = n => String(n).padStart(3, '0');
const exRows = L => `<ul class="exl">${L.map(({ k, u, g, no }) => { const m = store.exMark(k); return `<li><a href="#x-${k}" class="l-${u.line}"><span class="exn">${no3(no)}</span><b>${esc(g.name)}</b><span class="lvt v${g.lv}">${LV[g.lv]}</span><em class="mk${m}">${MK[m]}</em></a></li>`; }).join('')}</ul>`;
let xl = '', xm = -1, xu = '';
const subChips = (cur, attr, all, S = LA) => `<div class="chips sw">${all ? `<button class="chip" ${attr}="" aria-pressed="${cur === ''}">すべて</button>` : ''}${S.map(l => `<button class="chip l-${l}" ${attr}="${l}" aria-pressed="${l === cur}">${LINES[l]}</button>`).join('')}</div>`;
const lastLine = () => UNIT[st().last]?.line || subs()[0];
function examples() {
  const l = xl || lastLine(), US = byLine[l], u = US.find(x => x.id === xu) || US.find(x => x.id === st().last) || US[0], L = EX.filter(e => e.u === u), F = L.filter(e => xm < 0 || (xm === 0 ? !store.exMark(e.k) : store.exMark(e.k) === 1 || store.exMark(e.k) === 2)), ok = x => EX.filter(e => e.u === x && store.exMark(e.k) === 3).length;
  main.innerHTML = head('例題', `${EX.length}題。選択肢のどこが誤りか、言えるようにしてから指針へ`) + `<div class="fbar"><div class="wrap">${subChips(l, 'data-xl')}<div class="chips sw us">${US.map(x => `<button class="chip l-${x.line}" data-xu="${x.id}" aria-pressed="${x === u}">${esc(x.name)}<small>${ok(x)}/${x.xs.length}</small></button>`).join('')}</div></div></div><div class="wrap"><div class="lh"><h2 class="uh l-${u.line}"><a href="#u-${u.id}">${esc(u.name)}</a></h2><select data-xsel aria-label="表示する例題">${[[-1, 'すべて'], [0, 'まだ読んでいない'], [1, '×と△だけ']].map(([v, n]) => `<option value="${v}" ${xm === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${F.length ? exRows(F) : '<p class="empty">あてはまる例題はありません。</p>'}</div>`;
  const b = $('.us [aria-pressed=true]'), r = b?.parentElement; if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.clientWidth) / 2;
}
function example(k) {
  if (!EXNO[k]) return examples(); const { u, g } = GEN[k], p = problem({ k, seed: 7 }), f = p.fields[0], w = wazaOf(k), i = EX.findIndex(e => e.k === k), a = EX[i - 1], b = EX[i + 1], m = store.exMark(k);
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar()}<p class="exh"><span>${LINES[u.line]}　例題 ${no3(EXNO[k])}</span><small>${esc(u.name)}　${LV[g.lv]}</small></p></div></div><div class="wrap ex l-${u.line}"><div>
    <div class="q">${rich(p.q)}</div><ul class="exch">${f.choices.map((c, j) => `<li>${'①②③④'[j]} ${rich(c)}</li>`).join('')}</ul></div>
    <div><section class="gd big"><p><b>指針</b>${rich(p.guide)}</p></section>
    <details class="exa"><summary>解答を見る</summary><div class="ans"><b>答え</b><span>${'①②③④'[+f.ans]} ${ansHTML(f)}</span></div><p>${rich(p.sol[0])}</p><p class="gd warn"><b>注意</b>${rich(p.warn)}</p></details>
    ${w.map(wzCard).join('')}
    <div class="exm" role="group" aria-label="この例題の理解度"><span>自分の理解度</span>${[1, 2, 3].map(x => `<button class="mk${x}" data-xk="${k}" data-m="${x}" aria-pressed="${m === x}" aria-label="${['', '解けない', 'あやしい', '自力で解ける'][x]}">${MK[x]}</button>`).join('')}</div>
    <div class="row"><button class="btn pri" data-start="${u.id}">この単元の問題を解く</button><a class="btn" href="#u-${u.id}">解説を読む</a></div>
    </div><nav class="pn">${a ? `<a href="#x-${a.k}">${icon('left')}<span>${no3(a.no)} ${esc(a.u.name)}</span></a>` : '<span></span>'}${b ? `<a href="#x-${b.k}"><span>${no3(b.no)} ${esc(b.u.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
}

/* ---------- 奥の手 ---------- */
const wzCard = w => `<a class="wz l-${UNIT[w.unit].line}" href="#w-${w.id}"><b>${esc(w.name)}</b><span>${rich(w.claim)}</span></a>`;
let wl = null;
function waza() {
  if (wl === null) wl = ''; const S = wl ? [wl] : L3;
  main.innerHTML = head('奥の手', `知識を点に変える${WAZA.length}の手筋`) + `<div class="wrap"><div class="filters">${subChips(wl, 'data-wl', true, L3)}</div>${S.map(l => { const x = WAZA.filter(w => UNIT[w.unit].line === l); return `<section><h2>${LINES[l]}<small>${x.length}</small></h2><div class="shelf wz2">${x.map(wzCard).join('')}</div></section>`; }).join('')}</div>`;
}
function wazaPage(id) {
  const w = WAZA_BY_ID[id]; if (!w) return waza(); const u = UNIT[w.unit], i = WAZA.indexOf(w), a = WAZA[i - 1], b = WAZA[i + 1], sk = st().skills[w.drill], p = problem({ k: w.drill, seed: 7 }), f = p.fields[0];
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar()}<p class="exh"><span>奥の手</span>${esc(w.name)}<small>${LINES[u.line]}　${esc(u.name)}</small></p></div></div><div class="wrap wp l-${u.line}"><div>
    <section><h2>使う合図</h2><p>${rich(w.cue)}</p></section><div class="claim">${rich(w.claim)}</div>
    <section><h2>なぜ効くか</h2><ol class="steps">${w.why.map(s => `<li>${rich(s)}</li>`).join('')}</ol></section>
    <section class="gd warn big"><p><b>気をつけること</b>${rich(w.note)}</p></section></div>
    <div><section><h2>使ってみる</h2><div class="exq">${player.qHTML(p)}<ul class="exch">${f.choices.map(c => `<li>${rich(c)}</li>`).join('')}</ul><details><summary>解き方を見る</summary><div class="ans"><b>答え</b><span>${ansHTML(f)}</span></div><ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol></details></div>
    <div class="row"><button class="btn pri" data-skill="${w.drill}">自分で解く</button><a class="btn" href="#u-${u.id}">単元の解説</a></div>${sk ? `<p class="lead">これまで ${sk.n}問中 ${sk.ok}問正解</p>` : ''}</section></div>
    <nav class="pn">${a ? `<a href="#w-${a.id}">${icon('left')}<span>${esc(a.name)}</span></a>` : '<span></span>'}${b ? `<a href="#w-${b.id}"><span>${esc(b.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
}

/* ---------- 演習メニュー ---------- */
const cfg = { units: new Set(), lv: new Set([1, 2]), n: 10 };
function drill() {
  const S = subs(), M = MOCKS.filter(m => m.id === JR || m.lines.every(l => S.includes(l)));
  main.innerHTML = head('演習', `用語・正誤・計算・トレース・大問。${COUNT.toLocaleString()}項目から何度でも`) + `<div class="wrap">
    <section><h2>問題集<small>${TOTAL.toLocaleString()}問</small></h2><div class="spines">${BOOKS.map(b => `<a class="b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b></a>`).join('')}</div></section>
    <section id="mocks"><h2>模試</h2><div class="shelf">${M.map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.note)}</span><em>${m.n}題・${m.min}分</em></button>`).join('')}</div></section>
    <section><h2>60秒 用語ダッシュ</h2><div class="shelf sm">${S.map(l => `<a class="tile" href="#sprint-${l}"><b>${SPRINT[l][0]}</b><span>自己ベスト ${st().settings['sprint-' + l] || 0}問</span></a>`).join('')}</div></section>
    <section><h2>弱点と計画</h2><div class="tiles">${tile('weak', '弱点分析', 'まちがえ方の傾向から、次の問題を選ぶ')}${tile('calc', '計算とトレース', '式を選ぶだけの練習から始められる')}${tile('top', '共通テスト対策', '大問の型ごとに固める')}${tile('plan', '学習計画', '試験日から逆算して、毎日の課題を出す')}</div></section>
    <section><h2>自分で組み合わせる</h2><form id="cf"><fieldset><legend>単元</legend>${S.map(l => `<div class="ug sw"><button type="button" class="chip g" data-all="${l}">${LINES[l]} すべて</button>${byLine[l].map(u => `<button type="button" class="chip l-${l}" data-cu="${u.id}" aria-pressed="${cfg.units.has(u.id)}">${esc(u.name)}</button>`).join('')}</div>`).join('')}</fieldset>
      <fieldset><legend>レベル</legend><div class="chips">${[1, 2, 3, 4].map(l => `<button type="button" class="chip" data-cl="${l}" aria-pressed="${cfg.lv.has(l)}">${LV[l]}</button>`).join('')}</div></fieldset>
      <fieldset><legend>問題数</legend><div class="chips">${[5, 10, 15, 20, 30].map(n => `<button type="button" class="chip" data-cn="${n}" aria-pressed="${cfg.n === n}">${n}問</button>`).join('')}</div></fieldset>
      <div class="row"><button class="btn pri" data-act="custom" type="button">この内容で解く</button><button class="btn" data-act="sheet" type="button">プリントにする</button></div></form></section></div>`;
}
const cfgKeys = () => (cfg.units.size ? [...cfg.units] : myUnits().map(u => u.id)).flatMap(i => unitKeys(UNIT[i]));
function sheet() {
  const ps = makeSet(cfgKeys(), cfg.n, [...cfg.lv]).map(problem);
  main.innerHTML = `<div class="wrap sheet"><div class="noprint row"><button class="btn" data-go="drill">戻る</button><button class="btn pri" data-act="print">印刷・PDFで保存</button><button class="btn" data-act="sheet">問題を作り直す</button></div>
    <h1>情報Ⅰプリント</h1><p class="nm">名前　　　　　　　　　　　　　　　　月　　日　　　／${ps.length}</p><ol class="pq">${ps.map(p => `<li>${player.qHTML(p)}${p.fields[0].type === 'choice' ? `<div class="pc">${p.fields[0].choices.map((c, i) => `<span>${i + 1}. ${rich(c)}</span>`).join('')}</div>` : '<p>答え　＿＿＿＿＿＿＿＿＿＿＿＿</p>'}</li>`).join('')}</ol>
    <h2 class="pb">解答</h2><ol class="pa">${ps.map(p => `<li><div class="ans"><span>${p.fields[0].type === 'choice' ? `${+p.fields[0].ans + 1}. ` : ''}${ansHTML(p.fields[0])}</span></div><p class="ps">${rich(p.sol[0])}</p></li>`).join('')}</ol></div>`; scrollTo(0, 0);
}
/* ---------- 計算 ---------- */
const CM = [['', 'ふつうに出す'], ['form', '式を立てる所まで'], ['none', '出さない']];
const calcSet = () => `<div class="chips">${CM.map(([v, n]) => `<button class="chip" data-calc="${v}" aria-pressed="${(st().settings.calc || '') === v}">${n}</button>`).join('')}</div>`;
function calcPage() {
  const S = subs(), keys = t => t === 'k' ? TRACE.map(c => `${c.unit}.k_${c.id}`) : CALC.filter(c => S.includes(UNIT[c.unit].line)).map(c => `${c.unit}.${t}_${c.id}`).filter(k => GEN[k]);
  main.innerHTML = head('計算とトレース', `計算${CALC.length}型、トレース${TRACE.length}型。数字は毎回変わります`) + `<div class="wrap"><section><h2>計算が苦手なら</h2><p>まず「式だけ選ぶ」で、計算をせずに立て方だけを練習しましょう。情報Ⅰの計算は、ほとんどがかけ算と割り算です。単位(ビットとバイト)がそろえば、数字は落ち着いて計算できます。</p><div class="row"><button class="btn pri" data-cgo="f">式だけの問題を10問</button><button class="btn" data-cgo="n">答えまで出す問題を10問</button></div></section>
    <section><h2>プログラムを追う</h2><p>変数の値を表に書きながら、1行ずつ追いかけます。解いたあとは、本当に動かして確かめられます。</p><div class="row"><button class="btn pri" data-cgo="k">トレースを10問</button><a class="btn" href="#z-run">自分で書いて動かす</a></div>${traceRows(TRACE)}</section>
    <section><h2>おまかせ演習・10問テスト・模試での計算問題</h2>${calcSet()}</section>${S.filter(l => CALC.some(c => UNIT[c.unit].line === l)).map(l => `<section><h2>${LINES[l]}</h2>${calcRows(CALC.filter(c => UNIT[c.unit].line === l))}</section>`).join('')}</div>`;
  $$('[data-cgo]').forEach(b => { b.onclick = () => player.start({ title: { f: '式を立てる', n: '計算', k: 'トレース' }[b.dataset.cgo], back: 'calc', items: makeSet(keys(b.dataset.cgo), 10) }); });
}
/* ---------- 中学の土台・共通テスト対策 ---------- */
const jrSet = () => `<div class="chips">${[['', '入れない'], ['1', '入れる']].map(([v, n]) => `<button class="chip" data-jr="${v}" aria-pressed="${(st().settings.jr ? '1' : '') === v}">${n}</button>`).join('')}</div>`;
function jrPage() {
  const U = byLine[JR], er = [...new Set(U.map(u => u.era))], n = U.filter(u => store.level(u) === 3).length;
  main.innerHTML = head('中学の土台の復習', `${U.length}単元のうち${n}単元が定着`) + `<div class="wrap"><section><h2>どこから始める?</h2><p>全部をやり直さなくて大丈夫です。まず実力テストで弱い単元を見つけて、そこだけ読みましょう。高校の単元の解説にも、土台になる中学の単元へのリンクがあります。</p><div class="row"><button class="btn pri" data-mock="j">実力テスト(${U.length * 2}題)</button><button class="btn" data-act="jrgo">中学の土台から10問</button></div></section>
    ${er.map(e => `<section><h2>${e}</h2><ul class="lnk">${U.filter(u => u.era === e).map(u => `<li class="l-j"><a href="#u-${u.id}"><b><i class="st s${store.level(u)}"></i> ${esc(u.name)}</b><span>この先: ${nextOf(u.id).map(x => esc(x.name)).join('、')}</span></a></li>`).join('')}</ul></section>`).join('')}
    <section><h2>路線図やおまかせ演習にも中学の土台を</h2>${jrSet()}</section></div>`;
}
let tl = '';
const PART = [['第1問', 20, 10, '4分野の小問。知識と、短い計算'], ['第2問 A・B', 30, 18, 'Aは情報システムや社会、Bは画像・音・シミュレーションなど'], ['第3問', 25, 15, 'プログラミング。1つのプログラムを完成させる'], ['第4問', 25, 14, 'データの活用。グラフや表を読んで考察する']];
function topPage() {
  const l = tl || (L3.includes(lastLine()) ? lastLine() : 'p'), H = HARD.filter(h => UNIT[h.unit].line === l), best = id => { const m = st().mocks.filter(x => x.id === id); return m.length ? `最高 ${Math.max(...m.map(x => x.score))}点` : '60分'; };
  main.innerHTML = head('共通テスト対策', '100点満点・60分の情報Ⅰを、本番と同じ形で') + `<div class="wrap"><section><h2>試験のかたち</h2>${player.tableHTML([['', '配点', '時間の目安', '内容'], ...PART.map(([a, b, c, d]) => [a, b + '点', c + '分', d])])}<p class="cite">大問と配点は2026年の本試験の形です。平均点は2025年が69.26点、2026年が56.59点で、問題の量が増えて難しくなりました(啓林館の<a href="https://www.shinko-keirin.co.jp/keirinkan/kou/kou_wp/wp-content/uploads/2026/04/2026大学入試分析_情報.pdf">2026大学入試分析</a>による)。時間の目安と、見直しに残す3分は、このアプリで決めたものです。受ける年の形は、大学入試センターの発表で確かめてください。</p></section>
    <section><h2>通しの模試<small>60分・100点</small></h2><div class="shelf">${MOCKS.filter(m => m.full).map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name.replace('共通テスト型 ', ''))}</b><span>${esc(m.note)}</span><em>${best(m.id)}</em></button>`).join('')}</div></section>
    <section><h2>大問ごとに練習</h2><div class="shelf sm">${['q1', 'q3', 'q4', 'h'].map(i => MOCKS.find(m => m.id === i)).map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.note)}</span><em>${m.min}分</em></button>`).join('')}</div></section>
    ${'PDAB'.split('').map(k => `<section><h2>${KIND[k]}</h2>${labRows(LABS.filter(x => x.kind === k))}</section>`).join('')}
    <section><h2>満点ねらいの難問<small>${HARD.length}題</small></h2>${subChips(l, 'data-tl', false, L3)}<div class="row"><button class="btn pri" data-act="hardgo" data-l="${l}">できていない難問を5問</button></div>${hardRows(H)}</section></div>`;
}
const hardGo = (l, plan) => { const L = HARD.filter(h => UNIT[h.unit].line === l).map(h => ({ k: `${h.unit}.${h.id}`, m: store.bkMark(`${h.unit}.${h.id}`, 0) })).sort((a, b) => (a.m === 2) - (b.m === 2) || Math.random() - .5).slice(0, 5); player.start({ title: '満点ねらい', back: plan ? 'home' : 'top', plan, items: L.map(x => ({ k: x.k, seed: newSeed(x.k) })) }); };
const startMock = id => { const m = MOCKS.find(x => x.id === id); player.start({ mode: 'mock', mock: m.id, full: m.full || 0, title: m.name, back: 'drill', limit: m.min * 60, items: makeMock(m, 1 + Math.floor(Math.random() * 2e9)) }); };
const askMock = async id => { const m = MOCKS.find(x => x.id === id); if (m && await ask(`${m.name}：${m.n}題・${m.min}分。始めますか?`, '始める')) startMock(id); };
const startSprint = id => { const c = SPRINT[id]; if (!c) return go('drill'); const k = choose(c[1]); player.start({ mode: 'sprint', sid: id, title: c[0], back: 'drill', limit: 60, more: { keys: c[1] }, items: [{ k, seed: newSeed(k) }] }); };
function review() { const wr = wrongs().slice(0, 12).map(split), due = store.dueSkills().filter(k => GEN[k] && !wr.some(w => w.k === k)).slice(0, 20 - wr.length).map(k => ({ k, seed: newSeed(k) })), items = [...due, ...wr]; if (!items.length) return toast('いまは復習する問題がありません'); player.start({ title: '復習', back: 'home', items }); }
function diag() { const S = subs(), n = Math.max(5, Math.floor(28 / S.length)), items = S.flatMap(l => { const L = byLine[l], step = L.length / n; return Array.from({ length: n }, (_, i) => { const u = L[Math.floor(i * step)], ks = unitKeys(u).filter(k => /\.(t|x1|x2|o)$/.test(k)), k = ks[Math.floor(Math.random() * ks.length)]; return { k, seed: newSeed(k) }; }); }); player.start({ mode: 'mock', title: '実力診断', back: 'weak', limit: items.length * 50, items }); }

/* ---------- 問題集 ---------- */
let bl = '';
function books() { main.innerHTML = head('問題集', '番号順に、1問ずつつぶしていく') + `<div class="wrap"><div class="bks">${BOOKS.map(b => { const P0 = myUnits().flatMap(u => pages(b, u.id)), ok = P0.filter(p => store.bkMark(p.k, p.i) === 2).length; return `<a class="bk b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b><span>${b.note}</span><em>${P0.length}問<small>${ok}問できた</small></em></a>`; }).join('')}</div></div>`; }
function book(i, id) {
  const b = BOOKS.find(x => x.id === i); if (!b) return books(); const u = UNIT[id], num = u ? pages(b, id) : [], done = x => pages(b, x.id).filter(p => store.bkMark(p.k, p.i) === 2).length;
  if (!u || !num.length) { let l = bl || lastLine(); main.innerHTML = head(`問題集　${b.name}`, b.note) + `<div class="fbar"><div class="wrap">${subChips(l, 'data-bl')}</div></div><div class="wrap"><ul class="bul" style="margin-top:16px">${byLine[l].filter(x => pages(b, x.id).length).map(x => { const n = pages(b, x.id).length, d = done(x); return `<li><a href="#b-${i}-${x.id}" class="l-${l}"><b>${esc(x.name)}</b><span class="mt"><i style="width:${d / n * 100}%"></i></span><em>${d}/${n}</em></a></li>`; }).join('')}</ul></div>`; return; }
  main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${u.line}"><p>問題集　${b.name}</p><h1>${esc(u.name)}</h1></div></div></div><div class="wrap l-${u.line}"><div class="nums2">${num.map((p, n) => { const m = store.bkMark(p.k, p.i); return `<button data-bg="${i}|${id}|${n}" class="m${m}" aria-label="${n + 1}番${['', ' まちがえた', ' できた'][m]}">${n + 1}</button>`; }).join('')}</div><p class="lead">緑は最後にできた問題、赤い枠は最後にまちがえた問題です。</p><div class="row"><button class="btn pri" data-bgo="${i}|${id}">できていない問題を10問</button><a class="btn" href="#u-${id}">解説を読む</a></div></div>`;
}
const startBook = (i, id, from) => { const b = BOOKS.find(x => x.id === i), P0 = pages(b, id), L = from === undefined ? P0.filter(p => store.bkMark(p.k, p.i) !== 2).slice(0, 10) : P0.slice(from, from + 10); player.start({ title: `${b.name}　${UNIT[id].name}`, back: `b-${i}-${id}`, items: (L.length ? L : P0.slice(0, 10)).map(bookItem) }); };

/* ---------- 用語カード ---------- */
let cd = null;
const cardId = (u, t) => u.id + '.' + u.terms.indexOf(t);
function cards(scope = '') {
  const us = UNIT[scope] ? [UNIT[scope]] : LINES[scope] ? byLine[scope] : myUnits(), now = Date.now(), all = us.flatMap(u => u.terms.map(t => ({ u, t, id: cardId(u, t) }))), C = st().cards, due = all.filter(x => C[x.id] && C[x.id].due <= now), neu = all.filter(x => !C[x.id]);
  const start = Math.max(0, neu.findIndex(x => x.u.id === st().last)), L = [...due.sort(() => Math.random() - .5), ...(UNIT[scope] ? neu : [...neu.slice(start), ...neu.slice(0, start)])].slice(0, 20);
  cd = { list: L.length ? L : all.sort(() => Math.random() - .5).slice(0, 20), i: 0, open: false, good: 0, scope, rest: all.length, know: all.filter(x => C[x.id]?.box >= 2).length }; card();
}
function card() {
  const c = cd.list[cd.i], unitS = UNIT[cd.scope];
  main.innerHTML = head('用語カード', `${unitS ? unitS.name + '　' : ''}${cd.rest}枚中 ${cd.know}枚を覚えた`) + `${unitS ? '' : `<div class="fbar"><div class="wrap">${subChips(cd.scope, 'data-cs', true)}</div></div>`}<div class="wrap">${c ? `<button class="fcard l-${c.u.line}" data-act="flip"><span class="cu">${esc(c.u.name)}　${cd.i + 1}/${cd.list.length}</span><b>${rich(c.t.n)}</b>${cd.open ? `<span class="cd">${rich(c.t.d)}</span>` : '<span class="ch">押すと説明が出ます</span>'}</button>${cd.open ? '<div class="row c"><button class="btn" data-act="c0">まだ</button><button class="btn pri" data-act="c1">覚えている</button></div>' : ''}<p class="lead">説明を言ってから、めくりましょう。覚えたカードは、1日・3日・7日・14日とあけて出てきます。</p>` : `<section class="rhead"><p class="big">${cd.good}<small>/ ${cd.list.length}枚</small></p><p>おつかれさまでした。</p><div class="row c"><button class="btn pri" data-go="cards${cd.scope ? '-' + cd.scope : ''}">次の20枚</button><button class="btn" data-go="${unitS ? 'u-' + cd.scope : 'home'}">終わる</button></div></section>`}</div>`;
}
const rate = ok => { store.rateCard(cd.list[cd.i].id, ok); if (ok) cd.good++; cd.i++; cd.open = false; card(); };

/* ---------- 図解 ---------- */
function figRoom() { main.innerHTML = head('図解', '動かして、変わる所を見て覚える') + `<div class="wrap">${basics().map(l => `<section><h2>${LINES[l]}</h2><div class="figl">${Object.keys(FIGS).filter(k => FIGS[k].line === l).map(figBtn).join('')}</div></section>`).join('')}<section><h2>調べる</h2><div class="tiles">${tile('gl', '用語集', `${UNITS.reduce((a, u) => a + u.terms.length, 0)}語を、言葉や説明から引く`)}${tile('cmp', '比べる表', `${UNITS.reduce((a, u) => a + u.tabs.length, 0)}の表を、まとめて見直す`)}</div></section></div>`; }
function figView(id) { const f = FIGS[id]; if (!f) return figRoom(); const us = UNITS.filter(u => figsOf(u).includes(id)); main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${f.line}"><p>図解　${LINES[f.line]}</p><h1>${esc(f.name)}</h1></div></div></div><div class="wrap figv l-${f.line}"><div id="fig"></div><section><h2>この図を使う単元</h2><p class="pre">${us.map(u => `<a class="l-${u.line}" href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${esc(u.name)}</a>`).join('')}</p></section></div>`; f.mount($('#fig')); }
let cs = '';
function compare() { const l = cs || lastLine(); main.innerHTML = head('比べる表', '似ているものは、並べて1つずつちがいを言う') + `<div class="fbar"><div class="wrap">${subChips(l, 'data-cmp')}</div></div><div class="wrap rs">${byLine[l].flatMap(u => u.tabs.map(t => `<section><h2><a class="cmpa" href="#u-${u.id}">${rich(t.name)}</a></h2>${player.tableHTML([['', ...t.cols], ...t.rows], 'l-' + l)}</section>`)).join('')}</div>`; }
let gs = '';
function glossary() {
  main.innerHTML = head('用語集', '用語や説明の言葉でしぼりこむ') + `<div class="fbar"><div class="wrap">${subChips(gs, 'data-gs', true)}<input class="sq" id="gq" type="search" placeholder="用語・説明でさがす" aria-label="用語をさがす" style="margin:10px 0 6px"></div></div><div class="wrap" id="gl" style="margin-top:14px"></div>`;
  const A = UNITS.filter(u => !gs || u.line === gs).flatMap(u => u.terms.map(t => ({ u, t }))), f = () => { const q = norm($('#gq').value), L = A.filter(({ t }) => !q || norm(t.n + t.alt.join('') + t.d).includes(q)); $('#gl').innerHTML = `<p class="lead">${L.length}語${L.length > 120 ? '。はじめの120語を表示しています' : ''}</p>${termList(L.slice(0, 120), x => x.t)}`; }; $('#gq').oninput = f; f();
}

/* ---------- 弱点分析 ---------- */
const startWeak = (back = 'weak', planId) => { const L = WK.drill(10); if (!L.length) return toast('まだ弱点が見つかっていません'); const bad = wrongs(); player.start({ title: '弱点つぶし', back, plan: planId, items: L.map(k => { const i = bad.findIndex(b => b.startsWith(k + '#')); return i >= 0 ? split(bad.splice(i, 1)[0]) : { k, seed: newSeed(k) }; }) }); };
function weak() {
  const R = WK.ranking(), C = WK.causes(), U = WK.units().slice(0, 4), n = (st().miss || []).length, tot = Object.keys(st().skills).length;
  main.innerHTML = head('弱点分析', 'まちがえ方と定着度から、次に解く問題を選びます') + `<div class="wrap">${!tot ? '<p class="empty">問題を解くと、ここに弱点が出ます。まずは実力診断から始めるのが近道です。</p><div class="row"><button class="btn pri" data-act="diag">実力診断を受ける</button></div>' : `
    <div class="row"><button class="btn pri" data-act="weakgo" ${R.length ? '' : 'disabled'}>弱点つぶしを始める</button><button class="btn" data-act="diag">実力診断</button></div>
    <section><h2>つまずき方<small>${n ? `最近のまちがい${n}件から` : ''}</small></h2>${C.length ? `<div class="bars">${C.map(x => `<div class="bar"><span>${WK.CAUSE[x.c][0]}</span><i><b style="width:${x.p * 100}%"></b></i><em>${Math.round(x.p * 100)}%</em></div>`).join('')}</div><div class="gd warn"><p><b>「${WK.CAUSE[C[0].c][0]}」が多いとき</b>${WK.CAUSE[C[0].c][1]}</p></div>` : '<p class="lead">まちがえた問題の解説で、つまずいた理由を選ぶと、傾向がたまっていきます。</p>'}</section>
    <section><h2>弱い単元</h2>${U.length ? `<ul class="wku">${U.map(x => `<li class="l-${x.u.line}"><a href="#u-${x.u.id}"><b>${esc(x.u.name)}</b></a><p>${x.L.slice(0, 3).map(y => esc(y.g.ex ? '例題' + EXNO[y.k] : y.g.name)).join('、')}</p>${x.before ? `<p class="rt0">前の<a href="#u-${x.before.id}">${esc(x.before.name)}</a>から読み直すと、つながりがわかります</p>` : ''}</li>`).join('')}</ul>` : '<p class="lead">いまのところ、目立った弱点はありません。共通テスト型の大問に進みましょう。</p>'}</section>
    ${R.length ? `<section><h2>弱い種類</h2><ul class="skills">${R.slice(0, 10).map(x => `<li><button data-skill="${x.k}"><span class="lvt v${x.g.lv}">${LV[x.g.lv]}</span><b>${esc(x.u.name)}　${esc(x.g.ex ? '例題' + EXNO[x.k] : x.g.name)}</b><span class="mt" aria-label="定着度${Math.round(x.s * 100)}%"><i style="width:${x.s * 100}%"></i></span><em>${Math.round(x.s * 100)}%</em></button></li>`).join('')}</ul><p class="lead">3週間前のまちがいは、重みを半分にして数えています。正解が続けば、自然に一覧から消えます。</p></section>` : ''}`}</div>`;
}

/* ---------- 記録 ---------- */
let nt = 'rec';
function stats() {
  const s = st(), days = Object.values(s.days), tot = days.reduce((a, d) => a + d.n, 0), sec = days.reduce((a, d) => a + d.sec, 0), ok = days.reduce((a, d) => a + d.ok, 0), wL = wrongs(), fl = favs();
  const now = new Date(), cells = []; for (let i = 97; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); cells.push([store.today(d), s.days[store.today(d)]?.n || 0]); }
  const row = k => { const p = problem(split(k)); return `<li><details><summary><span class="rt l-${p.u.line}"><i class="dot"></i> ${esc(p.u.name)}　${esc(p.name)}</span></summary><div class="rb">${player.qHTML(p)}<div class="row"><button class="btn pri" data-one="${esc(k)}">解く</button>${nt === 'wrong' ? `<button class="btn" data-clear="${esc(k)}">もう大丈夫</button>` : `<button class="btn" data-unfav="${esc(k)}">外す</button>`}</div></div></details></li>`; };
  const opt = (v, n, c) => `<option value="${v}" ${v === c ? 'selected' : ''}>${n}</option>`;
  main.innerHTML = head('記録') + `<div class="wrap"><div class="tabs" role="tablist">${[['rec', '記録'], ['wrong', `解き直し ${wL.length}`], ['fav', `星 ${fl.length}`], ['set', '設定']].map(([k, n]) => `<button role="tab" aria-selected="${nt === k}" data-nt="${k}">${n}</button>`).join('')}</div>${nt === 'rec' ? `
    <section class="nums"><p><b>${tot}</b>解いた問題</p><p><b>${tot ? Math.round(ok / tot * 100) : 0}<small>%</small></b>正答率</p><p><b>${sec >= 3600 ? (sec / 3600).toFixed(1) + '<small>時間</small>' : Math.round(sec / 60) + '<small>分</small>'}</b>解いた時間</p><p><b>${store.streak()}<small>日</small></b>連続</p></section>
    <section><h2>この14週間</h2><div class="cal" role="img" aria-label="日ごとの学習量">${cells.map(([d, n]) => `<i class="c${n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : 3}" title="${d} ${n}問"></i>`).join('')}</div></section>
    <section><h2>分野ごとの定着度</h2><div class="bars">${subs().map(l => { const v = byLine[l].reduce((a, u) => a + store.mastery(u).m, 0) / byLine[l].length; return `<div class="bar l-${l}"><span>${LINES[l]}</span><i><b style="width:${v * 100}%"></b></i><em>${Math.round(v * 100)}%</em></div>`; }).join('')}</div></section><div class="row"><button class="btn" data-go="weak">弱点分析を見る</button></div>
    <section><h2>模試の記録</h2>${s.mocks.length ? `<table class="mk"><thead><tr><th>日付</th><th>模試</th><th>得点</th><th>時間</th></tr></thead><tbody>${s.mocks.slice(0, 20).map(m => `<tr><td>${new Date(m.t).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}</td><td>${esc(m.name)}</td><td><b>${+m.score}</b>/${+m.max}</td><td>${fmtTime(+m.sec || 0)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">模試を受けると、ここに得点が並びます。<a href="#drill">模試を選ぶ</a></p>'}</section>`
    : nt === 'set' ? `<section><h2>中学の土台</h2>${jrSet()}<p class="lead">「入れる」にすると、路線図・おまかせ演習・用語カードなどにも中学の土台が出ます。<a href="#jr">復習コース</a>は、いつでも使えます。</p></section><section><h2>計算問題</h2>${calcSet()}<p class="lead">おまかせ演習・10問テスト・模試に、計算問題をどこまで入れるかを選べます。</p></section><section><h2>設定</h2><div class="set"><label>1日の目標<select data-set="goal">${[10, 20, 30, 50, 80].map(n => opt(n, n + '問', s.settings.goal)).join('')}</select></label><label>画面の明るさ<select data-set="theme">${[['', '端末に合わせる'], ['light', '明るい'], ['dark', '暗い']].map(([v, n]) => opt(v, n, s.settings.theme)).join('')}</select></label></div>
      <div class="row"><button class="btn" data-act="export">記録をバックアップ</button><button class="btn" data-act="copyb">バックアップをコピー</button><button class="btn" data-act="import">読み込む</button><button class="btn" data-act="reset">記録を消す</button></div><div id="imp" hidden><textarea id="impt" rows="4" placeholder="バックアップの内容を貼り付け" aria-label="バックアップの内容"></textarea><div class="row"><input type="file" id="impf" accept=".json,application/json" aria-label="バックアップファイル"><button class="btn pri" data-act="doimport">統合する</button></div></div>
      <p class="lead">記録はこの端末のブラウザだけに保存されます。機種変更の前にバックアップしてください。${standalone() ? '' : ' <a href="#app">ホーム画面に追加する</a>'}</p><p class="cite">ほかのアプリ: <a href="https://kuresukunnnto.github.io/Moreira/">Lemma 数学</a>、<a href="https://kuresukunnnto.github.io/jiji-note/">Atlas 地歴公民</a>、<a href="https://kuresukunnnto.github.io/folio-english/">Folio 英語</a>、<a href="https://kuresukunnnto.github.io/kotonoha/">Kotonoha 国語</a>、<a href="https://kuresukunnnto.github.io/prism-rika/">Prism 理科基礎</a>。記録は別々に保存されます。</p><p class="cite">版 ${VER}　<button class="lkb" data-act="upd">新しい版があるか調べる</button></p></section>`
    : (nt === 'wrong' ? wL : fl).length ? `${nt === 'wrong' ? '<div class="row"><button class="btn pri" data-act="allwrong">まとめて解き直す</button></div>' : ''}<ul class="plist">${(nt === 'wrong' ? wL : fl).slice(0, 60).map(row).join('')}</ul>` : `<p class="empty">${nt === 'wrong' ? 'まちがえた問題は、正解するまでここに残ります。' : '演習中に星を押した問題が、ここに並びます。'}</p>`}</div>`;
}

/* ---------- さがす ---------- */
function search() {
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('さがす')}<input id="sq" class="sq" type="search" placeholder="例：暗号、2進法、配列、相関" aria-label="さがす言葉"></div></div><div class="wrap" id="sr"></div>`;
  const f = () => { const v = $('#sq').value.trim(), q = norm(v), r = $('#sr'); if (!q) { r.innerHTML = `<section><div class="chips">${['著作権', '暗号', '2進法', '画像', '配列', '探索', 'IPアドレス', '相関'].map(w => `<button class="chip" data-w="${w}">${w}</button>`).join('')}</div></section>`; return; } const has = s => norm(s.replace(/\*\*/g, '')).includes(q);
    const us = UNITS.filter(u => has(u.name) || u.pts.some(p => has(p[0]) || has(p[1])) || learn.texts(u.id).some(has)).slice(0, 10), ts = UNITS.flatMap(u => u.terms.map(t => ({ u, t }))).filter(({ t }) => has(t.n + t.alt.join(' ')) || (q.length > 1 && has(t.d))).sort((a, b) => has(b.t.n) - has(a.t.n)).slice(0, 16), ws = WAZA.filter(w => has(w.name) || has(w.cue)).slice(0, 6), xs = EX.filter(({ g }) => has(g.ex.q) || has(g.ex.a)).slice(0, 12), fg = Object.keys(FIGS).filter(k => has(FIGS[k].name) || has(FIGS[k].note)), hs = HARD.filter(x => has(x.q) || has(x.s)).slice(0, 6), ls = LABS.filter(x => has(x.t) || has(x.text)).slice(0, 8), sec = (n, h) => h ? `<section><h2>${n}</h2>${h}</section>` : '';
    r.innerHTML = sec('単元', us.length && `<p class="pre">${us.map(u => `<a class="l-${u.line}" href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${esc(u.name)}</a>`).join('')}</p>`) + sec('用語', ts.length && termList(ts, x => x.t)) + sec('図解', fg.length && fg.map(figBtn).join('')) + sec('奥の手', ws.length && `<div class="wzs">${ws.map(wzCard).join('')}</div>`) + sec('例題', xs.length && exRows(xs)) + sec('大問', ls.length && labRows(ls)) + sec('難問', hs.length && hardRows(hs)) || '<p class="empty">見つかりませんでした。短い言葉でさがしてみてください。</p>'; };
  $('#sq').oninput = f; $('#sr').onclick = e => { const w = e.target.closest('[data-w]'); if (w) { $('#sq').value = w.dataset.w; f(); } }; f(); $('#sq').focus();
}
function appPage() { main.innerHTML = head('ホーム画面に追加', 'アプリのように、アイコンから開けます') + `<div class="wrap">${installHTML()}</div>`; }

/* ---------- ルーター ---------- */
let prev = '', hist = [];
const TAB = [[/^(x|x-.*)$/, 'x'], [/^(w|w-.*)$/, 'w'], [/^(z|z-.*|gl|cmp)$/, 'z'], [/^stats/, 'stats'], [/^(drill|sprint.*|b|b-.*|calc|top|l-.*|weak|cards.*|mock.*)$/, 'drill'], [/^play/, '']];
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home'; if (prev === 'play' && h !== 'play') player.leave(); if (h !== prev) { hist.push(prev); hist = hist.slice(-30); } prev = h;
  main.onclick = main.oninput = main.onchange = main.onkeydown = null; document.body.classList.toggle('playing', h === 'play'); document.body.classList.toggle('redon', !!st().settings.red);
  const tab = (TAB.find(([r]) => r.test(h)) || [0, 'home'])[1]; $$('a', nav).forEach(a => a.setAttribute('aria-current', a.hash === '#' + tab ? 'page' : 'false'));
  const swap = to => { history.replaceState(null, '', '#' + to); hist.pop(); prev = to; }, i = h.indexOf('-'), [a, r] = i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)];
  if (h === 'play') player.render(main, go); else if (r && a === 'u') unit(r); else if (r && a === 'x') example(r); else if (r && a === 'w') wazaPage(r); else if (r && a === 'z') figView(r); else if (r && a === 'cards') cards(r);
  else if (r && a === 'b') { const [n, ...id] = r.split('-'); book(+n, id.join('-')); }
  else if (r && a === 'l') { const x = LABS.find(y => y.id === r); if (!x) return go('b-5'); swap('u-' + x.unit); setTab('u', 'go'); player.start({ title: '大問　' + x.t, back: 'u-' + x.unit, items: x.qs.map((_, j) => ({ k: `${x.unit}.l_${x.id}_${j + 1}`, seed: 500 })) }); }
  else if (r && a === 'sprint') { swap('drill'); startSprint(r); } else if (r && a === 'mock') { swap('drill'); drill(); askMock(r); }
  else ({ home, drill, stats, search, cards: () => cards(), x: examples, w: waza, z: figRoom, gl: glossary, cmp: compare, b: books, calc: calcPage, jr: jrPage, top: topPage, learn: () => learn.page(main), weak, plan: () => plan.page(main), app: appPage }[h] || home)();
  if (h !== 'play') scrollTo(0, 0);
}
addEventListener('hashchange', route);
const planGo = (g, id, u) => { if (g === 'review') review(); else if (g === 'cards') go('cards'); else if (g === 'unit') { if (!store.learned(u)) setTab('u', 'learn'); go('u-' + u); } else if (g.startsWith('hard:')) { const id2 = g.slice(5); player.start({ title: UNIT[id2].name + ' 仕上げ', back: 'home', plan: id, items: makeSet(unitKeys(UNIT[id2]), 15, [2, 3, 4]) }); } else if (g.startsWith('top:')) hardGo(g.slice(4), id); else if (g.startsWith('mock:')) askMock(g.slice(5)); else if (g.startsWith('lab:')) { const x = LABS.filter(y => y.kind === g.slice(4)).map(x => [x, x.qs.reduce((a, _, j) => a + store.bkMark(`${x.unit}.l_${x.id}_${j + 1}`, 0), 0) / x.qs.length, Math.random()]).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0][0]; player.start({ title: '大問　' + x.t, back: 'home', plan: id, items: x.qs.map((_, j) => ({ k: `${x.unit}.l_${x.id}_${j + 1}`, seed: 500 })) }); } };
document.addEventListener('click', async e => {
  const rb = e.target.closest('.redon .rs b'); if (rb) { rb.classList.toggle('op'); return; }
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset, press = s => $$(s).forEach(b => b.setAttribute('aria-pressed', b === t));
  if (d.plan) { if (await plan.click(d, planGo)) { const y = scrollY; prev === 'home' ? home() : plan.page(main); scrollTo(0, y); } return; }
  if (d.go) go(d.go); else if (d.learn) { setTab('u', 'learn'); go('u-' + d.learn); } else if (d.lq) learn.answer(t); else if (d.ldone) { store.learnDone(d.ldone); setTab('u', 'ex'); toast('読み終えた単元に印をつけました'); route(); setTab('u', ''); } else if (d.start) startUnit(d.start); else if (d.skill) { const { u, g } = GEN[d.skill]; player.start({ title: g.ex ? `${u.name}　例題` : `${u.name}　${g.name}`, back: ['stats', 'weak'].includes(prev) || /^[wx]-/.test(prev) ? prev : 'u-' + u.id, ...(g.count > 1 ? { more: { keys: [d.skill] } } : {}), items: [{ k: d.skill, seed: newSeed(d.skill) }] }); }
  else if (d.run) { loadProg(d.run); go('z-run'); }
  else if (d.mock) askMock(d.mock); else if (d.bgo) { const [i, id] = d.bgo.split('|'); startBook(+i, id); } else if (d.bg) { const [i, id, n] = d.bg.split('|'); startBook(+i, id, +n); }
  else if (d.cu) { cfg.units.has(d.cu) ? cfg.units.delete(d.cu) : cfg.units.add(d.cu); t.setAttribute('aria-pressed', cfg.units.has(d.cu)); } else if (d.all) { const us = byLine[d.all].map(u => u.id), on = us.every(u => cfg.units.has(u)); us.forEach(u => on ? cfg.units.delete(u) : cfg.units.add(u)); $$('[data-cu]').forEach(b => b.setAttribute('aria-pressed', cfg.units.has(b.dataset.cu))); }
  else if (d.cl) { const l = +d.cl; cfg.lv.has(l) && cfg.lv.size > 1 ? cfg.lv.delete(l) : cfg.lv.add(l); $$('[data-cl]').forEach(b => b.setAttribute('aria-pressed', cfg.lv.has(+b.dataset.cl))); } else if (d.cn) { cfg.n = +d.cn; press('[data-cn]'); }
  else if (d.nt) { nt = d.nt; stats(); } else if (d.tb) { const [n, v] = d.tb.split('|'); setTab(n, v); const y = scrollY, r = t.closest('.tabs'), top = r ? r.offsetTop : 0; route(); scrollTo(0, Math.min(y, top)); }
  else if (d.xl) { xl = d.xl; xu = ''; examples(); } else if (d.xu) { xu = d.xu; examples(); } else if (d.bl) { bl = d.bl; route(); } else if (d.tl) { tl = d.tl; topPage(); } else if (d.jr !== undefined) { store.setting('jr', !!d.jr); press('[data-jr]'); toast(d.jr ? '中学の土台を、ふだんの画面にも出します' : '中学の土台を、ふだんの画面から外しました'); } else if (d.cmp) { cs = d.cmp; compare(); } else if (d.calc !== undefined) { store.setting('calc', d.calc); press('[data-calc]'); toast('計算問題の出し方を変えました'); } else if (d.gs !== undefined) { gs = d.gs; glossary(); } else if (d.cs !== undefined) cards(d.cs);
  else if (d.xk) { const m = +d.m === store.exMark(d.xk) ? 0 : +d.m; store.markEx(d.xk, m); $$('[data-xk]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); }
  else if (d.wl !== undefined) { wl = d.wl; waza(); }
  else if (d.one) player.start({ title: nt === 'fav' ? 'お気に入り' : '解き直し', back: 'stats', items: [split(d.one)] }); else if (d.clear) { store.clearWrong(d.clear); stats(); } else if (d.unfav) { store.toggleFav(d.unfav); stats(); }
  else if (d.act) ({
    back: () => { let p = hist.pop(); while (p && (p === prev || p === 'play')) p = hist.pop(); go(p || 'home'); hist.pop(); }, review, weakgo: () => startWeak(), diag, sheet, print: () => print(),
    mocks: () => { go('drill'); setTimeout(() => $('#mocks')?.scrollIntoView(), 80); }, install: async () => { if (!await promptInstall()) appPage(); }, upd: () => check(true),
    red: () => { const on = !st().settings.red; store.setting('red', on); document.body.classList.toggle('redon', on); t.setAttribute('aria-pressed', on); $$('.rs b.op').forEach(b => b.classList.remove('op')); toast(on ? '太字を隠しました。押すと1つずつ見えます' : '赤シートを外しました'); },
    jrgo: () => player.start({ title: '中学の土台', back: 'jr', items: makeSet(byLine[JR].flatMap(unitKeys), 10) }), hardgo: () => hardGo(d.l),
    ten: () => player.start({ title: UNIT[d.u].name + ' 10問テスト', back: 'u-' + d.u, plan: st().plan ? 'u:' + d.u : undefined, items: makeSet(unitKeys(UNIT[d.u]), 10) }), custom: () => player.start({ title: '組み合わせ演習', back: 'drill', items: makeSet(cfgKeys(), cfg.n, [...cfg.lv]) }),
    allwrong: () => player.start({ title: '解き直し', back: 'stats', items: wrongs().slice(0, 20).map(split) }),
    export: () => saveFile(`cipher-joho-${store.today()}.json`, store.exportJSON()), copyb: () => copy(store.exportJSON()), import: () => { $('#imp').hidden = !$('#imp').hidden; }, doimport: async () => { try { const f = $('#impf').files[0]; store.importJSON(f ? await f.text() : $('#impt').value); theme(); stats(); toast('記録を統合しました'); } catch (x) { toast(x instanceof SyntaxError ? 'バックアップとして読めませんでした' : x.message); } },
    reset: async () => { if (await ask('この端末の、情報Ⅰの学習記録をすべて消しますか? 元には戻せません。', '消す')) { store.reset(); theme(); stats(); } }, flip: () => { cd.open = true; card(); }, c0: () => rate(false), c1: () => rate(true),
  }[d.act] || (() => {}))();
});
document.addEventListener('change', e => { if (e.target.dataset?.xsel !== undefined) { xm = +e.target.value; examples(); return; } const k = e.target.dataset?.set; if (!k) return; store.setting(k, k === 'goal' ? +e.target.value : e.target.value); theme(); });
onInstallChange(() => { if (prev === 'app') appPage(); else if (prev === 'home') home(); });
// Astrolabe の一括設定が変わっていたら、計画に写す。ほかの画面で変えてもどってきたときも同じ
const shared = () => { if (pull() && (prev === 'home' || (prev === 'plan' && !$('#pn')))) route(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) shared(); }); addEventListener('storage', e => { if (e.key === 'astrolabe-share-v1') shared(); });
pull(); theme(); route(); watch();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* オフライン機能なしで続行 */ });
