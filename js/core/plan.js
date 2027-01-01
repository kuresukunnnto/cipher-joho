// 学習計画。試験日・分野・1日に使える時間から、その日の課題を毎回計算する(画面には依存しない)
import { byLine, UNIT, LINES, JR, KIND } from './bank.js';
import { state, today, dueSkills, wrongList, mastery, learned } from './store.js';
const DAY = 864e5, at = s => new Date(s + 'T00:00:00').getTime();
export const daysLeft = (p, now = new Date()) => Math.max(0, Math.round((at(p.date) - at(today(now))) / DAY));
/** 進める順。中学の土台を入れたときは、それを先に終わらせる。高校の分野は、残りの多いものから交互に */
export const planUnits = p => { const Q = p.subs.filter(l => l !== JR).map(l => [...byLine[l]]), out = p.subs.includes(JR) ? byLine[JR].map(u => u.id) : []; while (Q.some(q => q.length)) { const q = Q.filter(x => x.length).sort((a, b) => b.length - a.length)[0]; out.push(q.shift().id); } return out; };
/** 1周目が終わったとみなす単元 */
export const doneUnit = (p, id) => !!(p.done || {})['u:' + id];
/** いまの時期 0=通史 1=問題演習 2=仕上げ */
export function phase(p, now = new Date()) { const left = planUnits(p).filter(u => !doneUnit(p, u)).length, d = daysLeft(p, now); return d <= 14 ? 2 : left ? 0 : 1; }
export const PHASE = [['全範囲を1周', '新しい単元を進めながら、前にやった所を忘れないうちに復習します。'], ['問題演習', '1周目で弱かった単元を、発展・計算・共通テスト型の大問で固めます。'], ['仕上げ', '時間をはかる模試と、まちがえた問題の解き直しに集中します。']];
/** 1日に進める新しい単元の数。試験の3割の日数を、演習に残す */
export function pace(p, now = new Date()) { const left = planUnits(p).filter(u => !doneUnit(p, u)).length, d = Math.max(1, Math.floor(daysLeft(p, now) * .7)); return { left, days: d, per: left / d }; }
/** 計画どおりに進めるために必要な、1日の目安(分)。1単元40分・復習15分で見積もる */
export const needMin = (p, now) => Math.round(pace(p, now).per * 40 + 15);
export function tasks(p, now = new Date()) {
  const d = today(now), ph = phase(p, now), out = [], T = (id, line, name, note, go) => out.push({ id: d + ':' + id, line, name, note, go });
  const lines = p.subs, main = lines.length > 1 ? lines.filter(l => l !== JR) : lines, day = Math.floor(at(d) / DAY), due = dueSkills().filter(k => UNIT[k.split('.')[0]] && lines.includes(UNIT[k.split('.')[0]].line)).length + wrongList().length;
  if (due) T('rev', '', '復習', `前にまちがえた問題と、忘れるころの問題`, 'review');
  if (ph === 0) {
    const left = planUnits(p).filter(u => !doneUnit(p, u)), doneToday = planUnits(p).filter(u => { const t = (p.done || {})['u:' + u]; return t && today(new Date(t)) === d; }), n = Math.max(1, Math.min(4, Math.ceil(pace(p, now).per - .15))), show = [...doneToday, ...left].slice(0, Math.max(n, doneToday.length));
    show.forEach(u => out.push({ id: 'u:' + u, line: UNIT[u].line, name: UNIT[u].name, note: learned(u) ? '解説を赤シートで読み、10問テストで確かめる' : '「学ぶ」を上から読み、10問テストで確かめる', go: 'unit', u }));
  } else {
    const weak = main.flatMap(l => byLine[l]).sort((a, b) => mastery(a).m - mastery(b).m).slice(0, 6), u = weak[day % weak.length];
    T('x', u.line, u.name, ph === 1 ? '弱い単元の発展問題を15問' : '最後の確認を15問', 'hard:' + u.id);
    if (main[0] === JR) T('mock', JR, '中学の土台 実力テスト', '時間をはかって解き、まちがいを直す', 'mock:' + JR);
    else if (ph === 2 ? day % 2 === 0 : day % 6 === 0) T('mock', '', `共通テスト型の模試 第${day / (ph === 2 ? 2 : 6) % 5 + 1}回`, '本番と同じ60分・100点。まちがいを直すまでで1セット', 'mock:m' + (day / (ph === 2 ? 2 : 6) % 5 + 1));
    else { const K = 'PDABPD'[day % 6]; T('lab', '', KIND[K] + 'の大問', '時間をはかって1題。終わったら、まちがえた小問を解き直す', 'lab:' + K); }
    if (ph === 1 && day % 3 === 1 && main[0] !== JR) { const l = main[(day + 1) % main.length]; T('top', l, `${LINES[l]}の難問`, '組み合わせて考える難問を5問', 'top:' + l); }
  }
  T('card', '', '用語カード', '通学中や寝る前に20枚', 'cards'); return out;
}
