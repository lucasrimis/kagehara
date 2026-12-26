// Worker clássico: o MediaPipe precisa de importScripts, que não existe em workers de módulo.
let modelos = null;
onmessage = async ({ data }) => {
  try {
    if (data.iniciar) {
      const { carregarModelos } = await import('./rastreio.js');
      modelos = await carregarModelos('VIDEO', data.delegado);
      const c = new OffscreenCanvas(640, 480); c.getContext('2d').fillRect(0, 0, 640, 480);
      modelos.maos.detectForVideo(c, 1); modelos.corpo.detectForVideo(c, 1); // aquece
      return postMessage({ pronto: true });
    }
    const t0 = performance.now(), m = modelos.maos.detectForVideo(data.img, data.t);
    const corpo = data.verCorpo ? modelos.corpo.detectForVideo(data.img, data.t).landmarks[0] || null : undefined;
    data.img.close();
    postMessage({ maos: { landmarks: m.landmarks, worldLandmarks: m.worldLandmarks }, corpo, ms: performance.now() - t0 });
  } catch (e) { data.img?.close(); postMessage({ erro: String(e) }); }
};
