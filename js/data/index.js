// 教材をまとめて読みこむ
import { parse } from './parse.js';
import shakai from './shakai.js'; import design from './design.js'; import program from './program.js'; import network from './network.js'; import chugaku from './chugaku.js';
export { LABS, KIND } from './lab.js';
export { CALC, TRACE } from './calc.js';
export { HARD } from './hard.js';
export const UNITS = parse(shakai, design, program, network, chugaku);
/** 分野をこえたつながり [単元, 単元, 何がつながるか] */
export const LINKS = [
  ['s-sec', 'n-cry', '機密性は暗号化、完全性はデジタル署名で守る'], ['s-sec', 'n-sys', '止まらないようにする冗長化と、稼働率'], ['s-atk', 'n-www', '偽サイトは、URLのドメイン名で見分ける'], ['s-law', 'n-db', '個人情報をためるデータベースと、見られる人の制限'],
  ['s-info', 'd-com', '残存性・複製性・伝播性が、SNSの広まり方を決める'], ['s-soc', 'n-data', 'ビッグデータを集め、分析に使えるように整える'], ['s-prob', 'p-model', '問題を簡単にして、試して、評価する流れ'], ['s-copy', 'd-ui', 'Webページに使う素材の権利'],
  ['d-bin', 'p-num', '2進法の足し算と、負の数の表し方'], ['d-bin', 'n-ip', 'IPアドレスは32ビットの数'], ['d-img', 'p-logic', '画像の重ね合わせは、点ごとの論理演算'], ['d-zip', 'n-net', 'パケットの誤りを見つけて、送り直す'],
  ['d-snd', 'n-net', '音のデータ量と、転送にかかる時間'], ['d-des', 'n-stat', '伝えたいことに合うグラフを選ぶ'], ['p-logic', 'p-if', 'AND・ORは、条件式のand・orと同じ'], ['p-arr', 'n-stat', '合計・平均・度数分布を、プログラムで求める'],
  ['p-sea', 'n-db', '並べておくと、速くさがせる'], ['p-prob', 'n-test', '偶然でどれくらい起こるかを、確率で考える'], ['p-for', 'n-test', '移動平均は、ずらしながら合計をくり返す'], ['p-fn', 'n-cry', '文字をずらす暗号を、プログラムにする'],
];
/** 中学の単元 → その先にある高校の単元。高校の単元からは「わからないときは中学へ」、中学の単元からは「次はここへ」になる */
export const STEPS = {
  'j-pc': ['p-cpu', 'd-bin', 'd-text', 'd-ui', 's-info'], 'j-net': ['s-info', 's-law', 's-copy', 's-sec', 's-atk', 's-soc', 'd-com', 'n-net', 'n-www', 'n-cry', 'n-sys'], 'j-prog': ['p-algo', 'p-var', 'p-if', 'p-for', 'p-fn', 'p-model', 's-prob', 'p-logic'],
  'j-pow': ['d-bin', 'p-num', 'd-img', 'd-text', 'p-sea', 'n-ip', 'p-logic'], 'j-ratio': ['d-zip', 'd-snd', 'd-img', 'n-net', 'n-sys', 'n-test', 'p-cpu'], 'j-dat': ['n-data', 'n-stat', 'n-test', 'n-db', 'd-des', 'p-arr', 'p-sort'], 'j-prob': ['p-prob', 'p-model', 'n-test'], 'j-func': ['n-cor'],
};
