// Gera os SVGs da identidade usados pelo site a partir do motor do estúdio
// (IdentidaveVisual/estudio/engine), que é a fonte única da geometria.
// Uso: node scripts/identidade.mjs   (precisa da pasta MaratonaSBC2027 inteira ao lado)
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..');
const ident = join(raiz, '../../IdentidaveVisual');
// O kit usa Path2D (só existe no navegador) como chave; o gravador do estúdio só precisa do objeto.
globalThis.Path2D ??= class { constructor(d) { this.d = d; } };
const motor = p => import(join(ident, 'estudio/engine', p));

const { PALETAS } = await motor('paletas.mjs');
const { svgAnimado, celulasMosaico } = await motor('svganim.mjs');
const { FIG, PR } = await import(join(ident, 'src/kit.mjs'));
const { rodape, rodapeInner, alturaRodape, figura, coresMarca, linhasGrade } = await motor('base.mjs');

// Paleta padrão do site: Azulejo · clara.
const P = PALETAS.azulejo;
const out = join(raiz, 'public/identidade');
mkdirSync(out, { recursive: true });

// 1. Fundo: mosaico tom sobre tom com o movimento do "Revela": cada azulejo gira 90° numa onda
// que nasce no centro e corre para as bordas, em laço. Não é ladrilhável (a onda tem centro):
// o SVG cobre a tela inteira (preserveAspectRatio slice) e o centro dele fica no centro da página.
// Peças, giros e cores vêm do mesmo sorteio do "Mosaico em laço" (celulasMosaico).
const A = {
  anim: 'mosaico', celulas: 14, seed: 2027, pecas: ['U', 'B', 'D', 'C', 'Q', 'F', 'P'],
  corMos: 'tom', tomMos: 0.05, fundoMos: 'liso', densMos: 0.9, giram: 1, ritmo: 'onda',
  clipCel: true, ladrilha: false, transp: false,
  grade: true, gradeEsp: 1.2, gradeCor: 'tom', gradeTom: 0.07,
};
const fundo = (() => {
  const W = 1920, H = 1080, onda = 7, giro = 2.4, espalha = 4.2; // s: intervalo entre ondas, duração do giro, tempo até a borda
  const { cell, cols, rows, cs } = celulasMosaico(W, H, P, A), k = cell / 100;
  const ox = (cols * cell - W) / 2, oy = (rows * cell - H) / 2, cx = cols * cell / 2, cy = rows * cell / 2, md = Math.hypot(cx, cy);
  // Uma onda por ciclo: gira 90° em `giro` segundos e espera a próxima. O passo acumula de 90 em 90
  // (4 ondas = volta completa), por isso o ciclo da animação tem 4 ondas.
  const dur = 4 * onda, g = giro / dur * 100, EASE = 'cubic-bezier(.65,0,.35,1)';
  let kf = ''; for (let n = 0; n < 4; n++) kf += `${+(n * 25).toFixed(3)}%{transform:rotate(${n * 90}deg);animation-timing-function:${EASE}}${+(n * 25 + g).toFixed(3)}%{transform:rotate(${n * 90 + 90}deg);animation-timing-function:linear}`;
  kf += '100%{transform:rotate(360deg)}';
  const usadas = [...new Set(cs.filter(c => c.show).map(c => c.p))];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"><style>@keyframes g{${kf}}.g{animation:g ${dur}s infinite;transform-origin:50px 50px}@media(prefers-reduced-motion:reduce){.g{animation:none}}</style>`;
  s += `<rect width="${W}" height="${H}" fill="${P.bg}"/><defs>${usadas.map(p => `<path id="${p}" d="${PR[p]}" fill-rule="evenodd"/>`).join('')}<clipPath id="q"><path d="M0 0H100V100H0Z"/></clipPath></defs><g transform="translate(${-ox} ${-oy})">`;
  for (const c of cs) if (c.show) {
    const d = Math.hypot((c.i + .5) * cell - cx, (c.j + .5) * cell - cy) / md, atraso = d * espalha - dur; // negativo: já está rodando ao abrir
    s += `<g transform="translate(${c.i * cell} ${c.j * cell}) scale(${+k.toFixed(4)})" clip-path="url(#q)" fill="${c.c}"><g class="g" style="animation-delay:${+atraso.toFixed(3)}s"><use href="#${c.p}"${c.r ? ` transform="rotate(${c.r * 90} 50 50)"` : ''}/></g></g>`;
  }
  s += linhasGrade(cols, rows, cell, A, P) + '</g></svg>';
  return { svg: s, W, H };
})();
writeFileSync(join(out, 'fundo-mosaico.svg'), fundo.svg);

// 2. Rodapé skyline: monumentos na cor 1, vazios em tom sobre tom, linha de chão.
const rd = { cols: 80, rows: 2, seed: 27, vao: 1, inicio: 1, densidade: 0.8, acima: 0, abaixo: 0, chao: true, enchimento: true, tom: 0.06, cor: 'uma' };
const q = rodape(rd), W = rd.cols * 100, H = alturaRodape(rd.rows, rd);
writeFileSync(join(out, 'skyline.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${rodapeInner(q, P, rd)}</svg>`);

// 3. Símbolo: 32 compacto bicolor.
const m = figura('n32', 0, 0, 130, coresMarca(P, 'bicolor'));
writeFileSync(join(out, 'marca-32.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${m.w}" height="${m.h}">${m.svg}</svg>`);

// Favicon: o 32 centrado num quadrado de cal.
writeFileSync(join(raiz, 'public/favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -55 240 240"><rect x="-10" y="-55" width="240" height="240" fill="${P.bg}"/>${m.svg}</svg>`);

// 4. O 32 se montando ("3 gira e vira 2"): toca uma vez e para no símbolo completo.
{
  const W = 1200, H = 600, dur = 4;
  const B = { anim: 'gira', fig: 'n32', fmt: 'custom', cw: W, ch: H, escala: 1, dur, fps: '50', loop: false,
    entrada: 'monta', sentido: 'horario', velGiro: 1, trocaCor: false, fantasma: true, mostraGiro: false, mostraTexto: false, grade: false };
  let { svg } = svgAnimado(P, B, W, H);
  // Recorta no símbolo, com folga para as peças entrarem. Mesma conta de layout() em animacoes.mjs.
  const F = FIG.n32, sc = Math.min(W * .34 / F.w, H * .34 / F.h * 1.6), lx = W * .1, ly = (H - F.h * sc) / 2 - H * .02;
  const pad = 20 * sc, vb = [lx - pad, ly - pad, F.w * sc + 2 * pad, F.h * sc + 2 * pad].map(v => +v.toFixed(2));
  svg = svg.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${vb.join(' ')}" width="${vb[2]}" height="${vb[3]}"`)
    .replace('animation-iteration-count:infinite', 'animation-iteration-count:1;animation-fill-mode:forwards')
    // Movimento reduzido: pula direto para o fim (o símbolo pronto), em vez de congelar no primeiro quadro.
    .replace(/@media\(prefers-reduced-motion:reduce\)\{[^}]*\}\}/, `@media(prefers-reduced-motion:reduce){.t{animation-delay:-${dur}s!important;animation-play-state:paused!important}}`);
  // Troca de cor da cópia (3 → 2). O gravador cria uma trilha por cor e, com a cor mudando a cada
  // quadro, as trilhas se revezavam e o símbolo piscava. Gravamos tudo na cor do 3 e animamos o
  // fill só das peças da cópia (a segunda ocorrência de cada caminho), do mesmo jeito que a cena:
  // seg(t, t3 + .05, t4 + .05), com t3 = .42 e t4 = .62.
  // Giro: os quadros vêm como matrix(); o navegador interpola matrizes decompondo o ângulo em
  // (-180°, 180°], então a peça que gira de 180° para 360° dava uma volta inteira num único
  // intervalo entre quadros (o "pisca" logo depois do clone). Reescrevemos cada quadro como
  // translate + rotate + scale, com o ângulo desdobrado (contínuo) ao longo da trilha.
  svg = svg.replace(/@keyframes (k\d+)\{(.*?\})\}/g, (m, id, corpo) => {
    let ant = null;
    const novo = corpo.replace(/matrix\(([^)]*)\)/g, (mm, v) => {
      const [a, b, c, d, e, f] = v.split(',').map(Number), sc = Math.hypot(a, b);
      if (Math.abs(c + b) > 1e-3 || Math.abs(d - a) > 1e-3 || sc < 1e-9) return mm; // não é giro + escala
      let ang = Math.atan2(b, a) * 180 / Math.PI;
      if (ant !== null) ang += 360 * Math.round((ant - ang) / 360);
      ant = ang;
      return `translate(${e}px,${f}px) rotate(${+ang.toFixed(3)}deg) scale(${sc})`;
    });
    return `@keyframes ${id}{${novo}}`;
  });
  const vistos = new Map();
  svg = svg.replace(/<path d="([^"]+)" fill="([^"]+)"/g, (m, d) => { const n = (vistos.get(d) || 0) + 1; vistos.set(d, n); return n === 2 ? m.replace('<path ', '<path class="c" ') : m; });
  const [c3, c2] = coresMarca(P, 'bicolor');
  svg = svg.replace('</style>', `@keyframes cor{0%,47%{fill:${c3};animation-timing-function:cubic-bezier(.65,0,.35,1)}67%,100%{fill:${c2}}}.c{animation:cor ${dur}s 1 forwards}@media(prefers-reduced-motion:reduce){.c{animation-delay:-${dur}s!important;animation-play-state:paused!important}}</style>`);
  writeFileSync(join(out, 'marca-32-monta.svg'), svg);
}

// 5. Marca Candangos e proposta 8 (aprovada em 17/12/2026). Tudo sai do estúdio, que é a fonte única.
{
  const { GERADORES } = await motor('pecas.mjs');
  const { carregarFontes } = await motor('texto.mjs');
  const C = await motor('candangos.mjs');
  const { n32aInner, N32A_W, N32A_H } = await motor('n32a.mjs');
  const { ICONES } = await motor('icones.mjs');
  const { readFileSync } = await import('node:fs');
  await carregarFontes(f => readFileSync(join(ident, 'estudio/public/fontes', f)));
  const AZ = C.CORES_CAND.azul, VM = C.CORES_BAL.dir;
  const gc = GERADORES.find(g => g.id === 'candangos'), pd = Object.fromEntries(gc.params.map(q => [q.k, q.d]));
  // Assinatura horizontal com o 32ª estilizado no nome (padrão do gerador), sem fundo, margem curta.
  writeFileSync(join(out, 'marca-h.svg'), gc.render({ ...pd, modo: 'h', fundo: 'nenhum', margem: 0.06 }, P).svg);
  // 32ª sozinho: bicolor (404) e branco (fita e rodapé).
  const s32 = (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N32A_W} ${N32A_H}" width="${N32A_W}" height="${N32A_H}">${n32aInner(a, b)}</svg>`;
  writeFileSync(join(out, 'marca-32a.svg'), s32(AZ, VM));
  writeFileSync(join(out, 'marca-32a-branca.svg'), s32('#FFFFFF', '#FFFFFF'));
  // Favicon: só os balões, fios grossos (marca secundária).
  const fb = FIG.baloes, cb = [C.CORES_BAL.esq, C.CORES_BAL.cen, C.CORES_BAL.dir];
  writeFileSync(join(raiz, 'public/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -2 300 304">${fb.items.map(it => `<path d="${it.d}" fill="${cb[it.c]}"/>`).join('')}</svg>`);
  // Skyline nas cores da marca nova (monumentos em azul ICPC).
  writeFileSync(join(out, 'skyline.svg'), readFileSync(join(out, 'skyline.svg'), 'utf8').replaceAll(P.fg[0], AZ));
  // Dados do fundo com ícones: o mesmo mosaico tom sobre tom (A, acima), as peças e os ícones aprovados.
  const Wf = 1920, Hf = 1080, { cell, cols, rows, cs } = celulasMosaico(Wf, Hf, P, A);
  const usadas = [...new Set([...cs.map(c => c.p), 'P', 'Q', 'S', 'I', 'D', 'U'])];
  const dados = { W: Wf, H: Hf, cell, cols, rows, bg: P.bg, cel: cs.map(c => [c.i, c.j, c.p, c.r, c.show ? 1 : 0, c.c]), PR: Object.fromEntries(usadas.map(q => [q, PR[q]])),
    icones: Object.fromEntries(Object.entries(ICONES).map(([k, v]) => [k, { pecas: v.pecas, extra: v.extra || null }])), grade: linhasGrade(cols, rows, cell, A, P),
    cores: { nuvem: AZ, lampada: C.CORES_BAL.cen, balao: VM } };
  mkdirSync(join(raiz, 'src/data'), { recursive: true });
  // Ícones pequenos do rodapé, em currentColor (a cor vem do CSS).
  const { iconeSvg } = await motor('icones.mjs');
  writeFileSync(join(raiz, 'src/data/icones-mini.json'), JSON.stringify(Object.fromEntries(['nuvem', 'lampada', 'balao'].map(k => [k, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" aria-hidden="true">${iconeSvg(k, 0, 0, 1, 'currentColor', 'mini')}</svg>`]))));
  writeFileSync(join(raiz, 'src/data/fundo-icones.json'), JSON.stringify(dados));
}

console.log('ok', { fundo: [fundo.W, fundo.H], skyline: [W, H], marca: [m.w, m.h] }, P.bg);
