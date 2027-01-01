// 「学ぶ」の画面。はじめて習う単元を、上から読みながら、その場で確かめていく
import { $, esc, rich, codeHTML, icon } from './dom.js';
import { UNIT, LINES, BASIC, byLine } from '../core/bank.js';
import { KISO } from '../data/kiso.js';
import * as store from '../core/store.js';
import { tableHTML } from './player.js';
import { FIGS } from './figs.js';

/** 選択肢のならび。段ごとに決まっていて、開き直しても変わらない */
export function order(id, i) { let h = i * 7 + 3; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; return [[0, 1, 2], [1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [2, 1, 0]][h % 6]; }
const choices = q => [q.a, ...q.w];
const block = b => ({
  p: () => `<p>${rich(b.x)}</p>`,
  E: () => `<div class="lx"><b>例　${esc(b.n)}</b><p>${rich(b.x)}</p></div>`,
  R: () => `<ol class="lf">${b.x.map(x => `<li>${rich(x)}</li>`).join('')}</ol>`,
  C: () => tableHTML(b.x),
  P: () => `<div class="lp">${codeHTML(b.x)}<div class="lo"><span>実行結果</span><samp>${b.o.map(esc).join('<br>')}</samp></div><button class="btn" data-run="${esc(b.x)}">${icon('run')}プログラムを動かす</button></div>`,
  F: () => `<a class="mapb" href="#z-${b.x}">${icon('run')}<span><b>さわって確かめる: ${esc(FIGS[b.x].name)}</b><span>${esc(b.n)}</span></span>${icon('right')}</a>`,
})[b.t]();
const why = (q, ok) => `<b>${ok ? '正解!' : 'おしい!'}</b>${ok ? '' : `<span>正解は「${rich(q.a)}」</span>`}<p>${rich(q.s)}</p>`;
function quiz(id, i, q) {
  const m = store.learnMark(id, i), C = choices(q);
  return `<div class="lq"><p class="lqh">確認</p><p class="lqq">${rich(q.q)}</p><div class="lqc">${order(id, i).map(j => `<button data-lq="${id}|${i}|${j}" class="${m === 2 && !j ? 'ok' : ''}">${rich(C[j])}</button>`).join('')}</div><div class="lqa${m === 2 ? ' ok' : ''}" role="status">${m === 2 ? why(q, true) : ''}</div></div>`;
}
const dots = (id, K) => K.steps.map((s, i) => `<li${s.q ? ` class="m${store.learnMark(id, i)}"` : ''}><button data-lto="${i}"><i>${i + 1}</i><span>${esc(s.h)}</span></button></li>`).join('');

export function html(u) {
  const K = KISO[u.id], pre = K.pre.filter(x => !store.learned(x)), nq = K.steps.filter(s => s.q).length;
  return `<div class="lrnp"><div class="lgoal"><p>${esc(K.goal)}</p><small>はじめてでも、上から読めばわかるように書いてあります。${nq ? `確認の問題は${nq}問。まちがえても大丈夫です。` : '読む説明だけの単元です。'}</small></div>
    ${pre.length ? `<p class="lpre">先に読むと楽な単元: ${pre.map(x => `<a class="l-${UNIT[x].line}" href="#u-${x}">${esc(UNIT[x].name)}</a>`).join('、')}</p>` : ''}
    <ol class="ltoc">${dots(u.id, K)}</ol>
    ${K.steps.map((s, i) => `<section class="ls" id="ls${i}"><h2><i>${i + 1}</i><span>${s.g ? `<small>${esc(s.g)}</small>` : ''}${esc(s.h)}</span></h2>${s.b.map(block).join('')}${s.q ? quiz(u.id, i, s.q) : ''}</section>`).join('')}
    <section class="lsum"><h2>この単元のまとめ</h2><ul>${K.sum.map(x => `<li>${rich(x)}</li>`).join('')}</ul></section>
    <div class="row">${store.learned(u.id) ? '<button class="btn pri" data-tb="u|ex">例題へ進む</button>' : `<button class="btn pri" data-ldone="${u.id}">読み終えた。例題へ</button>`}<button class="btn" data-tb="u|read">要点だけ見直す</button></div>${nextLink(u)}</div>`;
}
const nextLink = u => { const a = byLine[u.line], n = a[a.indexOf(u) + 1]; return n ? `<p class="lpre">次に学ぶ単元: <a class="l-${n.line}" href="#" data-learn="${n.id}">${esc(n.name)}</a></p>` : ''; };
/** 確認の問題に答えたとき。まちがえたら、もう一度選べる */
export function answer(btn) {
  const [id, i, j] = btn.dataset.lq.split('|'), q = KISO[id].steps[+i].q, ok = j === '0', box = btn.closest('.lq'), a = box.querySelector('.lqa');
  box.querySelectorAll('button').forEach(b => { b.className = b.dataset.lq.endsWith('|0') ? 'ok' : b === btn ? 'ng' : ''; });
  a.className = 'lqa' + (ok ? ' ok' : ' ng'); a.innerHTML = why(q, ok); store.learnQ(id, i, ok); const d = $('.ltoc').children[+i]; d.className = ok ? 'm2' : 'm1';
}
/** 検索で使う文 */
export const texts = id => KISO[id].steps.flatMap(s => [s.h, ...s.b.filter(b => b.t === 'p' || b.t === 'E').map(b => b.x)]);

/* ---------- 基礎から学ぶコース ---------- */
const all = () => BASIC.flatMap(l => byLine[l]), nextOf = () => all().find(u => !store.learned(u.id)), count = L => L.filter(u => store.learned(u.id)).length;
export function homeCard() {
  const n = nextOf(), c = count(all()), T = all().length;
  return `<a class="mapb lhome" href="#learn">${icon('note')}<span><b>基礎から学ぶ</b><span>${n ? `${c ? `${c} / ${T}単元　次は「${esc(n.name)}」` : 'はじめて習う人のための、読んでわかる説明'}` : `${T}単元をすべて読み終えました`}</span></span>${icon('right')}</a>`;
}
export function page(el) {
  const n = nextOf(), A = all(), row = u => `<li class="l-${u.line}${store.learned(u.id) ? ' dn' : ''}"><a href="#" data-learn="${u.id}"><b>${esc(u.name)}</b><span>${esc(KISO[u.id].goal)}</span></a><em>${store.learned(u.id) ? '読んだ' : ''}</em></li>`;
  el.innerHTML = `<div class="phead"><div class="wrap"><h1>基礎から学ぶ</h1><p>${A.length}単元のうち${count(A)}単元を読み終えました</p></div></div><div class="wrap"><section><h2>進め方</h2><p>上から順に読めば、予備知識なしで情報Ⅰを1周できます。短い説明を読み、その場で確認の問題に答え、終わったら例題へ進みましょう。</p>${n ? `<div class="row"><button class="btn pri" data-learn="${n.id}">${count(A) ? '続き' : '最初'}から: ${esc(n.name)}</button></div>` : ''}</section>
    ${BASIC.map(l => `<section><h2>${LINES[l]}<small>${count(byLine[l])} / ${byLine[l].length}</small></h2><ol class="lcourse">${byLine[l].map(row).join('')}</ol></section>`).join('')}
    <section><h2>中学の土台</h2><p>わからない言葉や計算が出てきたら、ここに戻ってください。中3の内容は確認の問題つき、中2までは読む説明だけです。</p><ol class="lcourse">${byLine.j.map(row).join('')}</ol></section></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-lto]'); if (b) $('#ls' + b.dataset.lto)?.scrollIntoView({ behavior: 'smooth' }); if (e.target.closest('a[data-learn]')) e.preventDefault(); });
