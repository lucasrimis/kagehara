// Worker clássico: o MediaPipe precisa de importScripts, que não existe em workers de módulo.
let leitor = null;
onmessage = async ({ data }) => {
  try {
    if (data.iniciar) {
      const { Leitor, Apoio } = await import('./rastreio.js');
      leitor = await (data.apoio ? new Apoio().iniciar() : new Leitor(data.fraco).iniciar(data.delegado));
      return postMessage({ pronto: true });
    }
    const r = leitor.ler(data.img, data.verCorpo, data.querDuas);
    data.img.close(); postMessage(r);
  } catch (e) { data.img?.close(); postMessage({ erro: String(e) }); }
};
