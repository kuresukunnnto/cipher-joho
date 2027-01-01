// 「学ぶ」の本文(kiso1〜5.js)を読みこむ。はじめて習う人が、上から読むだけでわかるように書く
//   @ id | 読み終えるとできること | 先に読むと楽な単元,単元(なければ -)
//   S 見出し(中学だけ「| 学年」をつける)   段の始まり。高校と中3の段には、最後に「?」が1つずつ
//   ただの文                               段落(**太字**は大事な言葉)
//   E 題 | 本文           具体例
//   R 始め > 次 > その次   流れ
//   C 列 // 列 | 値 // 値   表(空のますは何も書かない)
//   P プログラム | 出力      改行は ¶、出力の行は「 / 」で区切る。検査で実際に動かして照合する
//   F 図解のid | 見る所
//   ? 問い | 正解 | 誤答 // 誤答 | わけ
//   Z まとめ | まとめ …      単元の最後に1つ
import k1 from './kiso1.js'; import k2 from './kiso2.js'; import k3 from './kiso3.js'; import k4 from './kiso4.js'; import k5 from './kiso5.js';
const cells = s => s.split(/(?<=^|\s)\/\/(?=\s|$)/).map(x => x.trim());
export function parseKiso(...texts) {
  const out = {}; let u = null, s = null;
  texts.join('\n').split('\n').forEach((raw, i) => {
    const l = raw.trim(); if (!l) return; const bad = m => { throw new Error(`学ぶ${i + 1}行目: ${m}: ${l.slice(0, 50)}`); }, m = l.match(/^([@SERCPFZ?])\s+(.*)$/);
    if (!m) { if (!s) bad('段の前に文がある'); s.b.push({ t: 'p', x: l }); return; }
    const t = m[1], f = m[2].split(' | ').map(x => x.trim());
    if (t === '@') { if (f.length !== 3 || out[f[0]]) bad('単元の見出し'); u = out[f[0]] = { id: f[0], goal: f[1], pre: f[2] === '-' ? [] : f[2].split(','), steps: [], sum: [] }; s = null; return; }
    if (!u) bad('単元の前に項目がある');
    if (t === 'S') { s = { h: f[0], g: f[1] || '', b: [], q: null }; u.steps.push(s); return; }
    if (t === 'Z') { u.sum = f; s = null; return; }
    if (!s) bad('段の前に項目がある');
    if (t === 'E') { if (f.length !== 2) bad('Eは2項目'); s.b.push({ t, n: f[0], x: f[1] }); }
    else if (t === 'R') s.b.push({ t, x: m[2].split(' > ').map(x => x.trim()) });
    else if (t === 'C') { const R = m[2].split(/\s\|\s/).map(cells); if (R.length < 2 || R.some(r => r.length !== R[0].length)) bad('Cの列の数'); s.b.push({ t, x: R }); }
    else if (t === 'P') { if (f.length !== 2) bad('Pは2項目'); s.b.push({ t, x: f[0].replace(/¶/g, '\n'), o: f[1].split(' / ') }); }
    else if (t === 'F') { if (f.length !== 2) bad('Fは2項目'); s.b.push({ t, x: f[0], n: f[1] }); }
    else { const w = (f[2] || '').split(' // '); if (f.length !== 4 || w.length !== 2 || s.q) bad('?は4項目で、誤答は2つ'); s.q = { q: f[0], a: f[1], w, s: f[3] }; }
  });
  return out;
}
export const KISO = parseKiso(k1, k2, k3, k4, k5);
