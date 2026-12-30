// Tudo aqui é pintado por código, no espírito do sumi-e: papel, nanquim, aguadas e poucos vermelhos.
import { POSES } from './gestos.js';
export const NANQUIM = '#1d1a1c', PAPEL = '#f0e5cb', CARMIM = '#c4361f';
const TAU = Math.PI * 2;
const semente = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

// O preenchimento é deslocado em relação ao contorno: o traço engrossa de um lado e afina do outro, como pincel.
let desvX = -.2, desvY = -.24;
/** O desvio muda poucas vezes por segundo, para o desenho "respirar" como animação à mão. */
export function respirar(t) { const k = Math.floor(t * 7); desvX = -.2 + Math.sin(k * 12.9) * .1; desvY = -.22 + Math.sin(k * 7.3) * .1; }
/* Modo pincel: ligado enquanto um personagem é pintado. Cada forma vira aguada com cerdas e contorno de pressão irregular. */
let pincel = null; // { n: forma atual, id, quadro }
const acaso = k => { const v = Math.sin(k * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
let cerdasTex = null;
function texturaCerdas() { // riscos na horizontal: tinta que acumula e papel que aparece
  return cerdasTex ||= sprite(256, 256, c => {
    const r = semente(303);
    for (let i = 0; i < 150; i++) {
      const y = r() * 256, x = r() * 120 - 40, l = 90 + r() * 210, claro = r() < .46, h = .8 + r() * (claro ? 2.2 : 3.4);
      c.fillStyle = claro ? `rgba(244,234,208,${.16 + r() * .34})` : `rgba(20,16,20,${.1 + r() * .26})`;
      const m = (r() - .5) * 7, f = (r() - .5) * 5; for (const o of [-256, 0, 256]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o + l / 2, y - h + m, x + o + l, y + f); c.quadraticCurveTo(x + o + l / 2, y + h, x + o, y); c.fill(); } // repete sem emenda
    }
  });
}
/** Traço de nanquim ao longo de pontos: engorda, afina, falha e termina seco. */
function tracoPincel(c, pts, larg, chave, fechado) {
  const n = pts.length, voltas = fechado ? 2 + Math.floor(acaso(chave) * 2) : 1; c.fillStyle = NANQUIM; c.beginPath();
  for (let v = 0; v < voltas; v++) {
    const ini = Math.floor((v + acaso(chave + v) * .35) * n / voltas), comp = Math.min(n - (fechado ? 0 : 1), Math.ceil(n / voltas * (fechado ? 1.16 : 1))), a = [], b = [];
    for (let i = 0; i <= comp; i++) {
      const k = i / comp, q = fechado ? pts[(ini + i) % n] : pts[i], u = fechado ? pts[(ini + i + 1) % n] : pts[Math.min(n - 1, i + 1)], w0 = fechado ? pts[(ini + i - 1 + n) % n] : pts[Math.max(0, i - 1)], h = Math.hypot(u[0] - w0[0], u[1] - w0[1]) || 1;
      const press = Math.pow(Math.sin(Math.PI * Math.min(1, .1 + k * .88)), .7), w = larg * (.18 + press * (.62 + .5 * Math.sin(k * 5 + acaso(chave + 7) * 6))) + (acaso(chave * 3 + ini + i) - .5) * larg * .2, nx = -(u[1] - w0[1]) / h, ny = (u[0] - w0[0]) / h;
      a.push([q[0] + nx * w * .62, q[1] + ny * w * .62]); b.unshift([q[0] - nx * w * .42, q[1] - ny * w * .42]);
    }
    [...a, ...b].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath();
  }
  c.fill('nonzero');
}
/** Aguada: a cor não chega à borda toda, e as cerdas seguem o comprimento da forma. */
function pintar(c, pts, cor, traco, suave = 1) {
  const chave = ++pincel.n + pincel.id * 31 + pincel.quadro * 5, via = (dx, dy) => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] + dx, q[1] + dy)); c.closePath(); };
  if (cor) {
    via(0, 0); c.fillStyle = cor; c.fill();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const w = x1 - x0, h = y1 - y0;
    if (w * h > 420 && !pincel.branco) {
      const d = Math.max(w, h) * 1.25, m = Math.max(56, Math.min(w, h) * 1.3); c.save(); via(0, 0); c.clip(); c.globalAlpha *= suave * .5; c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate((h > w ? Math.PI / 2 : 0) + (acaso(pincel.n) - .5) * .3);
      c.drawImage(texturaCerdas(), 0, Math.floor(acaso(pincel.n + 40) * 120), 256, 136, -d / 2, -m / 2, d, m); c.restore();
    }
  }
  if (traco) tracoPincel(c, pts, traco * .5, chave, true); // contorno fino: o volume vem da luz
}
const adensar = pts => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const curvar = pts => { const n = pts.length, o = []; for (let i = 0; i < n; i++) { const z = pts[(i + n - 1) % n], a = pts[i], b = pts[(i + 1) % n], p0 = [(z[0] + a[0]) / 2, (z[1] + a[1]) / 2], p1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let k = 0; k < 4; k++) { const f = k / 4, g = 1 - f; o.push([g * g * p0[0] + 2 * g * f * a[0] + f * f * p1[0], g * g * p0[1] + 2 * g * f * a[1] + f * f * p1[1]]); } } return o; };
const cubica = (a, b, d, e, n = 7) => Array.from({ length: n }, (_, k) => { const f = k / n, g = 1 - f; return [0, 1].map(i => g * g * g * a[i] + 3 * g * g * f * b[i] + 3 * g * f * f * d[i] + f * f * f * e[i]); });
export function forma(c, pts, cor, traco = 0, fechar = true) {
  if (pincel && fechar) return pintar(c, adensar(pts), cor, traco);
  const via = (dx, dy) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); if (fechar) c.closePath(); };
  via(0, 0);
  if (traco) { c.lineWidth = traco * 1.15; c.strokeStyle = NANQUIM; c.lineJoin = 'round'; c.stroke(); if (cor) via(desvX * traco, desvY * traco); }
  if (cor) { c.fillStyle = cor; c.fill(); }
}
export function membro(c, pts, larg, cor, borda = 6) {
  c.lineCap = c.lineJoin = 'round';
  for (const [w, k, dx, dy] of [[larg + borda * 1.15, NANQUIM, 0, 0], [larg, cor, desvX * borda, desvY * borda]]) {
    c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); c.lineWidth = w; c.strokeStyle = k; c.stroke();
  }
}
/** Pincelada com cerdas e final seco. Cara: use só em imagens preparadas antes. pressao(k) de 0 a 1. */
export function pincelada(c, pts, larg, cor, r, alfa = .85, pressao = k => Math.sin(Math.PI * Math.min(1, k * .85 + .12)), seco = .3) {
  const N = 40, em = k => { const q = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), f = q - i, g = n => pts[Math.max(0, Math.min(pts.length - 1, n))], cr = d => { const [a, b, e, h] = [g(i - 1)[d], g(i)[d], g(i + 1)[d], g(i + 2)[d]]; return .5 * (2 * b + (e - a) * f + (2 * a - 5 * b + 4 * e - h) * f * f + (3 * b - a - 3 * e + h) * f * f * f); }; return [cr(0), cr(1)]; };
  const eixo = Array.from({ length: N + 1 }, (_, i) => em(i / N)), nor = eixo.map((_, i) => { const a = eixo[Math.max(0, i - 1)], d = eixo[Math.min(N, i + 1)], h = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1; return [-(d[1] - a[1]) / h, (d[0] - a[0]) / h]; });
  const cerdas = Math.max(3, Math.min(34, Math.round(larg / 1.7))); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let q = 0; q < cerdas; q++) {
    const o = cerdas > 1 ? q / (cerdas - 1) * 2 - 1 : 0, ini = Math.floor(r() * N * .05), fim = Math.ceil(N * (1 - r() * seco)), w = larg / cerdas * (1.5 + r());
    c.strokeStyle = rgba(cor, alfa * (.55 + r() * .45)); c.beginPath(); let no = false;
    for (let i = ini; i <= fim; i++) {
      const k = i / N; if (k > 1 - seco * 1.4 && r() < .12) { no = false; continue; }
      const d = o * larg / 2 * pressao(k), x = eixo[i][0] + nor[i][0] * d, y = eixo[i][1] + nor[i][1] * d; c[no ? 'lineTo' : 'moveTo'](x, y); no = true;
    }
    c.lineWidth = Math.max(.7, w); c.stroke();
  }
}
/** Como forma(), mas com os cantos arredondados: tecido, chamas. */
export function tecido(c, pts, cor, traco = 0) {
  if (pincel) return pintar(c, curvar(pts), cor, traco);
  const n = pts.length, via = (dx, dy) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = pts[i % n], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2 + dx, my = (a[1] + b[1]) / 2 + dy; i ? c.quadraticCurveTo(a[0] + dx, a[1] + dy, mx, my) : c.moveTo(mx, my); } c.closePath(); };
  via(0, 0);
  if (traco) { c.lineWidth = traco; c.lineJoin = 'round'; c.strokeStyle = NANQUIM; c.stroke(); if (cor) via(desvX * traco, desvY * traco); }
  if (cor) { c.fillStyle = cor; c.fill(); }
}
/** Traço que nasce fino, engorda e afina: folhas, capim, pássaros. */
function folha(c, x, y, comp, ang, larg, cor, curva = 0) {
  const ux = Math.cos(ang), uy = Math.sin(ang), m = .45, px = x + ux * comp * m - uy * curva, py = y + uy * comp * m + ux * curva, fx = x + ux * comp, fy = y + uy * comp;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(px - uy * larg, py + ux * larg, fx, fy); c.quadraticCurveTo(px + uy * larg, py - ux * larg, x, y); c.fillStyle = cor; c.fill();
}
const circ = (c, x, y, r, cor) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = cor; c.fill(); };
function sprite(w, h, f) { const s = document.createElement('canvas'); s.width = w; s.height = h; f(s.getContext('2d'), w, h); return s; }

/* ---------- Cenário ---------- */
/* Luz do poente: vem da direita e do alto. Copas em camadas, do escuro de dentro para as folhas acesas por fora. */
const mistura = (a, b, k) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = f(a), q = f(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * Math.max(0, Math.min(1, k)))).join(',')})`; };
/** Mistura duas cores hexadecimais e devolve hexadecimal. */
function mistura2(a, b, k) { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = f(a), q = f(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function tronco(c, pts, l0, l1, r, esc = '#1d1512', cla = '#8a6444') {
  const n = 60, em = k => { const u = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), f = u - i, s = f * f * (3 - 2 * f); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
  c.lineCap = 'butt'; for (let i = 0; i < n; i++) {
    const a = em(i / n), b = em(Math.min(1, (i + 1.6) / n)), l = l0 + (l1 - l0) * i / n, h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / h, ny = (b[0] - a[0]) / h;
    for (let k = 0; k < 7; k++) { const u = (k + .5) / 7 - .5, luz = Math.pow(Math.max(0, .5 + u * (nx >= 0 ? 1 : -1)), 1.6) + (r() - .5) * .34; c.strokeStyle = mistura(esc, cla, luz); c.lineWidth = l / 7 + 1.2; c.beginPath(); c.moveTo(a[0] + nx * u * l, a[1] + ny * u * l); c.lineTo(b[0] + nx * u * l, b[1] + ny * u * l); c.stroke(); }
  }
}
function copa(c, tufos, r, esc, med, cla, tam, n, folhaDe) {
  const f = []; for (const [x, y, q] of tufos) for (let i = 0; i < n; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = q * (.72 + r() * .34), nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a); f.push([x + nx * d, y + ny * d * .78, nz * d, nx, ny]); }
  f.sort((a, b) => a[2] - b[2]); for (const [x, y, z, nx, ny] of f) { const luz = .36 + nx * .3 - ny * .42 + z / 260 + (r() - .5) * .3; folhaDe(x, y, tam * (.7 + r() * .7), luz < .5 ? mistura(esc, med, luz * 2) : mistura(med, cla, luz * 2 - 1)); }
}
const folhinha = (c, r) => (x, y, q, cor) => { const a = r() * TAU, b = .35 + r() * .65; c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, q, q * .55 * b, a, 0, TAU); c.fill(); };
const bordo = n => sprite(400, 500, (c, w, h) => {
  const r = semente(n); tronco(c, [[196, h], [182, 400], [204, 310], [190, 220], [202, 130]], 36, 9, r);
  for (const [p, l] of [[[[186, 360], [130, 290], [92, 200]], 15], [[[200, 310], [262, 256], [312, 180]], 16], [[[194, 250], [150, 180], [142, 110]], 10], [[[262, 256], [320, 250], [350, 228]], 8]]) tronco(c, p, l, 3, r);
  const tufos = [[200, 104, 62], [128, 132, 54], [270, 126, 56], [92, 196, 46], [316, 184, 50], [200, 180, 58], [150, 228, 38], [262, 232, 40]].map(([x, y, q]) => [x + (r() - .5) * 26, y + (r() - .5) * 22, q * (.9 + r() * .2)]);
  copa(c, tufos, r, '#2c0d0a', '#9c2b16', '#ff9a4a', 5.2, 620, folhinha(c, r));
  for (let i = 0; i < 26; i++) folhinha(c, r)(60 + r() * 290, h - 6 - r() * 10, 4, mistura('#4a140c', '#c4562a', r()));
});
/* Folhas soltas ao vento: bordo de sete pontas e folha comprida, com frente, verso, nervuras e cabinho. */
const LADO_FOLHA = 112;
function folhaSolta(n, bordoReal, esc, med, cla, verso) {
  return sprite(LADO_FOLHA, LADO_FOLHA, c => {
    const r = semente(n), pts = [], veias = []; c.translate(56, 64); c.lineCap = c.lineJoin = 'round';
    if (verso) { esc = mistura2(esc, '#b98d6a', .35); med = mistura2(med, '#d9b08a', .42); cla = mistura2(cla, '#ecd2ac', .4); }
    if (bordoReal) {
      const pontas = [[-2.18, 25], [-1.42, 40], [-.7, 47], [0, 53], [.7, 47], [1.42, 40], [2.18, 25]].map(([a, q]) => [a + (r() - .5) * .1, q * (.92 + r() * .14)]);
      const em = (a, q) => [Math.sin(a) * q, -Math.cos(a) * q]; pts.push([0, 5]);
      pontas.forEach(([a, q], i) => {
        const L = i ? (a + pontas[i - 1][0]) / 2 : a - .38, D = i < 6 ? (a + pontas[i + 1][0]) / 2 : a + .38;
        if (!i) pts.push(em(L, 9));
        for (const f of [.52, .7, .86]) { const w = (1 - f) * .36 + .03; pts.push(em(a - w * 1.25, q * f), em(a - w * .8, q * (f - .02))); }
        pts.push(em(a, q));
        for (const f of [.86, .7, .52]) { const w = (1 - f) * .36 + .03; pts.push(em(a + w * .8, q * (f - .02)), em(a + w * 1.25, q * f)); }
        pts.push(em(D, i < 6 ? 17 : 9)); veias.push([[0, 3], em(a, q * .9)]);
        for (const f of [.4, .58]) for (const l of [-1, 1]) veias.push([em(a, q * f), em(a + l * .14, q * (f + .17))]);
      });
    } else {
      for (let i = 0; i <= 26; i++) { const f = i / 26, w = Math.sin(Math.PI * Math.pow(f, .8)) * 17 + (i % 2 ? 1.1 : 0); pts.push([w, 22 - f * 72]); }
      for (let i = 25; i > 0; i--) { const f = i / 26, w = Math.sin(Math.PI * Math.pow(f, .8)) * 17 + (i % 2 ? 1.1 : 0); pts.push([-w, 22 - f * 72]); }
      veias.push([[0, 22], [0, -46]]); for (let i = 1; i < 8; i++) for (const l of [-1, 1]) veias.push([[0, 20 - i * 8], [l * Math.sin(Math.PI * Math.pow((i + .6) / 9, .8)) * 13.5, 12 - i * 8.4]]);
    }
    c.strokeStyle = mistura2(esc, '#3a1a10', .4); c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, bordoReal ? 3 : 20); c.quadraticCurveTo(3, 28, 9, 42); c.stroke();
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    const g = c.createLinearGradient(-34, 20, 34, -44); g.addColorStop(0, esc); g.addColorStop(.5, med); g.addColorStop(1, cla); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    for (let i = 0; i < 26; i++) { c.globalAlpha = .07 + r() * .12; circ(c, (r() - .5) * 90, (r() - .7) * 90, 3 + r() * 9, r() < .5 ? esc : cla); }
    for (let i = 0; i < 9; i++) { c.globalAlpha = .3; circ(c, (r() - .5) * 76, (r() - .7) * 76, .7 + r() * 1.6, '#3b1a10'); }
    c.globalAlpha = 1; c.restore();
    c.globalAlpha = .75; c.strokeStyle = verso ? mistura2(esc, '#3a1a10', .3) : mistura2(cla, '#ffe2ac', .5);
    veias.forEach(([p, q], i) => { c.lineWidth = Math.hypot(q[0] - p[0], q[1] - p[1]) > 18 ? 1.5 : .8; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); });
    c.globalAlpha = .5; c.lineWidth = 1; c.strokeStyle = esc; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.globalAlpha = 1;
  });
}
const FOLHAS = [[1, '#6d150e', '#b8301b', '#ea6a34'], [1, '#8a2c0f', '#d4571f', '#f7a04a'], [1, '#8f4a12', '#d98a26', '#f6c860'], [0, '#74300f', '#b9672a', '#e2a052'], [1, '#54120f', '#96241a', '#cf4c2c'], [0, '#5b5a1c', '#a59a36', '#d8c468']]
  .map(([t, e, m, l], i) => [false, true].map(v => folhaSolta(31 + i * 7, t, e, m, l, v)));
/** Uma folha no ar: gira em torno de si, mostra frente e verso e balança. `giro` = tombo, `ang` = direção na tela. */
export function folhaNoVento(c, x, y, tam, qual, giro, ang) {
  const k = Math.cos(giro), s = FOLHAS[qual % FOLHAS.length][k < 0 ? 1 : 0], q = tam / LADO_FOLHA, fino = Math.sign(k || 1) * Math.max(.14, Math.abs(k));
  c.save(); c.translate(x, y); c.rotate(ang); c.transform(q * fino, q * Math.sin(giro) * .22, 0, q, 0, 0); c.drawImage(s, -56, -56); c.restore();
}
const pinheiro = n => sprite(460, 520, (c, w, h) => {
  const r = semente(n); tronco(c, [[230, h], [256, 420], [218, 340], [246, 250], [216, 170], [232, 86]], 36, 7, r, '#1a1411', '#93694a');
  for (const [p, l] of [[[[228, 370], [150, 340], [84, 348]], 14], [[[246, 280], [330, 250], [388, 262]], 14], [[[220, 200], [150, 180], [110, 188]], 10], [[[236, 160], [290, 146], [312, 150]], 7]]) tronco(c, p, l, 3, r, '#1a1411', '#93694a');
  const agulha = (x, y, q, cor) => { c.strokeStyle = cor; c.lineWidth = 1.25; c.beginPath(); for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); };
  for (const [x, y, q] of [[96, 340, 54], [156, 324, 54], [366, 254, 54], [312, 238, 54], [112, 182, 50], [170, 168, 50], [296, 142, 54], [232, 90, 58], [250, 214, 44], [226, 300, 40]].sort((a, b) => b[1] - a[1])) { c.save(); c.translate(0, y * .52); c.scale(1, .48); copa(c, [[x, y, q]], r, '#0b1612', '#25482f', '#a9a552', 15, 520, agulha); c.restore(); }
});
const bambu = sprite(280, 640, (c, w, h) => {
  const r = semente(77);
  for (let i = 0; i < 9; i++) {
    const x = 26 + (i * 67 % 230), inc = (r() - .5) * 50, topo = 16 + r() * 130, f = .45 + i / 16, em = y => x + inc * Math.pow((h - y) / (h - topo), 1.6), l = 8 + i * .7;
    for (let y = h; y > topo; y -= 52) { const y1 = Math.max(topo, y - 52), g = c.createLinearGradient(em(y) - l / 2, 0, em(y) + l / 2, 0); g.addColorStop(0, mistura('#0c1a12', '#1c3322', f)); g.addColorStop(.62, mistura('#24452c', '#6f9148', f)); g.addColorStop(.85, mistura('#4c6a3a', '#d3cf82', f)); g.addColorStop(1, mistura('#1c3322', '#5c7a40', f)); c.fillStyle = g; c.beginPath(); c.moveTo(em(y) - l / 2, y); c.lineTo(em(y) + l / 2, y); c.lineTo(em(y1) + l / 2, y1); c.lineTo(em(y1) - l / 2, y1); c.fill(); c.fillStyle = 'rgba(10,18,12,.65)'; c.fillRect(em(y1) - l * .62, y1, l * 1.24, 2.4); c.fillStyle = 'rgba(214,214,150,.45)'; c.fillRect(em(y1) - l * .6, y1 + 2.4, l * 1.2, 1.5); }
    for (let k = 0; k < 34; k++) { const y = topo + r() * r() * 380, d = r() < .5 ? 0 : Math.PI, luz = r(); for (let q = 0; q < 3; q++) folha(c, em(y) + (r() - .5) * 36, y + r() * 12, 22 + r() * 30, d + (d ? -1 : 1) * (.2 + q * .36 + r() * .2), 3.4, luz < .55 ? mistura('#0e2014', '#2d5630', luz + f * .4) : mistura('#2d5630', '#c2c464', (luz - .5) * f * 1.6), 5); }
  }
});
const pedraria = (c, w, h, r, f = .5) => { c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w * h / 26; i++) { c.fillStyle = r() < .5 ? `rgba(20,16,14,${r() * f * .5})` : `rgba(255,226,180,${r() * f * .32})`; const q = 1 + r() * 3.4; c.fillRect(r() * w, r() * h, q, q * .8); } c.restore(); };
const lanterna = sprite(180, 260, (c, w, h) => {
  const r = semente(3), bloco = (x0, x1, y0, x2, x3, y1) => { const g = c.createLinearGradient(Math.min(x0, x2), 0, Math.max(x1, x3), 0); g.addColorStop(0, '#2d2a2a'); g.addColorStop(.55, '#7b7168'); g.addColorStop(.86, '#c9ab86'); g.addColorStop(1, '#6a5c50'); c.fillStyle = g; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x3, y1); c.lineTo(x2, y1); c.fill(); };
  bloco(74, 106, 142, 68, 112, 240); bloco(58, 122, 236, 48, 132, 258); bloco(52, 128, 126, 64, 116, 146); bloco(62, 118, 70, 66, 114, 128); bloco(84, 96, 28, 34, 146, 74); bloco(32, 148, 70, 40, 140, 80); bloco(82, 98, 12, 84, 96, 30); pedraria(c, w, h, r, .7);
  c.fillStyle = '#ffcf7a'; c.fillRect(77, 84, 26, 36); let g = c.createRadialGradient(90, 104, 1, 90, 104, 22); g.addColorStop(0, '#fffbe2'); g.addColorStop(1, 'rgba(255,140,40,.65)'); c.fillStyle = g; c.fillRect(77, 84, 26, 36); c.fillStyle = '#4a3c32'; c.fillRect(89, 84, 2.4, 36); c.fillRect(77, 100, 26, 2.4);
  g = c.createRadialGradient(90, 102, 6, 90, 102, 86); g.addColorStop(0, 'rgba(255,170,80,.6)'); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 180, 200);
});
const rocha = sprite(180, 100, (c, w, h) => {
  const r = semente(8), face = (p, a, b) => { const g = c.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.fill(); };
  face([[10, 97], [28, 46], [76, 16], [88, 58], [70, 97]], '#5a514c', '#25211f'); face([[76, 16], [134, 32], [120, 66], [88, 58]], '#d8b48c', '#8a7564'); face([[88, 58], [120, 66], [110, 98], [70, 97]], '#6a5e55', '#332c28'); face([[134, 32], [170, 97], [110, 98], [120, 66]], '#b08c6a', '#574a40'); pedraria(c, w, h, r, .9);
  c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(${70 + r() * 50},${84 + r() * 40},38,.5)`; c.fillRect(24 + r() * 100, 14 + r() * r() * 50, 3, 2); } c.restore();
});
const capim = sprite(120, 80, c => { const r = semente(6); for (let i = 0; i < 90; i++) folha(c, 14 + r() * 92, 80, 20 + r() * 52, -Math.PI / 2 + (r() - .5) * 1.1, 1.7, mistura(i < 40 ? '#10190c' : '#2f3f1a', i < 40 ? '#3a4a20' : '#cdb75e', r()), (r() - .5) * 14); });
const CENA = { bordo1: [bordo(11), 5.6], bordo2: [bordo(42), 6.6], pinho: [pinheiro(19), 7], bambu: [bambu, 6.4], lanterna: [lanterna, 1.7], rocha: [rocha, .9], capim: [capim, .55] };
export const OBJETOS = (() => {
  const r = semente(5), o = [];
  for (let z = 4.5; z < 60; z += 3.4) for (const l of [-1, 1]) { const k = r(); o.push({ x: l * (4.9 + r() * 5.5), z: z + r() * 2, tipo: k < .24 ? 'bordo1' : k < .44 ? 'bordo2' : k < .68 ? 'pinho' : k < .88 ? 'bambu' : 'rocha', vira: r() < .5 }); }
  for (let z = 6; z < 50; z += 8) for (const l of [-1, 1]) o.push({ x: l * 3.3, z, tipo: 'lanterna' });
  for (let z = 1.8; z < 26; z *= 1.17) for (const l of [-1, 1]) o.push({ x: l * (2.85 + r() * 1.5), z, tipo: 'capim', vira: r() < .5 });
  return o;
})();
export function desenharObjeto(c, o, P) {
  const [img, alt] = CENA[o.tipo], h = alt * P.e, w = h * img.width / img.height;
  c.save(); c.translate(P.x, P.y); if (o.vira) c.scale(-1, 1);
  c.globalAlpha = Math.min(1, Math.max(.15, (o.z - 1.2) / 1.6)) * Math.min(1, Math.max(.3, 1.35 - o.z / 48)); // o longe se dissolve na névoa do papel
  c.drawImage(img, -w / 2, -h, w, h); c.restore();
}

/** Claridade redonda de uma cor, para a luz dos poderes. */
const claroes = new Map();
export function clarao(cor) { let s = claroes.get(cor); if (!s) { s = sprite(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, rgba(cor, .9)); g.addColorStop(.35, rgba(cor, .38)); g.addColorStop(1, rgba(cor, 0)); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); claroes.set(cor, s); } return s; }
const faixaTinta = (W, H) => sprite(Math.ceil(W * 1.1), Math.ceil(H * .2), (c, w, h) => { const r = semente(23); pincelada(c, [[-w * .04, h * .5], [w * .3, h * .46], [w * .65, h * .53], [w * .99, h * .47]], h * .74, NANQUIM, r, 1, k => 1 - k * .12, .16); pincelada(c, [[0, h * .42], [w * .4, h * .5], [w * .95, h * .5]], h * .62, NANQUIM, r, .9, k => 1 - k * .1, .1); });
/** real: céu, serras e chão vindos da placa de vídeo; sem eles, o vale é pintado a pincel. */
export function criarFundo(W, H, hor, real) {
  const L = Math.ceil(W * 1.16);
  if (real) return { real, L, faixa: faixaTinta(W, H), papel: sprite(W, H, c => { const g = c.createRadialGradient(W / 2, H * .48, H * .42, W / 2, H / 2, W * .66); g.addColorStop(0, 'rgba(20,10,20,0)'); g.addColorStop(1, 'rgba(16,8,20,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }) };
  const serra = (n, base, amp, passo, cor, forca) => sprite(L, H, c => {
    const r = semente(n), p = []; for (let x = -passo; x < L + passo * 2; x += passo) p.push([x, hor - base - Math.pow(r(), 1.5) * amp]);
    const alto = Math.min(...p.map(q => q[1])), g = c.createLinearGradient(0, alto, 0, hor + 4); g.addColorStop(0, rgba(cor, forca)); g.addColorStop(.55, rgba(cor, forca * .45)); g.addColorStop(1, rgba(cor, 0));
    const fino = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 8; k++) { const f = k / 8, e = f * f * (3 - 2 * f); fino.push([p[i][0] + passo * f, p[i][1] + (p[i + 1][1] - p[i][1]) * e + (r() - .5) * amp * .05]); }
    forma(c, [[-passo, hor + 4], ...fino, [L + passo, hor + 4]], g);
    for (let i = 1; i < p.length - 1; i++) { // cristas a pincel e textura escorrendo pela encosta
      pincelada(c, [p[i - 1], [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2 - amp * .03], p[i]], H * .011, cor, r, forca, undefined, .4);
      if (p[i][1] < p[i - 1][1] && p[i][1] < p[i + 1][1]) for (let k = 0; k < 4; k++) { const d = (r() - .3) * passo * .7; pincelada(c, [p[i], [p[i][0] + d * .5, p[i][1] + amp * .22], [p[i][0] + d, p[i][1] + amp * (.35 + r() * .3)]], H * .02, cor, r, forca * .42, undefined, .7); }
    }
  });
  const ceu = sprite(L, H, c => {
    const r = semente(9); c.fillStyle = PAPEL; c.fillRect(0, 0, L, H);
    const g = c.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, 'rgba(84,112,118,.5)'); g.addColorStop(.5, 'rgba(140,160,152,.2)'); g.addColorStop(1, 'rgba(240,205,150,.35)'); c.fillStyle = g; c.fillRect(0, 0, L, hor);
    for (let i = 0; i < 16; i++) { const x = r() * L, y = r() * hor * .8, q = H * (.12 + r() * .25), m = c.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, `rgba(${i % 2 ? '70,92,98' : '250,240,214'},.16)`); m.addColorStop(1, 'rgba(120,120,110,0)'); c.fillStyle = m; c.fillRect(x - q, y - q, q * 2, q * 2); }
    const sx = L * .64, sy = hor * .5, sr = H * .15; // sol em carmim, pintado em voltas
    circ(c, sx, sy, sr, 'rgba(204,62,36,.72)'); for (let k = 0; k < 5; k++) { const q = sr * (.94 - k * .17); pincelada(c, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU + k; return [sx + Math.cos(a) * q, sy + Math.sin(a) * q]; }), sr * .22, k % 2 ? '#d9532f' : '#b92f1a', r, .3, () => 1, .15); }
    for (let i = 0; i < 6; i++) { const x = r() * L, y = hor * (.2 + r() * .65), w = W * (.12 + r() * .2); pincelada(c, [[x - w / 2, y], [x, y - H * .008], [x + w / 2, y + H * .004]], H * .022, '#f7eed8', r, .5, undefined, .6); }
    for (let i = 0; i < 7; i++) { const x = L * .38 + i * W * .021 + r() * 14, y = hor * (.3 - Math.abs(i - 3) * .03) + r() * 10, q = H * .011; folha(c, x, y, q, -2.6, 1.6, NANQUIM, 2); folha(c, x, y, q, -.5, 1.6, NANQUIM, -2); }
  });
  const torre = sprite(L, H, c => {
    const r = semente(4);
    for (const [px, e, a] of [[.2, 1, .75], [.26, .6, .5], [.84, .75, .6]]) {
      const x = L * px, u = H * .034 * e;
      for (let i = 0; i < 4; i++) {
        const y = hor - u * (1.1 + i * 1.5), w = u * (2.5 - i * .45); c.fillStyle = rgba('#4a4644', a * .6); c.fillRect(x - w * .5, y, w, u * 1.5);
        pincelada(c, [[x - w * 1.3, y - u * .05], [x - w * .6, y + u * .12], [x, y - u * .3], [x + w * .6, y + u * .12], [x + w * 1.3, y - u * .05]], u * .5, NANQUIM, r, a, undefined, .1);
        c.fillStyle = rgba('#e07a34', a); c.fillRect(x - w * .14, y + u * .5, w * .28, u * .4);
      }
    }
    const g = c.createLinearGradient(0, hor - H * .07, 0, hor); g.addColorStop(0, rgba(PAPEL, 0)); g.addColorStop(1, rgba(PAPEL, .85)); c.fillStyle = g; c.fillRect(0, hor - H * .07, L, H * .07 + 2);
  });
  const chao = sprite(L, H - Math.floor(hor), (c, w, h) => {
    const r = semente(14), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9dfc0'); g.addColorStop(.18, '#d3d2a6'); g.addColorStop(1, '#9fae85'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const k = r(), y = h * (.05 + k * k * .95), q = w * (.03 + k * .1), x = r() * w; pincelada(c, [[x - q, y], [x, y - 3], [x + q, y + 2]], 4 + k * 22, i % 3 ? '#6f8560' : '#efe6c6', r, .2, undefined, .7); }
  });
  // Folha de papel: fibras, grão e bordas gastas, multiplicados sobre a cena inteira.
  const papel = sprite(W, H, c => {
    const r = semente(71); // transparente: bem mais barato que multiplicar a tela toda
    for (let i = 0; i < W * H / 260; i++) { c.fillStyle = `rgba(110,86,48,${r() * .11})`; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 420; i++) folha(c, r() * W, r() * H, 14 + r() * 46, r() * TAU, .7, `rgba(120,90,50,${.06 + r() * .12})`, (r() - .5) * 14);
    const g = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .66); g.addColorStop(0, 'rgba(150,110,60,0)'); g.addColorStop(1, 'rgba(120,80,40,.42)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
  const faixa = faixaTinta(W, H);
  const serras = [serra(21, H * .1, H * .2, W * .1, '#5d6f74', .5), serra(33, H * .03, H * .12, W * .065, '#33403f', .72)], topo = Math.max(0, Math.floor(hor - H * .36)), alt = Math.ceil(hor + 4) - topo;
  const recorte = imgs => sprite(L, alt, c => imgs.forEach(i => c.drawImage(i, 0, -topo)));
  return { ceu: sprite(L, Math.ceil(hor) + 2, c => c.drawImage(ceu, 0, 0)), topo, longe: recorte([serras[0]]), perto: recorte([serras[1], torre]), chao, papel, faixa, L };
}
export function desenharFundo(c, f, W, H, hor, camX, proj, camY = 1.55) {
  const x0 = (W - f.L) / 2;
  if (f.real) { // o chão é um plano: inclinar e esticar a imagem equivale a mover a câmera sobre ele
    const q = f.real; c.drawImage(q.ceu, x0 - camX * W * .006, 0, f.L, Math.ceil(hor) + 2); c.drawImage(q.longe, x0 - camX * W * .013, hor - q.alt + 1, f.L, q.alt); c.drawImage(q.perto, x0 - camX * W * .022, hor - q.alt + 1, f.L, q.alt);
    c.save(); c.transform(1, 0, -camX / 1.55, camY / 1.55, (W - q.cw) / 2, hor); c.drawImage(q.chao, 0, 0, q.cw, q.ch); c.restore(); return;
  }
  c.drawImage(f.ceu, x0 - camX * W * .006, 0); c.drawImage(f.longe, x0 - camX * W * .013, f.topo);
  c.drawImage(f.perto, x0 - camX * W * .022, f.topo);
  c.drawImage(f.chao, x0 - camX * W * .03, Math.floor(hor));
  const faixa = (a, b, cor, z0 = .7) => { const p = proj(a, 0, z0), q = proj(b, 0, z0), r = proj(b, 0, 60), s = proj(a, 0, 60); forma(c, [[p.x, p.y], [q.x, q.y], [r.x, r.y], [s.x, s.y]], cor); };
  faixa(-2.75, 2.75, '#eadab4'); faixa(-2.7, -1.5, 'rgba(150,120,80,.2)'); faixa(1.7, 2.7, 'rgba(150,120,80,.13)');
  for (const l of [-1, 1]) for (const [a, w, al] of [[2.72, .09, .85], [2.6, .03, .5], [2.86, .035, .4]]) faixa(l * a, l * (a + w), rgba(NANQUIM, al));
  for (let z = 1.5; z < 34; z *= 1.3) { const a = proj(-2.3 + (z * 7 % 3.6), 0, z), l = a.e * .55; folha(c, a.x, a.y, l, .03, a.e * .016, 'rgba(60,48,38,.5)', a.e * .02); }
}
/** Envelhece a cena pronta com a textura do papel. */
export function envelhecer(c, f) { c.drawImage(f.papel, 0, 0); }

/** Borrão de tinta ou de chama, com respingos; guardado por cor para ser barato. */
const borroes = new Map();
export function borrao(c, x, y, r, cor, id = 0) {
  const n = Math.floor(id * 97) % 4, ch = cor + n; let s = borroes.get(ch);
  if (!s) borroes.set(ch, s = sprite(128, 128, g => {
    const q = semente(31 + n * 17), pts = Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU, d = 40 + Math.sin(a * 3 + n) * 5 + (q() - .5) * 9; return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d]; });
    forma(g, pts, rgba(cor, .92)); g.strokeStyle = rgba(cor, .45); g.lineWidth = 5; g.stroke();
    for (let i = 0; i < 9; i++) { const a = q() * TAU; circ(g, 64 + Math.cos(a) * (46 + q() * 14), 64 + Math.sin(a) * (46 + q() * 14), 1 + q() * 4, cor); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) folha(g, 30 + q() * 40, 30 + q() * 66, 34 + q() * 26, n + (q() - .5) * .3, 1.2 + q() * 1.4, 'rgba(0,0,0,.5)');
  }));
  c.save(); c.translate(x, y); c.rotate(id * 40); const k = r * 1.5; c.drawImage(s, -k, -k, k * 2, k * 2); c.restore();
}
/** Pincelada pronta como imagem, para o CSS dos menus. */
export function urlPincelada(cor, n = 5, w = 460, h = 84) { return `url(${sprite(w, h, c => { const r = semente(n); for (let i = 0; i < 2; i++) pincelada(c, [[4, h * .52], [w * .35, h * .46], [w * .7, h * .54], [w - 5, h * .48]], h * .84, cor, r, 1, k => 1 - k * .1, .07); }).toDataURL()})`; }

/* ---------- Clã Mariposa ---------- */
const PAL = {
  batedor: { pano: '#4d5a62', som: '#2d363c', capa: '#c4361f', capaS: '#8e2016', masc: '#f3e8cf', olho: '#c4361f' },
  atirador: { pano: '#7d7a52', som: '#4e4c36', capa: '#d9a040', capaS: '#a06d25', masc: '#f3e8cf', olho: '#2c6a62' },
  bruto: { pano: '#4a3d40', som: '#2b2427', capa: '#a3a196', capaS: '#6b6a64', masc: '#ddd8c6', olho: '#d9722c' },
  rival: { pano: '#2c6a62', som: '#1b423f', capa: '#d9a040', capaS: '#a06d25', masc: '#e6c79c', olho: '#1d1a1c' },
  mestre: { pano: '#2f3338', som: '#1d1f24', capa: '#efe2c2', capaS: '#c9b78e', masc: '#f8ecd0', olho: '#c4361f' },
};
/* Clãs dos outros níveis: cada um com as cores dos seus três guerreiros. `pele` = corpo, `ventre` = parte clara. */
const PAL_CLA = {
  sapo: {
    batedor: { pano: '#5a4a34', som: '#382d20', capa: '#4f8a3c', capaS: '#2f5a26', masc: '#e8dfa8', olho: '#f0b429', pele: '#6f9a3e', ventre: '#d9d690' },
    atirador: { pano: '#3f5a5c', som: '#263a3c', capa: '#c98a2c', capaS: '#8a5a1a', masc: '#f0e2b0', olho: '#f0b429', pele: '#4e8f78', ventre: '#cfe0b8' },
    bruto: { pano: '#4a3430', som: '#2c1f1d', capa: '#8d8a70', capaS: '#5b5946', masc: '#ddd3a8', olho: '#e8632a', pele: '#8a6d3a', ventre: '#dcc48c' },
  },
  macaco: {
    batedor: { pano: '#a8442a', som: '#6c2718', capa: '#e0a83a', capaS: '#a8741f', masc: '#f3dcae', olho: '#3a2416', pele: '#7a4e2c', ventre: '#e6b48c' },
    atirador: { pano: '#3f5470', som: '#263548', capa: '#d9cfae', capaS: '#a0967a', masc: '#f3e6c4', olho: '#3a2416', pele: '#a98a5c', ventre: '#e9c4a4' },
    bruto: { pano: '#3d3a36', som: '#24221f', capa: '#b08a4a', capaS: '#735829', masc: '#e6d6b4', olho: '#7a1f14', pele: '#4a4038', ventre: '#b99a86' },
  },
  cobra: {
    batedor: { pano: '#4b3a62', som: '#2d2340', capa: '#c9b045', capaS: '#8a7526', masc: '#ece0b4', olho: '#e8d02c', pele: '#5f7f4a', ventre: '#e6d9a0' },
    atirador: { pano: '#6a2f3a', som: '#421b24', capa: '#d9c9a0', capaS: '#a09068', masc: '#f3e6c4', olho: '#ff7a2c', pele: '#a8662f', ventre: '#f0d8a4' },
    bruto: { pano: '#2e3a40', som: '#1a2328', capa: '#8f9a98', capaS: '#58625f', masc: '#dfe0cc', olho: '#e2402c', pele: '#38505a', ventre: '#c4cfb8' },
  },
  lesma: {
    batedor: { pano: '#5f6f96', som: '#3c4868', capa: '#e6dcef', capaS: '#b3a3c6', masc: '#fbf3ff', olho: '#4a2f6a', pele: '#b9a0cc', ventre: '#efe2f2' },
    atirador: { pano: '#3f7a78', som: '#26504f', capa: '#f0d7a8', capaS: '#bd9d66', masc: '#fff6e0', olho: '#2a4a4a', pele: '#d9b39a', ventre: '#f7e4d0' },
    bruto: { pano: '#4a3a4c', som: '#2c212e', capa: '#a7a0b0', capaS: '#6c6576', masc: '#e9e2ee', olho: '#7a1f3a', pele: '#7a6488', ventre: '#cbb8d2' },
  },
};
const BRANCO = { pele: '#fff', ventre: '#fff', pano: '#fff', som: '#fff', capa: '#fff', capaS: '#ffe', masc: '#fff', olho: '#fff' };

/** Ninja do duelo: rosto coberto e chapéu de palha. */
function chapeu(c, p) {
  forma(c, [[-25, -178], [25, -178], [23, -160], [-23, -160]], p.masc, 4);
  for (const l of [-1, 1]) { forma(c, [[l * 5, -169], [l * 18, -174], [l * 17, -166], [l * 8, -164]], p.olho); folha(c, l * 4, -174, 17, l > 0 ? -.3 : Math.PI + .3, 2.4, NANQUIM); }
  tecido(c, [[-27, -162], [0, -165], [27, -162], [22, -146], [0, -138], [-22, -146]], p.som, 4);
  pintar(c, [[-62, -176], [-30, -200], [0, -226], [30, -200], [62, -176], [30, -181], [0, -183], [-30, -181]], '#d8b878', 6, .4);
  for (let i = -4; i <= 4; i++) folha(c, i * 1.5, -221, 44 + Math.abs(i) * 5, Math.PI / 2 - i * .27, 1.5, 'rgba(70,45,25,.65)');
  for (const l of [-1, 1]) folha(c, l * 30, -181, 34, Math.PI / 2 + l * .35, 2, p.capa, l * 4);
}
function mascara(c, p, tipo) {
  for (const l of [-1, 1]) { // antenas plumadas
    folha(c, l * 6, -190, 58, l > 0 ? -.98 : Math.PI + .98, 4.5, NANQUIM, l * -7);
    for (let i = 1; i < 8; i++) { const x = l * (8 + i * 4), y = -195 - i * 5.6; folha(c, x, y, 13 - i * .6, l > 0 ? .35 : Math.PI - .35, 1.9, NANQUIM); folha(c, x, y, 9, l > 0 ? -1.9 : Math.PI + 1.9, 1.6, NANQUIM); }
  }
  const lado = [...cubica([0, -150], [-10, -146], [-26, -148], [-24, -164]), ...cubica([-24, -164], [-42, -176], [-36, -200], [-16, -194]), ...cubica([-16, -194], [-8, -193], [-3, -190], [0, -184], 4)];
  pintar(c, [...lado, [0, -184], ...lado.slice(1).reverse().map(([x, y]) => [-x, y])], p.masc, 5.5, .42);
  for (const l of [-1, 1]) {
    for (let i = 0; i < 3; i++) folha(c, l * (33 - i * 4), -186 + i * 8, 12, l > 0 ? Math.PI - .25 : .25, 1.3, 'rgba(60,40,34,.45)');
    forma(c, [[l * 6, -170], [l * 26, -182], [l * 24, -166], [l * 11, -162]], NANQUIM); circ(c, l * 18, -171, 5.2, p.olho); circ(c, l * 18, -171, 2, '#fff8dc');
    forma(c, [[l * 9, -156], [l * 18, -158], [l * 12, -151]], p.olho);
  }
  if (tipo === 'mestre') forma(c, [[0, -188], [6, -178], [0, -166], [-6, -178]], p.olho, 3);
}
const espelhar = pts => [...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])];
/** Bastão de bambu do Clã do Macaco. */
function bastao(c, x, y, ang, tam) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(tam, tam); membro(c, [[0, 62], [0, -84]], 9, '#b9963f', 5);
  for (const k of [40, 8, -28, -60]) { c.strokeStyle = 'rgba(60,38,14,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-5, k); c.quadraticCurveTo(0, k + 3, 5, k); c.stroke(); } folha(c, -2, 54, 112, -Math.PI / 2, 1.4, 'rgba(255,240,180,.7)'); c.restore();
}
function cabecaSapo(c, p, bal) {
  for (const l of [-1, 1]) { tecido(c, [[l * 8, -186], [l * 12, -214], [l * 28, -223], [l * 44, -212], [l * 44, -188]], p.pele, 5); }
  pintar(c, curvar(espelhar([[0, -204], [26, -202], [50, -186], [57, -166], [44, -146], [20, -137], [0, -135]])), p.pele, 6);
  pintar(c, curvar(espelhar([[0, -163], [30, -165], [50, -163], [40, -147], [18, -139], [0, -138]])), p.ventre, 0, .5);
  for (const l of [-1, 1]) { // olhos no alto, de pupila deitada
    circ(c, l * 28, -205, 13, NANQUIM); circ(c, l * 28, -205, 10.6, p.olho); c.fillStyle = NANQUIM; c.beginPath(); c.ellipse(l * 28, -205, 7.6, 3.4, 0, 0, TAU); c.fill(); circ(c, l * 28 + 3.5, -209, 2.2, '#fffbe0');
    tecido(c, [[l * 13, -214], [l * 28, -222], [l * 43, -211], [l * 40, -206], [l * 28, -212], [l * 15, -207]], p.pele, 3);
    circ(c, l * 6, -180, 1.9, NANQUIM); for (const [x, y, r] of [[42, -180, 3.6], [34, -188, 2.4], [48, -170, 2.6], [16, -195, 2.6]]) { circ(c, l * x, y, r + 1, 'rgba(30,30,12,.4)'); circ(c, l * x + .8, y - .8, r * .8, p.ventre); }
  }
  c.strokeStyle = NANQUIM; c.lineWidth = 4; c.beginPath(); c.moveTo(-52, -168); c.quadraticCurveTo(-26, -158 + bal, 0, -161); c.quadraticCurveTo(26, -158 + bal, 52, -168); c.stroke();
}
function cabecaMacaco(c, p, tipo) {
  for (const l of [-1, 1]) { tecido(c, [[l * 30, -186], [l * 48, -194], [l * 54, -178], [l * 45, -163], [l * 30, -165]], p.pele, 4.5); tecido(c, [[l * 35, -183], [l * 46, -187], [l * 48, -177], [l * 42, -169]], p.ventre); }
  const pelo = []; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, q = i % 2 ? 1 : 1.13 + acaso(i * 3) * .1; pelo.push([Math.sin(a) * 38 * q, -176 - Math.cos(a) * 37 * q]); } pintar(c, pelo, p.pele, 5);
  for (let i = -3; i <= 3; i++) folha(c, i * 4, -206, 24 - Math.abs(i) * 2, -Math.PI / 2 + i * .22, 4, NANQUIM), folha(c, i * 4, -205, 20 - Math.abs(i) * 2, -Math.PI / 2 + i * .22, 2.6, p.pele);
  pintar(c, curvar(espelhar([[0, -188], [10, -196], [25, -193], [29, -178], [21, -166], [25, -152], [14, -142], [0, -140]])), p.ventre, 3.5, .5);
  for (const l of [-1, 1]) {
    c.fillStyle = '#fff6de'; c.beginPath(); c.ellipse(l * 13, -178, 7.6, 5.6, 0, 0, TAU); c.fill(); circ(c, l * 12, -177, 4.2, p.olho); circ(c, l * 12 + 1.4, -179, 1.3, '#fff');
    folha(c, l * 3, -183, 24, l > 0 ? -.32 : Math.PI + .32, 4.2, NANQUIM, l * -2); circ(c, l * 3.4, -164, 1.9, NANQUIM);
    folha(c, l * 24, -160, 18, l > 0 ? .5 : Math.PI - .5, 3, p.pele); folha(c, l * 22, -153, 16, l > 0 ? .8 : Math.PI - .8, 3, p.pele);
  }
  c.strokeStyle = NANQUIM; c.lineWidth = 3; c.beginPath(); c.moveTo(-15, -153); c.quadraticCurveTo(0, -146, 15, -155); c.stroke(); for (const l of [-1, 1]) forma(c, [[l * 7, -151], [l * 11, -151.5], [l * 9, -145]], '#fff8e6');
  tecido(c, [[-37, -194], [0, -203], [37, -194], [36, -187], [0, -195], [-36, -187]], p.capa, 3.5); if (tipo === 'atirador') tecido(c, [[34, -192], [58, -204], [54, -190], [38, -187]], p.capa, 3);
}
function cabecaCobra(c, p, bal) {
  pintar(c, curvar(espelhar([[0, -222], [22, -221], [46, -207], [60, -182], [50, -156], [28, -138], [12, -132], [0, -131]])), p.pele, 6);
  pintar(c, curvar(espelhar([[0, -206], [18, -204], [36, -190], [43, -176], [34, -157], [18, -142], [0, -138]])), p.ventre, 0, .5);
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(60,46,20,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-38 + Math.abs(i - 2.4) * 6, -190 + i * 9); c.quadraticCurveTo(0, -180 + i * 9, 38 - Math.abs(i - 2.4) * 6, -190 + i * 9); c.stroke(); }
  for (const l of [-1, 1]) { circ(c, l * 45, -184, 7, NANQUIM); circ(c, l * 45, -184, 4.6, p.olho); circ(c, l * 45, -184, 1.8, NANQUIM); for (let i = 0; i < 4; i++) circ(c, l * (28 + i * 6), -211 + i * 4, 2, 'rgba(20,24,14,.45)'); }
  c.strokeStyle = '#c4263a'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, -152); c.quadraticCurveTo(bal * 3, -140, 1, -130); c.moveTo(1, -130); c.lineTo(-7, -121); c.moveTo(1, -130); c.lineTo(9, -122); c.stroke();
  pintar(c, curvar(espelhar([[0, -204], [15, -202], [27, -188], [25, -172], [15, -156], [0, -151]])), p.pele, 5);
  for (const l of [-1, 1]) {
    forma(c, [[l * 6, -178], [l * 24, -189], [l * 23, -175], [l * 11, -171]], NANQUIM); c.fillStyle = p.olho; c.beginPath(); c.ellipse(l * 16.5, -178.5, 5.6, 5, 0, 0, TAU); c.fill(); c.fillStyle = NANQUIM; c.beginPath(); c.ellipse(l * 16.5, -178.5, 1.5, 4.6, 0, 0, TAU); c.fill();
    circ(c, l * 4, -163, 1.5, NANQUIM); forma(c, [[l * 6, -156], [l * 11, -158], [l * 8, -143]], '#fffbe8', 1.5);
    for (let i = 0; i < 3; i++) folha(c, l * (4 + i * 5), -197 + i * 3, 10, Math.PI / 2, 2.4, 'rgba(20,24,14,.4)');
  }
}
function cabecaLesma(c, p, bal) {
  for (const l of [-1, 1]) { // antenas com olhos na ponta
    const x = l * (30 + bal * 2), y = -240 + l * bal * 3; membro(c, [[l * 13, -194], [l * 20, -216], [x, y]], 9, p.pele, 5); circ(c, x, y - 2, 11.5, NANQUIM); circ(c, x, y - 2, 9.2, '#fffaf0'); circ(c, x, y - 1, 5.4, p.olho); circ(c, x + 2, y - 4, 1.9, '#fff');
    membro(c, [[l * 15, -158], [l * 30, -150 + bal]], 6, p.pele, 4);
  }
  pintar(c, curvar(espelhar([[0, -207], [20, -204], [34, -188], [36, -166], [27, -148], [0, -138]])), p.pele, 6);
  pintar(c, curvar(espelhar([[0, -172], [17, -171], [25, -161], [18, -147], [0, -142]])), p.ventre, 0, .5);
  for (const [x, y, r] of [[-20, -190, 4], [-9, -199, 2.8], [14, -193, 3.6], [25, -180, 2.6], [-28, -176, 2.8], [3, -186, 2.4]]) circ(c, x, y, r, 'rgba(60,34,80,.35)');
  c.strokeStyle = NANQUIM; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-12, -157); c.quadraticCurveTo(0, -151 + bal, 12, -157); c.stroke(); folha(c, 8, -201, 26, .85, 4, 'rgba(255,255,255,.7)', -3);
}
/** Da cintura para baixo da cobra: cauda que serpenteia e termina enrolada no chão. */
function caudaCobra(c, p, f) {
  const n = 22, eixo = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [Math.sin(k * 5.4 + f) * 30 * k + Math.pow(Math.max(0, k - .5) * 2, 1.5) * 98, -92 + Math.sin(Math.min(1, k * 1.35) * Math.PI / 2) * 80 - Math.pow(Math.max(0, k - .8) * 5, 2) * 13]; }), larg = k => 27 * Math.pow(1 - k * .985, .72);
  const e = [], d = []; eixo.forEach((q, i) => { const w = larg(i / n), a = eixo[Math.max(0, i - 1)], z = eixo[Math.min(n, i + 1)], h = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, nx = -(z[1] - a[1]) / h, ny = (z[0] - a[0]) / h; e.push([q[0] + nx * w, q[1] + ny * w]); d.unshift([q[0] - nx * w, q[1] - ny * w]); });
  pintar(c, [...e, ...d], p.pele, 6);
  for (let i = 0; i < n - 9; i++) { const q = eixo[i], w = larg(i / n) * .62; c.fillStyle = p.ventre; c.beginPath(); c.ellipse(q[0], q[1] + 3, w, 3.6, 0, 0, TAU); c.fill(); }
}
/** Pé largo da lesma: saia mole que ondula ao deslizar. */
function peLesma(c, p, f) {
  const pts = [[-26, -96], [0, -100], [26, -96], [40, -58], [60, -26]]; for (let i = 0; i <= 12; i++) pts.push([66 - i * 11, -7 + Math.sin(i * 1.5 + f * 2) * 5]); pts.push([-60, -26], [-40, -58]);
  pintar(c, curvar(pts), p.pele, 6); for (const [x, y, r] of [[-30, -44, 5], [22, -54, 4], [-8, -30, 4.4], [40, -28, 5], [-46, -22, 3.6], [6, -66, 3]]) circ(c, x, y, r, 'rgba(60,34,80,.3)');
  for (let i = 0; i < 9; i++) folha(c, -52 + i * 13, -8, 20 + (i % 3) * 6, -Math.PI / 2 + (4 - i) * .1, 1.8, 'rgba(40,22,54,.4)'); folha(c, 20, -84, 58, 1.0, 5, 'rgba(255,255,255,.55)', -4);
}
/** Pernas dobradas e abertas do sapo. */
function pernasSapo(c, p, s, corre) {
  for (const l of [-1, 1]) { const k = Math.max(0, s * l) * corre * 18;
    tecido(c, [[l * 6, -88], [l * 34, -92], [l * 66, -62 - k], [l * 60, -40 - k], [l * 34, -30 - k], [l * 14, -46]], p.som, 5); tecido(c, [[l * 58, -58 - k], [l * 66, -44 - k], [l * 48, -14 - k * .5], [l * 36, -18 - k * .5]], p.pele, 4.5);
    tecido(c, [[l * 34, -20 - k * .5], [l * 50, -20 - k * .5], [l * 78, -6], [l * 72, 1], [l * 60, -4], [l * 56, 3], [l * 44, -2], [l * 36, 2], [l * 28, -6]], p.pele, 4.5); }
}
const CORPO = { sapo: [1.1, .9], macaco: [.94, .96], cobra: [.96, 1.02], lesma: [1, .94] };
function lamina(c, x, y, ang, tam = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(tam, tam);
  membro(c, [[0, 10], [0, -8]], 7, '#8c2f28', 5);
  pintar(c, [...cubica([-6, -12], [-3.3, -38.7], [7.3, -60.7], [26, -78]), ...cubica([26, -78], [18, -52.7], [11.7, -30.7], [7, -12])], '#e8f1ee', 6);
  forma(c, [[1, -14], [7, -13], [20, -66]], '#9db6b6'); c.restore();
}
/** Manga larga: ombro, cotovelo e punho, alargando até a mão. */
function manga(c, l, a, b, m, cor, som, pele = '#c9a27c') {
  const nor = (p, q, w) => { const h = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / h * w, (q[0] - p[0]) / h * w]; }, n1 = nor(a, b, 11), n2 = nor(a, m, 15), n3 = nor(b, m, 17), mais = (p, n, s) => [p[0] + n[0] * s, p[1] + n[1] * s];
  circ(c, m[0], m[1], 8.5, NANQUIM); circ(c, m[0] - 1, m[1] - 1.5, 6, pele);
  const f = [b[0] + (m[0] - b[0]) * .82, b[1] + (m[1] - b[1]) * .82];
  tecido(c, [mais(a, n1, 1), mais(b, n2, 1), mais(f, n3, 1.15), mais(f, n3, -1.15), mais(b, n2, -1), mais(a, n1, -1)], cor, 5);
  tecido(c, [b, mais(f, n3, .9), mais(f, n3, -.9), mais(b, n2, -.7)], som); folha(c, a[0], a[1] + 4, Math.hypot(b[0] - a[0], b[1] - a[1]) * .9, Math.atan2(b[1] - a[1], b[0] - a[0]), 1.6, 'rgba(20,16,18,.6)', l * 3);
}
/** Desenha com os pés na origem; 200 unidades = altura do inimigo. */
export function desenharInimigo(c, e, t) {
  pincel = { n: 0, id: e.id, quadro: Math.floor(t * 6) % 3, branco: e.flash > 0 };
  try { pintarInimigo(c, e, t); } finally { pincel = null; }
}
function pintarInimigo(c, e, t) {
  const cla = PAL_CLA[e.cla] ? e.cla : null, p = e.flash > 0 ? BRANCO : (cla ? PAL_CLA[cla] : PAL)[e.tipo], arma = cla === 'macaco' ? bastao : lamina, s = Math.sin(e.fase), corre = e.estado === 'correr' ? 1 : .12, bal = Math.sin(t * 5 + e.id), tinta = 'rgba(20,16,18,.62)';
  c.lineCap = c.lineJoin = 'round'; c.save(); if (e.tipo === 'bruto') c.scale(1.26, 1); if (cla) c.scale(...CORPO[cla]);
  if (e.tipo === 'mestre') for (const l of [-1, 1]) { // manto em forma de asas
    const b = Math.sin(t * 3) * 14;
    tecido(c, [[l * 8, -156], [l * 60, -206 - b], [l * 128, -222 - b], [l * 142, -168 - b], [l * 112, -116], [l * 138, -66 + b], [l * 110, -6 + b], [l * 66, -28], [l * 14, -20]], p.capa, 7);
    tecido(c, [[l * 14, -112], [l * 100, -112], [l * 134, -64 + b], [l * 108, -10 + b], [l * 66, -30], [l * 18, -26]], p.capaS);
    for (let i = 0; i < 7; i++) folha(c, l * 20, -128 + i * 5, 100 - Math.abs(i - 3) * 7, (l > 0 ? 0 : Math.PI) + l * (-.75 + i * .27), 1.7, tinta, l * 6); // nervuras
    for (const [x, y, r] of [[92, -166 - b * .6, 20], [92, -66 + b * .5, 13]]) { circ(c, l * x, y, r, NANQUIM); circ(c, l * x - 1, y - 1, r * .74, p.olho); circ(c, l * x - 2, y - 2, r * .3, '#f8e6b8'); }
  }
  c.translate(0, -Math.abs(Math.cos(e.fase)) * (cla === 'cobra' || cla === 'lesma' ? 2 : 7) * corre);
  if (cla === 'macaco') { const w = bal * 7; membro(c, [...cubica([14, -84], [70, -60], [98 + w, -92], [92 + w, -132], 10), ...cubica([92 + w, -132], [88 + w, -160], [58 + w, -156], [66 + w, -134], 8)], 11, p.pele, 5); }
  if (cla === 'cobra') caudaCobra(c, p, e.fase); else if (cla === 'lesma') peLesma(c, p, e.fase); else if (cla === 'sapo') pernasSapo(c, p, s, corre);
  for (let q = 0; q < 2; q++) { const w = bal * 9 + q * 14, f = [[-12, -150], [-40, -146 + q * 8], [-66 - w, -122 + q * 16 - bal * 6], [-96 - w * 1.3, -96 + q * 24 + bal * 9], [-70 - w, -104 + q * 20], [-36, -126 + q * 8]]; tecido(c, f, q ? p.capa : p.capaS, 4.5); } // cachecol ao vento
  if (!cla || cla === 'macaco') for (const l of [-1, 1]) { // calças largas
    const k = Math.max(0, s * l) * corre, y0 = Math.abs(Math.cos(e.fase)) * 7 * corre, h = -k * 40 + y0;
    membro(c, [[l * 19, -14 + h], [l * 23, -3 + h]], 12, '#2a2425', 3);
    tecido(c, [[l * 1, -94], [l * 26, -96], [l * (36 + k * 8), -56 - k * 22], [l * 39, -14 + h], [l * 22, -9 + h], [l * 4, -15 + h], [l * 3, -52 - k * 12]], p.som, 5);
    for (const [x, m] of [[13, 1], [22, .85], [30, .6]]) folha(c, l * x, -88, (76 + h) * m, Math.PI / 2 - l * .06, 1.5, tinta, l * -3);
  }
  tecido(c, [[-30, -154], [0, -160], [30, -154], [37, -140], [27, -110], [38, -70], [0, -64], [-38, -70], [-27, -110], [-37, -140]], p.pano, 6);
  tecido(c, [[6, -156], [34, -150], [27, -110], [37, -72], [12, -67], [16, -110]], p.som);
  for (const [x, l, a, w] of [[-22, 44, 1.0, 3.4], [20, 34, 2.2, 3.4]]) folha(c, x, -146, l, a, w, p.masc); // gola cruzada
  for (const [x, l, a] of [[-24, 34, 1.7], [-10, 26, 1.5], [18, 32, 1.45], [28, 22, 1.75]]) folha(c, x, -98, l, a, 1.6, tinta, 3);
  tecido(c, [[-32, -106], [0, -101], [32, -106], [33, -90], [0, -86], [-33, -90]], p.capa, 4.5); tecido(c, [[-30, -90], [-14, -90], [-18, -52 + bal * 2], [-29, -46 + bal * 3]], p.capaS, 3.5);
  const br = (l, cot, mao) => manga(c, l, [l * 31, -142], cot, mao, p.pano, p.som, p.pele);
  if (e.estado === 'preparar') { br(-1, [-60, -118], [-40, -92]); arma(c, 38, -208, -.5, 1.15); br(1, [64, -164], [38, -204]); }
  else if (e.estado === 'golpe') { br(-1, [-62, -130], [-70, -98]); br(1, [44, -104], [-6, -86]); arma(c, -6, -86, -2.3, 1.7); }
  else { br(-1, [-60, -114 - s * 12 * corre], [-46, -84 + s * 14 * corre]); arma(c, 50, -84 - s * 14 * corre, .55); br(1, [62, -116 + s * 12 * corre], [50, -84 - s * 14 * corre]); }
  if (e.tipo === 'bruto') { // placas amarradas
    for (const l of [-1, 1]) for (let q = 0; q < 3; q++) tecido(c, [[l * 18, -160 + q * 12], [l * 48, -156 + q * 13], [l * (56 + q * 2), -140 + q * 13], [l * 24, -144 + q * 12]], q % 2 ? p.capaS : p.capa, 4.5);
    forma(c, [[-23, -142], [23, -142], [18, -106], [-18, -106]], p.capa, 5); for (let q = 0; q < 3; q++) folha(c, -20 + q, -132 + q * 9, 40 - q * 2, .02, 1.6, tinta);
  }
  if (!cla) tecido(c, [[-27, -148], [-34, -178], [-18, -204], [0, -208], [18, -204], [34, -178], [27, -148], [0, -140]], p.som, 5); // capuz
  tecido(c, [[-38, -152], [0, -161], [38, -152], [32, -136], [8, -124], [-12, -128], [-32, -136]], p.capa, 5); tecido(c, [[-30, -143], [0, -138], [32, -144], [26, -134], [6, -126], [-16, -131]], p.capaS);
  if (cla === 'sapo') cabecaSapo(c, p, bal); else if (cla === 'macaco') cabecaMacaco(c, p, e.tipo); else if (cla === 'cobra') cabecaCobra(c, p, bal); else if (cla === 'lesma') cabecaLesma(c, p, bal);
  else e.tipo === 'rival' ? chapeu(c, p) : mascara(c, p, e.tipo); c.restore();
  if (!pincel.branco) for (let i = 0; i < 9; i++) { // respingos e riscos soltos do pincel
    const a = acaso(e.id * 9 + i), l = i % 2 ? 1 : -1, x = l * (34 + a * 34), y = -12 - acaso(e.id * 5 + i * 3) * 150;
    if (i < 6) circ(c, x, y, .8 + a * 2.1, 'rgba(29,26,28,.8)'); else folha(c, x, y, 14 + a * 14, Math.PI / 2 + l * .3, 1.3, 'rgba(29,26,28,.6)', 3);
  }
}
/* Poses pintadas uma única vez e guardadas: na luta, mostrar um inimigo custa só uma imagem. */
const POSES_CLA = { correr: 8, parado: 4, preparar: 2, golpe: 1 }, quadros = new Map(); let ESCALA = 1.5, claro = null;
function quadroPintado(tipo, cla, pose, k) {
  const ch = `${tipo}|${cla || ''}|${pose}${k}`; let q = quadros.get(ch); if (q) return q;
  const f = k / POSES_CLA[pose] * TAU, seed = { batedor: 1, atirador: 2, bruto: 3, mestre: 4, rival: 5 }[tipo];
  q = sprite(440 * ESCALA, 370 * ESCALA, c => { c.setTransform(ESCALA, 0, 0, ESCALA, 220 * ESCALA, 340 * ESCALA); desenharInimigo(c, { tipo, cla, id: seed, fase: f, estado: pose, flash: 0 }, f / 5); });
  iluminar(q); quadros.set(ch, q); return q;
}
/** Dá volume a um personagem já pintado: a silhueta vira relevo, com luz do poente na direita e sombra embaixo. */
function iluminar(q) {
  const w = q.width, h = q.height, c = q.getContext('2d'), borrar = d => { const p = sprite(Math.ceil(w / d), Math.ceil(h / d), (g, a, b) => { g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, a, b); }); return sprite(w, h, g => { g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, w, h); }).getContext('2d').getImageData(0, 0, w, h).data; };
  const im = c.getImageData(0, 0, w, h), d = im.data, a = borrar(7 * ESCALA), b = borrar(22 * ESCALA), s = Math.max(2, Math.round(3 * ESCALA));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!d[i + 3]) continue; const e = (y * w + Math.max(0, x - s)) * 4, r = (y * w + Math.min(w - 1, x + s)) * 4, u = (Math.max(0, y - s) * w + x) * 4, o = (Math.min(h - 1, y + s) * w + x) * 4;
    const lum = k => a[k] * .3 + a[k + 1] * .5 + a[k + 2] * .2, nx = (a[e + 3] - a[r + 3]) * .008 + (b[e + 3] - b[r + 3]) * .02 + (lum(e) - lum(r)) * .004, ny = (a[u + 3] - a[o + 3]) * .006 + (b[u + 3] - b[o + 3]) * .012 + (lum(u) - lum(o)) * .004;
    const luz = Math.max(.24, Math.min(1.5, .72 + nx * -.62 * -1 - ny * -.5 * -1)), sol = Math.max(0, nx * .9 - ny * .5 - .25), chao = 1 - .32 * Math.max(0, (y / h - .45) / .5);
    d[i] = d[i] * luz * chao * 1.02 + sol * 120; d[i + 1] = d[i + 1] * luz * chao * .94 + sol * 74; d[i + 2] = d[i + 2] * (luz * .9 + .06) * chao * .96 + sol * 34;
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.putImageData(im, 0, 0);
}
/** Clarão do golpe: feito na hora, em uma única tela reaproveitada, em vez de guardar uma cópia clara de cada pose. */
function clarear(q) {
  claro ||= sprite(q.width, q.height, () => {}); const c = claro.getContext('2d');
  c.globalCompositeOperation = 'copy'; c.drawImage(q, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,252,240,.82)'; c.fillRect(0, 0, q.width, q.height); return claro;
}
/** Desenha o inimigo com os pés na origem, a partir das poses prontas. */
export function mostrarInimigo(c, e, t) {
  const pose = e.estado === 'conjurar' ? 'preparar' : POSES_CLA[e.estado] ? e.estado : 'parado', n = POSES_CLA[pose], volta = pose === 'correr' ? e.fase / TAU : t * (pose === 'preparar' ? 3 : 1.1) + e.id * .37;
  const q = quadroPintado(e.tipo, e.cla, pose, Math.floor((volta - Math.floor(volta)) * n) % n); c.drawImage(e.flash > 0 ? clarear(q) : q, -220, -340, 440, 370);
}
let vezCla = 0;
export function escalaCla(v) { ESCALA = v; }
/** Pinta aos poucos as poses de quem vem a seguir ([tipo, clã]) e solta as dos outros: só um nível fica na memória. */
export function prepararCla(quem, espera = 0) {
  const vez = ++vezCla, usa = new Set(quem.map(([t, c]) => `${t}|${c || ''}`)); for (const ch of quadros.keys()) if (!usa.has(ch.slice(0, ch.lastIndexOf('|')))) quadros.delete(ch);
  const fila = []; for (const [tipo, cla] of quem) for (const pose in POSES_CLA) for (let k = 0; k < POSES_CLA[pose]; k++) fila.push([tipo, cla, pose, k]);
  const passo = () => { if (vez !== vezCla) return; const q = fila.shift(); if (!q) return; quadroPintado(...q); setTimeout(passo, 12); }; setTimeout(passo, espera);
}
export const posesProntas = () => quadros.size;
let bonecoPronto = {};
export function desenharBoneco(c, e) {
  const f = e.flash > 0 ? 1 : 0; bonecoPronto[f] ||= sprite(270, 330, g => { g.setTransform(1.5, 0, 0, 1.5, 135, 315); pincelarBoneco(g, { id: 7, flash: f }); }); if (!f && !bonecoPronto.luz) { bonecoPronto.luz = 1; const v = ESCALA; ESCALA = 1.5; iluminar(bonecoPronto[0]); ESCALA = v; }
  c.drawImage(bonecoPronto[f], -90, -210, 180, 220);
}
function pincelarBoneco(c, e) {
  pincel = { n: 0, id: e.id, quadro: 0, branco: e.flash > 0 }; try { pintarBoneco(c, e); } finally { pincel = null; }
}
function pintarBoneco(c, e) {
  const f = e.flash > 0; membro(c, [[0, 0], [0, -150]], 16, f ? '#fff' : '#6a4a36', 8); membro(c, [[-62, -122], [62, -122]], 12, f ? '#fff' : '#6a4a36', 8);
  forma(c, [[-32, -148], [32, -148], [38, -62], [-38, -62]], f ? '#fff' : '#d9b160', 8); forma(c, [[10, -148], [32, -148], [38, -62], [14, -62]], f ? '#fff' : '#b58c42');
  membro(c, [[-34, -128], [34, -128]], 5, '#b23b2a', 4); membro(c, [[-37, -80], [37, -80]], 5, '#b23b2a', 4);
  for (const [r, k] of [[24, NANQUIM], [20, '#f6ead0'], [13, '#d94b33'], [6, '#f6ead0']]) circ(c, 0, -104, r, k);
  circ(c, 0, -174, 27, NANQUIM); circ(c, 0, -174, 22, f ? '#fff' : '#e8c987');
}

/* ---------- Armas e efeitos ---------- */
export function kunai(c, papel = false) { // ponta para cima, ~100 unidades
  circ(c, 0, 48, 12, NANQUIM); circ(c, 0, 48, 8, '#9db6b6'); circ(c, 0, 48, 4, NANQUIM);
  membro(c, [[0, 34], [0, 6]], 8, '#8c2f28', 6);
  forma(c, [[0, -58], [15, -6], [0, 8], [-15, -6]], '#e8f1ee', 7); forma(c, [[0, -58], [15, -6], [0, 8]], '#8ba7a8');
  if (papel) { forma(c, [[-13, 14], [13, 14], [16, 62], [-10, 66]], '#f6ead0', 5); forma(c, [[-6, 22], [8, 22], [1, 34]], '#d63b2b'); c.fillStyle = '#d63b2b'; c.fillRect(-4, 40, 13, 5); c.fillRect(-2, 50, 10, 4); }
}
export function shuriken(c) {
  const p = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 15 : 50; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  forma(c, p, '#dfe9e6', 8); for (let i = 0; i < 8; i += 2) forma(c, [[0, 0], p[i], p[i + 1]], '#8ba7a8'); circ(c, 0, 0, 9, NANQUIM);
}
export function desenharArma(c, i, x, y, tam, ang = 0) { c.save(); c.translate(x, y); c.rotate(ang); c.scale(tam / 100, tam / 100); i === 1 ? shuriken(c) : kunai(c, i === 2); c.restore(); }

/* Armas em 3D: P(l, a, c) projeta um ponto dado em lado, altura e comprimento (ponta = c positivo). */
export function kunai3d(c, P, borda, papel, t) {
  const f = (pts, cor, b = borda) => forma(c, pts.map(p => P(...p)), cor, b);
  if (papel) { // a tira de papel tremula atrás da argola
    const o = k => Math.sin(t * 22 + k * 2.4) * .05 * k, e = [], d = [];
    for (let k = 0; k <= 4; k++) { e.push([-.1, o(k), -.62 - k * .15]); d.unshift([.1, o(k) + .02, -.62 - k * .15]); }
    f([...e, ...d], '#f6ead0'); f([[-.05, o(1), -.8], [.05, o(1), -.8], [0, o(2), -.95]], '#d63b2b', 0); f([[-.07, o(3), -1.05], [.07, o(3), -1.05], [.07, o(3), -1.1], [-.07, o(3), -1.1]], '#d63b2b', 0);
  }
  const arg = Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14; return [Math.cos(a) * .1, 0, -.52 + Math.sin(a) * .1]; });
  c.lineJoin = 'round'; for (const [w, k] of [[borda * 3.4, NANQUIM], [borda * 1.5, '#9db6b6']]) { c.beginPath(); arg.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(...p))); c.closePath(); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
  f([[-.045, 0, -.42], [0, .045, -.42], [.045, 0, -.42], [.045, 0, -.02], [0, .045, -.02], [-.045, 0, -.02]], '#8c2f28');
  for (const z of [-.34, -.24, -.14]) f([[-.045, .01, z], [0, .05, z], [.045, .01, z], [.045, .01, z + .035], [0, .05, z + .035], [-.045, .01, z + .035]], '#5d1d1a', 0);
  // lâmina em losango: duas faces separadas pela aresta de cima
  f([[-.17, 0, .1], [0, .06, -.04], [.17, 0, .1], [0, 0, .72]], '#e8f1ee'); f([[0, .06, -.04], [.17, 0, .1], [0, 0, .72], [0, .05, .16]], '#8ba7a8', 0); f([[-.17, 0, .1], [-.13, .015, .13], [0, .012, .66], [0, 0, .72]], '#ffffff', 0);
}
/** P(x, y) projeta um ponto do plano (inclinado) da estrela; giro em radianos. */
export function shuriken3d(c, P, borda, giro) {
  const pt = (r, a, h = 0) => P(Math.cos(a + giro) * r, Math.sin(a + giro) * r, h), est = h => Array.from({ length: 8 }, (_, i) => pt(i % 2 ? .13 : .46, i * TAU / 8, h));
  c.beginPath(); for (const r of [.5]) for (let i = 0; i < 4; i++) { const a = i * TAU / 4; for (let k = 0; k <= 5; k++) c[k ? 'lineTo' : 'moveTo'](...pt(r, a - .75 + k * .13)); }
  c.lineCap = 'round'; c.lineWidth = borda * 1.3; c.strokeStyle = 'rgba(246,234,208,.7)'; c.stroke(); // rastro do giro
  forma(c, est(-.035), '#4c6669', borda * 1.6); const e = est(0); forma(c, e, '#e3ecea', borda);
  for (let i = 0; i < 8; i += 2) forma(c, [P(0, 0, 0), e[i], e[i + 1]], '#8ba7a8');
  forma(c, Array.from({ length: 12 }, (_, i) => pt(.07, i * TAU / 12)), NANQUIM);
}
/** Lua Cortante deitada, voando com o fio para a frente. */
export function crescente3d(c, P) {
  for (const [k, cor] of [[1.1, 'rgba(120,226,214,.35)'], [1.03, '#176b70'], [.97, '#7fe3d2'], [.84, '#f3fffa']]) {
    const fora = [], dentro = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20, x = Math.cos(a) * 2.5 * k; fora.push(P(x, Math.sin(a) * 1.7 * k)); dentro.unshift(P(x, Math.sin(a) * (.75 + (1 - k) * 2))); }
    forma(c, [...fora, ...dentro], cor);
  }
}
/** Fiapo de vento: linha que afina e some ao longo do caminho. f(k) devolve o ponto, k de 0 a 1. */
function fiapo(c, f, larg, rgb, alfa, n = 7) {
  let a = f(0); for (let i = 1; i <= n; i++) { const b = f(i / n), q = 1 - (i - .5) / n; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineWidth = Math.max(.6, larg * q); c.strokeStyle = `rgba(${rgb},${alfa * q})`; c.stroke(); a = b; }
}
/** Tufão Esmeralda: cata-vento de luz com sete velas e centro vazado. P(x, y, h) projeta o plano do disco. */
export function tufao3d(c, P, borda, giro) {
  const pt = (r, a, h = 0) => P(Math.cos(a) * r, Math.sin(a) * r, h), disco = r => Array.from({ length: 26 }, (_, i) => pt(r, i * TAU / 26));
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [r, cor] of [[2.2, 'rgba(6,38,34,.2)'], [1.9, 'rgba(6,44,38,.3)'], [1.55, 'rgba(6,56,46,.36)'], [1.15, 'rgba(6,72,56,.36)']]) forma(c, disco(r), cor); // véu escuro: a luz precisa de contraste
  c.globalCompositeOperation = 'lighter';
  for (let g = 3; g >= 0; g--) for (let i = 0; i < 7; i++) { // cópias atrasadas = borrão do giro
    const a = i * TAU / 7 + giro - g * .13, m = [1, .42, .22, .1][g];
    const vela = k => [pt(.46 + .1 * (1 - k), a + .4 - .36 * k), pt(.46 + 1.2 * k, a + .34, .1), pt(.46 + .55 * k, a + .4 + .4 * k), pt(.46, a + .4 + .36 * k)];
    forma(c, vela(1.12), `rgba(20,150,100,${.3 * m})`); forma(c, vela(.92), `rgba(40,190,125,${.42 * m})`); if (g < 2) { forma(c, vela(.68), `rgba(120,225,165,${.45 * m})`); forma(c, vela(.42), `rgba(225,255,225,${.55 * m})`); }
  }
  for (let i = 0; i < 7; i++) { // fiapos que se soltam das pontas
    const a = i * TAU / 7 + giro;
    for (let q = 0; q < 3; q++) { const r0 = 1.62 - q * .3, abre = .5 - q * .12, comp = 1.25 - q * .2; fiapo(c, k => pt(r0 + abre * k * k + Math.sin(k * 7 + giro * 2 + i * 2 + q) * .05 * k, a + .3 - comp * k, .1 * (1 - k)), borda * (3.4 - q * .7), q === 1 ? '255,205,90' : '130,255,190', .55); }
  }
  for (const [w, cor] of [[7, 'rgba(255,190,70,.16)'], [3.6, 'rgba(255,205,90,.4)'], [1.3, 'rgba(255,248,210,.95)']]) { forma(c, disco(.46), null); c.closePath(); c.lineWidth = borda * w; c.strokeStyle = cor; c.stroke(); }
  c.restore();
}
/** Esfera em que o Tufão se transforma: casca de vento luminosa, com fiapos correndo em volta. */
export function esferaVento(c, x, y, r, t, k) {
  c.save(); c.translate(x, y); c.globalAlpha = k; c.lineCap = 'round';
  let g = c.createRadialGradient(0, 0, r * .1, 0, 0, r * 1.45); g.addColorStop(0, 'rgba(190,255,215,.95)'); g.addColorStop(.35, 'rgba(70,215,145,.88)'); g.addColorStop(.62, 'rgba(12,125,90,.85)'); g.addColorStop(.7, 'rgba(20,160,110,.42)'); g.addColorStop(1, 'rgba(20,160,110,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.45, 0, TAU); c.fill();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const inc = i * .81 + t * (i % 2 ? 1.6 : -1.2), ab = .16 + (i * 37 % 10) / 12, fase = t * (8 + i % 4) + i * 1.7, rr = r * (.78 + (i % 5) * .09), ci = Math.cos(inc), si = Math.sin(inc);
    fiapo(c, q => { const a = fase - q * 2.1, u = Math.cos(a) * rr, v = Math.sin(a) * rr * ab; return [u * ci - v * si, u * si + v * ci]; }, r * (i % 3 ? .035 : .06), i % 4 ? '170,255,210' : '255,208,95', .75, 9);
  }
  c.restore();
}
/** Repulsão Celeste: cortina de nuvens em meia-lua que avança pelo chão. pt(ângulo, altura, raio) projeta. */
export function ondaCeleste(c, pt, r, t, alfa) {
  const N = 22, ang = i => .2 + (Math.PI - .4) * i / N, topo = (i, k) => (1.5 + .45 * Math.sin(i * 1.9 + t * 5) + .25 * Math.sin(i * .8 - t * 3)) * k;
  c.save(); c.lineJoin = c.lineCap = 'round';
  for (const [atras, k, cor] of [[.72, .55, '255,210,90'], [.86, .8, '232,154,28'], [1, 1, '201,147,19']]) {
    const base = [], alto = []; for (let i = 0; i <= N; i++) { base.push(pt(ang(i), 0, r * atras)); alto.unshift(pt(ang(i), topo(i, k), r * atras)); }
    forma(c, [...base, ...alto], `rgba(${cor},${.34 * alfa})`);
    forma(c, alto, null, 0, false); c.lineWidth = 7 * alfa + 1; c.strokeStyle = `rgba(${cor},${.9 * alfa})`; c.stroke();
    forma(c, base, null, 0, false); c.lineWidth = 4; c.strokeStyle = `rgba(255,248,240,${.7 * alfa})`; c.stroke();
  }
  c.restore();
}
/** Ondulações que se juntam na palma enquanto a Repulsão espera ser solta. */
export function ondulacao(c, x, y, r, t) {
  c.save(); for (let i = 0; i < 4; i++) { const k = 1 - (t * 1.3 + i / 4) % 1; c.beginPath(); for (let a = 0; a <= 40; a++) { const g = a * TAU / 40, q = r * k * (1 + .07 * Math.sin(g * 6 + t * 6)); c[a ? 'lineTo' : 'moveTo'](x + Math.cos(g) * q, y + Math.sin(g) * q); } c.lineWidth = 2 + 5 * (1 - k); c.strokeStyle = `rgba(${['201,147,19', '255,210,90', '232,154,28', '201,147,19'][i]},${1 - k * .6})`; c.stroke(); }
  circ(c, x, y, r * .22, '#fff4ec'); c.restore();
}
/** Bola de Fogo: camadas de chamas que ondulam, cada uma mais clara e menor. */
export function bolaFogo(c, x, y, r, t) {
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * .5, 0, 0, r * 2); g.addColorStop(0, 'rgba(255,170,60,.6)'); g.addColorStop(1, 'rgba(255,90,30,0)'); c.fillStyle = g; c.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  [['#5e1a12', 1.12, .2], ['#c23a20', 1.02, .17], ['#ee7424', .86, .15], ['#ffb836', .66, .14], ['#fff0b4', .4, .12]].forEach(([cor, k, onda], n) => {
    const pts = []; for (let i = 0; i < 44; i++) { const a = i * TAU / 44, sobe = Math.max(0, -Math.sin(a)); // as línguas crescem para cima
      const l = 1 + onda * Math.sin(a * 7 + t * (9 + n * 2) + n) * (.35 + sobe) + onda * .6 * Math.sin(a * 4 - t * 7 + n * 2) + sobe * .16; pts.push([Math.cos(a) * r * k * l, Math.sin(a) * r * k * l + r * .05 * n]); }
    tecido(c, pts, cor, n ? 0 : r * .07);
  });
  for (let i = 0; i < 5; i++) { // redemoinhos: uma pincelada que engorda e afina
    const a0 = i * TAU / 5 + t * 1.8, fora = [], dentro = []; for (let k = 0; k <= 12; k++) { const f = k / 12, a = a0 + f * 1.5, q = r * (.96 - f * .5), w = r * .035 * Math.sin(f * Math.PI); fora.push([Math.cos(a) * (q + w), Math.sin(a) * (q + w)]); dentro.unshift([Math.cos(a) * (q - w), Math.sin(a) * (q - w)]); }
    forma(c, [...fora, ...dentro], i % 2 ? 'rgba(94,26,18,.8)' : 'rgba(255,240,190,.75)');
  }
  c.restore();
}
/** Chakra Espiral: disco aberto de vento azul-claro em espiral, que arrasta folhas do vale. (dx, dy) = leve inclinação do centro. */
export function concha(c, x, y, r, giro, dx = 0, dy = -.55, alfa = 1) {
  if (r < 2) return; c.save(); c.translate(x, y); c.globalAlpha = alfa; dx *= .2; dy *= .12;
  const luz = (px, py, q, cores) => { const g = c.createRadialGradient(px, py, 0, px, py, q); cores.forEach(([k, cor]) => g.addColorStop(k, cor)); c.fillStyle = g; c.fillRect(px - q, py - q, q * 2, q * 2); };
  luz(0, 0, r * 1.75, [[0, 'rgba(24,120,200,.62)'], [.5, 'rgba(52,160,232,.42)'], [1, 'rgba(90,190,245,0)']]); // véu azul: sem ele a luz some no papel claro
  const em = (f, a, k) => { const q = r * Math.pow(1 - f, 1.1) * k; return [Math.cos(a) * q + dx * r * f, Math.sin(a) * q * .8 + dy * r * f]; };
  const braco = (a0, volta, larg, cor, ini = 0) => {
    const fora = [], dentro = [];
    for (let k = 0; k <= 22; k++) { const f = ini + (1 - ini) * k / 22, a = a0 + f * volta, w = larg * Math.sin(Math.PI * Math.min(1, .06 + k / 22 * .94)); fora.push(em(f, a - w, 1.05)); dentro.unshift(em(f, a + w, .95)); }
    forma(c, [...fora, ...dentro], cor);
  };
  for (let b = 0; b < 4; b++) { const a = giro + b * TAU / 4; braco(a - .16, 5.4, .46, 'rgba(20,104,190,.55)'); braco(a, 5.4, .36, 'rgba(92,200,255,.8)'); braco(a + .05, 5.4, .2, 'rgba(190,240,255,.95)'); braco(a + .08, 5.4, .07, '#ffffff'); }
  c.lineCap = c.lineJoin = 'round';
  const rajada = (a0, q0, abre, volta, larg, cor) => { // fita de vento: nasce fina, engorda e some
    const fora = [], dentro = [];
    for (let k = 0; k <= 11; k++) { const f = k / 11, a = a0 + f * volta, q = r * (q0 + abre * f), w = r * larg * Math.sin(Math.PI * f); fora.push([Math.cos(a) * (q + w), Math.sin(a) * (q + w) * .72]); dentro.unshift([Math.cos(a) * (q - w), Math.sin(a) * (q - w) * .72]); }
    forma(c, [...fora, ...dentro], cor);
  };
  for (let i = 0; i < 5; i++) { // rajadas em volta, cada uma no seu ritmo
    const vel = .55 + (i % 3) * .16, a = giro * vel + i * 2.4, q = 1.02 + (i * .37 % .5), pulsa = .5 + .5 * Math.sin(giro * .22 + i * 1.7), volta = 1.1 + pulsa * .9;
    rajada(a, q, .2, volta, .05, `rgba(40,140,212,${.3 + pulsa * .35})`); rajada(a + .06, q, .2, volta * .92, .024, `rgba(240,252,255,${.55 + pulsa * .4})`);
  }
  for (let i = 0; i < 6; i++) { // folhas arrastadas para a ponta
    const f = (giro * .035 + i / 6) % 1, a = giro * .5 + i * 1.9 + f * 5, q = r * 1.55 * (1 - f * .8), fx = Math.cos(a) * q + dx * r * f, fy = Math.sin(a) * q * .75 + dy * r * f;
    c.globalAlpha = alfa * Math.min(1, f * 6, (1 - f) * 4); folha(c, fx, fy, r * .2, a + 1.9 + Math.sin(giro + i) * .5, r * .06, i % 3 ? '#c4361f' : '#e77a3a', r * .03);
  }
  c.restore();
}
/** Semente Solar: uma flor geométrica de luz que se abre em camadas de pétalas. */
export function flor(c, x, y, r, t, abre = 1) {
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * .2, 0, 0, r * 2.1); g.addColorStop(0, 'rgba(255,206,92,.7)'); g.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = g; c.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  for (const [n, k, cor, v] of [[9, 1.25, '#f08a2c', .7], [7, .95, '#ffc247', -1.1], [5, .62, '#fff0b8', 1.8]]) for (let i = 0; i < n; i++) {
    c.save(); c.rotate(i * TAU / n + t * v); const q = r * k * (.35 + .65 * abre);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * .38, -q * .55, 0, -q); c.quadraticCurveTo(-q * .38, -q * .55, 0, 0);
    c.lineWidth = Math.max(1.5, r * .05); c.strokeStyle = '#a23c1c'; c.stroke(); c.fillStyle = cor; c.fill(); c.restore();
  }
  circ(c, 0, 0, r * .2, '#fff'); c.restore();
}
/** Lua Cortante: uma única lâmina crescente de luz. */
export function crescente(c, x, y, r, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  for (const [k, cor] of [[1.16, 'rgba(120,226,214,.35)'], [1.04, '#176b70'], [.96, '#7fe3d2'], [.8, '#f3fffa']]) {
    const q = r * k; c.beginPath(); c.moveTo(-q, q * .12); c.quadraticCurveTo(0, -q * .98, q, q * .12); c.quadraticCurveTo(0, -q * (.34 - (1 - k) * .4), -q, q * .12); c.fillStyle = cor; c.fill();
  }
  c.restore();
}
export function garca(c, x, y, r, bate, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir * r / 40, r / 40); const b = Math.sin(bate) * 26;
  forma(c, [[-6, 0], [-30, -22 - b], [10, -4]], '#d9c9a4', 4); forma(c, [[-40, -14], [-4, 8], [8, -2]], '#f6ead0', 4);
  forma(c, [[-8, 6], [14, -4], [34, -28], [44, -22], [36, -20], [16, 8]], '#fffaf0', 4); forma(c, [[-10, 2], [-6, -40 - b], [18, 2]], '#fffaf0', 4); circ(c, 36, -24, 2, '#d63b2b'); c.restore();
}

/* ---------- Mãos do jogador ---------- */
const PELE = '#d99a6c', PELE_S = '#b87650', LUVA = '#1f6168', LUVA_S = '#164a52';
/** pts: 21 pontos em pixels; u: comprimento da palma em pixels. */
export function desenharMao(c, pts, u, braco = true) {
  const v = (a, b, k) => [pts[a].x + (pts[b].x - pts[a].x) * k, pts[a].y + (pts[b].y - pts[a].y) * k], P = i => [pts[i].x, pts[i].y], b = Math.max(3, u * .085);
  if (braco) {
    const dx = pts[0].x - pts[9].x, dy = pts[0].y - pts[9].y, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, L = u * 4, x = pts[0].x, y = pts[0].y;
    const q = (d, l) => [x + ux * d - uy * l, y + uy * d + ux * l];
    forma(c, [q(-.1 * u, .32 * u), q(L, .62 * u), q(L, -.62 * u), q(-.1 * u, -.32 * u)], '#f0e2c0', b * 1.6); forma(c, [q(0, 0), q(L, 0), q(L, -.62 * u), q(-.1 * u, -.32 * u)], '#d3bf92');
    c.lineWidth = b * .5; c.strokeStyle = NANQUIM; for (let d = .35; d < 4; d += .42) { const l = (.32 + .075 * d) * u; c.beginPath(); c.moveTo(...q(d * u, l)); c.lineTo(...q((d + .24) * u, -l)); c.stroke(); }
  }
  forma(c, [v(9, 0, 1.05), P(1), v(0, 5, 1.02), P(9), P(13), v(0, 17, 1.02)], LUVA, u * .26 + b * 2); // contorno
  c.lineJoin = 'round'; c.lineWidth = u * .26; c.strokeStyle = LUVA; c.stroke(); forma(c, [P(0), v(0, 13, .9), v(0, 17, 1)], LUVA_S);
  const ordem = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].map((f, i) => [f, i]).sort((a, z) => (pts[z[0][2]].z || 0) - (pts[a[0][2]].z || 0));
  for (const [f, i] of ordem) {
    const w = u * [.27, .25, .26, .25, .21][i], linha = f.map(P);
    membro(c, linha, w, i > 2 ? PELE_S : PELE, b * 2);
    c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = LUVA; c.beginPath(); c.moveTo(...v(f[0], 0, .16)); c.lineTo(...P(f[0])); c.lineTo(...v(f[0], f[1], .55)); c.stroke();
    c.lineWidth = b * .8; c.strokeStyle = '#ffb238'; const m = v(f[0], f[1], .72), ax = pts[f[1]].x - pts[f[0]].x, ay = pts[f[1]].y - pts[f[0]].y, n = Math.hypot(ax, ay) || 1;
    c.lineCap = 'butt'; c.beginPath(); c.moveTo(m[0] - ay / n * w / 2, m[1] + ax / n * w / 2); c.lineTo(m[0] + ay / n * w / 2, m[1] - ax / n * w / 2); c.stroke();
  }
}
export function poseEm(nome, x, y, u, espelho = false) { return POSES[nome].map(p => ({ x: x + (espelho ? -p.x : p.x) * u, y: y + (p.y + .6) * u, z: p.z })); }
const maosProntas = new Map();
/** Sinal de uma ou duas mãos, já pintado, para o duelo. */
export function sinalPintado(maos) {
  const k = maos.join(); if (!maosProntas.has(k)) maosProntas.set(k, sprite(maos.length > 1 ? 216 : 108, 144, c => { c.scale(2, 2); maos.forEach((s, i) => desenharMao(c, poseEm(s, i ? 78 : 30, 49, 31, !!i), 31, false)); }));
  return maosProntas.get(k);
}
export const iconeUmaMao = nome => sinalPintado([nome]).toDataURL();
export function iconeSelo(nome, outra = nome) {
  return sprite(108, 72, c => { for (const l of [0, 1]) desenharMao(c, poseEm(l ? outra : nome, l ? 78 : 30, 49, 31, !!l), 31, false); }).toDataURL();
}
export function iconeArma(i) { return sprite(84, 84, c => desenharArma(c, i, 42, 42, i === 1 ? 72 : 62, i === 1 ? .3 : .6)).toDataURL(); }
