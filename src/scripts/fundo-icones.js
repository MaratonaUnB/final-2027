// Fundo da página inicial (proposta 8, aprovada em 17/12/2026). Dados em src/data/fundo-icones.json,
// gerados por scripts/identidade.mjs a partir do estúdio.
// Fundo combinado: o mosaico tom sobre tom gira em ondas que saem do centro (como o "Revela" do site).
// Em blocos 2×3 escolhidos, as peças são as dos ícones (nuvem, lâmpada, balão), embaralhadas.
// A cada onda que passa, as peças fora do lugar giram 90°; quando todas encaixam, o ícone ganha cor.
// O balão então sobe e volta embaralhado; a nuvem e a lâmpada seguram a cor um pouco e se desfazem.
export function montaFundo(svg, F, { posicoes, cores }) {
  const { W, H, cell, cols, rows } = F, k = cell / 100;
  const ox = (cols * cell - W) / 2, oy = (rows * cell - H) / 2, cx = cols * cell / 2, cy = rows * cell / 2, md = Math.hypot(cx, cy);
  const ONDA = 7, GIRO = 2.4, ESPALHA = 4.2, DUR = 4 * ONDA, EASE = 'cubic-bezier(.65,0,.35,1)';
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kf = ''; for (let n = 0; n < 4; n++) kf += `${n * 25}%{transform:rotate(${n * 90}deg);animation-timing-function:${EASE}}${+(n * 25 + GIRO / DUR * 100).toFixed(3)}%{transform:rotate(${n * 90 + 90}deg);animation-timing-function:linear}`;
  // Células ocupadas pelos ícones ficam fora do mosaico.
  const ocupa = new Set(); posicoes.forEach(([, i, j]) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) ocupa.add(`${i + a},${j + b}`); });
  const tomC = F.cel[0][5];
  let s = `<style>@keyframes g{${kf}100%{transform:rotate(360deg)}}.g{animation:g ${DUR}s infinite;transform-origin:50px 50px}
  .pc{transition:transform ${GIRO}s ${EASE}}.ic path{transition:fill .6s,stroke .6s}.ic.voa{transition:transform 7s cubic-bezier(.45,0,.6,1),opacity .6s}
  @media(prefers-reduced-motion:reduce){.g{animation:none}}</style>`;
  s += `<rect width="${W}" height="${H}" fill="${F.bg}"/><defs>${Object.entries(F.PR).map(([p, d]) => `<path id="p${p}" d="${d}" fill-rule="evenodd"/>`).join('')}<clipPath id="q"><path d="M0 0H100V100H0Z"/></clipPath><clipPath id="qb"><rect x="0" y="200" width="200" height="100"/></clipPath></defs><g transform="translate(${-ox} ${-oy})">`;
  for (const [i, j, p, r, show, c] of F.cel) {
    if (!show || ocupa.has(`${i},${j}`)) continue;
    const d = Math.hypot((i + .5) * cell - cx, (j + .5) * cell - cy) / md;
    s += `<g transform="translate(${i * cell} ${j * cell}) scale(${k})" clip-path="url(#q)" fill="${c}"><g class="g" style="animation-delay:${(d * ESPALHA - DUR).toFixed(3)}s"><use href="#p${p}"${r ? ` transform="rotate(${r * 90} 50 50)"` : ''}/></g></g>`;
  }
  // Ícones
  const ics = posicoes.map(([id, i, j], n) => {
    const I = F.icones[id], pecas = I.pecas.map(([x, y, p, r = 0, m = 0]) => ({ x, y, p, r, m, cx: x + 50, cy: y + 50 }));
    if (I.extra) pecas.push({ extra: I.extra, cx: 100, cy: 250 });
    let g = `<g transform="translate(${i * cell} ${j * cell}) scale(${k})"><g class="ic" id="ic${n}">`;
    pecas.forEach((q, a) => {
      const inner = q.extra ? `<g clip-path="url(#qb)">${q.extra.map(d => `<path d="${d}" fill="${tomC}"/>`).join('')}</g>` : `<path transform="translate(${q.x} ${q.y}) translate(50 50) rotate(${q.r * 90}) scale(${q.m ? -1 : 1} 1) translate(-50 -50)" d="${F.PR[q.p]}" fill="${tomC}" stroke="${tomC}" stroke-width="1.5" fill-rule="evenodd"/>`;
      g += `<g class="pc" id="ic${n}p${a}" style="transform-origin:${q.cx}px ${q.cy}px">${inner}</g>`;
    });
    g += '</g></g>';
    s += g;
    const d = Math.hypot((i + 1) * cell - cx, (j + 1.5) * cell - cy) / md;
    return { id, n, lado: i < cols / 2 ? 'e' : 'd', cor: cores[id], np: pecas.length, rot: pecas.map(() => 0), falta: pecas.map(() => 0), chega: d * ESPALHA, estado: 'monta', espera: 0 };
  });
  s += F.grade + '</g>';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); svg.innerHTML = s;
  const $ = id => svg.getElementById ? svg.querySelector('#' + id) : document.getElementById(id);
  // falta[a] sai sempre do giro acumulado (quartos que faltam para voltar a 0°), para nunca dessincronizar.
  const gira = (ic, a, quartos) => { ic.rot[a] += 90 * quartos; ic.falta[a] = (((-ic.rot[a] / 90) % 4) + 4) % 4; $(`ic${ic.n}p${a}`).style.transform = `rotate(${ic.rot[a]}deg)`; };
  const pinta = (ic, c) => $(`ic${ic.n}`).querySelectorAll('path').forEach(p => { p.setAttribute('fill', c); if (p.hasAttribute('stroke')) p.setAttribute('stroke', c); });
  // Embaralha: cada peça avança 0 a 3 quartos de volta a partir de onde está (pelo menos uma sai do lugar).
  const embaralha = (ic, instantaneo) => {
    for (let a = 0; a < ic.np; a++) { const el = $(`ic${ic.n}p${a}`); if (instantaneo) el.style.transition = 'none'; gira(ic, a, Math.random() < .2 ? 0 : 1 + (Math.random() * 3 | 0)); if (instantaneo) { el.getBoundingClientRect(); el.style.transition = ''; } }
    if (ic.falta.every(f => !f)) gira(ic, 0, 2);
  };
  if (reduz) { ics.forEach(ic => pinta(ic, ic.cor)); return; }
  ics.forEach(ic => { embaralha(ic, true); ic.estado = 'livre'; });
  // Um ícone por vez. Os outros seguem girando com as ondas, sem nunca encaixar todas as peças.
  const recentes = []; let ativo = null, ultimo = null;
  // Intercala: o próximo vem sempre do lado oposto ao último e é de outro tipo de ícone, sorteado.
  const proximo = () => {
    // Só entra quem está solto (nunca um ícone que ainda está colorido ou saindo).
    const livres = ics.filter(i => i.estado === 'livre'), oposto = i => !ultimo || (i.lado !== ultimo.lado && i.id !== ultimo.id);
    let cand = livres.filter(i => oposto(i) && !recentes.includes(i));
    if (!cand.length) cand = livres.filter(i => oposto(i) && i !== ultimo);
    if (!cand.length) cand = livres.filter(i => i !== ultimo);
    if (!cand.length) { ativo = null; return; }
    ativo = cand[Math.random() * cand.length | 0]; ativo.estado = 'monta'; recentes.push(ativo); if (recentes.length > 4) recentes.shift();
  };
  const COR_MS = 1800;
  const passo = ic => {
    if (!ativo) proximo();
    if (ic.estado === 'livre') {
      for (let a = 0; a < ic.np; a++) if (Math.random() < .4) gira(ic, a, 1);
      if (ic.falta.every(f => !f)) gira(ic, 0, 1);
      return;
    }
    if (ic.estado !== 'monta') return;
    // Montagem rápida: falta 3 volta um quarto (−90°), as demais avançam; encaixa em até duas ondas.
    for (let a = 0; a < ic.np; a++) { const f = ic.falta[a]; if (f === 3) gira(ic, a, -1); else if (f) gira(ic, a, 1); }
    if (ic.falta.some(Boolean)) return;
    ic.estado = 'cor';
    setTimeout(() => {
      if (ic.falta.some(Boolean)) { ic.estado = 'livre'; proximo(); return; } // segurança: só pinta montado
      pinta(ic, ic.cor);
      setTimeout(() => {
        if (ic.id === 'balao') {
          // O balão colorido sobe (uma cópia); no lugar ficam as peças em tom, que se desmancham.
          const g = $(`ic${ic.n}`), c = g.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
          g.after(c); c.getBoundingClientRect(); c.classList.add('voa'); c.style.transform = 'translateY(-1400px) rotate(6deg)'; setTimeout(() => c.remove(), 7200);
          g.querySelectorAll('path').forEach(p => p.style.transition = 'none'); pinta(ic, tomC); g.getBoundingClientRect(); g.querySelectorAll('path').forEach(p => p.style.transition = '');
          embaralha(ic, false);
        } else { pinta(ic, tomC); setTimeout(() => embaralha(ic, false), 1000); }
        ic.estado = 'livre'; ultimo = ic; if (!ativo || ativo === ic || ativo.estado !== 'monta') proximo();
      }, ic.id === 'balao' ? 900 : COR_MS);
    }, GIRO * 1000);
  };
  proximo();
  // Pedido do rodapé (ícones pequenos): o próximo a se montar é desse tipo, e começa já.
  addEventListener('f27:icone', e => {
    const cand = ics.filter(i => i.id === e.detail && i.estado === 'livre');
    if (!cand.length) return;
    if (ativo && ativo.estado === 'monta') ativo.estado = 'livre';
    ativo = cand[Math.random() * cand.length | 0]; ativo.estado = 'monta'; recentes.push(ativo); if (recentes.length > 4) recentes.shift();
    passo(ativo);
  });
  // Brilho (lâmpada do rodapé): uma onda dourada acende o grid inteiro a partir de um ponto da tela e se apaga.
  addEventListener('f27:brilho', e => {
    const m = svg.getScreenCTM(); if (!m) return;
    const pt = new DOMPoint(e.detail.x, e.detail.y).matrixTransform(m.inverse()), x0 = pt.x + ox, y0 = pt.y + oy;
    const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g');
    g.setAttribute('transform', `translate(${-ox} ${-oy})`); g.style.pointerEvents = 'none';
    const dmax = Math.max(...[[0, 0], [cols * cell, 0], [0, rows * cell], [cols * cell, rows * cell]].map(([x, y]) => Math.hypot(x - x0, y - y0)));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const r = document.createElementNS(ns, 'rect'), d = Math.hypot((i + .5) * cell - x0, (j + .5) * cell - y0) / dmax;
      r.setAttribute('x', i * cell); r.setAttribute('y', j * cell); r.setAttribute('width', cell); r.setAttribute('height', cell);
      r.setAttribute('fill', cores.lampada); r.setAttribute('fill-opacity', '.16'); r.setAttribute('stroke', cores.lampada); r.setAttribute('stroke-width', '1.5');
      r.style.opacity = '0'; g.append(r);
      r.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: .35, offset: .6 }, { opacity: 0 }], { duration: 1400, delay: d * 1300, easing: 'ease-out', fill: 'both' });
    }
    svg.append(g); setTimeout(() => g.remove(), 3000);
  });
  ics.forEach(ic => { setTimeout(() => { passo(ic); setInterval(() => passo(ic), ONDA * 1000); }, (ic.chega % ONDA) * 1000); });
}
