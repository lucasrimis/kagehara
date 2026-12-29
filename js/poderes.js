// Os quinze poderes mais novos: três por natureza. Cada um é um efeito com vida própria em jogo.novos.
const R = Math.random, TAU = Math.PI * 2, lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const NOVOS = {
  vagalumes: { nome: 'Enxame de Vagalumes', kanji: '蛍', custo: 35, cor: '#ff9a2e', por: 'voz' },
  lava: { nome: 'Trilha de Lava', kanji: '熔', custo: 40, cor: '#d93a12', por: 'voz' },
  manto: { nome: 'Manto de Brasas', kanji: '衣', custo: 30, cor: '#f0702a', por: 'voz' },
  leque: { nome: 'Leque de Vento', kanji: '扇', custo: 35, cor: '#4fd0a0', por: 'voz' },
  vendaval: { nome: 'Olho do Vendaval', kanji: '眼', custo: 45, cor: '#2f9c86', por: 'voz' },
  calmaria: { nome: 'Calmaria', kanji: '静', custo: 40, cor: '#8fcdb8', por: 'voz' },
  corrente: { nome: 'Corrente Dourada', kanji: '鎖', custo: 35, cor: '#f0b428', por: 'voz' },
  rede: { nome: 'Rede de Faíscas', kanji: '網', custo: 40, cor: '#d9a83a', por: 'voz' },
  lanca: { nome: 'Lança de Luz', kanji: '槍', custo: 45, cor: '#ffd35c', por: 'voz' },
  espinhos: { nome: 'Espinhos de Pedra', kanji: '棘', custo: 40, cor: '#7d6a55', por: 'voz' },
  pedras: { nome: 'Chuva de Pedras', kanji: '礫', custo: 45, cor: '#93816b', por: 'voz' },
  armadura: { nome: 'Armadura de Argila', kanji: '鎧', custo: 30, cor: '#a8764a', por: 'voz' },
  cardume: { nome: 'Cardume de Prata', kanji: '魚', custo: 35, cor: '#5fb4d8', por: 'voz' },
  gelo: { nome: 'Agulhas de Gelo', kanji: '氷', custo: 35, cor: '#9fdcf0', por: 'voz' },
  fonte: { nome: 'Fonte Serena', kanji: '泉', custo: 45, cor: '#46b8c4', por: 'voz' },
};
/** Efeitos que ficam em quem usou: duração na luta e quanto do dano ainda passa. */
export const AURAS = { manto: { max: 8, passa: .65 }, armadura: { max: 16, passa: .4 }, fonte: { max: 3, passa: 1 } };
/** No duelo: segundos até o golpe chegar ao chão marcado. */
const CHEGA = { lava: .9, espinhos: .9, pedras: 1, gelo: .85, vendaval: 1, rede: .85, corrente: .7, lanca: .65 };
const vivo = (j, e) => j.inimigos.includes(e), alvos = j => j.inimigos.filter(e => e.tipo !== 'rival');
const perto = (e, x, z) => Math.hypot(e.x - x, (e.z - z) * 1.1);

/** Começa um poder. visto: { x, z } quando é o do rival, só para mostrar: quem decide o dano é o duelo. */
export function iniciar(j, id, visto = null) {
  const e = visto ? null : j.alvoMirado(), x = visto ? visto.x : e ? e.x : j.noMundo(j.mira.x, j.mira.y, 11).x, z = visto ? visto.z : e ? e.z : 11, som = n => j.som.tocar(n);
  const n = { id, t: 0, x, z, e, visto: !!visto, bat: 0, feridos: new Set(), itens: [], max: 1 };
  if (AURAS[id]) { const A = AURAS[id]; n.max = !j.duelo ? A.max : id === 'armadura' ? 11 : Math.min(6, A.max); j.novos = j.novos.filter(o => o.id !== id); som({ manto: 'fogo', armadura: 'pedra', fonte: 'mare' }[id]); if (id === 'armadura') { j.tremor = .4; j.poeira(j.cam.x, 1.8, 8); n.itens = Array.from({ length: PEDRAS }, (_, i) => ({ i, r: .125 + (i * 37 % 5) * .008, g: i * 3 })); } }
  else if (id === 'vagalumes' || id === 'cardume') {
    const q = id === 'vagalumes' ? 10 : 8, tipo = id === 'vagalumes' ? 'vagalume' : 'peixe'; som(id === 'vagalumes' ? 'garcas' : 'mare');
    for (let i = 0; i < q; i++) j.depois(i * .08, () => { const l = j.inimigos, lado = i % 2 ? 1 : -1; j.tiros.push({ tipo, x: j.cam.x + lado * (.5 + R()), y: tipo === 'peixe' ? .5 + R() * .5 : 1 + R() * 1.2, z: 1.3, vx: lado * (3 + R() * 4), vy: 1 + R() * 3, vz: 7, alvo: l.length ? l[i % l.length] : null, busca: true, vel: 15, vida: 3.6, rot: R() * 6, dano: tipo === 'peixe' ? 2 : 1.6, atingidos: new Set() }); });
    return;
  } else if (id === 'leque') { som('lua'); for (const d of [0, -1, 1, -2, 2]) j.atirar({ tipo: 'corte', dano: 4, vida: 2 }, j.mira.x, j.mira.y, e, d * 1.25, 21); return; }
  else if (id === 'lava' || id === 'espinhos') Object.assign(n, visto ? { de: 9.5, ate: 2.4, frente: 9.5, vel: -7.1 / CHEGA[id] } : { de: 2.6, ate: Math.max(z + 5, 12), frente: 2.6, vel: 17 }, { x0: visto ? visto.de : j.cam.x, max: 2.6 }), som(id === 'lava' ? 'fogo' : 'pedra');
  else if (id === 'vendaval') { n.max = visto ? 1.8 : 3.4; n.z = Math.max(visto ? 2.6 : 5, z); som('vento'); }
  else if (id === 'calmaria') { n.max = 6; som('vento'); }
  else if (id === 'corrente') { n.max = visto ? 1.1 : 1.4; som('carga'); }
  else if (id === 'rede') { n.max = visto ? 2.6 : 5.5; som('choque'); }
  else if (id === 'lanca') { n.max = visto ? 1.05 : .85; som('carga'); }
  else if (id === 'pedras' || id === 'gelo') { n.max = visto ? 1.9 : id === 'pedras' ? 3.2 : 2.2; som(id === 'pedras' ? 'pedra' : 'lua'); }
  j.novos.push(n); return n;
}
/** Parte do dano que ainda passa por cima do manto ou da armadura. */
export const protecao = j => j.novos.reduce((m, n) => Math.min(m, n.visto ? 1 : n.id === 'armadura' ? 1 - (1 - AURAS.armadura.passa) * n.itens.length / PEDRAS : AURAS[n.id]?.passa ?? 1), 1);

/* ----- Armadura de Argila: pedras em arco que protegem e que a pessoa lança uma a uma ----- */
const PEDRAS = 6, SOBE = .75;
const armadura = j => j.novos.find(n => n.id === 'armadura' && !n.visto) || null;
/** Lugar de uma pedra no arco: sobe do chão, uma depois da outra, e fica flutuando. */
function lugar(n, i, x, z, t) {
  const a = Math.PI * (.06 + .88 * i / (PEDRAS - 1)), k = lim((n.t - i * .06) / .45, 0, 1), s = 1 - (1 - k) ** 3, cai = lim(1 - (n.max - n.t) / .4, 0, 1);
  return { x: x - Math.cos(a) * 1.08, y: -.3 + (1.98 + Math.sin(a) * .42 + Math.sin(t * 2 + i * 1.7) * .03) * s * (1 - cai * cai), z };
}
/** Pedras ainda flutuando, com o lugar de cada uma e a escolhida pela mira. */
export function pedrasDe(j) { const n = armadura(j); return n ? n.itens.map(p => ({ ...p, ...lugar(n, p.i, j.cam.x, 2.1, j.t), sel: n.sel === p.i && n.t > SOBE })) : []; }
/** A pedra mais perto da mira. A atual tem preferência, para a escolha não tremer entre duas vizinhas. */
function escolher(j, n, firme = true) {
  let m = null, md = 1e9; for (const p of n.itens) { const l = lugar(n, p.i, j.cam.x, 2.1, j.t), s = j.proj(l.x, l.y, l.z), d = Math.hypot(s.x - j.mira.x, s.y - j.mira.y) * (firme && n.sel === p.i ? .75 : 1); if (d < md) { md = d; m = p.i; } }
  if (m !== n.sel) { n.sel = m; if (n.t > SOBE) j.som.tocar('selo'); }
}
/** Lança a pedra escolhida. Verdadeiro quando há pedras no ar: aí o fechar da mão não vale para as armas. */
export function lancarPedra(j, firme = true) {
  const n = armadura(j); if (!n || j.carga || !j.pode()) return false; if (n.t < SOBE || j.recarga > 0) return true;
  escolher(j, n, firme); const p = n.itens.find(q => q.i === n.sel); if (!p) return false;
  const de = lugar(n, p.i, j.cam.x, 2.1, j.t), s = j.proj(de.x, de.y, de.z); n.itens = n.itens.filter(q => q !== p); n.sel = null; j.recarga = .16;
  // voa para a frente, no inimigo que estiver mais do lado dela
  const e = [...j.inimigos].filter(o => !o.preso).sort((a, b) => Math.abs(j.proj(a.x, 1, a.z).x - s.x) + a.z * 12 - Math.abs(j.proj(b.x, 1, b.z).x - s.x) - b.z * 12)[0] || null;
  const vel = j.duelo ? 13 : 22, dx = e ? e.x - de.x : de.x * .8, dy = e ? e.y + e.alt * .6 - de.y : -.8, dz = e ? Math.max(.6, e.z - de.z) : 16, h = Math.hypot(dx, dy, dz);
  j.tiros.push({ tipo: 'seixo', ...de, vx: dx / h * vel, vy: dy / h * vel, vz: dz / h * vel, vel, alvo: j.duelo ? null : e, dano: 4, r: p.r, rot: p.g, vida: 2.4, atingidos: new Set() });
  j.duelo?.disparou('seixo', 0); j.som.tocar('lancar'); j.som.tocar('rocha'); j.tremor = Math.max(j.tremor, .2); if (!n.itens.length) n.max = Math.min(n.max, n.t + .05);
  return true;
}
/** A pedra se parte em quem acertou. */
export function quebrar(j, p, e) {
  j.ferir(e, p.dano, true, 'seixo'); j.som.tocar('rocha'); j.tremor = Math.max(j.tremor, .3); j.poeira(p.x, e.z, 3);
  for (let k = 0; k < 8; k++) j.fx.push({ tipo: 'lasca', x: e.x, y: e.y + e.alt * .6, z: e.z - .2, vx: (R() - .5) * 8, vy: 1 + R() * 4, vz: (R() - .5) * 4, g: 12, t: 0, max: .4 + R() * .4, r: .04 + R() * .08, cor: k % 2 ? '#8d8070' : '#5d544a' });
}
/** Ritmo de um inimigo: 1 normal, menor quando algo o segura. */
export function ritmo(j, e) {
  let r = 1; const chefe = e.tipo === 'mestre'; if (e.gelo > j.t) r = Math.min(r, chefe ? .75 : .45);
  for (const n of j.novos) if (!n.visto) { if (n.id === 'calmaria') r = Math.min(r, chefe ? .6 : .35); else if (n.id === 'rede' && n.t > .35 && perto(e, n.x, n.z) < 2.9) r = Math.min(r, chefe ? .5 : .08); }
  return r;
}
export const calmo = j => j.novos.some(n => n.id === 'calmaria' && !n.visto);

const lados = (n, z) => { const k = lim((z - n.de) / ((n.ate - n.de) || 1), 0, 1); return n.x0 + (n.x - n.x0) * k; };
const PASSO = {
  armadura(j, n) { if (n.t > SOBE) escolher(j, n); },
  lava(j, n, dt) { linha(j, n, dt); },
  espinhos(j, n, dt) { linha(j, n, dt); },
  manto(j, n, dt) { if (!j.duelo && (n.bat -= dt) <= 0) { n.bat = .5; for (const e of alvos(j)) if (e.z < 4.2 && !e.preso) { j.ferir(e, 1.2, true, 'manto'); j.faiscas(e, '#ff9a3a', 4); } } },
  fonte(j, n, dt) { const q = (j.duelo ? 14 : 35) / n.max * dt; if (j.modo !== 'treino') j.vida = Math.min(100, j.vida + q); if (!n.dito) { n.dito = true; j.texto('Vida voltando', j.W / 2, j.H * .62, '#a9f0e4', .045); } },
  vendaval(j, n, dt) {
    if (n.visto) return; const fim = n.t >= n.max;
    for (const e of alvos(j)) {
      const d = perto(e, n.x, n.z), chefe = e.tipo === 'mestre', meu = n.feridos.has(e); if (!meu && (d > 5 || e.preso || e.estado === 'empurrado')) continue;
      if (chefe) { if (d < 3 && n.bat <= 0) j.ferir(e, 1.6, true, 'vendaval'); continue; }
      if (!meu) { n.feridos.add(e); e.preso = true; e.casa ??= e.z; e.volta = R() * TAU; }
      if (fim) { e.preso = false; Object.assign(e, { estado: 'empurrado', t: 0, vz: 7, vx: (R() - .5) * 5 }); j.ferir(e, 4, true, 'vendaval'); continue; }
      const a = e.volta + n.t * 5.5, r = 1.5, k = Math.min(1, dt * 5); e.x += (n.x + Math.cos(a) * r - e.x) * k; e.z += (n.z + Math.sin(a) * r * .8 - e.z) * k; e.y += (.9 + Math.sin(a * .7) * .5 - e.y) * k; if (n.bat <= 0) j.ferir(e, .9, true, 'vendaval');
    }
    if ((n.bat -= dt) <= -dt) n.bat = .45; if (fim) { j.som.tocar('explosao'); j.tremor = Math.max(j.tremor, .5); }
  },
  corrente(j, n, dt) { // salta da mão ao alvo e dele para os vizinhos
    if (n.visto) { if (!n.fim && n.t >= CHEGA.corrente) { n.fim = true; j.som.tocar('raio'); j.arcos.push({ a: [n.de, 1.3, 10], b: [n.x, .9, 2.4], t: 0 }); } return; }
    if ((n.bat -= dt) > 0 || n.feridos.size > 5) return; n.bat = .13;
    const de = n.ultimo || [j.cam.x + .3, 1.2, 1.5], livre = j.inimigos.filter(e => !n.feridos.has(e) && !e.preso), e = !n.ultimo && n.e && vivo(j, n.e) ? n.e : livre.filter(o => !n.ultimo || Math.hypot(o.x - de[0], o.z - de[2]) < 9).sort((a, b) => Math.hypot(a.x - de[0], a.z - de[2]) - Math.hypot(b.x - de[0], b.z - de[2]))[0];
    if (!e) { n.feridos.size ? n.max = Math.min(n.max, n.t + .3) : n.t = n.max; return; }
    const a = [e.x, e.y + e.alt * .55, e.z - .2]; j.arcos.push({ a: de, b: a, t: 0 }); j.som.tocar(n.ultimo ? 'choque' : 'raio'); j.tremor = Math.max(j.tremor, .35); n.ultimo = a; const d = 8 - n.feridos.size; n.feridos.add(e); j.ferir(e, d, true, 'corrente');
  },
  rede(j, n, dt) { if (n.visto || n.t < .35 || (n.bat -= dt) > 0) return; n.bat = .7; j.som.tocar('choque'); for (const e of alvos(j)) if (!e.preso && perto(e, n.x, n.z) < 2.9) { j.ferir(e, 1.3, true, 'rede'); j.faiscas(e, '#ffe08a', 5); } },
  lanca(j, n) { // carrega por um instante e atravessa todos na mesma linha
    const T = n.visto ? CHEGA.lanca : .35; if (!n.visto && n.t < T) { if (n.e && vivo(j, n.e)) { n.x = n.e.x; n.z = n.e.z; } n.x0 = j.cam.x; }
    if (n.fim || n.t < T) return; n.fim = n.t; j.som.tocar('raio'); j.som.tocar('punho'); j.tremor = Math.max(j.tremor, .7); j.clarao = Math.max(j.clarao, .3); if (n.visto) return;
    const m = (n.x - n.x0) / Math.max(1, n.z - 1.2); n.m = m; for (const e of [...alvos(j)]) if (Math.abs(e.x - (n.x0 + m * (e.z - 1.2))) < .95 * (e.alt / 1.85)) j.ferir(e, 10, true, 'lanca');
  },
  pedras(j, n, dt) { chuva(j, n, dt, .24, 1.45, 5); },
  gelo(j, n, dt) { chuva(j, n, dt, .09, 1.05, 1.8); },
};
/** Lava e espinhos: uma linha que corre pelo chão e brota sob quem está nela. */
function linha(j, n, dt) {
  const s = Math.sign(n.vel), z0 = n.frente; n.frente = s > 0 ? Math.min(n.ate, z0 + n.vel * dt) : Math.max(n.ate, z0 + n.vel * dt); const lava = n.id === 'lava';
  while (!n.itens.length || Math.abs(n.itens.at(-1).z - n.frente) >= .75) {
    const z = n.itens.length ? n.itens.at(-1).z + s * .75 : n.de; if ((n.ate - z) * s < 0) break; const x = lados(n, z) + (R() - .5) * .35; n.itens.push({ x, z, t: n.t, g: R() * TAU, r: .75 + R() * .5 });
    if (n.itens.length % 3 === 1) { j.som.tocar(lava ? 'fogo' : 'rocha'); j.tremor = Math.max(j.tremor, .3); } if (!lava) j.poeira(x, z, 1); if (n.itens.length > 40) break;
  }
  if (n.visto) return;
  for (const e of [...alvos(j)]) if (!n.feridos.has(e) && !e.preso && e.z <= n.frente + .5 && e.z >= z0 - .8 && Math.abs(e.x - lados(n, e.z)) < 1.25) {
    n.feridos.add(e); if (lava) { j.ferir(e, 7, true, 'lava'); if (j.em3d) j.ef.estouro(e.x, .6, e.z, 1.1, 'fogo'); for (let i = 1; i <= 2; i++) j.depois(i * .5, () => j.ferir(e, 1.2, true, 'lava')); }
    else { j.ferir(e, 8, true, 'espinhos'); if (vivo(j, e) && e.tipo !== 'boneco') { e.casa ??= e.z; Object.assign(e, { estado: 'empurrado', t: 0, vz: e.tipo === 'mestre' ? 2 : 5, vx: 0 }); } }
  }
}
/** Chuva de pedras ou de gelo: cada pedaço cai em um ponto perto de quem está na área. */
function chuva(j, n, dt, pausa, raio, dano) {
  const gelo = n.id === 'gelo', T = gelo ? .32 : .5, fim = n.max - T - (n.visto ? .3 : .15);
  if (!n.visto && n.e && vivo(j, n.e)) { n.x = n.e.x; n.z = n.e.z; }
  while (n.t < fim && n.bat <= n.t) {
    n.bat += pausa; const perto2 = n.visto ? [] : alvos(j).filter(e => perto(e, n.x, n.z) < (gelo ? 4 : 8)), e = R() < .75 ? perto2[Math.floor(R() * perto2.length)] : null;
    const x = (e ? e.x : n.x) + (R() - .5) * (e ? .7 : n.visto ? 1.4 : 4), z = Math.max(2.2, (e ? e.z - (e.estado === 'correr' ? e.vel * T : 0) : n.z) + (R() - .5) * (e ? .6 : n.visto ? .7 : 4)); n.itens.push({ x, z, t: -T, T, g: R() * TAU, r: gelo ? .8 + R() * .5 : .3 + R() * .28 });
  }
  for (const i of n.itens) {
    const a = i.t; i.t += dt; if (a >= 0 || i.t < 0) continue;
    j.som.tocar(gelo ? 'metal' : 'rocha'); if (!gelo) j.tremor = Math.max(j.tremor, .45); if (j.em3d && gelo) j._respingo(i.x, .15, i.z, 4); else j.poeira(i.x, i.z, 3);
    if (!gelo) for (let k = 0; k < 6; k++) j.fx.push({ tipo: 'lasca', x: i.x, y: .3, z: i.z - .1, vx: (R() - .5) * 7, vy: 2 + R() * 4, vz: (R() - .5) * 3, g: 12, t: 0, max: .4 + R() * .4, r: .05 + R() * .09, cor: k % 2 ? '#8d8070' : '#5d544a' });
    if (!n.visto) for (const e of [...alvos(j)]) if (!e.preso && perto(e, i.x, i.z) < raio * (e.alt / 1.85)) { if (gelo) e.gelo = j.t + 2.6; j.ferir(e, dano, true, n.id); }
  }
  n.itens = n.itens.filter(i => i.t < (gelo ? .7 : .05));
}
export function passo(j, dt) {
  for (const n of [...j.novos]) { n.t += dt; PASSO[n.id]?.(j, n, dt); if (!j.em3d) simples(j, n, dt); }
  j.novos = j.novos.filter(n => n.t < n.max);
}
/** Ao trocar de rodada ou acabar a luta, ninguém fica preso no ar. */
export function limpar(j) { for (const n of j.novos || []) if (n.id === 'vendaval') for (const e of n.feridos) e.preso = false; j.novos = []; }

/* ----- em 3D ----- */
/** Efeitos em cena, mais a proteção que o rival está usando no duelo. */
const emCena = j => { const u = j.duelo?.remoto?.u, r = j.duelo?.rival; return u && r ? [...j.novos, { id: u, t: 1, max: 9, x: r.x, z: r.z - .4, visto: true, itens: Array.from({ length: j.duelo.remoto.uq ?? 0 }, (_, i) => ({ i, r: .15, g: i * 3 })) }] : j.novos; };
/** Partículas soltas a cada quadro. */
export function emitir(j, E, dt) {
  const s = o => E.solta(o);
  for (const p of j.tiros) {
    if (p.tipo === 'seixo') { for (let i = E._qtd(30, dt); i--;) s({ k: 2, x: p.x, y: p.y, z: p.z, vy: .2, max: .4, r: .1, cresce: .4, a: .4, cor: '#a58e72' }); }
    else if (p.tipo === 'vagalume') { for (let i = E._qtd(16, dt); i--;) s({ k: 0, x: p.x, y: p.y, z: p.z, vy: .2, max: .4 + R() * .3, r: .05, cor: '#ff8a2c' }); }
    else if (p.tipo === 'peixe') { for (let i = E._qtd(20, dt); i--;) s({ k: 3, x: p.x, y: p.y, z: p.z, vx: (R() - .5), vy: .6 + R(), g: 5, max: .35, r: .014, cor: '#dff5ff' }); }
    else if (p.tipo === 'corte') for (let i = E._qtd(28, dt); i--;) s({ k: 3, x: p.x + (R() - .5) * 1.4, y: p.y, z: p.z, vx: (R() - .5) * 2, vy: (R() - .4) * 2, max: .25, r: .014, cor: '#bfffe0' });
  }
  for (const n of emCena(j)) {
    if (n.id === 'lava') { const l = n.itens.filter(i => n.t - i.t < 1.5); if (l.length) for (let i = E._qtd(150, dt); i--;) { const q = l[Math.floor(R() * l.length)], novo = n.t - q.t < .45, g = R() < .3; s({ k: g ? 3 : 1, x: q.x + (R() - .5) * .8, y: .1, z: q.z, vx: (R() - .5) * (novo ? 2.5 : .5), vy: novo ? 3 + R() * 4 : .8 + R(), g: novo ? 7 : 0, max: .35 + R() * .4, r: g ? .02 : .2 + R() * .2, a: .85, cor: R() < .5 ? '#ff5a12' : '#ffa02e' }); } }
    else if (n.id === 'vendaval') { const k = lim((n.max - n.t) / .4, 0, 1); for (let i = E._qtd(170 * k, dt); i--;) { const h = R(), g = R() * TAU, r = .5 + h * 1.9, v = 8; s({ k: R() < .2 ? 2 : 3, x: n.x + Math.cos(g) * r, y: .1 + h * 3.6, z: n.z + Math.sin(g) * r * .8, vx: -Math.sin(g) * v, vz: Math.cos(g) * v * .8, vy: 1.2, max: .2 + R() * .2, r: R() < .2 ? .22 : .018, cor: R() < .6 ? '#a8f0d8' : '#eafff6', a: .55, longo: .03 }); } }
    else if (n.id === 'calmaria') for (let i = E._qtd(26, dt); i--;) s({ k: 0, x: (R() - .5) * 12, y: .3 + R() * 3, z: 3 + R() * 14, vx: .25, vy: .08, max: 1.4 + R(), r: .035, cor: '#cfffe9', a: .8 });
    else if (n.id === 'manto' || n.id === 'fonte') { const x = n.visto ? n.x : j.cam.x, z = n.visto ? n.z : 1.5, fogo = n.id === 'manto'; for (let i = E._qtd(fogo ? 150 : 110, dt); i--;) { const l = R() < .5 ? -1 : 1; s({ k: fogo ? (R() < .5 ? 3 : 1) : (R() < .6 ? 0 : 3), x: x + l * (.75 + R() * .7), y: .55 + R() * .5, z, vx: -l * .15, vy: .7 + R() * 1.1, max: .5 + R() * .5, r: fogo ? (R() < .5 ? .014 : .17) : .025 + R() * .035, a: .8, cor: fogo ? (R() < .5 ? '#ff7a1a' : '#ffb347') : (R() < .5 ? '#8ff0e4' : '#e6fffb') }); } }
    else if (n.id === 'lanca' && !n.fim && !n.visto) E.juntar(j.cam.x + .35, 1.25, 1.5, .1, dt, '#ffd35c', '#fffbe0');
  }
}
/** Formas em 3D deste quadro. */
export function pintar(j, E, t) {
  const leve = j.leve || 0;
  for (const p of j.tiros) {
    if (p.z < .3) continue;
    if (p.tipo === 'vagalume') { const k = .8 + Math.sin(p.rot * 2) * .2; E.brilho(0, p.x, p.y, p.z, .34 * k, '#ff7a1c', .8); E.brilho(0, p.x, p.y, p.z - .02, .12, '#fff2c0', 1); }
    else if (p.tipo === 'seixo') E.rocha(p.x, p.y, p.z, p.r || .15, p.rot * .5, .5); else if (p.tipo === 'peixe') E.peixe(p, t); else if (p.tipo === 'corte') { const h = Math.hypot(p.vx, p.vz) || 1, Z = [p.vx / h, 0, p.vz / h], g = .35; E.lua([p.x, p.y, p.z], [Z[2] * Math.cos(g), Math.sin(g), -Z[0] * Math.cos(g)], [0, 1, 0], Z, .32, .9); }
  }
  for (const n of emCena(j)) {
    const some = lim((n.max - n.t) / .4, 0, 1);
    if (n.id === 'lava') for (const i of n.itens) { const k = n.t - i.t, a = lim((1.7 - k) / .6, 0, 1); if (!a) continue; E.brilho(0, i.x, .12, i.z, .85, '#ff4a10', .75 * a); if (k < .5) E.fogo(i.x, .5 + Math.sin(k / .5 * Math.PI) * .7, i.z, .5 * i.r * Math.sin(k / .5 * Math.PI) + .05, t); }
    else if (n.id === 'espinhos') for (const i of n.itens) { const k = n.t - i.t, h = Math.min(1, k / .13) * lim((2 - k) / .4, 0, 1); if (h > .02) E.espinho(i.x, i.z, h * i.r * .95 * Math.min(1, i.z / 8), i.g); }
    else if (n.id === 'vendaval') E.vendaval(n.x, n.z, t, Math.min(1, n.t / .35) * some, leve);
    else if (n.id === 'rede') { const f = Math.min(1, n.t / .35) * some, r = n.visto ? 1.1 : 2.8, q = [12, 7, 4][leve]; for (let i = 0; i < q; i++) { const a = R() * TAU, b = a + 1 + R() * 2; E.arco([n.x + Math.cos(a) * r, .06, n.z + Math.sin(a) * r * .8], [n.x + Math.cos(b) * r, .06 + (R() < .3 ? R() : 0), n.z + Math.sin(b) * r * .8], .02, .4, t, f, 6); } E.brilho(0, n.x, .1, n.z, r, '#d98a12', .3 * f); E.luz(n.x, .3, n.z, 6, '#ffd98a', .7 * f); }
    else if (n.id === 'lanca') feixe(j, n, E, t);
    else if (n.id === 'pedras') { for (const i of n.itens) if (i.t < 0) E.rocha(i.x + i.t * 2, .2 - i.t * 13, i.z, i.r, t * 7 + i.g, .5); }
    else if (n.id === 'gelo') for (const i of n.itens) E.agulha(i.x, i.t < 0 ? -i.t * 16 : 0, i.z, i.r, i.g, lim((.7 - i.t) / .3, 0, 1));
    else if (n.id === 'armadura') for (const p of n.visto ? n.itens.map(p => ({ ...p, ...lugar(n, p.i, n.x, n.z, t) })) : pedrasDe(j)) {
      const g = p.sel ? 1.18 : 1; E.rocha(p.x, p.y, p.z, p.r * g, p.g + Math.sin(t + p.i) * .2 + (p.sel ? t * 2 : 0), p.sel ? 1.2 : .35);
      if (p.sel) { E.brilho(0, p.x, p.y, p.z + .12, p.r * 2.6, '#ffb04a', .85); E.brilho(4, p.x, p.y, p.z - .05, p.r * 1.7, '#ffe0a0', .7); }
    }
    if (n.id === 'manto') E.luz(n.visto ? n.x : j.cam.x, .5, 2.4, 5, '#ff8a30', .6 * some);
  }
}
function feixe(j, n, E, t) {
  if (!n.fim) { if (!n.visto) { E.brilho(0, j.cam.x + .35, 1.25, 1.5, .1 + n.t * .5, '#fff2b8', 1); E.brilho(0, j.cam.x + .35, 1.25, 1.52, .3 + n.t * .9, '#ffb52e', .6); } return; }
  const f = lim(1 - (n.t - n.fim) / .4, 0, 1), a = n.visto ? [n.de, 1.3, 10] : [n.x0 + .3, 1.2, 1.4], z = 34, b = n.visto ? [n.x, .9, .8] : [n.x0 + n.m * (z - 1.2), 1.1, z];
  for (const [l, c, o] of [[.42, '#ffae22', .45], [.17, '#ffd873', .9], [.07, '#fffbe8', 1]]) { let p = a; for (let i = 1; i <= 10; i++) { const k = (i / 10) ** 2, q = a.map((v, m) => v + (b[m] - v) * k); E.risco(p, q, l * f, c, o * f); p = q; } }
  for (let i = 0; i < 3; i++) E.arco(a, b, .02, .9, t, f, 12); E.luz((a[0] + b[0]) / 2, .8, 8, 9, '#ffe08a', 1.4 * f);
}
/* ----- sem 3D: o mesmo golpe com as partículas simples do jogo ----- */
function simples(j, n, dt) {
  const solta = (x, y, z, cor, r = .16, vy = 1.5) => j.fx.push({ tipo: 'bola', x: x + (R() - .5) * .5, y, z, vx: (R() - .5), vy, vz: 0, t: 0, max: .3 + R() * .3, r, cor }); if (R() > dt * 50) return;
  if (n.id === 'lava' || n.id === 'espinhos') { const l = n.itens.filter(i => n.t - i.t < 1); if (l.length) { const q = l[Math.floor(R() * l.length)]; solta(q.x, .3 + R() * .6, q.z, n.id === 'lava' ? '#ff7a1c' : '#7d6a55', .3, 2.5); } }
  else if (n.id === 'vendaval') { const a = R() * TAU, h = R(); solta(n.x + Math.cos(a) * (.5 + h * 1.6), h * 3, n.z + Math.sin(a), '#bff0dc', .18, 1); }
  else if (n.id === 'rede') { const a = R() * TAU; j.arcos.push({ a: [n.x, .1, n.z], b: [n.x + Math.cos(a) * 2.6, .1, n.z + Math.sin(a) * 2], t: .15 }); }
  else if (n.id === 'lanca' && n.fim && !n.visto) j.arcos.push({ a: [n.x0, 1.2, 1.4], b: [n.x0 + n.m * 24, 1.1, 25], t: .1 });
  else if (n.id === 'pedras' || n.id === 'gelo') for (const i of n.itens) { if (i.t < 0) solta(i.x, -i.t * 13, i.z, n.id === 'gelo' ? '#dff8ff' : '#7d6f60', n.id === 'gelo' ? .1 : .3, -6); }
  else if (AURAS[n.id] && n.id !== 'armadura') solta(j.cam.x + (R() < .5 ? -1 : 1), .8, 1.6, { manto: '#ff8a2c', armadura: '#a8764a', fonte: '#a9f0e4' }[n.id], .06, 1);
}
/** Projéteis novos sem 3D. */
export const COR_TIRO = { vagalume: '#ff9a2e', peixe: '#a9dcf2', corte: '#a8f0d0' };
export { CHEGA };
