// Captura do microfone na thread de áudio: mesmo que o desenho do jogo atrase, nenhum trecho da fala se perde.
registerProcessor('captura', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
  process([[canal]]) {
    if (canal) for (let i = 0; i < canal.length; i++) {
      this.b[this.n++] = canal[i];
      if (this.n === this.b.length) { this.port.postMessage(this.b, [this.b.buffer]); this.b = new Float32Array(2048); this.n = 0; }
    }
    return true;
  }
});
