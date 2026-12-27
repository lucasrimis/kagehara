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
      const d = Math.max(w, h) * 1.25, m = Math.max(56, Math.min(w, h) * 1.3); c.save(); via(0, 0); c.clip(); c.globalAlpha *= suave; c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate((h > w ? Math.PI / 2 : 0) + (acaso(pincel.n) - .5) * .3);
      c.drawImage(texturaCerdas(), 0, Math.floor(acaso(pincel.n + 40) * 120), 256, 136, -d / 2, -m / 2, d, m); c.restore();
    }
  }
  if (traco) tracoPincel(c, pts, traco * 1.25, chave, true);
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
const bordo = n => sprite(400, 500, (c, w, h) => {
  const r = semente(n), tr = (p, l) => pincelada(c, p, l, '#2a2224', r, .9, k => 1.05 - k * .62, .12);
  tr([[196, h - 2], [176, 400], [206, 320], [186, 230], [204, 160]], 34);
  tr([[182, 350], [130, 290], [96, 210]], 17); tr([[196, 310], [262, 260], [306, 190]], 18); tr([[190, 250], [150, 190], [140, 130]], 12); tr([[262, 262], [320, 260], [352, 236]], 9);
  const tufos = Array.from({ length: 13 }, () => [80 + r() * 240, 74 + r() * 170, 44 + r() * 30]);
  for (const [x, y, q] of tufos) { const g = c.createRadialGradient(x, y, 2, x, y, q); g.addColorStop(0, 'rgba(196,54,31,.34)'); g.addColorStop(1, 'rgba(196,54,31,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  const cores = ['#8e2016', '#b5301c', '#c4361f', '#d9512c', '#e77a3a', '#5a1a18'];
  for (const [x, y, q] of tufos) for (let i = 0; i < 74; i++) { const a = r() * TAU, d = Math.sqrt(r()) * q; folha(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 8 + r() * 11, r() * TAU, 3 + r() * 3, rgba(cores[Math.floor(r() * 6)], .55 + r() * .4)); }
  for (let i = 0; i < 16; i++) folha(c, 60 + r() * 290, 260 + r() * 190, 9, r() * TAU, 3.5, rgba('#c4361f', .7));
});
const pinheiro = n => sprite(460, 520, (c, w, h) => {
  const r = semente(n), tr = (p, l) => pincelada(c, p, l, '#221d1f', r, .92, k => 1.05 - k * .6, .12);
  tr([[230, h - 2], [262, 430], [214, 350], [250, 260], [212, 180], [232, 96]], 36); tr([[228, 370], [150, 340], [84, 350]], 16); tr([[246, 280], [330, 250], [388, 264]], 16); tr([[220, 200], [150, 180], [110, 190]], 12);
  for (const [x, y, q] of [[96, 338, 50], [156, 322, 50], [366, 252, 50], [312, 236, 50], [112, 180, 48], [170, 166, 48], [296, 142, 50], [232, 92, 56], [250, 214, 42]]) {
    const g = c.createRadialGradient(x, y, 4, x, y, q * 1.2); g.addColorStop(0, 'rgba(38,70,58,.5)'); g.addColorStop(1, 'rgba(38,70,58,0)'); c.fillStyle = g; c.save(); c.translate(0, y * .45); c.scale(1, .55); c.fillRect(x - q * 1.3, y - q * 1.3, q * 2.6, q * 2.6); c.restore();
    for (let i = 0; i < 120; i++) { const px = x + (r() - .5) * q * 2, py = y + (r() - .3) * q * .42; folha(c, px, py, 13 + r() * 14, -Math.PI / 2 + (px - x) / q * 1.05 + (r() - .5) * .5, 1.5, rgba(['#1f3a32', '#2d5546', '#17211f', '#4c7559'][Math.floor(r() * 4)], .8)); }
  }
});
const bambu = sprite(280, 640, (c, w, h) => {
  const r = semente(77);
  for (let i = 0; i < 6; i++) {
    const x = 34 + i * 40, inc = (r() - .5) * 46, topo = 20 + r() * 120, cor = ['#2d4a40', '#48705a', '#22302d'][i % 3], em = y => x + inc * (h - y) / (h - topo);
    for (let y = h; y > topo; y -= 66) { const y1 = Math.max(topo, y - 60); pincelada(c, [[em(y), y], [em((y + y1) / 2) - 1, (y + y1) / 2], [em(y1), y1]], 13, cor, r, .8, k => 1.1 - Math.sin(k * Math.PI) * .25, .05); folha(c, em(y1) - 10, y1 - 2, 20, 0, 2.4, NANQUIM, -2); }
    for (let k = 0; k < 10; k++) { const y = topo + k * 26, d = r() < .5 ? 0 : Math.PI; for (let q = 0; q < 3; q++) folha(c, em(y), y, 36 + r() * 34, d + (d ? -1 : 1) * (.15 + q * .4), 4.6, rgba(q ? '#2d4a40' : '#1d2624', .85), 4); }
  }
});
const lanterna = sprite(180, 260, c => {
  const r = semente(3), g = c.createRadialGradient(90, 98, 6, 90, 98, 88); g.addColorStop(0, 'rgba(240,120,50,.6)'); g.addColorStop(1, 'rgba(240,120,50,0)');
  c.fillStyle = g; c.fillRect(0, 0, 180, 200);
  for (const [p, k] of [[[[74, 142], [106, 142], [112, 240], [68, 240]], '#a9a596'], [[[55, 236], [125, 236], [134, 257], [46, 257]], '#8d8a7e'], [[[60, 70], [120, 70], [114, 128], [66, 128]], '#b9b4a2'], [[[52, 126], [128, 126], [118, 146], [62, 146]], '#a09c8d'], [[[74, 80], [106, 80], [103, 120], [77, 120]], '#f2913d'], [[[90, 26], [146, 76], [34, 76]], '#77756c']]) forma(c, p, k, 7);
  pincelada(c, [[34, 78], [90, 66], [146, 78]], 10, NANQUIM, r); pincelada(c, [[104, 150], [108, 200], [106, 236]], 9, '#4c4a46', r, .5); circ(c, 90, 26, 9, NANQUIM);
});
const rocha = sprite(180, 100, c => {
  const r = semente(8); forma(c, [[10, 94], [30, 42], [80, 14], [136, 32], [170, 94]], 'rgba(150,148,136,.95)');
  pincelada(c, [[8, 94], [28, 42], [80, 13], [138, 32], [172, 94]], 11, NANQUIM, r); for (const p of [[[84, 18], [70, 48], [86, 80]], [[122, 34], [112, 60], [130, 88]]]) pincelada(c, p, 13, '#3d3b3a', r, .45);
});
const capim = sprite(120, 80, c => { const r = semente(6); for (let i = 0; i < 22; i++) folha(c, 34 + r() * 52, 79, 26 + r() * 44, -Math.PI / 2 + (r() - .5) * 1.5, 2.6, rgba(['#2f3b30', '#51664a', '#7c8a55'][i % 3], .85), (r() - .5) * 12); });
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
  c.globalAlpha = Math.min(1, Math.max(.15, (o.z - 1.2) / 1.6)) * Math.min(1, Math.max(.16, 1.25 - o.z / 42)); // o longe se dissolve na névoa do papel
  c.drawImage(img, -w / 2, -h, w, h); c.restore();
}

export function criarFundo(W, H, hor) {
  const L = Math.ceil(W * 1.16);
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
  const faixa = sprite(Math.ceil(W * 1.1), Math.ceil(H * .2), (c, w, h) => { const r = semente(23); pincelada(c, [[-w * .04, h * .5], [w * .3, h * .46], [w * .65, h * .53], [w * .99, h * .47]], h * .74, NANQUIM, r, 1, k => 1 - k * .12, .16); pincelada(c, [[0, h * .42], [w * .4, h * .5], [w * .95, h * .5]], h * .62, NANQUIM, r, .9, k => 1 - k * .1, .1); });
  const serras = [serra(21, H * .1, H * .2, W * .1, '#5d6f74', .5), serra(33, H * .03, H * .12, W * .065, '#33403f', .72)], topo = Math.max(0, Math.floor(hor - H * .36)), alt = Math.ceil(hor + 4) - topo;
  const recorte = imgs => sprite(L, alt, c => imgs.forEach(i => c.drawImage(i, 0, -topo)));
  return { ceu: sprite(L, Math.ceil(hor) + 2, c => c.drawImage(ceu, 0, 0)), topo, longe: recorte([serras[0]]), perto: recorte([serras[1], torre]), chao, papel, faixa, L };
}
export function desenharFundo(c, f, W, H, hor, camX, proj) {
  const x0 = (W - f.L) / 2;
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
const BRANCO = { pano: '#fff', som: '#fff', capa: '#fff', capaS: '#ffe', masc: '#fff', olho: '#fff' };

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
function lamina(c, x, y, ang, tam = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(tam, tam);
  membro(c, [[0, 10], [0, -8]], 7, '#8c2f28', 5);
  pintar(c, [...cubica([-6, -12], [-3.3, -38.7], [7.3, -60.7], [26, -78]), ...cubica([26, -78], [18, -52.7], [11.7, -30.7], [7, -12])], '#e8f1ee', 6);
  forma(c, [[1, -14], [7, -13], [20, -66]], '#9db6b6'); c.restore();
}
/** Manga larga: ombro, cotovelo e punho, alargando até a mão. */
function manga(c, l, a, b, m, cor, som) {
  const nor = (p, q, w) => { const h = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / h * w, (q[0] - p[0]) / h * w]; }, n1 = nor(a, b, 11), n2 = nor(a, m, 15), n3 = nor(b, m, 17), mais = (p, n, s) => [p[0] + n[0] * s, p[1] + n[1] * s];
  circ(c, m[0], m[1], 8.5, NANQUIM); circ(c, m[0] - 1, m[1] - 1.5, 6, '#c9a27c');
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
  const p = e.flash > 0 ? BRANCO : PAL[e.tipo], s = Math.sin(e.fase), corre = e.estado === 'correr' ? 1 : .12, bal = Math.sin(t * 5 + e.id), tinta = 'rgba(20,16,18,.62)';
  c.lineCap = c.lineJoin = 'round'; c.save(); if (e.tipo === 'bruto') c.scale(1.26, 1);
  if (e.tipo === 'mestre') for (const l of [-1, 1]) { // manto em forma de asas
    const b = Math.sin(t * 3) * 14;
    tecido(c, [[l * 8, -156], [l * 60, -206 - b], [l * 128, -222 - b], [l * 142, -168 - b], [l * 112, -116], [l * 138, -66 + b], [l * 110, -6 + b], [l * 66, -28], [l * 14, -20]], p.capa, 7);
    tecido(c, [[l * 14, -112], [l * 100, -112], [l * 134, -64 + b], [l * 108, -10 + b], [l * 66, -30], [l * 18, -26]], p.capaS);
    for (let i = 0; i < 7; i++) folha(c, l * 20, -128 + i * 5, 100 - Math.abs(i - 3) * 7, (l > 0 ? 0 : Math.PI) + l * (-.75 + i * .27), 1.7, tinta, l * 6); // nervuras
    for (const [x, y, r] of [[92, -166 - b * .6, 20], [92, -66 + b * .5, 13]]) { circ(c, l * x, y, r, NANQUIM); circ(c, l * x - 1, y - 1, r * .74, p.olho); circ(c, l * x - 2, y - 2, r * .3, '#f8e6b8'); }
  }
  c.translate(0, -Math.abs(Math.cos(e.fase)) * 7 * corre);
  for (let q = 0; q < 2; q++) { const w = bal * 9 + q * 14, f = [[-12, -150], [-40, -146 + q * 8], [-66 - w, -122 + q * 16 - bal * 6], [-96 - w * 1.3, -96 + q * 24 + bal * 9], [-70 - w, -104 + q * 20], [-36, -126 + q * 8]]; tecido(c, f, q ? p.capa : p.capaS, 4.5); } // cachecol ao vento
  for (const l of [-1, 1]) { // calças largas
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
  const br = (l, cot, mao) => manga(c, l, [l * 31, -142], cot, mao, p.pano, p.som);
  if (e.estado === 'preparar') { br(-1, [-60, -118], [-40, -92]); lamina(c, 38, -208, -.5, 1.15); br(1, [64, -164], [38, -204]); }
  else if (e.estado === 'golpe') { br(-1, [-62, -130], [-70, -98]); br(1, [44, -104], [-6, -86]); lamina(c, -6, -86, -2.3, 1.7); }
  else { br(-1, [-60, -114 - s * 12 * corre], [-46, -84 + s * 14 * corre]); lamina(c, 50, -84 - s * 14 * corre, .55); br(1, [62, -116 + s * 12 * corre], [50, -84 - s * 14 * corre]); }
  if (e.tipo === 'bruto') { // placas amarradas
    for (const l of [-1, 1]) for (let q = 0; q < 3; q++) tecido(c, [[l * 18, -160 + q * 12], [l * 48, -156 + q * 13], [l * (56 + q * 2), -140 + q * 13], [l * 24, -144 + q * 12]], q % 2 ? p.capaS : p.capa, 4.5);
    forma(c, [[-23, -142], [23, -142], [18, -106], [-18, -106]], p.capa, 5); for (let q = 0; q < 3; q++) folha(c, -20 + q, -132 + q * 9, 40 - q * 2, .02, 1.6, tinta);
  }
  tecido(c, [[-27, -148], [-34, -178], [-18, -204], [0, -208], [18, -204], [34, -178], [27, -148], [0, -140]], p.som, 5); // capuz
  tecido(c, [[-38, -152], [0, -161], [38, -152], [32, -136], [8, -124], [-12, -128], [-32, -136]], p.capa, 5); tecido(c, [[-30, -143], [0, -138], [32, -144], [26, -134], [6, -126], [-16, -131]], p.capaS);
  e.tipo === 'rival' ? chapeu(c, p) : mascara(c, p, e.tipo); c.restore();
  if (!pincel.branco) for (let i = 0; i < 9; i++) { // respingos e riscos soltos do pincel
    const a = acaso(e.id * 9 + i), l = i % 2 ? 1 : -1, x = l * (34 + a * 34), y = -12 - acaso(e.id * 5 + i * 3) * 150;
    if (i < 6) circ(c, x, y, .8 + a * 2.1, 'rgba(29,26,28,.8)'); else folha(c, x, y, 14 + a * 14, Math.PI / 2 + l * .3, 1.3, 'rgba(29,26,28,.6)', 3);
  }
}
/* Poses pintadas uma única vez e guardadas: na luta, mostrar um inimigo custa só uma imagem. */
const POSES_CLA = { correr: 8, parado: 4, preparar: 2, golpe: 1 }, quadros = new Map(); let ESCALA = 1.5, claro = null;
function quadroPintado(tipo, pose, k) {
  const ch = tipo + pose + k; let q = quadros.get(ch); if (q) return q;
  const f = k / POSES_CLA[pose] * TAU, seed = { batedor: 1, atirador: 2, bruto: 3, mestre: 4, rival: 5 }[tipo];
  q = sprite(440 * ESCALA, 370 * ESCALA, c => { c.setTransform(ESCALA, 0, 0, ESCALA, 220 * ESCALA, 340 * ESCALA); desenharInimigo(c, { tipo, id: seed, fase: f, estado: pose, flash: 0 }, f / 5); });
  quadros.set(ch, q); return q;
}
/** Clarão do golpe: feito na hora, em uma única tela reaproveitada, em vez de guardar uma cópia clara de cada pose. */
function clarear(q) {
  claro ||= sprite(q.width, q.height, () => {}); const c = claro.getContext('2d');
  c.globalCompositeOperation = 'copy'; c.drawImage(q, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,252,240,.82)'; c.fillRect(0, 0, q.width, q.height); return claro;
}
/** Desenha o inimigo com os pés na origem, a partir das poses prontas. */
export function mostrarInimigo(c, e, t) {
  const pose = POSES_CLA[e.estado] ? e.estado : 'parado', n = POSES_CLA[pose], volta = pose === 'correr' ? e.fase / TAU : t * (pose === 'preparar' ? 3 : 1.1) + e.id * .37;
  const q = quadroPintado(e.tipo, pose, Math.floor((volta - Math.floor(volta)) * n) % n); c.drawImage(e.flash > 0 ? clarear(q) : q, -220, -340, 440, 370);
}
/** Pinta as poses aos poucos enquanto o menu está aberto. */
export function prepararCla(escala = 1.5) {
  ESCALA = escala;
  const fila = []; for (const tipo of ['batedor', 'atirador', 'bruto', 'mestre', 'rival']) for (const pose in POSES_CLA) for (let k = 0; k < POSES_CLA[pose]; k++) fila.push([tipo, pose, k]);
  const passo = () => { const q = fila.shift(); if (!q) return; quadroPintado(...q); setTimeout(passo, 25); }; setTimeout(passo, 300);
}
let bonecoPronto = {};
export function desenharBoneco(c, e) {
  const f = e.flash > 0 ? 1 : 0; bonecoPronto[f] ||= sprite(270, 330, g => { g.setTransform(1.5, 0, 0, 1.5, 135, 315); pincelarBoneco(g, { id: 7, flash: f }); });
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
  for (const [atras, k, cor] of [[.72, .55, '232,96,112'], [.86, .8, '142,84,186'], [1, 1, '58,62,150']]) {
    const base = [], alto = []; for (let i = 0; i <= N; i++) { base.push(pt(ang(i), 0, r * atras)); alto.unshift(pt(ang(i), topo(i, k), r * atras)); }
    forma(c, [...base, ...alto], `rgba(${cor},${.34 * alfa})`);
    forma(c, alto, null, 0, false); c.lineWidth = 7 * alfa + 1; c.strokeStyle = `rgba(${cor},${.9 * alfa})`; c.stroke();
    forma(c, base, null, 0, false); c.lineWidth = 4; c.strokeStyle = `rgba(255,248,240,${.7 * alfa})`; c.stroke();
  }
  c.restore();
}
/** Ondulações que se juntam na palma enquanto a Repulsão espera ser solta. */
export function ondulacao(c, x, y, r, t) {
  c.save(); for (let i = 0; i < 4; i++) { const k = 1 - (t * 1.3 + i / 4) % 1; c.beginPath(); for (let a = 0; a <= 40; a++) { const g = a * TAU / 40, q = r * k * (1 + .07 * Math.sin(g * 6 + t * 6)); c[a ? 'lineTo' : 'moveTo'](x + Math.cos(g) * q, y + Math.sin(g) * q); } c.lineWidth = 2 + 5 * (1 - k); c.strokeStyle = `rgba(${['58,62,150', '232,96,112', '142,84,186', '58,62,150'][i]},${1 - k * .6})`; c.stroke(); }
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
export function iconeSelo(nome) {
  return sprite(108, 72, c => { for (const l of [0, 1]) desenharMao(c, poseEm(nome, l ? 78 : 30, 49, 31, !!l), 31, false); }).toDataURL();
}
export function iconeArma(i) { return sprite(84, 84, c => desenharArma(c, i, 42, 42, i === 1 ? 72 : 62, i === 1 ? .3 : .6)).toDataURL(); }
