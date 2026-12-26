// 問題の台帳: 教材から問題を組み立て、単元・例題・計算・大問・模試を同じ形で取り出す(画面には依存しない)
import { UNITS, CALC, TRACE, LABS, KIND, LINKS, HARD, STEPS } from '../data/index.js';
import { WAZA, WAZA_BY_ID } from '../data/waza.js';
import { state, allow } from './store.js';
import { exec } from './dncl.js';
export { UNITS, WAZA, WAZA_BY_ID, LABS, KIND, CALC, TRACE, HARD };
export const LINES = { s: '情報社会', d: '情報デザイン', p: 'プログラミング', n: 'ネットワークとデータ', j: '中学の土台' };
/** 情報Ⅰの4分野。中学の土台は復習コース */
export const BASIC = ['s', 'd', 'p', 'n'], JR = 'j';
export const LV = ['', '基本', '標準', '発展', '満点'];
export const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));
export const byLine = Object.fromEntries(Object.keys(LINES).map(l => [l, UNITS.filter(u => u.line === l)]));
export const linksOf = id => LINKS.filter(([a, b]) => a === id || b === id).map(([a, b, t]) => [UNIT[a === id ? b : a], t]);
/** 高校の単元の土台になる、中学の単元 */
export const baseOf = id => Object.keys(STEPS).filter(j => STEPS[j].includes(id)).map(j => UNIT[j]);
/** 中学の単元の先にある、高校の単元 */
export const nextOf = id => (STEPS[id] || []).map(x => UNIT[x]);
export const cut = (s, n) => s.length > n ? s.slice(0, n) + '…' : s;

/** 同じ種(seed)からは、いつも同じ問題をつくる */
export function rng(seed) {
  let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, int: n => Math.floor(f() * n), shuffle: L => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } };
}
const choice = (r, ans, wrong) => { const c = r.shuffle([ans, ...wrong]); return { type: 'choice', choices: c, ans: String(c.indexOf(ans)) }; };

// ---- 用語の問題 ----
const names = t => [t.n, ...t.alt];
/** まちがいの選択肢にする用語。同じ種類のものを、同じ単元、近い単元、同じ科目の順に集める */
function rivals(u, t, r, n = 3) {
  const L = byLine[u.line], i = L.indexOf(u), seen = new Set(names(t)), out = [];
  const add = us => { for (const x of r.shuffle(us.flatMap(v => v.terms).filter(x => x !== t && x.c === t.c))) { if (out.length >= n) return; if (names(x).some(m => seen.has(m)) || t.d.includes(x.n)) continue; names(x).forEach(m => seen.add(m)); out.push(x); } };
  add([u]);
  for (let d = 1; out.length < n && d < L.length; d++) add([L[i - d], L[i + d]].filter(Boolean));
  if (out.length < n) for (const x of r.shuffle(u.terms.filter(x => x !== t && x.c !== t.c && !names(x).some(m => seen.has(m))))) { if (out.length >= n) break; out.push(x); }
  return out;
}
const line1 = t => `**${t.n}**${t.alt.length ? `(${t.alt.join('、')})` : ''}…${t.d}`;
const TK = { s: '機器・しくみなど', k: '用語', h: '技術・方法など', b: '問題・脅威など', p: '制度・規格など' };
const G = {
  t: { name: '説明から用語を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `次の説明にあてはまる${TK[t.c]}はどれか。\n**${t.d}**`, fields: [choice(r, t.n, w.map(x => x.n))], hint: `${u.name}の用語です。説明の中の、場所やはたらきを表す言葉に注目しましょう。`, sol: [line1(t), 'ほかの選択肢: ' + w.map(line1).join('　')] }; } },
  d: { name: '用語から説明を選ぶ', lv: 1, n: u => u.terms.length, make(u, i, r) { const t = u.terms[i], w = rivals(u, t, r); return { q: `「${t.n}」の説明として正しいものはどれか。`, fields: [choice(r, t.d, w.map(x => x.d))], hint: 'ほかの3つは、別の用語の正しい説明です。何の説明かを言い当てながら消していきましょう。', sol: [line1(t), ...w.map(x => '別の用語の説明: ' + line1(x))] }; } },
  w: { name: '用語を書く', lv: 2, n: u => u.terms.length, make(u, i) { const t = u.terms[i]; return { q: `次の説明にあてはまる${TK[t.c]}を書きなさい。\n**${t.d}**`, fields: [{ type: 'text', ans: t.n, alt: t.alt }], hint: `${t.n.replace(/[・=]/g, '').length}文字で、「${t.n[0]}」から始まります。`, sol: [line1(t)] }; } },
  o: { name: '順番に並べる', lv: 2, n: u => u.ords.length, make(u, i, r) {
    const { name, s } = u.ords[i], M = 'アイウエ', idx = r.shuffle(s.map((_, j) => j)).slice(0, 4), S = [...idx].sort((a, b) => a - b), key = L => L.map(j => M[idx.indexOf(j)]).join(' → '), ans = key(S), w = new Set();
    for (const [a, b] of r.shuffle([[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]])) { if (w.size >= 3) break; const x = [...S]; [x[a], x[b]] = [x[b], x[a]]; w.add(key(x)); }
    return { q: `次のア〜エを「${name}」の順に並べたものはどれか。`, list: idx.map(j => s[j]), fields: [choice(r, ans, [...w])], hint: '「前のものがないと起こらない」ものを後ろに置きます。確実な2つの順番だけでも、選択肢はしぼれます。', sol: [`${name}: ${s.map(x => `**${x}**`).join(' → ')}`] }; } },
  c: { name: '2つの文の正誤', lv: 3, n: u => Math.floor(u.terms.length / 2), make(u, i, r) {
    const T = u.terms, a = T[i], b = T[i + Math.floor(T.length / 2)], C = ['a正 b正', 'a正 b誤', 'a誤 b正', 'a誤 b誤'], st = t => { const ok = r.f() < .5, x = ok ? t : rivals(u, t, r, 1)[0]; return { ok, x, t, s: `「${t.n}」とは、「${x.d}」のことである。` }; }, A = st(a), B = st(b), k = (A.ok ? 0 : 2) + (B.ok ? 0 : 1);
    return { q: `次のa、bの正誤の組み合わせとして正しいものはどれか。\na ${A.s}\nb ${B.s}`, fields: [{ type: 'choice', choices: C, ans: String(k) }], hint: '1文ずつ、「この説明は本当は何のことか」を言ってから判断しましょう。', sol: [`答えは **${C[k]}**。`, ...[['a', A], ['b', B]].map(([n, x]) => x.ok ? `${n}は正しい。` : `${n}は誤り。これは「${x.x.n}」の説明。正しくは ${line1(x.t)}`)] }; } },
};
/** 例題・計算・大問の型 */
const exGen = (x, i) => ({ id: 'x' + (i + 1), ex: x, lv: x.lv, name: cut(x.q.replace(/\*\*|[「」]/g, ''), 34), count: 1, make: (u, _, r) => ({ q: x.q, fields: [choice(r, x.a, x.w)], hint: x.g, sol: [x.s], warn: x.n, guide: x.g }) });
const uniq3 = (ans, w) => [...new Set(w)].filter(x => x !== ans).slice(0, 3);
/** 計算は、同じ数字の問題から「式を選ぶ」と「答えを出す」の2つをつくる。calc は 'f' 式 / 'n' 答え */
const calcGens = c => { const f = { id: 'f_' + c.id, calc: 'f', lv: 2, name: '式を立てる: ' + c.name, count: 4, make: (u, i, r) => { let p; do p = c.make(r); while (!p.form); return { q: `${p.q}\n**答えを求める式**として正しいものを選びなさい(計算はしなくてよい)。`, fields: [choice(r, p.form, p.formW)], hint: p.tip, sol: [`正しい式: **${p.form}**`, ...p.steps] }; } };
  const n = { id: 'n_' + c.id, calc: 'n', lv: 3, name: '計算: ' + c.name, count: 4, make: (u, i, r) => { const p = c.make(r); return { q: p.q, fields: [choice(r, p.ans, uniq3(p.ans, p.wrong))], hint: p.tip, sol: p.steps }; } }; return Array.from({ length: 9 }, (_, i) => c.make(rng(i)).form).some(Boolean) ? [f, n] : [n]; };
/** トレース: プログラムを実際に動かして、正しい答えを求める */
const traceGen = t => ({ id: 'k_' + t.id, trace: t, lv: 2, name: 'トレース: ' + t.name, count: 4, make: (u, i, r) => { const p = t.make(r), v = exec(p.code).out.join(''), w = uniq3(v, [...p.wrong(t.arr ? v : +v).map(String), ...(t.arr ? [] : [+v + 5, +v + 7, +v + 9].map(String))].filter(x => t.arr || +x >= 0)); return { q: `次のプログラムで表示されるものはどれか。«${p.code}»`, code: p.code, fields: [choice(r, v, w)], hint: p.tip, sol: [...p.steps, `答えは **${v}**。`] }; } });
const labGens = L => L.qs.map(([lv, q, a, w, g, s, n], j) => ({ id: `l_${L.id}_${j + 1}`, lab: L, lv, name: `大問: ${L.t}(${j + 1})`, count: 1, make: (u, _, r) => ({ lab: L, q, fields: [choice(r, a, w)], hint: g, sol: [s], warn: n }) }));
const hardGen = x => ({ id: x.id, hard: x, lv: 4, name: '満点: ' + cut(x.q.replace(/\n/g, ' '), 30), count: 1, make: (u, _, r) => ({ q: x.q, fields: [choice(r, x.a, x.w)], hint: x.g, sol: [x.s], warn: x.n }) });
UNITS.forEach(u => {
  u.calc = CALC.filter(c => c.unit === u.id); u.trace = TRACE.filter(c => c.unit === u.id); u.labs = LABS.filter(l => l.unit === u.id); u.hard = HARD.filter(h => h.unit === u.id);
  u.gens = [...Object.entries(G).filter(([, g]) => g.n(u) > 0).map(([id, g]) => ({ id, name: g.name, lv: g.lv, count: g.n(u), make: g.make })), ...u.xs.map(exGen), ...u.calc.flatMap(calcGens), ...u.trace.map(traceGen), ...u.labs.flatMap(labGens), ...u.hard.map(hardGen)];
});
export const GEN = {}; UNITS.forEach(u => u.gens.forEach(g => { GEN[u.id + '.' + g.id] = { u, g }; }));
export const COUNT = Object.values(GEN).reduce((a, { g }) => a + g.count, 0);
/** 例題の通し番号。科目ごとに1から */
export const EX = []; export const EXNO = {};
{ const c = {}; UNITS.forEach(u => u.gens.filter(g => g.ex).forEach(g => { const k = u.id + '.' + g.id, no = c[u.line] = (c[u.line] || 0) + 1; EXNO[k] = no; EX.push({ k, u, g, no }); })); }
export const wazaOf = k => WAZA.filter(w => w.drill === k);
export const wazaUnit = id => WAZA.filter(w => w.unit === id);

/** 種(seed)は「項目番号*1000+乱数」。まだ解いていない項目と、まちがえた項目を多めに選ぶ */
export function newSeed(k, avoid = []) {
  const n = GEN[k]?.g.count || 1, bk = state().bk[k] || {}, W = Array.from({ length: n }, (_, i) => avoid.includes(i) ? 0.001 : bk[i] === 2 ? .25 : bk[i] === 1 ? 2 : 1.2);
  let x = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < n - 1 && (x -= W[i]) > 0) i++; return i * 1000 + 1 + Math.floor(Math.random() * 998);
}
export const itemOf = seed => Math.floor(seed / 1000);
export const valid = k => !!GEN[k];
export const validItem = ({ k, seed }) => valid(k) && itemOf(seed) < GEN[k].g.count;
export function problem({ k, seed }) {
  const { u, g } = GEN[k], i = itemOf(seed); if (!(i < g.count)) throw new Error(`${k} に項目${i}はない`);
  return { ...g.make(u, i, rng(seed)), u, name: g.ex ? '例題' + EXNO[k] : g.hard ? '難問' : g.name, lv: g.lv };
}

// ---- 採点 ----
export const norm = s => String(s).normalize('NFKC').replace(/[\s・･=＝゠\-‐‑–—~〜「」『』“”"'()（）.,、。]/g, '').toLowerCase();
/** 答えの判定 'ok' | 'ng' | 'err'(空欄) */
export function grade(v, f) {
  if (v === '' || v == null) return 'err'; if (f.type === 'choice') return String(v) === f.ans ? 'ok' : 'ng';
  const a = norm(v); if (!a) return 'err'; return [f.ans, ...(f.alt || [])].some(x => norm(x) === a) ? 'ok' : 'ng';
}

/** 苦手・復習時期・レベルを考えて次の問題を選ぶ。計算を出すかどうかは設定に従う(ただし計算だけを選んだときは出す) */
export function choose(keys, lvs, prev) {
  const sk = state().skills, now = Date.now(), A = keys.filter(k => GEN[k]); let ks = A.filter(k => allow(GEN[k].g)); if (!ks.length) ks = A; const L = ks.filter(k => !lvs || lvs.includes(GEN[k].g.lv)); if (L.length) ks = L; if (ks.length > 1) ks = ks.filter(k => k !== prev);
  const w = ks.map(k => { const s = sk[k], g = GEN[k].g, b = /^[tdwc]$/.test(g.id) ? 2.2 : g.id === 'o' ? 1 : .8; return b * (!s ? 1.2 : 0.35 + (1 - s.s) * 1.4 + (s.due <= now ? 0.6 : 0)); }); let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ks.length; i++) if ((x -= w[i]) <= 0) return ks[i]; return ks[ks.length - 1];
}
export const unitKeys = u => u.gens.map(g => u.id + '.' + g.id);
/** n問の組。同じ項目が2回出ないようにする */
export function makeSet(keys, n, lvs) {
  const out = [], seen = new Set(); let prev = null;
  for (let i = 0; i < n; i++) { let it = null; for (let t = 0; t < 30; t++) { const k = choose(keys, lvs, prev), seed = newSeed(k), u = GEN[k], id = /^[tdw]$/.test(u.g.id) ? u.u.id + '#' + itemOf(seed) : k + '#' + itemOf(seed); if (!seen.has(id) || t === 29) { seen.add(id); it = { k, seed }; break; } } out.push(it); prev = it.k; }
  return out;
}

// ---- 模試のかたち ----
const item = (k, j, r) => ({ k, seed: j * 1000 + 1 + r.int(998) }), order = L => L.sort((a, b) => UNITS.indexOf(GEN[a.k].u) - UNITS.indexOf(GEN[b.k].u));
/** 条件に合う種類から、単元がばらけるようにn問 */
function pick(r, line, n, ok, seen = new Set()) {
  const us = r.shuffle(byLine[line]).filter(u => u.gens.some(ok)), out = [];
  for (let i = 0; us.length && out.length < n && i < n * 20; i++) { const u = us[i % us.length], ks = u.gens.filter(ok), g = ks[r.int(ks.length)], j = r.int(g.count), id = u.id + g.id + '#' + j; if (seen.has(id)) continue; seen.add(id); out.push(item(u.id + '.' + g.id, j, r)); } return out;
}
const labItems = (x, r) => x.qs.map((_, j) => item(`${x.unit}.l_${x.id}_${j + 1}`, 0, r));
/** 合計点を小問に割りふる。余りは、あとの小問に1点ずつ */
const share = (L, pt, part) => { const b = Math.floor(pt / L.length), x = pt - b * L.length; return L.map((it, i) => ({ ...it, pt: b + (i >= L.length - x ? 1 : 0), part })); };
const kind = k => LABS.filter(x => x.kind === k);
/** 第1問: 4分野からの小問10題。計算は、設定に従って2題まで */
function part1(r) { const seen = new Set(), c = state().settings.calc, calc = c === 'none' ? [] : pick(r, 'd', 1, g => g.calc === (c === 'form' ? 'f' : 'n'), seen); return [...order([...pick(r, 's', 3, g => g.ex, seen), ...pick(r, 'd', 3 - calc.length, g => g.ex, seen), ...pick(r, 'p', 2, g => g.ex, seen), ...pick(r, 'n', 2, g => g.ex, seen)]), ...calc]; }
/** 本番と同じ構成。第1問20点、第2問A・B 15点ずつ、第3問25点、第4問25点 */
const full = (r, first, a, b, p, d) => [...share(first, 20, '第1問'), ...share(labItems(a, r), 15, '第2問A'), ...share(labItems(b, r), 15, '第2問B'), ...share(labItems(p, r), 25, '第3問'), ...share(labItems(d, r), 25, '第4問')];
const SETS = [['lib', 'dots', 'seat', 'drink'], ['shop', 'alarm', 'caesar', 'box'], ['fix', 'soundq', 'rank', 'sleep'], ['ticket', 'regi', 'bsea', 'move'], ['poster', 'parity', 'pack', 'open']], byId = id => LABS.find(x => x.id === id);
const mark = L => share(L, 100, '');
const FULLN = 34, one = r => k => r.shuffle(kind(k))[0];
/** 模試。fixed は毎回同じ大問(回数つき)。得点は1題ごとの pt で数え、満点は100点 */
export const MOCKS = [
  ...SETS.map((s, i) => ({ id: 'm' + (i + 1), full: 1, name: `共通テスト型 第${i + 1}回`, lines: BASIC, note: '本番と同じ4大問・100点', n: FULLN, min: 60, make: r => full(r, part1(rng(101 + i)), ...s.map(byId)) })),
  { id: 'm0', full: 1, name: '共通テスト型 おまかせ', lines: BASIC, note: '大問の組み合わせが毎回変わる', n: FULLN, min: 60, make: r => full(r, part1(r), ...['A', 'B', 'P', 'D'].map(one(r))) },
  { id: 'q1', name: '第1問だけ', lines: BASIC, note: '4分野の小問。知識の点検に', n: 20, min: 20, make: r => { const a = part1(r), b = part1(r).filter(x => !a.some(y => y.k === x.k)), seen = new Set([...a, ...b].map(x => x.k)), L = [...a, ...b]; for (const x of r.shuffle(EX.filter(e => e.u.line !== JR))) { if (L.length >= 20) break; if (!seen.has(x.k)) L.push(item(x.k, 0, r)); } return mark(order(L.slice(0, 20))); } },
  { id: 'q3', name: '第3問だけ', lines: ['p'], note: 'プログラミングの大問を2つ', n: 14, min: 30, make: r => mark(r.shuffle(kind('P')).slice(0, 2).flatMap(x => labItems(x, r))) },
  { id: 'q4', name: '第4問だけ', lines: ['n'], note: 'データの活用の大問を2つ', n: 14, min: 28, make: r => mark(r.shuffle(kind('D')).slice(0, 2).flatMap(x => labItems(x, r))) },
  { id: 'h', name: '満点ねらい', lines: BASIC, note: '組み合わせて考える難問だけ', n: 12, min: 25, make: r => { const seen = new Set(); return mark(order(BASIC.flatMap(l => pick(r, l, 3, g => !!g.hard, seen)))); } },
  { id: JR, name: '中学の土台 実力テスト', lines: [JR], note: '1単元から2題ずつ。弱い所がわかる', n: byLine.j.length * 2, min: 20, make: r => mark(byLine.j.flatMap(u => r.shuffle(u.gens.filter(g => g.ex)).slice(0, 2).map(g => item(u.id + '.' + g.id, 0, r)))) },
];
export const makeMock = (m, seed) => m.make(rng(seed));
/** 60秒ダッシュ。すぐ答えられる四択だけを使う */
export const SPRINT = Object.fromEntries(Object.entries(LINES).map(([l, n]) => [l, [n + 'の用語', byLine[l].map(u => u.id + '.t')]]));

// ---- 問題集(番号つき) ----
export const BOOKS = [
  { id: 1, name: '基礎', mark: '白', note: '説明を読んで用語を選ぶ。まずはここから全部', ok: g => g.id === 't' },
  { id: 2, name: '標準', mark: '黄', note: '用語を書く、順番に並べる', ok: g => g.id === 'w' || g.id === 'o' },
  { id: 3, name: '発展', mark: '青', note: '正誤とその理由。第1問で差がつく問題', ok: g => !!g.ex || g.id === 'd' || g.id === 'c' },
  { id: 4, name: '計算', mark: '赤', note: '計算と、プログラムを1行ずつ追うトレース', ok: g => !!g.calc || !!g.trace },
  { id: 5, name: '大問', mark: '黒', note: '共通テスト型の大問。プログラムやデータを読む', ok: g => !!g.lab },
  { id: 6, name: '満点', mark: '金', note: '2つ以上の知識を組み合わせる難問', ok: g => !!g.hard },
];
/** 1冊の1単元分 [{k, i}]。i は項目番号なので、教材を足しても記録はずれない */
export const pages = (b, uid) => UNIT[uid].gens.filter(b.ok).flatMap(g => Array.from({ length: g.count }, (_, i) => ({ k: uid + '.' + g.id, i })));
export const bookItem = p => ({ k: p.k, seed: p.i * 1000 + 500 });
export const TOTAL = BOOKS.reduce((a, b) => a + UNITS.reduce((c, u) => c + pages(b, u.id).length, 0), 0);
