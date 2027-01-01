// 教材と、そこからつくる全部の問題の検査
import fs from 'node:fs'; import { ROOT, ok, done } from './load.mjs';
const B = await import('../js/core/bank.js'), F = await import('../js/ui/figs.js'), S = await import('../js/core/store.js'), { exec } = await import('../js/core/dncl.js');
const { UNITS, GEN, UNIT } = B, bold = (s, w) => ok((s.match(/\*\*/g) || []).length % 2 === 0, `${w} の太字が閉じていない: ${s.slice(0, 30)}`);
ok(new Set(UNITS.map(u => u.id)).size === UNITS.length, '単元のidが重複');
for (const u of UNITS) {
  ok(B.LINES[u.line] && u.pts.length >= 3 && u.terms.length >= 8 && u.ng.length >= 1 && u.xs.length >= 3, `${u.id} の項目が足りない`);
  ok(new Set(u.terms.map(t => t.n)).size === u.terms.length, `${u.id} の用語が重複`);
  for (const t of u.terms) ok(![t.n, ...t.alt].some(a => a.length > 1 && t.d.includes(a)), `${u.id}「${t.n}」の説明に答えが入っている`);
  for (const s of [...u.pts.flat(), ...u.ng, ...u.xs.flatMap(x => [x.q, x.a, ...x.w, x.g, x.s, x.n]), ...u.tabs.flatMap(t => t.rows.flat())]) bold(s, u.id);
  for (const t of u.tabs) ok(t.rows.every(r => r.length === t.cols.length + 1), `${u.id} の表「${t.name}」の列の数`);
  if (u.fig) ok(F.FIGS[u.fig] && F.FIGS[u.fig], `${u.id} の図解 ${u.fig}`);
}
for (const k in F.FIGS) ok(UNITS.some(u => u.fig === k || F.FIGS[k].unit === u.id), `図解 ${k} を使う単元がない`);
// 「学ぶ」: 全部の単元にあり、高校と中3の段には確認の問題がある。プログラムは書いてある結果と同じに動く
const { KISO } = await import('../js/data/kiso.js');
ok(UNITS.every(u => KISO[u.id]) && Object.keys(KISO).every(k => UNIT[k]), '「学ぶ」の単元');
for (const u of UNITS) { const K = KISO[u.id]; ok(K.steps.length >= 3 && K.sum.length >= 3 && K.goal && K.pre.every(x => UNIT[x]), `学ぶ ${u.id} の項目`);
  K.steps.forEach((s, i) => { const w = `学ぶ ${u.id} ${i + 1}`; ok(!!s.q === (u.line !== 'j' || s.g === '中3'), `${w} の確認の問題`); ok(u.line !== 'j' || s.g || u.id === 'j-pc', `${w} の学年`); ok(s.b.length, `${w} の本文`);
    for (const t of [s.h, ...s.b.flatMap(b => b.t === 'P' ? [] : [b.x, b.n || '']).flat(3), ...(s.q ? [s.q.q, s.q.a, ...s.q.w, s.q.s] : [])]) bold(t, w);
    if (s.q) ok(new Set([s.q.a, ...s.q.w]).size === 3 && !/番目の選択肢|[上下]の選択肢/.test(s.q.s), `${w} の選択肢`);
    for (const b of s.b) { if (b.t === 'F') ok(F.FIGS[b.x], `${w} の図解`); if (b.t === 'P') { const r = exec(b.x); ok(!r.err && r.out.join('\n') === b.o.join('\n'), `${w} のプログラム: ${r.err || r.out}`); } } }); }
// 全部の項目について、種(乱数)を変えて問題をつくる
for (const [k, { g }] of Object.entries(GEN)) for (let i = 0; i < g.count; i++) for (const s of g.calc || g.trace ? Array.from({ length: 60 }, (_, j) => 1 + j * 16) : [1, 333, 500, 998]) {
  const seed = i * 1000 + s, p = B.problem({ k, seed }), f = p.fields[0]; ok(p.q && p.hint && p.sol.every(Boolean) && !/undefined|NaN|Infinity/.test(JSON.stringify(p)), `${k}#${seed} の文`);
  if (f.type === 'choice') { ok(f.choices.length === 4 && new Set(f.choices).size === 4 && f.choices.every(Boolean), `${k}#${seed} の選択肢 ${f.choices}`); ok(B.grade(f.ans, f) === 'ok' && B.grade(String((+f.ans + 1) % 4), f) === 'ng', `${k}#${seed} の採点`); }
  if (g.calc === 'n') { const nm = c => c.replace(/\d+\.\d+/g, x => +x); ok(f.choices.filter(c => nm(c) === nm(f.choices[+f.ans])).length === 1, `${k}#${seed} に、正解と同じ大きさの選択肢がある ${f.choices}`); }
  if (f.type !== 'choice') ok([f.ans, ...f.alt].every(a => B.grade(a, f) === 'ok') && B.grade('ちがう答え', f) === 'ng', `${k}#${seed} の採点`);
  if (s === 333) ok(JSON.stringify(B.problem({ k, seed }).fields) === JSON.stringify(p.fields), `${k}#${seed} が毎回変わる`);
}
for (const c of ['', 'form', 'none']) {
  S.setting('calc', c);
  for (const m of B.MOCKS) for (let s = 1; s <= 30; s++) { const L = B.makeMock(m, s); ok(L.length === m.n && L.every(B.validItem), `模試 ${m.id} が${L.length}題(計算 ${c})`); ok(new Set(L.map(x => x.k + Math.floor(x.seed / 1000))).size === L.length, `模試 ${m.id} に同じ問題`); ok(L.every(x => c === '' || !x.k.includes('.n_')) && L.every(x => c !== 'none' || !x.k.includes('.f_')), `模試 ${m.id} の計算の設定 ${c}`); }
}
S.setting('calc', '');
for (const u of UNITS) u.line === 'j' ? ok(B.nextOf(u.id).length && B.nextOf(u.id).every(x => x && x.line !== 'j'), `${u.id} の先の単元`) : ok(B.baseOf(u.id).length, `${u.id} の土台になる中学の単元`);
// 選択肢は毎回ならべかわるので、解説で「2つ目の選択肢」のように位置で指さない
for (const x of [...UNITS.flatMap(u => u.xs), ...B.HARD]) if (!/\n[ab] /.test(x.q)) ok(!/[2-4]つ目は.*(重複|もれ)|番目の選択肢/.test(x.s), `解説が選択肢の位置を指している: ${x.s.slice(0, 30)}`);
ok(new Set(B.LABS.map(x => x.id)).size === B.LABS.length, '大問のidが重複');
for (const h of B.HARD) { ok(UNIT[h.unit] && UNIT[h.unit].line !== 'j', `満点の問題 ${h.unit}`); [h.q, h.a, ...h.w, h.g, h.s, h.n].forEach(s => { bold(s, h.unit); ok(s.length > 1 || /\d/.test(s), `満点の問題 ${h.unit} の空欄`); }); }
for (const { graph: g, id, table } of B.LABS) { ok(g || table || B.LABS.find(x => x.id === id).prog || B.LABS.find(x => x.id === id).text, `大問 ${id} の資料`); if (g?.lines) for (const l of g.lines) ok(l.p.every(([x, y], i) => x >= g.xr[0] && x <= g.xr[1] && y >= g.yr[0] && y <= g.yr[1]), `大問 ${id} のグラフのはみ出し`); if (table) ok(table.every(r => r.length === table[0].length), `大問 ${id} の表`); }
for (const w of B.WAZA) ok(UNIT[w.unit] && GEN[w.drill] && w.why.length >= 2, `奥の手 ${w.id}`);
// プログラム: 本文に出てくるものは全部読めて、答えは実際に動かした結果と合う
const codes = t => [...String(t).matchAll(/«(.*?)»/gs)].map(m => m[1].replace(/¶/g, '\n'));
for (const u of UNITS) for (const x of u.xs) for (const c of codes(x.q)) if (!/【/.test(c) && /表示する/.test(c) && /表示され/.test(x.q)) { const r = exec(c, { rnd: () => .5 }); ok(!r.err, `${u.id} のプログラム: ${r.err}`); const o = r.out.join(''), a = x.a.replace(/[\s、,・]/g, ''); if (!/乱数/.test(c) && /^[\d-]+$/.test(a) && /^[\d-]+$/.test(o)) ok(a === o, `${u.id} の答え ${x.a} と、動かした結果 ${o}`); }
for (const [n, c] of F.SAMPLES) ok(!exec(c).err && exec(c).out.length, `図解のプログラム「${n}」`);
// 大問のプログラム: 正解でうめると動き、まちがいの選択肢を1つでも入れると結果が変わる
for (const L of B.LABS.filter(x => x.prog)) {
  const bl = L.qs.filter(q => q[7]), fill = (k, v) => bl.reduce((s, q) => s.replaceAll(`【${q[7]}】`, q[7] === k ? v : q[2]), L.prog);
  const pass = src => L.tests.every(([head, out]) => { const l = src.split('\n'); head.forEach((h, i) => { l[i] = h; }); const r = exec(l.join('\n'), { limit: 5000 }); return !r.err && r.out.join('\n') === out; });
  ok(pass(fill()), `大問 ${L.id} の正解のプログラム`); for (const q of bl) for (const w of q[3]) ok(!pass(fill(q[7], w)), `大問 ${L.id} の【${q[7]}】は「${w}」でも正しく動く`);
  ok(bl.length > 1, `大問 ${L.id} の空欄`); ok(!/【/.test(fill()), `大問 ${L.id} の空欄がうまらない`);
}
// 模試のかたち: 100点・60分、大問の配点は2026年の本試験と同じ
for (const m of B.MOCKS) { const L = B.makeMock(m, 5); ok(L.reduce((a, x) => a + x.pt, 0) === 100, `模試 ${m.id} が100点にならない`); if (m.full) { const P = {}; L.forEach(x => { P[x.part] = (P[x.part] || 0) + x.pt; }); ok(m.min === 60 && JSON.stringify(P) === JSON.stringify({ 第1問: 20, 第2問A: 15, 第2問B: 15, 第3問: 25, 第4問: 25 }), `模試 ${m.id} の配点 ${JSON.stringify(P)}`); } }
ok(new Set(B.MOCKS.filter(m => /^m[1-5]$/.test(m.id)).flatMap(m => [...new Set(B.makeMock(m, 1).filter(x => x.k.includes('.l_')).map(x => B.GEN[x.k].g.lab.id))])).size === 20, '5回の模試で大問が重なっている');
// 図解の計算
const kai = [5, 3, 8, 1, 9, 2]; for (const k of ['bubble', 'select']) ok(F.sortSteps(k, kai).at(-1).A.join() === '1,2,3,5,8,9', k); ok(F.sortSteps('select', kai).at(-1).c === 15, '選択ソートの比較回数'); for (const v of [1, 9, 25]) ok(F.sortSteps('binary', [1, 4, 9, 16, 25], v).at(-1).t.includes('見つかった'), '二分探索'); ok(F.sortSteps('binary', [1, 4, 9], 5).at(-1).t.includes('見つからなかった'), '二分探索(ない)');
ok(F.caesar('XYZ A', 3) === 'ABC D' && F.caesar(F.caesar('HELLO', 7), 19) === 'HELLO', 'シーザー暗号');
const st = F.stats([1, 2, 3, 4, 5, 6, 7]); ok(st.mean === 4 && st.med === 4 && st.q1 === 2 && st.q3 === 6 && st.v === 4 && st.sd === 2, '代表値'); ok(F.stats([1, 2, 3, 4, 5, 6]).q1 === 2 && F.stats([1, 2, 3, 4, 5, 6]).q3 === 5, '四分位数');
ok(Math.abs(F.corr([[0, 1], [1, 3], [2, 5]]).r - 1) < 1e-9 && F.corr([[0, 1], [1, 3], [2, 5]]).a === 2 && F.corr([[0, 1], [1, 3], [2, 5]]).b === 1, '相関と回帰');
ok(JSON.stringify(F.queue([0, 1, 5], [3, 3, 3])) === '[[0,0,3,0],[1,3,6,2],[6,6,9,0]]', '待ち行列'); ok(F.size(256 * 256 * 24) === '196.6 kB' && F.size(80) === '80 ビット(10 バイト)', 'データ量');
// オフライン用の一覧に抜けがないか
const sw = fs.readFileSync(ROOT + 'sw.js', 'utf8'), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? walk(d + x.name + '/') : x.name.endsWith('.js') ? [d + x.name] : []);
for (const f of walk('js/')) ok(sw.includes(`"${f}"`), `sw.js に ${f} がない`);
for (const m of sw.match(/"[a-z0-9/_-]+\.(js|css|png|svg|webmanifest)"/g)) ok(fs.existsSync(ROOT + m.slice(1, -1)), `sw.js の ${m} がない`);
// 版の番号
const V = fs.readFileSync(ROOT + 'js/ui/update.js', 'utf8').match(/VER = '(.+?)'/)[1]; ok(JSON.parse(fs.readFileSync(ROOT + 'version.json', 'utf8')).v === V, 'update.js と version.json の版がちがう');
const mf = JSON.parse(fs.readFileSync(ROOT + 'manifest.webmanifest', 'utf8')); ok(mf.id === '/cipher-joho/' && [...mf.icons, ...mf.screenshots].every(x => fs.existsSync(ROOT + x.src)), 'manifest'); console.log(`${UNITS.length}単元、用語${UNITS.reduce((a, u) => a + u.terms.length, 0)}、例題${B.EX.length}、問題集${B.TOTAL}問、計算${B.CALC.length}型、トレース${B.TRACE.length}型、大問${B.LABS.length}、難問${B.HARD.length}`); done('教材');
