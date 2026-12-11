// =========================================================================
// 定数・プリセット・状態管理・DOM参照
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  const PRESETS = {
    wiggly: { strength: 5.5, scale: 6 },
    standard: { strength: 1.5, scale: 18 },
    zappy: { strength: 3.5, scale: 40 }
  };

  const DEFAULT_ADVANCED = {
    patterns: 4,
    fps: 8,
    duration: 4
  };

  App.CONFIG = {
    VERSION: 'Ver.1.00',
    UPDATED_DATE_JA: '2026年12月11日',
    UPDATED_DATE_EN: 'December 11, 2026',

    MAX_DIMENSION: 1080,
    GIF_MAX_DIMENSION: 640,
    VIDEO_FPS: 30,
    MAX_PATTERNS: 8,

    PRESETS,
    DEFAULT_ADVANCED,
    LIMITS: {
      strength: { min: 0.5, normalMax: 6.0, advancedMax: 12.0 },
      scale: { min: 5, normalMax: 40, advancedMax: 100 }
    }
  };

  App.state = {
    lang: 'ja',
    hasCustomImage: false,
    isShowingPlaceholder: false,
    isPlaying: true,
    isExporting: false,
    advanced: false,
    activeModal: null,
    strength: PRESETS.standard.strength,
    scale: PRESETS.standard.scale,
    patterns: DEFAULT_ADVANCED.patterns,
    fps: DEFAULT_ADVANCED.fps,
    duration: DEFAULT_ADVANCED.duration,
    bgColor: '#ffffff',
    transparentExport: false,
    width: 400,
    height: 400,
    currentPatternIndex: 0,
    seeds: []
  };

  App.dom = {};

  App.initDom = function initDom() {
    Object.assign(App.dom, {
      appTitle: document.getElementById('appTitle'),
      appVersion: document.getElementById('appVersion'),
      headerDropHint: document.getElementById('headerDropHint'),
      aboutBtn: document.getElementById('aboutBtn'),
      helpBtn: document.getElementById('helpBtn'),
      langJaBtn: document.getElementById('langJaBtn'),
      langEnBtn: document.getElementById('langEnBtn'),
      dropZone: document.getElementById('dropZone'),
      canvas: document.getElementById('previewCanvas'),
      dropOverlay: document.getElementById('dropOverlay'),
      dropOverlayText: document.getElementById('dropOverlayText'),
      resolutionBadge: document.getElementById('resolutionBadge'),
      frameBadge: document.getElementById('frameBadge'),
      togglePlayBtn: document.getElementById('togglePlayBtn'),
      playIcon: document.getElementById('playIcon'),
      playLabel: document.getElementById('playLabel'),
      reseedBtn: document.getElementById('reseedBtn'),
      reseedLabel: document.getElementById('reseedLabel'),
      fileInput: document.getElementById('fileInput'),
      selectFileBtn: document.getElementById('selectFileBtn'),
      selectFileLabel: document.getElementById('selectFileLabel'),
      settingsHeading: document.getElementById('settingsHeading'),
      presetWigglyBtn: document.getElementById('presetWigglyBtn'),
      presetStandardBtn: document.getElementById('presetStandardBtn'),
      presetZappyBtn: document.getElementById('presetZappyBtn'),
      advancedToggleBtn: document.getElementById('advancedToggleBtn'),
      strengthLabel: document.getElementById('strengthLabel'),
      strengthVal: document.getElementById('strengthVal'),
      strengthRange: document.getElementById('strengthRange'),
      scaleLabel: document.getElementById('scaleLabel'),
      scaleVal: document.getElementById('scaleVal'),
      scaleRange: document.getElementById('scaleRange'),
      advancedLockedSection: document.getElementById('advancedLockedSection'),
      patternsLabel: document.getElementById('patternsLabel'),
      patternsVal: document.getElementById('patternsVal'),
      patternsRange: document.getElementById('patternsRange'),
      fpsLabel: document.getElementById('fpsLabel'),
      fpsVal: document.getElementById('fpsVal'),
      fpsRange: document.getElementById('fpsRange'),
      durationLabel: document.getElementById('durationLabel'),
      durationVal: document.getElementById('durationVal'),
      durationRange: document.getElementById('durationRange'),
      bgColorLabel: document.getElementById('bgColorLabel'),
      bgColorPicker: document.getElementById('bgColorPicker'),
      bgTransparentHint: document.getElementById('bgTransparentHint'),
      gifTransparentCheck: document.getElementById('gifTransparentCheck'),
      gifTransparentLabel: document.getElementById('gifTransparentLabel'),
      exportMp4Btn: document.getElementById('exportMp4Btn'),
      exportMp4Label: document.getElementById('exportMp4Label'),
      exportWebmBtn: document.getElementById('exportWebmBtn'),
      exportWebmLabel: document.getElementById('exportWebmLabel'),
      exportGifBtn: document.getElementById('exportGifBtn'),
      exportGifLabel: document.getElementById('exportGifLabel'),
      statusBox: document.getElementById('statusBox'),
      statusText: document.getElementById('statusText'),
      statusPercent: document.getElementById('statusPercent'),
      progressBar: document.getElementById('progressBar'),
      footerNoticeList: document.getElementById('footerNoticeList'),
      infoModalBackdrop: document.getElementById('infoModalBackdrop'),
      infoModalTitle: document.getElementById('infoModalTitle'),
      infoModalBody: document.getElementById('infoModalBody'),
      infoModalCloseIcon: document.getElementById('infoModalCloseIcon'),
      infoModalCloseBtn: document.getElementById('infoModalCloseBtn'),
      toast: document.getElementById('toast')
    });
  };
})(window.WobbleApp);
