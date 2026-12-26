// 共通テスト用プログラム表記を読んで、1行ずつ動かす(画面には依存しない)
// 字下げは、行の先頭の空白2つか「｜」「⎿」。表示するときは bars() が「｜」「⎿」をつける
// 関数の定義は、このアプリの書き方:  関数 名前(引数) を定義する: / 値 を返す
const LIMIT = 20000;
export class DnclError extends Error { constructor(m, line) { super(m); this.line = line; } }

/** 全角の記号や ≦ などを、決まった書き方にそろえる(「"」の中はそのまま) */
const half = s => s.split('"').map((p, i) => i % 2 ? p : p.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, ' ').replace(/≦/g, '<=').replace(/≧/g, '>=').replace(/≠/g, '!=').replace(/×/g, '*').replace(/、/g, ',')).join('"');
/** 1行を {depth, text, no} に分ける。空の行とコメントだけの行は動かさない */
export function lines(src) {
  return src.replace(/[“”]/g, '"').split('\n').map((raw, no) => { let s = raw.replace(/\t/g, '  '), d = 0, m; while ((m = s.match(/^(\s{0,2}[｜|⎿]|\s{2}|　)/))) { d++; s = s.slice(m[0].length); } return { depth: d, raw: s.trim(), text: half(s).replace(/#(?=(?:[^"]*"[^"]*")*[^"]*$).*$/, '').trim(), no }; });
}
/** 共通テストの見た目で、縦の線をつける */
export function bars(src) {
  const L = lines(src).filter(l => l.raw);
  return L.map((l, i) => { let b = ''; for (let d = 1; d <= l.depth; d++) { let k = i + 1; while (k < L.length && !L[k].text) k++; const n = L[k], end = !n || n.depth < d; b += end && !(n && n.depth === d - 1 && n.text.startsWith('そうで')) ? '⎿ ' : '｜ '; } return [b, l.raw]; });
}

// ---- 式 ----
const TOK = /\s*(?:(\d+(?:\.\d+)?)|"([^"]*)"|(\*\*|==|!=|<=|>=|[-+*/÷%<>()[\],])|([A-Za-z_\u3040-\u30ff\u4e00-\u9fff々ー][\w\u3040-\u30ff\u4e00-\u9fff々ー]*))/y;
function tokens(s, no) { const out = []; TOK.lastIndex = 0; while (TOK.lastIndex < s.length) { if (!s.slice(TOK.lastIndex).trim()) break; const p = TOK.lastIndex, m = TOK.exec(s); if (!m) throw new DnclError(`「${s.slice(p).trim().slice(0, 12)}」が読めません`, no); out.push(m[1] !== undefined ? ['n', +m[1]] : m[2] !== undefined ? ['s', m[2]] : m[3] ? ['o', m[3]] : /^(and|or|not)$/.test(m[4]) ? ['o', m[4]] : ['i', m[4]]); } return out; }
const LV = [['or'], ['and'], ['==', '!=', '<', '>', '<=', '>='], ['+', '-'], ['*', '/', '÷', '%']];
function parseExpr(s, no) {
  const T = tokens(s, no); let i = 0; const is = v => T[i] && T[i][0] === 'o' && T[i][1] === v, eat = v => { if (!is(v)) throw new DnclError(`「${v}」がたりません`, no); i++; };
  const list = end => { const a = []; if (!is(end)) { a.push(bin(0)); while (is(',')) { i++; a.push(bin(0)); } } eat(end); return a; };
  const bin = l => { if (l === 2 && is('not')) { i++; return ['not', bin(2)]; } if (l >= LV.length) return unary(); let a = bin(l + 1); while (T[i] && T[i][0] === 'o' && LV[l].includes(T[i][1])) { const op = T[i++][1]; a = ['bin', op, a, bin(l + 1)]; } return a; };
  const unary = () => { if (is('-')) { i++; return ['neg', unary()]; } const a = atom(); if (is('**')) { i++; return ['bin', '**', a, unary()]; } return a; };
  const atom = () => { const t = T[i++]; if (!t) throw new DnclError('式がとちゅうで終わっています', no); if (t[0] === 'n' || t[0] === 's') return ['lit', t[1]]; if (t[0] === 'o') { if (t[1] === '(') { const e = bin(0); eat(')'); return e; } if (t[1] === '[') return ['arr', list(']')]; throw new DnclError(`「${t[1]}」の位置がおかしいです`, no); }
    if (is('(')) { i++; return ['call', t[1], list(')')]; } if (is('[')) { i++; const x = list(']'); let e = ['idx', t[1], x]; while (is('[')) { i++; e[2].push(...list(']')); } return e; } return ['var', t[1]]; };
  const e = bin(0); if (i < T.length) throw new DnclError(`「${T[i][1]}」の前後がおかしいです`, no); return e;
}
/** かっこの外の「,」で分ける */
function commas(s) { const o = []; let d = 0, q = 0, b = ''; for (const c of s) { if (c === '"') q ^= 1; if (!q) { if ('(['.includes(c)) d++; if (')]'.includes(c)) d--; if (c === ',' && !d) { o.push(b); b = ''; continue; } } b += c; } o.push(b); return o.map(x => x.trim()); }

// ---- 文 ----
function stmt(t, no) {
  const E = s => parseExpr(s, no); let m;
  if ((m = t.match(/^もし(.+)ならば:$/))) return { k: 'if', c: E(m[1]) }; if ((m = t.match(/^そうでなくもし(.+)ならば:$/))) return { k: 'elif', c: E(m[1]) }; if (/^そうでなければ:$/.test(t)) return { k: 'else' };
  if ((m = t.match(/^(\w+)\s*を(.+?)から(.+?)まで(.+?)ずつ(増やし|減らし)(?:ながら|、)?(?:,)?繰り返す:$/))) return { k: 'for', v: m[1], a: E(m[2]), b: E(m[3]), s: E(m[4]), dn: m[5] === '減らし' };
  if ((m = t.match(/^(.+?)の間(?:,)?繰り返す:$/))) return { k: 'while', c: E(m[1].replace(/[（(]?$/, '')) };
  if ((m = t.match(/^関数\s*(.+?)\((.*?)\)\s*を定義する:$/))) return { k: 'def', n: m[1].trim(), p: m[2].split(',').map(x => x.trim()).filter(Boolean) };
  if (/:$/.test(t) || /繰り返す$|ならば$|なければ$/.test(t)) throw new DnclError('文の形が読めません(「:」や「から」「まで」をたしかめてください)', no);
  if ((m = t.match(/^(.+?)\s*を返す$/))) return { k: 'ret', e: E(m[1]) };
  if ((m = t.match(/^表示する\((.*)\)$/))) return { k: 'out', a: m[1].trim() ? commas(m[1]).map(E) : [] };
  if ((m = t.match(/^(\w+)\s*のすべての(?:値|要素)を(.+)にする$/))) return { k: 'fill', n: m[1], e: E(m[2]) };
  if ((m = t.match(/^(.+?)\s*を(.+?)(?:だけ)?(増やす|減らす)$/))) return { k: 'inc', t: E(m[1]), e: E(m[2]), dn: m[3] === '減らす' };
  if (/^[\w[\]+\-*/%÷(), ]+=(?!=)/.test(t)) return { k: 'set', a: commas(t).map(x => { const j = x.search(/[^=!<>]=(?!=)/); if (j < 0) throw new DnclError('代入の形が読めません', no); const L = E(x.slice(0, j + 1)); if (L[0] !== 'var' && L[0] !== 'idx') throw new DnclError('「=」の左には、変数か配列の1か所を書きます', no); return [L, E(x.slice(j + 2))]; }) };
  const e = E(t); if (e[0] === 'call') return { k: 'ex', e }; throw new DnclError(`「${t.slice(0, 14)}」は、命令として読めません`, no);
}
const BLOCK = new Set(['if', 'elif', 'else', 'for', 'while', 'def']);
export function parse(src) {
  const L = lines(src).filter(l => l.text); let i = 0;
  const block = d => { const out = []; while (i < L.length && L[i].depth >= d) { const l = L[i]; if (l.depth > d) throw new DnclError('字下げが深すぎます', l.no); const s = { ...stmt(l.text, l.no), no: l.no }; i++; if (BLOCK.has(s.k)) { s.body = block(d + 1); if (!s.body.length) throw new DnclError('この行の中身がありません。次の行を字下げしてください', l.no); }
    if (s.k === 'elif' || s.k === 'else') { const p = out.at(-1); if (!p || p.k !== 'if' || p.rest.at(-1)?.k === 'else') throw new DnclError('対応する「もし」がありません', l.no); p.rest.push(s); } else { if (s.k === 'if') s.rest = []; out.push(s); } } return out; };
  const P = block(0); if (i < L.length) throw new DnclError('字下げがおかしいです', L[i].no); return P;
}

// ---- 実行 ----
const show = v => Array.isArray(v) ? '[' + Array.from(v, x => x === undefined ? '' : show(x)).join(', ') + ']' : typeof v === 'boolean' ? (v ? '真' : '偽') : typeof v === 'number' ? String(+v.toFixed(10)) : String(v);
export { show };
/** 1行動かすたびに {no, vars, out} を返すジェネレーター。rnd は乱数() に使う */
export function* run(src, { rnd = Math.random, limit = LIMIT } = {}) {
  const P = parse(src), G = {}, F = {}, out = []; let n = 0, last = 0;
  const err = (m, no = last) => { throw new DnclError(m, no); };
  const num = v => typeof v === 'number' ? v : err('数ではないものを計算しようとしました');
  const FN = { '整数': x => Math.trunc(num(x)), '要素数': a => Array.isArray(a) ? a.length : err('要素数() には配列を入れます'), '乱数': (a, b) => a === undefined ? rnd() : a + Math.floor(rnd() * (b - a + 1)), '四捨五入': x => Math.round(num(x)), '最大値': (...a) => Math.max(...a.flat()), '最小値': (...a) => Math.min(...a.flat()) };
  const tick = (no, V) => { last = no; if (++n > limit) err('終わらない繰り返しになっているようです', no); return { no, vars: { ...G, ...V }, out: [...out] }; };
  function* ev(e, V) {
    const [k, a, b, c] = e;
    if (k === 'lit') return a; if (k === 'var') return a in V ? V[a] : a in G ? G[a] : err(`変数 ${a} に、まだ値が入っていません`);
    if (k === 'arr') { const o = []; for (const x of a) o.push(yield* ev(x, V)); return o; } if (k === 'neg') return -num(yield* ev(a, V)); if (k === 'not') return !(yield* ev(a, V));
    if (k === 'idx') { let v = a in V ? V[a] : a in G ? G[a] : err(`配列 ${a} が、まだありません`); for (const x of b) { const i = yield* ev(x, V); if (!Array.isArray(v)) err(`${a} は配列ではありません`); const d = v.def; if (!Number.isInteger(i) || i < 0 || (i >= v.length && d === undefined)) err(`${a}[${show(i)}] は、配列の範囲の外です(添字は0〜${v.length - 1})`); v = v[i] === undefined ? d ?? err(`${a}[${i}] に、まだ値が入っていません`) : v[i]; } return v; }
    if (k === 'call') { const A = []; for (const x of b) A.push(yield* ev(x, V)); if (F[a]) { const L = {}; F[a].p.forEach((p, i) => { L[p] = A[i] ?? err(`関数 ${a} の引数がたりません`); }); const back = last, r = yield* exec(F[a].body, L); last = back; return r?.v; } return FN[a] ? FN[a](...A) : err(`関数 ${a} がありません`); }
    if (a === 'and') return (yield* ev(b, V)) && (yield* ev(c, V)); if (a === 'or') return (yield* ev(b, V)) || (yield* ev(c, V));
    const x = yield* ev(b, V), y = yield* ev(c, V); if (a === '==') return x === y; if (a === '!=') return x !== y; if (a === '+' && (typeof x === 'string' || typeof y === 'string')) return show(x) + show(y); num(x); num(y); if ('/÷%'.includes(a) && y === 0) err('0で割ろうとしました');
    return { '+': x + y, '-': x - y, '*': x * y, '/': x / y, '÷': Math.floor(x / y), '%': x - y * Math.floor(x / y), '**': x ** y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[a];
  }
  function* put(t, v, V) { const S = V !== G && (t[1] in V || !(t[1] in G)) ? V : G; if (t[0] === 'var') { S[t[1]] = Array.isArray(v) ? copy(v) : v; return; } let a = S[t[1]] ??= []; if (!Array.isArray(a)) err(`${t[1]} は配列ではありません`); a = S[t[1]] = copy(a); for (let i = 0; i < t[2].length; i++) { const j = yield* ev(t[2][i], V); if (!Number.isInteger(j) || j < 0) err('添字は0以上の整数です'); if (i === t[2].length - 1) a[j] = v; else a = a[j] = a[j] ? copy(a[j]) : []; } }
  const copy = a => { const o = a.slice(); if (a.def !== undefined) o.def = a.def; return o; };
  function* exec(B, V) {
    for (const s of B) {
      if (s.k === 'def') { F[s.n] = s; continue; } last = s.no;
      if (s.k === 'set') { for (const [t, e] of s.a) yield* put(t, yield* ev(e, V), V); yield tick(s.no, V); }
      else if (s.k === 'inc') { const v = yield* ev(s.e, V); yield* put(s.t, num(yield* ev(s.t, V)) + (s.dn ? -v : v), V); yield tick(s.no, V); }
      else if (s.k === 'fill') { const a = Array.isArray(G[s.n]) ? G[s.n].map(() => 0) : [], v = yield* ev(s.e, V); a.fill(v); a.def = v; (s.n in V || V === G || !(s.n in G) ? V : G)[s.n] = a; yield tick(s.no, V); }
      else if (s.k === 'out') { let t = ''; for (const e of s.a) t += show(yield* ev(e, V)); out.push(t); yield tick(s.no, V); }
      else if (s.k === 'ex') { yield* ev(s.e, V); yield tick(s.no, V); } else if (s.k === 'ret') { const v = yield* ev(s.e, V); yield tick(s.no, V); return { v }; }
      else if (s.k === 'if') { let hit = null; for (const b of [s, ...s.rest]) { const c = b.k === 'else' || (yield* ev(b.c, V)); yield tick(b.no, V); if (c) { hit = b; break; } } if (hit) { const r = yield* exec(hit.body, V); if (r) return r; } }
      else if (s.k === 'while') { while (true) { last = s.no; const c = yield* ev(s.c, V); yield tick(s.no, V); if (!c) break; const r = yield* exec(s.body, V); if (r) return r; } }
      else if (s.k === 'for') { const a = num(yield* ev(s.a, V)), b = num(yield* ev(s.b, V)), d = num(yield* ev(s.s, V)); if (d <= 0) err('増やす数は、0より大きくします'); for (let i = a; s.dn ? i >= b : i <= b; i += s.dn ? -d : d) { yield* put(['var', s.v], i, V); yield tick(s.no, V); const r = yield* exec(s.body, V); if (r) return r; } }
    }
  }
  yield* exec(P, G); return { vars: G, out };
}
/** 最後まで動かす → {out, vars, steps} または {err, line} */
export function exec(src, o) { try { const g = run(src, o); let r, n = 0; while (!(r = g.next()).done) n++; return { ...r.value, steps: n }; } catch (e) { if (e instanceof DnclError) return { err: e.message, line: e.line, out: [] }; throw e; } }
