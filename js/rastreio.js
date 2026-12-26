// Câmera + MediaPipe. O vídeo é processado só neste computador.
import { sinalDaMao } from './gestos.js';
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELOS = 'https://storage.googleapis.com/mediapipe-models';
const LIGACOES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17, 0], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

export async function carregarModelos(modo = 'VIDEO', delegado = 'GPU') {
  const { FilesetResolver, HandLandmarker, PoseLandmarker } = await import(`${LIB}/vision_bundle.mjs`);
  const base = await FilesetResolver.forVisionTasks(`${LIB}/wasm`);
  const criar = async (Classe, arquivo, extra) => {
    const op = delegate => ({ baseOptions: { modelAssetPath: `${MODELOS}/${arquivo}`, delegate }, runningMode: modo, ...extra });
    try { return await Classe.createFromOptions(base, op(delegado)); }
    catch { return Classe.createFromOptions(base, op('CPU')); }
  };
  return {
    maos: await criar(HandLandmarker, 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
      { numHands: 2, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 }),
    corpo: await criar(PoseLandmarker, 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', { numPoses: 1 }),
  };
}

/** Converte o resultado bruto em mãos espelhadas, com sinal e tamanho. */
export function lerMaos(r, aspecto = 4 / 3) {
  return (r.landmarks || []).map((l, i) => {
    const pts = l.map(p => ({ x: 1 - p.x, y: p.y, z: p.z }));
    const palma = [0, 5, 9, 13, 17];
    return {
      pts, sinal: sinalDaMao(r.worldLandmarks[i]),
      x: palma.reduce((s, k) => s + pts[k].x, 0) / 5, y: palma.reduce((s, k) => s + pts[k].y, 0) / 5,
      tam: Math.max(Math.hypot((pts[9].x - pts[0].x) * aspecto, pts[9].y - pts[0].y),
        Math.hypot((pts[5].x - pts[17].x) * aspecto, pts[5].y - pts[17].y) * 1.35),
    };
  }).sort((a, b) => a.x - b.x);
}

export class Rastreador {
  constructor(video, previa) { this.video = video; this.previa = previa; this.maos = []; this.corpo = null; this.neutro = null; this.amostras = []; this.quadro = 0; this.ultimo = -1; }
  async iniciar(aviso) {
    aviso('Permita o uso da câmera…');
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false });
    this.video.srcObject = this.stream; await this.video.play();
    aviso('Carregando o reconhecimento de movimento…');
    try { await this._worker('GPU'); }
    catch (e) { console.warn('Worker indisponível; usando a thread principal.', e); this.modelos = await carregarModelos(); }
    aviso('Aquecendo… quase lá.');
  }
  _worker(delegado) {
    return new Promise((ok, falha) => {
      const w = new Worker(new URL('./rastreio-worker.js', import.meta.url));
      w.onerror = e => { w.terminate(); falha(e.message); };
      w.onmessage = ({ data }) => {
        if (data.pronto) { this.w = w; w.onmessage = ev => { this.ocupado = false; if (!ev.data.erro) this.pronto = ev.data; else console.error(ev.data.erro); }; ok(); }
        else { w.terminate(); falha(data.erro); }
      };
      w.postMessage({ iniciar: true, delegado });
    });
  }
  calibrar() { this.neutro = null; this.amostras = []; }
  /** Envia o quadro atual e devolve true quando há um resultado novo. */
  processar(agora) {
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.ultimo && !this.ocupado) {
      this.ultimo = v.currentTime;
      const verCorpo = this.quadro++ % 3 === 0;
      if (this.w) {
        this.ocupado = true;
        createImageBitmap(v).then(img => this.w.postMessage({ img, t: agora, verCorpo }, [img]), () => { this.ocupado = false; });
      } else {
        this.pronto = { maos: this.modelos.maos.detectForVideo(v, agora) };
        if (verCorpo) this.pronto.corpo = this.modelos.corpo.detectForVideo(v, agora).landmarks[0] || null;
      }
    }
    const r = this.pronto; if (!r) return false;
    this.pronto = null; this.ms = r.ms;
    this.maos = lerMaos(r.maos, v.videoWidth / v.videoHeight);
    if (r.corpo !== undefined) this._corpo(r.corpo);
    this._previa();
    return true;
  }
  _corpo(l) {
    if (!l || (l[0].visibility ?? 1) < .5) { this.corpo = null; return; }
    const ombros = Math.max(.12, Math.abs(l[11].x - l[12].x));
    const c = { x: 1 - l[0].x, y: l[0].y, ombros };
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
