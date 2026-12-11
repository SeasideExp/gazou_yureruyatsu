// =========================================================================
// 初期サンプル・ユーザー画像の読み込み
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  const SUPPORTED_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif'
  ]);
  const SUPPORTED_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;
  let loadToken = 0;

  function isSupportedImageFile(file) {
    if (!file) return false;
    if (file.type) {
      return SUPPORTED_MIME_TYPES.has(file.type.toLowerCase());
    }
    return SUPPORTED_EXT_RE.test(file.name || '');
  }

  function createEmptyPlaceholderCanvas() {
    const size = 640;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(48, 48, size - 96, size - 96, 32);
    } else {
      ctx.rect(48, 48, size - 96, size - 96);
    }
    ctx.fill();
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 24px "Noto Sans JP", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(App.t('sampleCaption'), size / 2, size / 2);

    return canvas;
  }

  function renderPlaceholder() {
    App.state.isShowingPlaceholder = true;
    const placeholder = createEmptyPlaceholderCanvas();
    App.webgl.uploadImageSource(placeholder, placeholder.width, placeholder.height);
  }

  function loadDefaultSampleImage() {
    if (App.state.hasCustomImage) return;
    const dataUrl = App.EMBEDDED_SAMPLE_IMAGE_DATA_URL;
    if (dataUrl) {
      const token = ++loadToken;
      const img = new Image();
      img.onload = () => {
        if (token !== loadToken || App.state.hasCustomImage) return;
        if (!img.naturalWidth || !img.naturalHeight) {
          renderPlaceholder();
          return;
        }
        App.state.isShowingPlaceholder = false;
        App.webgl.uploadImageSource(img, img.naturalWidth, img.naturalHeight);
      };
      img.onerror = () => {
        if (token !== loadToken || App.state.hasCustomImage) return;
        renderPlaceholder();
      };
      img.src = dataUrl;
      return;
    }

    renderPlaceholder();
  }

  function loadImageFile(file) {
    if (App.state.isExporting) return;
    if (!isSupportedImageFile(file)) {
      App.ui.showToast(App.t('toastInvalidFile'), true);
      return;
    }

    const token = ++loadToken;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (token !== loadToken) return;
      if (!img.naturalWidth || !img.naturalHeight) {
        App.ui.showToast(App.t('toastLoadError'), true);
        return;
      }
      App.state.hasCustomImage = true;
      App.state.isShowingPlaceholder = false;
      App.webgl.uploadImageSource(img, img.naturalWidth, img.naturalHeight);
      App.ui.showToast(App.t('toastLoaded', file.name));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (token !== loadToken) return;
      App.ui.showToast(App.t('toastLoadError'), true);
    };
    img.src = url;
  }

  App.imageLoader = {
    createEmptyPlaceholderCanvas,
    renderPlaceholder,
    loadDefaultSampleImage,
    loadImageFile
  };
})(window.WobbleApp);
