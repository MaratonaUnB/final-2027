// Easter egg do 32 (proposta 8, 17/12/2026): a fita "32ª edição" ou digitar 3 e 2 abre um terminal.
// O 32ª é desenhado em caracteres de quadrante, quadro a quadro: o 3 aparece, uma cópia gira 180° e vira o 2,
// depois surge o ª e uma frase sorteada é digitada. As frases ainda vão ser escolhidas pelo Daniel.
import F from '../data/fundo-icones.json';
const PR = F.PR;
// O 32ª em caracteres de quadrante (2×2 subpixels por caractere), quadro a quadro: o 3 aparece,
// uma cópia dele gira 180° e anda para a direita virando o 2 (de azul para vermelho), depois o ª surge.
const ART = { C: 64, R: 0, s: 0 };
ART.s = 2 * ART.C / 276; ART.R = Math.ceil(130 * ART.s / (1 / .6) / 2); // fonte mono: largura 0,6 da altura
const QUAD = ' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█';
const PEC3 = [['D', 0, 0, 2], ['U', 0, 30, 0]];
const cvA = document.createElement('canvas'); cvA.width = 2 * ART.C; cvA.height = 2 * ART.R;
const cxA = cvA.getContext('2d', { willReadFrequently: true });
const pathP = {}; const P2 = p => pathP[p] ??= new Path2D(PR[p]);
const mistura = (a, b, t) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.substr(1 + i, 2), 16) * (1 - t) + parseInt(b.substr(1 + i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
function quadro(t, ord) { // t: 0 = só o 3, 1 = 2 no lugar
  const x = cxA, sy = 1 / (1 / .6);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cvA.width, cvA.height);
  x.setTransform(ART.s, 0, 0, ART.s * sy, 0, 0);
  const des = (cor) => { x.fillStyle = cor; for (const [p, px, py, r] of PEC3) { x.save(); x.translate(px + 50, py + 50); x.rotate(r * Math.PI / 2); x.translate(-50, -50); x.fill(P2(p), 'evenodd'); x.restore(); } };
  des('#0000ff');
  if (t > 0) { const e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; x.save(); x.translate(50 + 120 * e, 65); x.rotate(Math.PI * e); x.translate(-50, -65); des('#ff0000'); x.restore(); }
  if (ord) { x.fillStyle = '#ff0000'; x.fill(new Path2D('M252 2a21 21 0 1 0 0.01 0ZM252 13a10 10 0 1 1 -0.01 0Z'), 'evenodd'); x.fillRect(263, 2, 10, 42); x.fillRect(231, 52, 42, 10); }
  const d = x.getImageData(0, 0, cvA.width, cvA.height).data, c2 = mistura('#4d8fd6', '#e0533c', Math.min(1, t * 1.3));
  let out = '';
  for (let j = 0; j < ART.R; j++) { let lin = '', cor = '', buf = '';
    for (let i = 0; i < ART.C; i++) { let m = 0, az = 0, vm = 0;
      [[0, 0, 1], [1, 0, 2], [0, 1, 4], [1, 1, 8]].forEach(([di, dj, bit]) => { const k = ((2 * j + dj) * cvA.width + 2 * i + di) * 4; if (d[k + 3] > 100) { m |= bit; if (d[k] > d[k + 2]) vm++; else az++; } });
      const ch = QUAD[m], c = m ? (vm > az ? (ord && t >= 1 ? '#e0533c' : c2) : '#4d8fd6') : '';
      if (c !== cor) { if (buf) lin += cor ? `<span style="color:${cor}">${buf}</span>` : buf; buf = ''; cor = c; } buf += ch; }
    if (buf) lin += cor ? `<span style="color:${cor}">${buf}</span>` : buf; out += lin + '\n'; }
  return out.replace(/\n$/, '');
}
const FRASES = [
  'Accepted. Nos vemos em Brasília.',
  'Time Limit Exceeded: faltam {dias} dias para a final.',
  '#include <brasilia.h>',
  '1 << 5 == 32',
  '2027 é primo. Em binário: 11111101011.',
  'Wrong Answer? Ainda dá tempo de treinar.',
  'Compilation Error: esperado \';\' depois de "Brasília"',
  'Runtime Error: céu sem balões. Resolva um problema.',
  'while (!balao) { pensa(); codifica(); submete(); }',
  'Presentation Error: o céu de Brasília é grande demais para caber na tela.',
  'git checkout -b final-2027 && git push origin brasilia',
  'Balão vermelho: problema C, aceito aos 32 minutos.',
];
let ultimaFrase = -1, timers = [];
let term, arte, saida;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
async function abreTerminal() {
  timers.forEach(clearTimeout); timers = [];
  term.classList.add('on'); arte.innerHTML = '\n'.repeat(ART.R - 1); saida.innerHTML = '';
  let n; do n = Math.random() * FRASES.length | 0; while (n === ultimaFrase); ultimaFrase = n;
  const dias = Math.ceil((new Date('2027-11-11T09:00:00-03:00') - Date.now()) / 864e5), frase = FRASES[n].replace('{dias}', dias);
  const cmd = './32 --edicao', P = '<span class="p">final@2027:~$</span> ';
  let t = 0; const at = (ms, f) => timers.push(setTimeout(f, t += ms));
  for (let i = 0; i <= cmd.length; i++) at(i ? 55 : 200, () => saida.innerHTML = P + cmd.slice(0, i) + '<span class="cur">&nbsp;</span>');
  at(300, () => { saida.innerHTML = P + cmd; });
  at(150, () => arte.innerHTML = quadro(0, false));
  const NQ = 36; for (let q = 1; q <= NQ; q++) at(q === 1 ? 500 : 33, () => arte.innerHTML = quadro(q / NQ, false));
  at(250, () => arte.innerHTML = quadro(1, true));
  at(250, () => {});
  for (let i = 0; i <= frase.length; i++) at(i ? 32 : 200, () => saida.innerHTML = P + cmd + '\n\n<span class="ok">&gt;</span> ' + esc(frase.slice(0, i)) + '<span class="cur">&nbsp;</span>');
  at(600, () => saida.innerHTML = P + cmd + '\n\n<span class="ok">&gt;</span> ' + esc(frase) + '\n\n' + P + '<span class="cur">&nbsp;</span>\n\n<span style="color:#5b6472">[espaço] outra frase · [esc] fechar</span>');
}
const fecha = () => { timers.forEach(clearTimeout); term.classList.remove('on'); document.body.style.overflow = ''; };
export function iniciaTerminal() {
  term = document.getElementById('term'); arte = document.getElementById('arte'); saida = document.getElementById('saida');
  arte.style.height = ART.R * 12 + 'px'; // altura fixa: os caracteres de quadrante podem vir de outra fonte
  document.getElementById('fita')?.addEventListener('click', abreTerminal);
  document.querySelectorAll('[data-terminal]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); abreTerminal(); }));
  term.addEventListener('click', e => { if (e.target === term) fecha(); });
  let buf = '';
  addEventListener('keydown', e => {
    if (term.classList.contains('on')) { if (e.key === 'Escape') fecha(); if (e.key === ' ') { e.preventDefault(); abreTerminal(); } return; }
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    buf = (buf + e.key).slice(-2); if (buf === '32') abreTerminal();
  });
}
