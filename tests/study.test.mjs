// 記録・弱点・学習計画の検査
import { ok, done } from './load.mjs';
const S = await import('../js/core/store.js'), B = await import('../js/core/bank.js'), W = await import('../js/core/weak.js'), P = await import('../js/core/plan.js');
S.record('s-info.t', 1, { seed: 2005, sec: 9 }); S.record('s-info.t', 0, { seed: 3005 }); S.miss('s-info.t', 'mix', 'a'); S.miss('s-info.t', 'know', 'a');
ok(S.bkMark('s-info.t', 2) === 2 && S.bkMark('s-info.t', 3) === 1 && S.bkMark('s-info.t', 4) === 0, '項目ごとの印');
ok(S.wrongList().join() === 's-info.t#3005', '解き直しの一覧'); ok(S.state().miss.length === 1 && S.state().miss[0].c === 'know', '理由の選び直し');
ok(W.ranking()[0]?.k === 's-info.t' && W.drill(5).every(k => k === 's-info.t'), '弱点');
S.record('s-info.t', 1, { seed: 3005 }); ok(!S.wrongList().length, '正解したら一覧から消える');
S.learnQ('s-info', 0, true); S.learnDone('s-info'); ok(S.learned('s-info') && S.learnMark('s-info', 0) === 2 && !S.learned('s-prob'), '「学ぶ」の記録');
const J = S.exportJSON(); S.reset(); ok(!S.state().skills['s-info.t'], '消す'); S.importJSON(J); ok(S.state().skills['s-info.t'].n === 3, 'バックアップから戻す'); ok(S.learned('s-info') && S.learnMark('s-info', 0) === 2, '「学ぶ」の記録もバックアップから戻る');
let e = 0; try { S.importJSON(JSON.stringify({ app: 'moreira', data: { v: 1 } })); } catch { e = 1; } ok(e, 'Lemma 数学のバックアップは受けつけない');
ok(localStorage.getItem('moreira-v1') === null, 'Lemma 数学の記録にさわらない');
const set = B.makeSet(B.unitKeys(B.UNIT['d-bin']), 10); ok(set.length === 10 && set.every(B.validItem), '10問テスト');
const now = new Date(2026, 3, 10, 9), p = { date: '2027-01-16', subs: ['s', 'd'], min: 60, lab: true, done: {} }; S.setPlan(p);
ok(P.daysLeft(p, now) === 281, `残り日数 ${P.daysLeft(p, now)}`); ok(P.planUnits(p).length === B.byLine.s.length + B.byLine.d.length && new Set(P.planUnits(p)).size === P.planUnits(p).length, '計画の単元');
ok(P.phase(p, now) === 0 && P.tasks(p, now).some(t => t.go === 'unit'), '単元を進める時期'); P.planUnits(p).forEach(u => { p.done['u:' + u] = 1; }); ok(P.phase(p, now) === 1 && P.tasks(p, now).some(t => t.go.startsWith('hard:')), '演習の時期'); ok(P.phase(p, new Date(2027, 0, 8)) === 2 && P.tasks(p, new Date(2027, 0, 8)).some(t => t.go.startsWith('mock:')), '仕上げの時期');
ok(P.daysLeft(p, new Date(2027, 5, 1)) === 0 && P.tasks(p, new Date(2027, 5, 1)).length > 0, '試験が終わった後も動く');
S.setPlan({ ...p, subs: ['s', 'j'], done: {} }); const q = S.state().plan, order = P.planUnits(q); ok(order.length === B.byLine.s.length + B.byLine.j.length && order.slice(0, B.byLine.j.length).every(u => B.UNIT[u].line === 'j'), '中学の土台を先に進める');
for (const subs of [['j'], ['s', 'j'], ['p', 'n'], ['s', 'd', 'p', 'n']]) for (let i = 0; i < 12; i++) { const z = { ...p, subs, done: Object.fromEntries(P.planUnits({ subs }).map(u => ['u:' + u, 1])) }; for (const m of [6, 11]) for (const t of P.tasks(z, new Date(2026, m, 5 + i))) { const [a, b] = t.go.split(':'); ok(a !== 'mock' || B.MOCKS.some(x => x.id === b), `計画の模試 ${t.go}`); ok(!/^(lab|top)$/.test(a) || b !== 'j', `計画の課題 ${t.go}`); } }
done('記録と計画');
