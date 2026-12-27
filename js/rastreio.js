// Câmera + MediaPipe. O vídeo é processado só neste computador.
import { dedosEsticados, sinalDosDedos } from './gestos.js';
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELOS = 'https://storage.googleapis.com/mediapipe-models';
const LIGACOES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17, 0], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

const MAO = `${MODELOS}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`;

async function abrirModelos(delegado) {
  const { FilesetResolver, HandLandmarker, PoseLandmarker } = await import(`${LIB}/vision_bundle.mjs`);
  const base = await FilesetResolver.forVisionTasks(`${LIB}/wasm`);
  const criar = async (Classe, arquivo, extra) => {
    const op = delegate => ({ baseOptions: { ...(typeof arquivo === 'string' ? { modelAssetPath: arquivo } : { modelAssetBuffer: arquivo }), delegate }, runningMode: 'VIDEO', ...extra });
    try { return await Classe.createFromOptions(base, op(delegado)); }
    catch { return Classe.createFromOptions(base, op('CPU')); }
  };
  return {
    maos: (n, pacote = MAO) => criar(HandLandmarker, pacote, { numHands: n, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 }),
    corpo: () => criar(PoseLandmarker, `${MODELOS}/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`, { numPoses: 1 }),
  };
}
/**
 * Lê mãos e corpo, gastando menos em aparelhos lentos. Procurar a segunda mão a cada quadro é a parte cara:
 * quando a leitura demora, um leitor de uma mão só assume, e a segunda é procurada de vez em quando.
 */
export class Leitor {
  /** fraco: o leitor de uma mão assume desde o início, e a segunda mão é procurada com mais folga. */
  constructor(fraco = false) { this.fraco = fraco; this.n = 0; this.juntas = 0; this.media = 0; this.t = 0; this.busca = 0; this.buscaEm = 0; this.tempos = []; this.prova = null; }
  async iniciar(delegado = 'GPU') {
    const tela = new OffscreenCanvas(480, 360); tela.getContext('2d').fillRect(0, 0, 480, 360);
    const medir = m => { const v = []; for (let i = 0; i < 6; i++) { const t0 = performance.now(); m.detectForVideo(tela, ++this.t); v.push(performance.now() - t0); } return v.slice(2).sort((a, b) => a - b)[1]; };
    this.motor = delegado; this.fab = await abrirModelos(delegado); this.duas = await this.fab.maos(2); let custo = medir(this.duas);
    if (delegado === 'GPU' && custo > 70) { // em alguns celulares o processador é mais rápido que a placa de vídeo
      const fab = await abrirModelos('CPU'), m = await fab.maos(2), c = medir(m);
      if (c < custo * .85) { this.duas.close(); this.duas = m; this.fab = fab; custo = c; this.motor = 'CPU'; } else m.close();
    }
    this.corpo = await this.fab.corpo(); this.corpo.detectForVideo(tela, ++this.t); this.media = custo;
    if (this.fraco) { this.uma = await this.fab.maos(1); this.uma.detectForVideo(tela, ++this.t); }
    return this;
  }
  ler(img, verCorpo, querDuas) {
    const t0 = performance.now(), t = this.t = Math.max(this.t + 1, Math.round(t0)); this.n++;
    if (this.media > 45 && !this.uma && !this.abrindo) this.abrindo = this.fab.maos(1).then(m => { this.uma = m; }, () => {});
    // no aparelho fraco ou com leitura lenta, a busca não cai no mesmo quadro da leitura do corpo, para a mira não engasgar
    const buscar = this.fraco || this.media > 45 ? !verCorpo && this.n - this.busca >= 6 && t0 - this.buscaEm > 400 : this.n % 6 === 0;
    let m;
    if (!this.uma || querDuas || this.juntas > 0 || buscar) { this.busca = this.n; this.buscaEm = t0; m = this.duas.detectForVideo(img, t); this.juntas = m.landmarks.length > 1 ? 8 : this.juntas - 1; if (this.uma && !m.landmarks.length) m = this.uma.detectForVideo(img, t); }
    else m = this._umaMao(img, t);
    const ms = performance.now() - t0; this.media += (ms - this.media) * .1;
    const corpo = verCorpo ? this.corpo.detectForVideo(img, t).landmarks[0] || null : undefined;
    return { maos: { landmarks: m.landmarks, worldLandmarks: m.worldLandmarks }, corpo, ms: this.media, total: performance.now() - t0, motor: this.motor, uma: !!this.uma };
  }
  /**
   * Leitura de uma mão. Se ela for lenta na placa de vídeo, compara uma única vez com o processador, já com a mão
   * real e o jogo rodando, e fica com o mais rápido. A medida da abertura usa imagem vazia e pode enganar.
   */
  _umaMao(img, t) {
    const testando = this.prova?.leitor, t0 = performance.now(), m = (testando || this.uma).detectForVideo(img, t), ms = performance.now() - t0;
    const meio = v => [...v].sort((a, b) => a - b)[v.length >> 1];
    if (testando) {
      const p = this.prova; p.n++; if (m.landmarks.length && p.n > 3) p.tempos.push(ms); // as primeiras ainda estão aquecendo
      if (p.tempos.length >= 9 || p.n >= 40) {
        const troca = p.tempos.length >= 9 && meio(p.tempos) < meio(this.tempos) * .85;
        (troca ? this.uma : p.leitor).close(); if (troca) { this.uma = p.leitor; this.motor = 'CPU'; }
        this.prova = { fim: true, gpu: meio(this.tempos), cpu: meio(p.tempos) };
      }
    } else if (!this.prova && this.motor === 'GPU' && m.landmarks.length) {
      this.tempos = [...this.tempos, ms].slice(-15);
      if (this.tempos.length === 15 && meio(this.tempos) > 50) {
        this.prova = {}; abrirModelos('CPU').then(f => f.maos(1)).then(l => { this.prova = { leitor: l, tempos: [], n: 0 }; }, () => {});
      }
    }
    return m;
  }
}

/**
 * Segundo leitor, no processador: lê só uma mão, nas imagens que chegam enquanto o principal está ocupado.
 * Usa o modelo leve, que leva metade do tempo e acerta a posição, mas confunde alguns gestos; por isso só move a mira.
 */
export class Apoio {
  async iniciar() {
    const tela = new OffscreenCanvas(480, 360); tela.getContext('2d').fillRect(0, 0, 480, 360); this.t = 0;
    const fab = await abrirModelos('CPU');
    try { this.uma = await fab.maos(1, await (await import('./modelo-leve.js')).pacoteLeve(MAO)); this.leve = true; }
    catch (e) { console.warn('Modelo leve indisponível; usando o normal.', e); this.uma = await fab.maos(1); }
    this.uma.detectForVideo(tela, ++this.t); return this;
  }
  ler(img) {
    const t0 = performance.now(), m = this.uma.detectForVideo(img, this.t = Math.max(this.t + 1, Math.round(t0)));
    return { maos: { landmarks: m.landmarks, worldLandmarks: m.worldLandmarks }, total: performance.now() - t0, leve: !!this.leve };
  }
}

/** Tira o tremor quando o valor está quase parado e solta quando o movimento é rápido, para não atrasar. */
export class Suave {
  constructor(base = 1.5, resposta = 12) { this.base = base; this.resposta = resposta; this.v = null; this.vel = 0; }
  passo(x, dt) {
    if (this.v === null || dt > .6) { this.vel = 0; return this.v = x; }
    const a = hz => 1 / (1 + 1 / (2 * Math.PI * hz * dt)); dt = Math.max(dt, .005);
    this.vel += ((x - this.v) / dt - this.vel) * a(3);
    return this.v += (x - this.v) * a(this.base + this.resposta * Math.abs(this.vel));
  }
}
/** Converte o resultado bruto em mãos espelhadas, com sinal e tamanho. antes: mãos já conhecidas; cada uma continua em no máximo uma mão nova, a mais próxima. soPosicao: o gesto continua o da leitura anterior. */
export function lerMaos(r, aspecto = 4 / 3, antes = [], raio = .22, soPosicao = false) {
  const maos = (r.landmarks || []).map((l, i) => {
    const pts = l.map(p => ({ x: 1 - p.x, y: p.y, z: p.z }));
    const palma = [0, 5, 9, 13, 17];
    const m = {
      pts,
      x: palma.reduce((s, k) => s + pts[k].x, 0) / 5, y: palma.reduce((s, k) => s + pts[k].y, 0) / 5,
      tam: Math.max(Math.hypot((pts[9].x - pts[0].x) * aspecto, pts[9].y - pts[0].y),
        Math.hypot((pts[5].x - pts[17].x) * aspecto, pts[5].y - pts[17].y) * 1.35),
    };
    return m;
  });
  const pares = []; for (const m of maos) for (const a of antes) { const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < raio) pares.push([d, m, a]); }
  const usadas = new Set(); for (const [, m, a] of pares.sort((x, y) => x[0] - y[0])) if (!m.anterior && !usadas.has(a)) { m.anterior = a; usadas.add(a); }
  maos.forEach((m, i) => { if (soPosicao && m.anterior) { m.dedos = m.anterior.dedos; m.sinal = m.anterior.sinal; return; } m.dedos = dedosEsticados(r.worldLandmarks[i], m.anterior?.dedos); m.sinal = sinalDosDedos(m.dedos); });
  // a mesma mão às vezes é lida duas vezes, quase no mesmo lugar: vale só a que já era conhecida
  if (maos.length > 1 && Math.hypot((maos[0].x - maos[1].x) * aspecto, maos[0].y - maos[1].y) < Math.max(maos[0].tam, maos[1].tam) * .35) maos.splice(maos[1].anterior && !maos[0].anterior ? 0 : 1, 1);
  return maos.sort((a, b) => a.x - b.x);
}

export class Rastreador {
  constructor(video, previa) { this.video = video; this.previa = previa; this.maos = []; this.corpo = null; this.neutro = null; this.amostras = []; this.quadro = 9; this.corpoEm = 0; this.ultimo = -1; this.intervalo = 60; this.querDuas = false; this.ultimas = []; this.fCorpo = [new Suave(2, 14), new Suave(2, 14)]; }
  async iniciar(aviso, celular = false, fraco = false) {
    this.fraco = fraco;
    aviso('Permita o uso da câmera…');
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: celular ? 480 : 640, height: celular ? 360 : 480, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false });
    this.video.srcObject = this.stream; await this.video.play();
    aviso('Carregando o reconhecimento de movimento…');
    try { await this._worker('GPU'); }
    catch (e) { console.warn('Worker indisponível; usando a thread principal.', e); this.leitor = await new Leitor(fraco).iniciar(); }
    aviso('Aquecendo… quase lá.');
  }
  _worker(delegado) {
    return new Promise((ok, falha) => {
      const w = new Worker(new URL('./rastreio-worker.js', import.meta.url));
      w.onerror = e => { w.terminate(); falha(e.message); };
      w.onmessage = ({ data }) => {
        if (data.pronto) { this.w = w; w.onmessage = ev => { this.ocupado = false; if (!ev.data.erro) { this.pronto = ev.data; this.pronto.seq = this.enviado; } else console.error(ev.data.erro); }; ok(); }
        else { w.terminate(); falha(data.erro); }
      };
      w.postMessage({ iniciar: true, delegado, fraco: this.fraco });
    });
  }
  /**
   * Reveza as imagens com um segundo leitor quando a leitura medida é lenta, seja qual for o aparelho.
   * Compara o ritmo antes e depois, com a mão na câmera, e desliga o segundo leitor se ele não ajudar.
   */
  _apoiar(agora) {
    const a = this.apoio; if (a?.fim || !this.w || (navigator.hardwareConcurrency || 1) < 4 || (navigator.deviceMemory || 4) < 3) return;
    const mao = this.maos.length === 1 && !this.querDuas;
    if (!a) {
      if (!(mao && this.uma && this.ms > 50)) { this.lentoEm = null; return; }
      this.lentoEm ??= agora; this.lentas = this.lentoEm === agora ? 0 : this.lentas; if (agora - this.lentoEm < 5000) return; // dá tempo de o principal escolher entre placa de vídeo e processador
      const p = this.apoio = { antes: this.lentas / (agora - this.lentoEm), novas: 0, tempo: 0 };
      const w = new Worker(new URL('./rastreio-worker.js', import.meta.url)), fim = () => { w.terminate(); p.w = null; p.fim = true; };
      w.onerror = fim;
      w.onmessage = ({ data }) => {
        if (data.erro) return fim();
        if (data.pronto) { p.w = w; return; } p.leve = data.leve; p.ms = (p.ms ?? data.total) * .85 + data.total * .15;
        p.ocupado = false; if (p.env > (this.lidoSeq || 0)) p.pronto = { ...data, seq: p.env };
      };
      w.postMessage({ iniciar: true, apoio: true }); return;
    }
    if (!a.w) return;
    if (!a.julgado && mao) { // só conta o tempo em que há uma mão
      a.tempo += Math.min(200, agora - (a.visto ?? agora));
      if (a.tempo > 5000) { a.julgado = true; a.depois = a.novas / a.tempo; if (a.depois < a.antes * 1.1) { a.w.terminate(); a.w = null; a.fim = true; return; } }
    }
    a.visto = agora;
    const v = this.video, n = v.getVideoPlaybackQuality?.().totalVideoFrames;
    if (mao && this.ocupado && !a.ocupado && v.readyState >= 2 && n !== this.imagem && agora - this.enviadoEm >= this.ms * .4) {
      a.ocupado = true; a.env = this.seq = (this.seq || 0) + 1; this.imagem = n; this.enviadoEm = agora;
      createImageBitmap(v).then(img => a.w ? a.w.postMessage({ img }, [img]) : img.close(), () => { a.ocupado = false; });
    }
  }
  /** O segundo leitor só acompanha a mão já conhecida; perder a mão ou achar outra é decisão do principal. */
  _doApoio() {
    const a = this.apoio, r = a?.pronto; if (!r) return null; a.pronto = null;
    const l = r.maos.landmarks[0], m = this.maos[0]; if (r.seq < (this.lidoSeq || 0) || !l || this.maos.length !== 1 || this.querDuas) return null;
    const x = 1 - [0, 5, 9, 13, 17].reduce((s, k) => s + l[k].x, 0) / 5, y = [0, 5, 9, 13, 17].reduce((s, k) => s + l[k].y, 0) / 5;
    return Math.hypot(x - m.x, y - m.y) < .3 ? { ...r, apoio: true } : null;
  }
  calibrar() { this.neutro = null; this.amostras = []; }
  /** Envia o quadro atual e devolve true quando há um resultado novo. */
  processar(agora) {
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.ultimo && !this.ocupado) {
      this.ultimo = v.currentTime;
      // o corpo pode ser lido menos vezes que a mão; no aparelho fraco, também há um intervalo mínimo depois de calibrado
      const verCorpo = ++this.quadro >= (this.ms > 110 ? 9 : this.ms > 55 ? 6 : 3) && (!this.fraco || !this.neutro || agora - this.corpoEm > 300);
      if (verCorpo) { this.quadro = 0; this.corpoEm = agora; }
      if (this.w) {
        this.ocupado = true; this.enviado = this.seq = (this.seq || 0) + 1; this.enviadoEm = agora; this.imagem = v.getVideoPlaybackQuality?.().totalVideoFrames;
        createImageBitmap(v).then(img => this.w.postMessage({ img, verCorpo, querDuas: this.querDuas }, [img]), () => { this.ocupado = false; });
      } else {
        this.pronto = this.leitor.ler(v, verCorpo, this.querDuas);
      }
    }
    this._apoiar(agora);
    let r = this.pronto; if (r) this.pronto = null; else if (!(r = this._doApoio())) return false;
    this.moveu = true;
    if (r.seq < (this.lidoSeq || 0) && r.maos.landmarks.length === 1 && this.maos.length === 1) {
      // O segundo leitor já trouxe uma posição mais nova: daqui valem só o gesto e o corpo.
      this.ms = r.ms; this.motor = r.motor; this.uma = r.uma; if (r.corpo !== undefined) this._corpo(r.corpo);
      const m = this.maos[0], g = lerMaos(r.maos, v.videoWidth / v.videoHeight, [m], .33)[0]; if (g?.anterior !== m) return false;
      m.dedos = g.dedos; m.sinal = g.sinal; this.moveu = false; return true;
    }
    this.lidoSeq = Math.max(this.lidoSeq || 0, r.seq || 0); this.lentas = (this.lentas || 0) + 1; if (this.apoio?.w && !this.apoio.julgado && this.maos.length === 1) this.apoio.novas++;
    if (!r.apoio) this.ms = r.ms; this.total = (this.total ?? r.total) + (r.total - (this.total ?? r.total)) * .15; if (!r.apoio) { this.motor = r.motor; this.uma = r.uma; }
    const dt = this.lidoEm ? (agora - this.lidoEm) / 1000 : 1;
    if (this.lidoEm) this.intervalo += (Math.min(600, agora - this.lidoEm) - this.intervalo) * .2; this.lidoEm = agora;
    this.maos = this._firmar(lerMaos(r.maos, v.videoWidth / v.videoHeight, this.ultimas, Math.min(.33, .2 + dt * .8), !!r.leve), dt, agora);
    if (r.corpo !== undefined) this._corpo(r.corpo);
    this._previa();
    return true;
  }
  /**
   * Estabiliza as mãos e ignora as falsas: rosto ou fundo às vezes parecem mão por um instante.
   * Uma mão nova só vale depois de continuar aparecendo; até lá, a mira fica com a mão já conhecida.
   */
  _firmar(maos, dt, agora) {
    for (const m of maos) {
      const a = m.anterior; delete m.anterior; m.em = agora;
      m.f = a?.f || [new Suave(), new Suave()]; m.desde = a?.desde ?? agora; m.vistas = (a?.vistas || 0) + 1; m.certa = !!a?.certa;
      if (a) a.trocada = true;
      const dx = m.f[0].passo(m.x, dt) - m.x, dy = m.f[1].passo(m.y, dt) - m.y;
      m.x += dx; m.y += dy; for (const p of m.pts) { p.x += dx; p.y += dy; }
    }
    const sumidas = this.ultimas.filter(a => !a.trocada && agora - a.em < (a.certa ? 450 : 200)), certa = [...maos, ...sumidas].find(m => m.certa);
    for (const m of maos) if (!m.certa) {
      const parecida = !certa || (m.tam > certa.tam * .45 && m.tam < certa.tam * 2.2); // mão de outra pessoa, ao fundo, é bem menor
      m.certa = parecida && (certa ? m.vistas >= 3 || (m.vistas >= 2 && agora - m.desde >= 150) : m.vistas >= 2);
    }
    this.ultimas = [...maos, ...sumidas];
    return maos.filter(m => m.certa);
  }
  _corpo(l) {
    if (!l || (l[0].visibility ?? 1) < .5) { this.corpo = null; return; }
    const ombros = Math.max(.12, Math.abs(l[11].x - l[12].x));
    const agora = performance.now(), dt = this.corpoLido ? (agora - this.corpoLido) / 1000 : 1; this.corpoLido = agora;
    const c = { x: this.fCorpo[0].passo(1 - l[0].x, dt), y: this.fCorpo[1].passo(l[0].y, dt), ombros };
    if (!this.neutro) {
      this.amostras.push(c);
      if (this.amostras.length >= 10) {
        const med = k => this.amostras.map(a => a[k]).sort((a, b) => a - b)[5];
        this.neutro = { x: med('x'), y: med('y'), ombros: med('ombros') };
      }
      this.corpo = { lado: 0, baixo: 0 }; return;
    }
    const n = this.neutro;
    this.corpo = { lado: (c.x - n.x) / n.ombros, baixo: (c.y - n.y) / n.ombros };
  }
  _previa() {
    const c = this.previa.getContext('2d'), { width: W, height: H } = this.previa;
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(this.video, 0, 0, W, H); c.restore();
    c.fillStyle = 'rgba(16,32,38,.35)'; c.fillRect(0, 0, W, H);
    if (this.neutro) { c.strokeStyle = 'rgba(246,234,208,.45)'; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(this.neutro.x * W, 0); c.lineTo(this.neutro.x * W, H); c.stroke(); c.setLineDash([]); }
    c.lineWidth = 2.5; c.lineJoin = 'round'; c.strokeStyle = this.maos.length > 1 ? '#ffb238' : '#8be0cf';
    for (const m of this.maos) for (const lig of LIGACOES) {
      c.beginPath(); lig.forEach((k, i) => c[i ? 'lineTo' : 'moveTo'](m.pts[k].x * W, m.pts[k].y * H)); c.stroke();
    }
  }
}
