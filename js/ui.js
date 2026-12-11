// =========================================================================
// シード生成・UIヘルパー・モーダル・多言語反映
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  let toastTimer = null;
  let lastModalTrigger = null;

  function generateSeeds() {
    const { MAX_PATTERNS } = App.CONFIG;
    App.state.seeds = Array.from({ length: MAX_PATTERNS }, () => Math.random() * 100);
  }

  function showToast(message, isError = false) {
    const { dom } = App;
    if (toastTimer) clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.remove(
      'bg-[#2b414d]',
      'border-[#9caeb7]',
      'bg-[#c93c3c]',
      'border-[#f3b4b4]',
      'opacity-0',
      'translate-y-3'
    );
    if (isError) {
      dom.toast.classList.add('bg-[#c93c3c]', 'border-[#f3b4b4]', 'opacity-100', 'translate-y-0');
    } else {
      dom.toast.classList.add('bg-[#2b414d]', 'border-[#9caeb7]', 'opacity-100', 'translate-y-0');
    }
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove('opacity-100', 'translate-y-0');
      dom.toast.classList.add('opacity-0', 'translate-y-3');
    }, isError ? 4500 : 3200);
  }

  function setExportProgress(visible, text = '', ratio = 0) {
    const { dom } = App;
    if (visible) {
      const pct = Math.min(100, Math.max(0, Math.round(ratio * 100)));
      dom.statusBox.classList.remove('hidden');
      dom.statusBox.classList.add('flex');
      dom.statusText.textContent = text;
      dom.statusPercent.textContent = `${pct}%`;
      dom.progressBar.style.width = `${pct}%`;
    } else {
      dom.statusBox.classList.add('hidden');
      dom.statusBox.classList.remove('flex');
      dom.progressBar.style.width = '0%';
    }
  }

  function setExportLock(locked) {
    const { state, dom } = App;
    state.isExporting = locked;

    const lockTargets = [
      dom.exportMp4Btn,
      dom.exportWebmBtn,
      dom.exportGifBtn,
      dom.selectFileBtn,
      dom.fileInput,
      dom.togglePlayBtn,
      dom.reseedBtn,
      dom.advancedToggleBtn,
      dom.strengthRange,
      dom.scaleRange,
      dom.patternsRange,
      dom.fpsRange,
      dom.durationRange,
      dom.bgColorPicker,
      dom.gifTransparentCheck
    ];
    lockTargets.forEach((el) => {
      if (el) el.disabled = locked;
    });

    document.querySelectorAll('.preset-btn, .bg-preset').forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('opacity-50', locked);
      btn.classList.toggle('pointer-events-none', locked);
    });

    if (dom.dropZone) {
      dom.dropZone.setAttribute('aria-disabled', String(locked));
      dom.dropZone.classList.toggle('cursor-pointer', !locked);
      dom.dropZone.classList.toggle('cursor-not-allowed', locked);
    }
    if (locked && dom.dropOverlay) {
      dom.dropOverlay.classList.add('hidden');
      dom.dropOverlay.classList.remove('flex');
    }
    if (App.loop && typeof App.loop.sync === 'function') {
      App.loop.sync();
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function updatePresetHighlight() {
    const { PRESETS } = App.CONFIG;
    const { state } = App;
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      const p = PRESETS[btn.dataset.preset];
      const isMatch = Boolean(p && Math.abs(state.strength - p.strength) < 0.05 && Math.abs(state.scale - p.scale) < 0.5);
      btn.setAttribute('aria-pressed', String(isMatch));
      if (isMatch) {
        btn.classList.remove('bg-white', 'border-[#9caeb7]', 'text-[#2b414d]', 'hover:bg-[#eef3f6]');
        btn.classList.add('bg-[#2b414d]', 'border-[#1e2c33]', 'text-white', 'shadow-sm');
      } else {
        btn.classList.remove('bg-[#2b414d]', 'border-[#1e2c33]', 'text-white', 'shadow-sm');
        btn.classList.add('bg-white', 'border-[#9caeb7]', 'text-[#2b414d]', 'hover:bg-[#eef3f6]');
      }
    });
  }

  function updateBgPresetHighlight() {
    const current = String(App.state.bgColor || '').toLowerCase();
    document.querySelectorAll('.bg-preset').forEach((btn) => {
      const isMatch = String(btn.dataset.bg || '').toLowerCase() === current;
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.classList.toggle('ring-2', isMatch);
      btn.classList.toggle('ring-[#2b414d]', isMatch);
      btn.classList.toggle('ring-offset-1', isMatch);
    });
  }

  function syncFormInputsFromState() {
    const { state, dom } = App;
    dom.strengthRange.value = String(state.strength);
    dom.scaleRange.value = String(state.scale);
    dom.patternsRange.value = String(state.patterns);
    dom.fpsRange.value = String(state.fps);
    dom.durationRange.value = String(state.duration);
    dom.bgColorPicker.value = state.bgColor;
    dom.gifTransparentCheck.checked = Boolean(state.transparentExport);
  }

  function syncValueDisplays() {
    const { state, dom, t } = App;
    dom.strengthVal.textContent = `${state.strength.toFixed(1)} px`;
    dom.scaleVal.textContent = String(Math.round(state.scale));
    dom.patternsVal.textContent = t('patternsUnit', state.patterns);
    dom.fpsVal.textContent = t('fpsUnit', state.fps);
    dom.durationVal.textContent = t('durationUnit', state.duration);
    dom.playIcon.textContent = state.isPlaying ? '⏸' : '▶';
    dom.playLabel.textContent = state.isPlaying ? t('pauseLabel') : t('playLabel');
    dom.frameBadge.textContent = t('frameBadge', (state.currentPatternIndex % state.patterns) + 1, state.patterns);
    dom.resolutionBadge.textContent = `${state.width} × ${state.height} px`;
    if (dom.bgTransparentHint) {
      dom.bgTransparentHint.classList.toggle('hidden', !state.transparentExport);
    }
    updatePresetHighlight();
    updateBgPresetHighlight();
  }

  function applyLimits(enabled, notifyOnReset = false) {
    const { LIMITS, DEFAULT_ADVANCED } = App.CONFIG;
    const { state, dom } = App;
    state.advanced = Boolean(enabled);
    dom.advancedToggleBtn.setAttribute('aria-pressed', String(state.advanced));

    if (state.advanced) {
      dom.advancedToggleBtn.classList.remove('bg-[#eef3f6]', 'border-[#9caeb7]', 'text-[#2b414d]', 'hover:bg-[#e1eaef]');
      dom.advancedToggleBtn.classList.add('bg-[#d99b26]', 'border-[#7c540b]', 'text-white', 'shadow-sm', 'hover:bg-[#c58a1c]');
      dom.advancedLockedSection.classList.remove('hidden');
      dom.advancedLockedSection.classList.add('flex');
    } else {
      dom.advancedToggleBtn.classList.remove('bg-[#d99b26]', 'border-[#7c540b]', 'text-white', 'shadow-sm', 'hover:bg-[#c58a1c]');
      dom.advancedToggleBtn.classList.add('bg-[#eef3f6]', 'border-[#9caeb7]', 'text-[#2b414d]', 'hover:bg-[#e1eaef]');
      dom.advancedLockedSection.classList.add('hidden');
      dom.advancedLockedSection.classList.remove('flex');
    }

    const maxStrength = state.advanced ? LIMITS.strength.advancedMax : LIMITS.strength.normalMax;
    const maxScale = state.advanced ? LIMITS.scale.advancedMax : LIMITS.scale.normalMax;
    let adjusted = false;

    dom.strengthRange.min = String(LIMITS.strength.min);
    dom.strengthRange.max = String(maxStrength);
    if (state.strength > maxStrength) {
      state.strength = maxStrength;
      adjusted = true;
    }

    dom.scaleRange.min = String(LIMITS.scale.min);
    dom.scaleRange.max = String(maxScale);
    if (state.scale > maxScale) {
      state.scale = maxScale;
      adjusted = true;
    }

    // 詳細設定 OFF（通常モード復帰）時は隠し項目も既定値へ一貫して戻す
    if (!state.advanced) {
      if (state.patterns !== DEFAULT_ADVANCED.patterns) {
        state.patterns = DEFAULT_ADVANCED.patterns;
        adjusted = true;
      }
      if (state.fps !== DEFAULT_ADVANCED.fps) {
        state.fps = DEFAULT_ADVANCED.fps;
        adjusted = true;
      }
      if (state.duration !== DEFAULT_ADVANCED.duration) {
        state.duration = DEFAULT_ADVANCED.duration;
        adjusted = true;
      }
      state.currentPatternIndex = state.currentPatternIndex % state.patterns;
    }

    syncFormInputsFromState();
    syncValueDisplays();
    App.webgl.renderWobbleFrame(state.currentPatternIndex % state.patterns, false);

    if (notifyOnReset && !state.advanced && adjusted) {
      showToast(App.t('toastAdvancedReset'));
    }
  }

  function renderFooterNotice() {
    const dict = App.I18N[App.state.lang] || App.I18N.ja;
    App.dom.footerNoticeList.innerHTML = `
      <p><span class="font-bold text-[#2b414d]">${dict.privacyLocalTitle}</span>${dict.privacyLocalBody}</p>
      <p><span class="font-bold text-[#2b414d]">${dict.noticeRightsTitle}</span>${dict.noticeRightsBody}</p>
      <p><span class="font-bold text-[#2b414d]">${dict.noticeDisclaimerTitle}</span>${dict.noticeDisclaimerBody}</p>
    `;
  }

  function renderModalContent() {
    const { state, dom } = App;
    if (!state.activeModal) return;
    const dict = App.I18N[state.lang] || App.I18N.ja;
    dom.infoModalCloseBtn.textContent = dict.closeBtn;

    if (state.activeModal === 'about') {
      const m = dict.aboutMeta;
      dom.infoModalTitle.textContent = dict.aboutTitle;
      dom.infoModalBody.innerHTML = `
        <div class="flex flex-col gap-4">
          <div class="rounded-xl border-2 border-[#9caeb7] bg-[#eef3f6]/70 divide-y divide-[#d7e1e6] text-xs sm:text-sm">
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span class="text-[#485c67]">${m.nameLabel}</span>
              <span class="font-bold text-[#1e2c33] text-right">${m.nameValue}</span>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span class="text-[#485c67]">${m.versionLabel}</span>
              <span class="font-mono font-bold text-[#2b414d]">${m.versionValue}</span>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span class="text-[#485c67]">${m.updatedLabel}</span>
              <span class="font-medium text-[#233038]">${m.updatedValue}</span>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span class="text-[#485c67]">${m.copyrightLabel}</span>
              <span class="font-medium text-[#233038]">${m.copyrightValue}</span>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span class="text-[#485c67]">${m.licenseLabel}</span>
              <span class="font-bold text-[#2b5b4e]">${m.licenseValue}</span>
            </div>
          </div>

          <div class="rounded-xl border-2 border-[#d7e1e6] bg-white p-3.5 flex flex-col gap-2">
            <h4 class="text-xs sm:text-sm font-bold text-[#1e2c33]">${dict.privacyHeading}</h4>
            <p class="text-xs sm:text-sm text-[#374954]">
              <span class="font-bold text-[#1e2c33]">${dict.privacyLocalTitle}</span>${dict.privacyLocalBody}
            </p>
            <p class="text-xs sm:text-sm text-[#374954]">
              <span class="font-bold text-[#1e2c33]">${dict.privacyTempTitle}</span>${dict.privacyTempBody}
            </p>
          </div>

          <div class="rounded-xl border-2 border-[#d7e1e6] bg-white p-3.5 flex flex-col gap-2">
            <h4 class="text-xs sm:text-sm font-bold text-[#1e2c33]">${dict.noticeHeading}</h4>
            <p class="text-xs sm:text-sm text-[#374954]">
              <span class="font-bold text-[#1e2c33]">${dict.noticeRightsTitle}</span>${dict.noticeRightsBody}
            </p>
            <p class="text-xs sm:text-sm text-[#374954]">
              <span class="font-bold text-[#1e2c33]">${dict.noticeDisclaimerTitle}</span>${dict.noticeDisclaimerBody}
            </p>
          </div>

          <div class="flex flex-col gap-1 text-xs sm:text-sm text-[#374954]">
            <p>${dict.aiNote}</p>
            <p>${dict.characterNote}</p>
          </div>
        </div>
      `;
    } else if (state.activeModal === 'help') {
      dom.infoModalTitle.textContent = dict.helpTitle;
      const usageHtml = dict.helpUsageItems.map((item) => `<li>${item}</li>`).join('');
      const formatHtml = dict.helpFormats
        .map(
          (f) => `
            <div class="py-3 first:pt-1 last:pb-0 flex flex-col gap-1.5">
              <div class="text-sm font-bold text-[#1e2c33]">${f.name}</div>
              <div class="grid grid-cols-[auto_1fr] items-baseline gap-x-2.5 gap-y-1.5 text-xs sm:text-sm leading-relaxed">
                <span class="px-2 py-0.5 rounded-md bg-[#e6f2ee] text-[#225849] border border-[#b4d6cb] font-bold text-[11px] text-center whitespace-nowrap">${dict.helpMeritLabel}</span>
                <span class="text-[#374954]">${f.merit}</span>
                <span class="px-2 py-0.5 rounded-md bg-[#fdecec] text-[#a93232] border border-[#f0c0c0] font-bold text-[11px] text-center whitespace-nowrap">${dict.helpDemeritLabel}</span>
                <span class="text-[#374954]">${f.demerit}</span>
              </div>
            </div>
          `
        )
        .join('');

      dom.infoModalBody.innerHTML = `
        <div class="flex flex-col gap-5 text-xs sm:text-sm text-[#374954] leading-relaxed">
          <p class="text-[#233038]">
            ${dict.helpOverview}
          </p>

          <div class="border-t-2 border-[#d7e1e6] pt-4 flex flex-col gap-2">
            <h4 class="text-xs sm:text-sm font-bold text-[#1e2c33]">${dict.helpUsageHeading}</h4>
            <ul class="list-disc pl-5 space-y-1.5">
              ${usageHtml}
            </ul>
          </div>

          <div class="border-t-2 border-[#d7e1e6] pt-4 flex flex-col gap-1">
            <h4 class="text-xs sm:text-sm font-bold text-[#1e2c33] mb-1">${dict.helpFormatHeading}</h4>
            <div class="divide-y divide-[#e3ebef]">${formatHtml}</div>
          </div>

          <div class="border-t-2 border-[#d7e1e6] pt-4 flex flex-col gap-1.5 text-xs text-[#485c67]">
            <h4 class="text-xs sm:text-sm font-bold text-[#1e2c33]">${dict.privacyHeading}</h4>
            <p>
              <span class="font-bold text-[#2b414d]">${dict.privacyLocalTitle}</span>${dict.privacyLocalBody}
            </p>
            <p>
              <span class="font-bold text-[#2b414d]">${dict.privacyTempTitle}</span>${dict.privacyTempBody}
            </p>
          </div>
        </div>
      `;
    }
  }

  function openModal(type) {
    const { dom } = App;
    lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    App.state.activeModal = type;
    renderModalContent();

    if (typeof dom.infoModalBackdrop.showModal === 'function') {
      if (!dom.infoModalBackdrop.open) {
        dom.infoModalBackdrop.showModal();
      }
    } else {
      dom.infoModalBackdrop.setAttribute('open', '');
    }

    // dialog がレイアウト確定した後にスクロール位置を先頭へ戻す
    dom.infoModalBody.scrollTop = 0;
    requestAnimationFrame(() => {
      dom.infoModalBody.scrollTop = 0;
    });
  }

  function handleModalClosed() {
    App.state.activeModal = null;
    if (lastModalTrigger && document.contains(lastModalTrigger)) {
      lastModalTrigger.focus();
    }
    lastModalTrigger = null;
  }

  function closeModal() {
    const { dom } = App;
    if (typeof dom.infoModalBackdrop.close === 'function') {
      if (dom.infoModalBackdrop.open) {
        dom.infoModalBackdrop.close();
      } else {
        handleModalClosed();
      }
    } else {
      dom.infoModalBackdrop.removeAttribute('open');
      handleModalClosed();
    }
  }

  function applyLanguage(lang) {
    const { state, dom, t } = App;
    state.lang = lang === 'en' ? 'en' : 'ja';
    document.documentElement.lang = state.lang;
    document.title = t('pageTitle');

    const activeLangCls = ['bg-[#f9fafb]', 'text-[#2b414d]', 'font-bold', 'shadow-sm'];
    const inactiveLangCls = ['text-[#cbd9e0]', 'hover:text-white', 'font-semibold'];

    if (state.lang === 'ja') {
      dom.langJaBtn.classList.add(...activeLangCls);
      dom.langJaBtn.classList.remove(...inactiveLangCls);
      dom.langEnBtn.classList.remove(...activeLangCls);
      dom.langEnBtn.classList.add(...inactiveLangCls);
      dom.langJaBtn.setAttribute('aria-pressed', 'true');
      dom.langEnBtn.setAttribute('aria-pressed', 'false');
    } else {
      dom.langEnBtn.classList.add(...activeLangCls);
      dom.langEnBtn.classList.remove(...inactiveLangCls);
      dom.langJaBtn.classList.remove(...activeLangCls);
      dom.langJaBtn.classList.add(...inactiveLangCls);
      dom.langEnBtn.setAttribute('aria-pressed', 'true');
      dom.langJaBtn.setAttribute('aria-pressed', 'false');
    }

    dom.appTitle.textContent = t('appTitle');
    dom.appVersion.textContent = App.CONFIG.VERSION;
    dom.headerDropHint.textContent = t('headerDropHint');
    dom.aboutBtn.textContent = t('aboutBtn');
    dom.helpBtn.textContent = t('helpBtn');
    dom.infoModalCloseIcon.setAttribute('aria-label', t('closeBtn'));
    dom.dropOverlayText.textContent = t('dropOverlayText');
    dom.reseedLabel.textContent = t('reseedLabel');
    dom.selectFileLabel.textContent = t('selectFileLabel');
    dom.settingsHeading.textContent = t('settingsHeading');
    dom.presetWigglyBtn.textContent = t('presetWiggly');
    dom.presetStandardBtn.textContent = t('presetStandard');
    dom.presetZappyBtn.textContent = t('presetZappy');
    dom.advancedToggleBtn.textContent = t('advancedToggle');
    dom.strengthLabel.textContent = t('strengthLabel');
    dom.scaleLabel.textContent = t('scaleLabel');
    dom.patternsLabel.textContent = t('patternsLabel');
    dom.fpsLabel.textContent = t('fpsLabel');
    dom.durationLabel.textContent = t('durationLabel');
    dom.bgColorLabel.textContent = t('bgColorLabel');
    if (dom.bgTransparentHint) {
      dom.bgTransparentHint.textContent = t('bgTransparentHint');
    }
    dom.gifTransparentLabel.textContent = t('gifTransparentLabel');
    dom.exportMp4Label.textContent = t('exportMp4Label');
    dom.exportWebmLabel.textContent = t('exportWebmLabel');
    dom.exportGifLabel.textContent = t('exportGifLabel');

    syncValueDisplays();
    renderFooterNotice();
    if (state.activeModal) renderModalContent();

    if (!state.hasCustomImage && state.isShowingPlaceholder) {
      App.imageLoader.renderPlaceholder();
    }
  }

  App.ui = {
    generateSeeds,
    showToast,
    setExportProgress,
    setExportLock,
    downloadBlob,
    updatePresetHighlight,
    updateBgPresetHighlight,
    syncFormInputsFromState,
    syncValueDisplays,
    applyLimits,
    renderFooterNotice,
    renderModalContent,
    openModal,
    closeModal,
    handleModalClosed,
    applyLanguage
  };
})(window.WobbleApp);
