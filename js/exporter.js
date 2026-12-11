// =========================================================================
// 動画・GIF 書き出し（MP4 / WebM / GIF）
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function createExportSnapshot() {
    const { state } = App;
    return {
      width: state.width,
      height: state.height,
      strength: state.strength,
      scale: state.scale,
      patterns: state.patterns,
      fps: state.fps,
      duration: state.duration,
      bgColor: state.bgColor,
      transparentExport: state.transparentExport,
      seeds: state.seeds.slice()
    };
  }

  async function pickSupportedVideoEncoderConfig(codecs, width, height, bitrate, framerate) {
    if (
      typeof VideoEncoder === 'undefined' ||
      typeof VideoFrame === 'undefined' ||
      typeof VideoEncoder.isConfigSupported !== 'function'
    ) {
      return null;
    }

    for (const codec of codecs) {
      const config = { codec, width, height, bitrate, framerate };
      try {
        const support = await VideoEncoder.isConfigSupported(config);
        if (support && support.supported) {
          return support.config || config;
        }
      } catch (_) {
        // 未対応コーデックはスキップして次候補へ
      }
    }
    return null;
  }

  async function encodeFramesWithWebCodecs({
    encoderConfig,
    addChunk,
    snap,
    videoFps,
    statusLabel,
    transparent
  }) {
    const { dom, t } = App;
    const totalFrames = Math.max(1, Math.round(snap.duration * videoFps));
    let encoderError = null;

    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        try {
          addChunk(chunk, meta);
        } catch (err) {
          encoderError = err;
        }
      },
      error: (err) => {
        encoderError = err || new Error('VideoEncoder error');
      }
    });

    try {
      encoder.configure(encoderConfig);

      for (let i = 0; i < totalFrames; i++) {
        if (encoderError) throw encoderError;

        // エンコーダ過負荷によるメモリ急増を防ぐバックプレッシャー待機
        while (encoder.encodeQueueSize > 8) {
          if (encoderError) throw encoderError;
          await sleep(10);
        }

        // 浮動小数点誤差によるフレーム不均等を防ぐ整数演算
        const patternIdx = Math.floor((i * snap.fps) / videoFps) % snap.patterns;
        App.webgl.renderWobbleFrame(patternIdx, transparent, snap);

        const timestamp = Math.round((i * 1_000_000) / videoFps);
        const nextTimestamp = Math.round(((i + 1) * 1_000_000) / videoFps);
        const frame = new VideoFrame(dom.canvas, {
          timestamp,
          duration: Math.max(1, nextTimestamp - timestamp)
        });
        try {
          encoder.encode(frame, { keyFrame: i % videoFps === 0 });
        } finally {
          frame.close();
        }

        if (i % 5 === 0 || i === totalFrames - 1) {
          App.ui.setExportProgress(true, statusLabel, (i + 1) / totalFrames);
          await sleep(0);
        }
      }

      if (encoderError) throw encoderError;
      App.ui.setExportProgress(true, t('statusFinalizing'), 0.96);
      await encoder.flush();
      if (encoderError) throw encoderError;
    } finally {
      if (encoder.state !== 'closed') {
        try {
          encoder.close();
        } catch (_) {}
      }
    }
  }

  async function exportWithMediaRecorder(mimeCandidates, filename, statusLabel, transparent, snap) {
    const { VIDEO_FPS } = App.CONFIG;
    const { dom, t } = App;
    const supportedMime = mimeCandidates.find(
      (m) => typeof window.MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
    );
    if (!supportedMime) {
      const err = new Error('MediaRecorder mimeType unsupported');
      err.code = 'UNSUPPORTED_MIME';
      throw err;
    }

    // 録画開始前に 0 番フレームを描画し、古いプレビュー画像の混入を防止
    App.webgl.renderWobbleFrame(0, transparent, snap);

    const stream = dom.canvas.captureStream(VIDEO_FPS);
    const recorder = new MediaRecorder(stream, {
      mimeType: supportedMime,
      videoBitsPerSecond: 6_000_000
    });
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: supportedMime }));
      recorder.onerror = (e) => reject(e.error || new Error('MediaRecorder error'));
    });

    try {
      recorder.start();
      const totalMs = snap.duration * 1000;
      const start = performance.now();
      const frameInterval = 1000 / VIDEO_FPS;

      while (true) {
        const elapsed = performance.now() - start;
        if (elapsed >= totalMs) break;
        const patternIdx = Math.floor((elapsed * snap.fps) / 1000) % snap.patterns;
        App.webgl.renderWobbleFrame(patternIdx, transparent, snap);
        App.ui.setExportProgress(true, statusLabel, Math.min(0.95, elapsed / totalMs));
        const remaining = totalMs - elapsed;
        await sleep(Math.min(frameInterval, Math.max(1, remaining)));
      }

      App.ui.setExportProgress(true, t('statusFinalizing'), 0.98);
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      const blob = await donePromise;
      App.ui.downloadBlob(blob, filename);
    } finally {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (_) {}
      }
      stream.getTracks().forEach((track) => track.stop());
    }
  }

  async function exportMP4() {
    const { VIDEO_FPS } = App.CONFIG;
    const { state, t } = App;
    if (state.isExporting || !App.webgl.isReady()) return;

    const snap = createExportSnapshot();
    App.ui.setExportLock(true);
    App.ui.setExportProgress(true, t('statusPreparing'), 0);

    try {
      let exportedByWebCodecs = false;
      const encoderConfig = await pickSupportedVideoEncoderConfig(
        ['avc1.640028', 'avc1.4d0028', 'avc1.420028', 'avc1.42e01f'],
        snap.width,
        snap.height,
        6_000_000,
        VIDEO_FPS
      );

      if (encoderConfig) {
        try {
          const mp4Mod = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.mjs');
          const { Muxer, ArrayBufferTarget } = mp4Mod.Muxer ? mp4Mod : mp4Mod.default;

          const target = new ArrayBufferTarget();
          const muxer = new Muxer({
            target,
            video: {
              codec: 'avc',
              width: snap.width,
              height: snap.height
            },
            fastStart: 'in-memory'
          });

          await encodeFramesWithWebCodecs({
            encoderConfig,
            addChunk: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
            snap,
            videoFps: VIDEO_FPS,
            statusLabel: t('statusEncodingMp4'),
            transparent: false
          });

          muxer.finalize();
          const blob = new Blob([target.buffer], { type: 'video/mp4' });
          App.ui.downloadBlob(blob, 'nanika-yureru-yatsu.mp4');
          exportedByWebCodecs = true;
        } catch (webCodecsErr) {
          console.warn('WebCodecs MP4 failed, trying MediaRecorder fallback:', webCodecsErr);
        }
      }

      if (!exportedByWebCodecs) {
        // MP4 以外の形式（WebM 等）を .mp4 拡張子で偽装しないよう MP4 候補のみに限定
        await exportWithMediaRecorder(
          ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'],
          'nanika-yureru-yatsu.mp4',
          t('statusRecordingMp4'),
          false,
          snap
        );
      }

      App.ui.showToast(t('toastMp4Done'));
    } catch (err) {
      console.error('MP4 export error:', err);
      if (err && err.code === 'UNSUPPORTED_MIME') {
        App.ui.showToast(t('toastMp4Unsupported'), true);
      } else {
        App.ui.showToast(t('toastExportError', 'MP4'), true);
      }
    } finally {
      App.ui.setExportProgress(false);
      App.ui.setExportLock(false);
      App.webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    }
  }

  async function exportWebM() {
    const { VIDEO_FPS } = App.CONFIG;
    const { state, t } = App;
    if (state.isExporting || !App.webgl.isReady()) return;

    const snap = createExportSnapshot();
    App.ui.setExportLock(true);
    App.ui.setExportProgress(true, t('statusPreparing'), 0);

    try {
      const wantAlpha = snap.transparentExport;
      let exportedByWebCodecs = false;

      // 透過WebMはMediaRecorder(VP9)が安定してアルファを保持しやすいため優先
      if (!wantAlpha) {
        const encoderConfig = await pickSupportedVideoEncoderConfig(
          ['vp09.00.40.08', 'vp09.00.31.08', 'vp09.00.20.08', 'vp8'],
          snap.width,
          snap.height,
          5_000_000,
          VIDEO_FPS
        );

        if (encoderConfig) {
          try {
            const webmMod = await import('https://cdn.jsdelivr.net/npm/webm-muxer@5.1.1/build/webm-muxer.mjs');
            const { Muxer, ArrayBufferTarget } = webmMod.Muxer ? webmMod : webmMod.default;
            const muxerCodec = encoderConfig.codec.startsWith('vp8') ? 'V_VP8' : 'V_VP9';

            const target = new ArrayBufferTarget();
            const muxer = new Muxer({
              target,
              video: {
                codec: muxerCodec,
                width: snap.width,
                height: snap.height,
                frameRate: VIDEO_FPS
              }
            });

            await encodeFramesWithWebCodecs({
              encoderConfig,
              addChunk: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
              snap,
              videoFps: VIDEO_FPS,
              statusLabel: t('statusEncodingWebm'),
              transparent: false
            });

            muxer.finalize();
            const blob = new Blob([target.buffer], { type: 'video/webm' });
            App.ui.downloadBlob(blob, 'nanika-yureru-yatsu.webm');
            exportedByWebCodecs = true;
          } catch (webCodecsErr) {
            console.warn('WebCodecs WebM failed, trying MediaRecorder fallback:', webCodecsErr);
          }
        }
      }

      if (!exportedByWebCodecs) {
        await exportWithMediaRecorder(
          ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'],
          'nanika-yureru-yatsu.webm',
          t('statusRecordingWebm'),
          wantAlpha,
          snap
        );
      }

      App.ui.showToast(t('toastWebmDone'));
    } catch (err) {
      console.error('WebM export error:', err);
      App.ui.showToast(t('toastExportError', 'WebM'), true);
    } finally {
      App.ui.setExportProgress(false);
      App.ui.setExportLock(false);
      App.webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    }
  }

  async function loadGifencModule() {
    const urls = [
      'https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js',
      'https://esm.sh/gifenc@1.0.3'
    ];
    let lastErr = null;
    for (const url of urls) {
      try {
        const mod = await import(url);
        const api = mod.GIFEncoder ? mod : mod.default;
        if (api && typeof api.GIFEncoder === 'function') {
          return api;
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Failed to load gifenc');
  }

  async function exportGIF() {
    const { GIF_MAX_DIMENSION } = App.CONFIG;
    const { state, dom, t } = App;
    if (state.isExporting || !App.webgl.isReady()) return;

    const snap = createExportSnapshot();
    App.ui.setExportLock(true);
    App.ui.setExportProgress(true, t('statusPreparing'), 0);

    try {
      const { GIFEncoder, quantize, applyPalette } = await loadGifencModule();

      // GIF用に最大長辺 640px に縮小（メモリ負荷とファイルサイズを抑制）
      let gifW = snap.width;
      let gifH = snap.height;
      const maxSide = Math.max(gifW, gifH);
      if (maxSide > GIF_MAX_DIMENSION) {
        const ratio = GIF_MAX_DIMENSION / maxSide;
        gifW = Math.max(2, Math.round(gifW * ratio));
        gifH = Math.max(2, Math.round(gifH * ratio));
      }

      const offCanvas = document.createElement('canvas');
      offCanvas.width = gifW;
      offCanvas.height = gifH;
      const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
      offCtx.imageSmoothingEnabled = true;
      offCtx.imageSmoothingQuality = 'high';

      const gif = GIFEncoder();
      const delayMs = Math.max(20, Math.round(1000 / Math.max(1, snap.fps)));
      const wantTransparent = snap.transparentExport;

      for (let i = 0; i < snap.patterns; i++) {
        App.webgl.renderWobbleFrame(i, wantTransparent, snap);
        offCtx.clearRect(0, 0, gifW, gifH);
        offCtx.drawImage(dom.canvas, 0, 0, gifW, gifH);

        const imgData = offCtx.getImageData(0, 0, gifW, gifH);
        const data = imgData.data;

        if (wantTransparent) {
          // 1bit透過のクリーンアップ（半透明フチの黒ずみとパレットエラー防止）
          for (let p = 0; p < data.length; p += 4) {
            if (data[p + 3] < 128) {
              data[p] = 0;
              data[p + 1] = 0;
              data[p + 2] = 0;
              data[p + 3] = 0;
            } else {
              data[p + 3] = 255;
            }
          }
        }

        const format = wantTransparent ? 'rgba4444' : 'rgb565';
        const palette = quantize(data, 256, {
          format,
          oneBitAlpha: wantTransparent
        });
        const index = applyPalette(data, palette, format);

        let transparentIndex = -1;
        if (wantTransparent) {
          transparentIndex = palette.findIndex((c) => c.length >= 4 && c[3] === 0);
        }

        const frameOpts = {
          palette,
          delay: delayMs,
          transparent: wantTransparent && transparentIndex !== -1,
          transparentIndex: transparentIndex !== -1 ? transparentIndex : 0,
          dispose: wantTransparent ? 2 : 0
        };
        if (i === 0) {
          frameOpts.repeat = 0;
        }
        gif.writeFrame(index, gifW, gifH, frameOpts);

        App.ui.setExportProgress(true, t('statusEncodingGif'), (i + 1) / snap.patterns);
        await sleep(0);
      }

      App.ui.setExportProgress(true, t('statusFinalizing'), 0.96);
      gif.finish();
      const blob = new Blob([gif.bytes()], { type: 'image/gif' });
      App.ui.downloadBlob(blob, 'nanika-yureru-yatsu.gif');
      App.ui.showToast(t('toastGifDone', gifW, gifH));
    } catch (err) {
      console.error('GIF export error:', err);
      App.ui.showToast(t('toastExportError', 'GIF'), true);
    } finally {
      App.ui.setExportProgress(false);
      App.ui.setExportLock(false);
      App.webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    }
  }

  App.exporter = {
    exportMP4,
    exportWebM,
    exportGIF
  };
})(window.WobbleApp);
