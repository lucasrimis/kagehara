// Monta, no próprio aparelho, um pacote do MediaPipe com o modelo de mão "lite" (oficial, Apache 2.0, 2 MB em vez de 5,5).
// O pacote normal (.task) é um zip sem compressão com dois modelos: o que acha a mão e o que marca os 21 pontos.
const LEVE = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hand_landmark_lite.tflite';
const baixar = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return new Uint8Array(await r.arrayBuffer()); };
const ver = a => new DataView(a.buffer, a.byteOffset, a.byteLength);

function abrirZip(b) {
  const d = ver(b); let e = b.length - 22; while (e > 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  const arquivos = {}; let c = d.getUint32(e + 16, true);
  for (let i = d.getUint16(e + 10, true); i > 0; i--) {
    const n = d.getUint16(c + 28, true), o = d.getUint32(c + 42, true), ini = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true);
    arquivos[new TextDecoder().decode(b.subarray(c + 46, c + 46 + n))] = b.slice(ini, ini + d.getUint32(c + 20, true));
    c += 46 + n + d.getUint16(c + 30, true) + d.getUint16(c + 32, true);
  }
  return arquivos;
}
const TABELA = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = a => { let c = ~0; for (let i = 0; i < a.length; i++) c = TABELA[(c ^ a[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function fecharZip(arquivos) {
  const partes = [], indice = []; let o = 0;
  for (const [nome, a] of Object.entries(arquivos)) {
    const n = new TextEncoder().encode(nome), folga = (4 - (o + 30 + n.length) % 4) % 4, soma = crc(a);
    const h = new Uint8Array(30 + n.length + folga), d = ver(h), g = new Uint8Array(46 + n.length), e = ver(g);
    d.setUint32(0, 0x04034b50, true); d.setUint16(4, 20, true); d.setUint32(14, soma, true); d.setUint32(18, a.length, true); d.setUint32(22, a.length, true); d.setUint16(26, n.length, true); d.setUint16(28, folga, true); h.set(n, 30);
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint32(16, soma, true); e.setUint32(20, a.length, true); e.setUint32(24, a.length, true); e.setUint16(28, n.length, true); e.setUint32(42, o, true); g.set(n, 46);
    partes.push(h, a); indice.push(g); o += h.length + a.length;
  }
  const f = new Uint8Array(22), d = ver(f); d.setUint32(0, 0x06054b50, true); d.setUint16(8, indice.length, true); d.setUint16(10, indice.length, true); d.setUint32(12, indice.reduce((s, g) => s + g.length, 0), true); d.setUint32(16, o, true);
  return juntar([...partes, ...indice, f]);
}
function juntar(partes) { const r = new Uint8Array(partes.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of partes) { r.set(p, o); o += p.length; } return r; }

/* Um .tflite é um FlatBuffer: tabelas que apontam sempre para a frente. Campos do modelo: 4 = buffers, 6 = metadados. */
const campo = (d, tab, i) => { const v = tab - d.getInt32(tab, true), k = 4 + i * 2, o = k < d.getUint16(v, true) ? d.getUint16(v + k, true) : 0; return o ? tab + o : 0; };
const segue = (d, p) => p && p + d.getUint32(p, true);
function lerMetadados(b) {
  const d = ver(b), raiz = d.getUint32(0, true), bufs = segue(d, campo(d, raiz, 4)), metas = segue(d, campo(d, raiz, 6));
  for (let i = 0; metas && i < d.getUint32(metas, true); i++) {
    const m = segue(d, metas + 4 + i * 4), nome = segue(d, campo(d, m, 0)), n = d.getUint32(nome, true);
    if (new TextDecoder().decode(b.subarray(nome + 4, nome + 4 + n)) !== 'TFLITE_METADATA') continue;
    const q = campo(d, m, 1), dados = segue(d, campo(d, segue(d, bufs + 4 + (q ? d.getUint32(q, true) : 0) * 4), 0));
    return b.slice(dados + 4, dados + 4 + d.getUint32(dados, true));
  }
  throw new Error('modelo sem metadados');
}
/** Põe um cabeçalho novo na frente do modelo: aponta para tudo o que já existia e acrescenta os metadados. */
function porMetadados(b, meta) {
  const d = ver(b), raiz = d.getUint32(0, true), bufs = segue(d, campo(d, raiz, 4)), n = d.getUint32(bufs, true), nome = new TextEncoder().encode('TFLITE_METADATA');
  const V = 8, T = V + 20, B = T + 32, M = B + 8 + n * 4, E = M + 8, EV = E + 12, N = EV + 8, X = N + 4 + 16, XV = X + 8, dados = (XV + 6 + 4 + 15 & ~15) + 12, tam = dados + 4 + meta.length + 15 & ~15;
  const h = new Uint8Array(tam), w = ver(h), u16 = (p, ...v) => v.forEach((x, i) => w.setUint16(p + i * 2, x, true)), aponta = (p, alvo) => w.setUint32(p, alvo - p, true);
  w.setUint32(0, T, true); h.set([84, 70, 76, 51], 4); // "TFL3"
  const velhos = [0, 1, 2, 3, 4, 5, 6, 7].map(i => campo(d, raiz, i));
  // posição de cada campo na tabela nova; 0 = ausente. O campo 5 (antigo) não é usado.
  const pos = [4, 8, 12, 16, 20, 0, 24, 28].map((o, i) => i === 4 || i === 6 || velhos[i] ? o : 0); u16(V, 20, 32, ...pos);
  w.setInt32(T, T - V, true); if (velhos[0]) w.setUint32(T + 4, d.getUint32(velhos[0], true), true);
  for (const i of [1, 2, 3, 7]) if (velhos[i]) aponta(T + pos[i], tam + segue(d, velhos[i]));
  aponta(T + 20, B); aponta(T + 24, M);
  w.setUint32(B, n + 1, true); for (let i = 0; i < n; i++) aponta(B + 4 + i * 4, tam + segue(d, bufs + 4 + i * 4)); aponta(B + 4 + n * 4, X);
  w.setUint32(M, 1, true); aponta(M + 4, E);
  w.setInt32(E, E - EV, true); aponta(E + 4, N); w.setUint32(E + 8, n, true); u16(EV, 8, 12, 4, 8);
  w.setUint32(N, nome.length, true); h.set(nome, N + 4);
  w.setInt32(X, X - XV, true); aponta(X + 4, dados); u16(XV, 6, 8, 4);
  w.setUint32(dados, meta.length, true); h.set(meta, dados + 4);
  return juntar([h, b]);
}

/** Pacote pronto para modelAssetBuffer. normal: endereço do .task oficial, já no cache do navegador. */
export async function pacoteLeve(normal) {
  const [task, leve] = await Promise.all([baixar(normal), baixar(LEVE)]), a = abrirZip(task), nome = 'hand_landmarks_detector.tflite';
  return fecharZip({ ...a, [nome]: porMetadados(leve, lerMetadados(a[nome])) });
}
