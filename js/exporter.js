/* تصدير الفيديو داخل المتصفح: MediaRecorder + captureStream (يعمل على Safari الآيباد وChrome) */
(() => {
  const KS = (window.KS = window.KS || {});

  const CANDIDATES = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1,mp4a', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  function supported() {
    return typeof window.MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
  }

  function pickMime() {
    if (!supported()) return null;
    for (const c of CANDIDATES) {
      try {
        if (MediaRecorder.isTypeSupported(c.mime)) return c;
      } catch (e) { /* تجاهل */ }
    }
    return { mime: '', ext: 'webm' };
  }

  class Recorder {
    constructor(canvas, audioStream, fps, bitrate) {
      this.canvas = canvas;
      this.fmt = pickMime();
      const vs = canvas.captureStream(fps);
      const tracks = vs.getVideoTracks().slice();
      if (audioStream) audioStream.getAudioTracks().forEach((t) => tracks.push(t));
      this.stream = new MediaStream(tracks);
      const opts = { videoBitsPerSecond: bitrate, audioBitsPerSecond: 160000 };
      if (this.fmt && this.fmt.mime) opts.mimeType = this.fmt.mime;
      try {
        this.rec = new MediaRecorder(this.stream, opts);
      } catch (e) {
        this.rec = new MediaRecorder(this.stream);
      }
      this.chunks = [];
      this.rec.ondataavailable = (e) => {
        if (e.data && e.data.size) this.chunks.push(e.data);
      };
    }
    start() {
      this.rec.start(500);
    }
    stop() {
      return new Promise((resolve) => {
        this.rec.onstop = () => {
          const type = this.rec.mimeType || (this.fmt && this.fmt.mime) || 'video/webm';
          const blob = new Blob(this.chunks, { type: type.split(';')[0] });
          this.stream.getVideoTracks().forEach((t) => t.stop());
          resolve({ blob, ext: /mp4/.test(type) ? 'mp4' : 'webm' });
        };
        if (this.rec.state !== 'inactive') this.rec.stop();
        else this.rec.onstop();
      });
    }
  }

  KS.exporter = { supported, pickMime, Recorder };
})();
