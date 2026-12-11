// =========================================================================
// プレビュー・アニメーションループ & イベントバインド & 初期化
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  let lastSwitchTime = 0;
  let rafId = null;

  function hasFilesInDragEvent(e) {
    const dt = e.dataTransfer;
    if (!dt || !dt.types) return false;
    return Array.from(dt.types).includes('Files');
  }

  function animationLoop(now) {
    rafId = null;
    const { state, dom, t } = App;
    if (!state.isPlaying || state.isExporting || document.hidden) {
      return;
    }

    const intervalMs = 1000 / Math.max(1, state.fps);
    if (now - lastSwitchTime >= intervalMs) {
      lastSwitchTime = now;
      state.currentPatternIndex = (state.currentPatternIndex + 1) % state.patterns;
      App.webgl.renderWobbleFrame(state.currentPatternIndex, false);
      dom.frameBadge.textContent = t('frameBadge', state.currentPatternIndex + 1, state.patterns);
    }
    rafId = requestAnimationFrame(animationLoop);
  }

  function syncAnimationLoop() {
    const { state } = App;
    const shouldRun = state.isPlaying && !state.isExporting && !document.hidden;
    if (shouldRun && rafId === null) {
      lastSwitchTime = performance.now();
      rafId = requestAnimationFrame(animationLoop);
    } else if (!shouldRun && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  App.loop = {
    sync: syncAnimationLoop
  };

  function bindEvents() {
    const { PRESETS } = App.CONFIG;
    const { state, dom, t, ui, webgl, imageLoader, exporter } = App;

    // 言語切替
    dom.langJaBtn.addEventListener('click', () => ui.applyLanguage('ja'));
    dom.langEnBtn.addEventListener('click', () => ui.applyLanguage('en'));

    // モーダル（このツールについて / ヘルプ：ネイティブ dialog）
    dom.aboutBtn.addEventListener('click', () => ui.openModal('about'));
    dom.helpBtn.addEventListener('click', () => ui.openModal('help'));
    dom.infoModalCloseIcon.addEventListener('click', ui.closeModal);
    dom.infoModalCloseBtn.addEventListener('click', ui.closeModal);
    dom.infoModalBackdrop.addEventListener('click', (e) => {
      if (e.target !== dom.infoModalBackdrop) return;
      const rect = dom.infoModalBackdrop.getBoundingClientRect();
      const clickedOutside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;
      if (clickedOutside) ui.closeModal();
    });
    dom.infoModalBackdrop.addEventListener('close', ui.handleModalClosed);

    // ファイル選択＆ドラッグ＆ドロップ
    dom.selectFileBtn.addEventListener('click', () => dom.fileInput.click());
    dom.dropZone.addEventListener('click', () => {
      if (!state.isExporting) dom.fileInput.click();
    });
    dom.fileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) imageLoader.loadImageFile(file);
      e.target.value = '';
    });

    // 画面外（赤枠外）へのファイルドロップによるページ離脱を防止
    window.addEventListener('dragover', (e) => {
      if (hasFilesInDragEvent(e)) {
        e.preventDefault();
      }
    });
    window.addEventListener('drop', (e) => {
      if (hasFilesInDragEvent(e)) {
        e.preventDefault();
      }
    });

    dom.dropZone.addEventListener('dragover', (e) => {
      if (!hasFilesInDragEvent(e)) return;
      e.preventDefault();
      if (state.isExporting) {
        e.dataTransfer.dropEffect = 'none';
        return;
      }
      e.dataTransfer.dropEffect = 'copy';
      dom.dropOverlay.classList.remove('hidden');
      dom.dropOverlay.classList.add('flex');
    });
    dom.dropZone.addEventListener('dragleave', (e) => {
      if (!dom.dropZone.contains(e.relatedTarget)) {
        dom.dropOverlay.classList.add('hidden');
        dom.dropOverlay.classList.remove('flex');
      }
    });
    dom.dropZone.addEventListener('drop', (e) => {
      if (!hasFilesInDragEvent(e)) return;
      e.preventDefault();
      dom.dropOverlay.classList.add('hidden');
      dom.dropOverlay.classList.remove('flex');
      if (state.isExporting) return;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) imageLoader.loadImageFile(file);
    });

    // 再生 / 一時停止 & パターン変更
    dom.togglePlayBtn.addEventListener('click', () => {
      state.isPlaying = !state.isPlaying;
      ui.syncValueDisplays();
      syncAnimationLoop();
    });
    document.addEventListener('visibilitychange', syncAnimationLoop);
    dom.reseedBtn.addEventListener('click', () => {
      ui.generateSeeds();
      webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
      ui.showToast(t('toastReseed'));
    });

    // プリセット3ボタン
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        const preset = PRESETS[key];
        if (!preset) return;
        state.strength = preset.strength;
        state.scale = preset.scale;
        dom.strengthRange.value = String(state.strength);
        dom.scaleRange.value = String(state.scale);
        ui.syncValueDisplays();
        webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
      });
    });

    // 詳細設定トグル
    dom.advancedToggleBtn.addEventListener('click', () => {
      ui.applyLimits(!state.advanced, true);
    });

    // 各スライダー
    dom.strengthRange.addEventListener('input', (e) => {
      state.strength = parseFloat(e.target.value);
      ui.syncValueDisplays();
      webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    });
    dom.scaleRange.addEventListener('input', (e) => {
      state.scale = parseFloat(e.target.value);
      ui.syncValueDisplays();
      webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    });
    dom.patternsRange.addEventListener('input', (e) => {
      state.patterns = parseInt(e.target.value, 10);
      state.currentPatternIndex = state.currentPatternIndex % state.patterns;
      ui.syncValueDisplays();
      webgl.renderWobbleFrame(state.currentPatternIndex, false);
    });
    dom.fpsRange.addEventListener('input', (e) => {
      state.fps = parseInt(e.target.value, 10);
      ui.syncValueDisplays();
    });
    dom.durationRange.addEventListener('input', (e) => {
      state.duration = parseInt(e.target.value, 10);
      ui.syncValueDisplays();
    });

    // 背景色・透過チェック
    dom.bgColorPicker.addEventListener('input', (e) => {
      state.bgColor = e.target.value;
      ui.syncValueDisplays();
      webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    });
    document.querySelectorAll('.bg-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bgColor = btn.dataset.bg;
        dom.bgColorPicker.value = state.bgColor;
        ui.syncValueDisplays();
        webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
      });
    });
    dom.gifTransparentCheck.addEventListener('change', (e) => {
      state.transparentExport = e.target.checked;
      ui.syncValueDisplays();
      webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);
    });

    // 書き出しボタン
    dom.exportMp4Btn.addEventListener('click', exporter.exportMP4);
    dom.exportWebmBtn.addEventListener('click', exporter.exportWebM);
    dom.exportGifBtn.addEventListener('click', exporter.exportGIF);
  }

  function initApp() {
    App.initDom();
    App.ui.generateSeeds();
    if (!App.webgl.init()) return;
    bindEvents();
    App.ui.applyLimits(false);
    App.ui.applyLanguage('ja');
    App.imageLoader.loadDefaultSampleImage();
    syncAnimationLoop();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(window.WobbleApp);
