// Sala do duelo: conexão direta entre os dois aparelhos (WebRTC). O PeerJS só apresenta um ao outro.
import { t } from './idioma.js';
const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
// Caminho reserva (TURN) para redes em que a ligação direta não fecha, como algumas de 4G.
const RESERVA = 'https://morada-da-colina.pages.dev/mdc-turn/';
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const PREFIXO = 'kagehara-duelo-1-', LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // sem I, L e O, que se confundem
export const limparCodigo = s => (s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
const sortear = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => LETRAS[n % LETRAS.length]).join('');
const MOTIVOS = { 'peer-unavailable': 'Sala não encontrada. Confira o código com quem criou.', 'browser-incompatible': 'Este navegador não permite o duelo online.', cheia: 'Essa sala já tem dois jogadores.', tempo: 'A conexão demorou demais. Tente de novo ou troque de rede.' };
export const explicar = e => t(MOTIVOS[e?.type || e?.message] || 'Não consegui conectar. Verifique a internet e tente de novo.');

async function carregar() {
  if (!window.Peer) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = PEERJS; s.integrity = SRI; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error('rede')); }; document.head.append(s); });
  let extra = [];
  try { const d = await (await fetch(RESERVA, { signal: AbortSignal.timeout(4000) })).json(); if (Array.isArray(d.iceServers)) extra = d.iceServers; } catch { /* segue só com a ligação direta */ }
  return { debug: 0, config: { iceServers: [...STUN, ...extra] } };
}

export class Rede {
  constructor({ aoLigar, aoReceber, aoCair }) { Object.assign(this, { aoLigar, aoReceber, aoCair, dono: false, vez: 0 }); }
  get ligada() { return !!this.con?.open; }
  /** Cria a sala e devolve o código; aoLigar é chamado quando o rival entra. */
  async criar() {
    this.fechar(); const vez = this.vez, op = await carregar(); this.dono = true;
    for (let i = 0; ; i++) {
      const codigo = sortear();
      try { await this._abrir(PREFIXO + codigo, op, vez); }
      catch (e) { if (e.type === 'unavailable-id' && i < 4) continue; throw e; }
      this.peer.on('connection', con => {
        if (this.con) { con.on('open', () => { con.send({ t: 'cheia' }); setTimeout(() => con.close(), 500); }); return; }
        this.con = con; this._ouvir(con); con.on('open', () => this.con === con && this.aoLigar());
      });
      return codigo;
    }
  }
  async entrar(codigo) {
    this.fechar(); const vez = this.vez, op = await carregar(); this.dono = false; await this._abrir(null, op, vez);
    await new Promise((ok, erro) => {
      const limite = setTimeout(() => erro(new Error('tempo')), 20000), con = this.peer.connect(PREFIXO + codigo, { reliable: true });
      this.peer.on('error', e => { clearTimeout(limite); erro(e); });
      this.con = con; this._ouvir(con); con.on('open', () => { clearTimeout(limite); ok(); });
    }).catch(e => { this.fechar(); throw e; });
    this.aoLigar();
  }
  _abrir(id, op, vez) {
    return new Promise((ok, erro) => {
      if (vez !== this.vez) return erro(new Error('cancelado'));
      const p = this.peer = id ? new window.Peer(id, op) : new window.Peer(op), limite = setTimeout(() => { p.destroy(); erro(new Error('tempo')); }, 15000);
      p.on('open', () => { clearTimeout(limite); vez === this.vez ? ok() : (p.destroy(), erro(new Error('cancelado'))); });
      p.on('error', e => { clearTimeout(limite); if (!p.open) p.destroy(); erro(e); });
      p.on('disconnected', () => { if (!p.destroyed && this.dono && !this.con) p.reconnect(); }); // celular dormiu enquanto esperava
    });
  }
  _ouvir(con) {
    con.on('data', m => { if (this.con !== con || !m || typeof m !== 'object') return; if (m.t === 'cheia') { this.fechar(); return this.aoCair('cheia'); } this.aoReceber(m); });
    con.on('close', () => { if (this.con !== con) return; this.con = null; this.aoCair('saiu'); });
    con.on('error', e => console.warn('Conexão do duelo:', e));
  }
  enviar(m) { if (this.ligada) this.con.send(m); }
  fechar() { this.vez++; const { con, peer } = this; this.con = this.peer = null; try { con?.close(); } catch { /* já fechada */ } if (peer) setTimeout(() => peer.destroy(), 300); }
}
