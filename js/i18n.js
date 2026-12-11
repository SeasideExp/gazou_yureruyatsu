// =========================================================================
// 多言語辞書（日本語 / English）
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  const { VERSION, UPDATED_DATE_JA, UPDATED_DATE_EN } = App.CONFIG;

  App.I18N = {
    ja: {
      pageTitle: '何か画像が揺れるやつ加工機',
      appTitle: '何か画像が揺れるやつ加工機',
      headerDropHint: '画像を赤枠内にドロップして使ってね！',
      aboutBtn: 'このツールについて',
      helpBtn: 'ヘルプ',
      closeBtn: '閉じる',
      dropOverlayText: 'ここに画像をドロップして読み込み',
      playLabel: '再生',
      pauseLabel: '一時停止',
      reseedLabel: '揺れパターンを変更',
      selectFileLabel: '画像を読み込む',
      settingsHeading: '設定',
      presetWiggly: 'ぐにゃぐにゃ',
      presetStandard: '標準',
      presetZappy: 'びりびり',
      advancedToggle: '詳細設定',
      strengthLabel: '揺れの強さ',
      scaleLabel: '揺れの細かさ',
      patternsLabel: 'パターン数（ループ枚数）',
      fpsLabel: '更新レート（FPS）',
      durationLabel: '動画出力尺',
      bgColorLabel: '背景色',
      bgTransparentHint: '透過プレビュー中です。背景色は MP4 出力時のみ適用されます。',
      gifTransparentLabel: 'GIF / WebM出力時に背景を透過する（透過PNG向け）',
      exportMp4Label: 'MP4で出力',
      exportWebmLabel: 'WebMで出力',
      exportGifLabel: 'GIFで出力',
      sampleCaption: '画像をドロップまたは選択して読み込み',
      frameBadge: (cur, total) => `パターン ${cur} / ${total}`,
      patternsUnit: (n) => `${n} 枚`,
      fpsUnit: (n) => `${n} fps`,
      durationUnit: (n) => `${n} 秒`,
      statusPreparing: '準備中...',
      statusEncodingMp4: 'MP4をエンコード中...',
      statusRecordingMp4: 'MP4を録画中...',
      statusEncodingWebm: 'WebMをエンコード中...',
      statusRecordingWebm: 'WebMを録画中...',
      statusEncodingGif: 'GIFを生成中...',
      statusFinalizing: 'ファイルを仕上げ中...',
      toastLoaded: (name) => `画像を読み込みました: ${name}`,
      toastInvalidFile: '画像ファイル（PNG / JPEG / WebP / GIF）を選択してください。',
      toastLoadError: '画像の読み込みに失敗しました。',
      toastReseed: '揺れパターンを変更しました。',
      toastAdvancedReset: '詳細設定をOFFにしたため、上限超過および詳細項目を標準値へ戻しました。',
      toastMp4Done: 'MP4動画を書き出しました。',
      toastWebmDone: 'WebM動画を書き出しました。',
      toastGifDone: (w, h) => `GIF画像を書き出しました（${w} × ${h} px）。`,
      toastExportError: (fmt) => `${fmt} の書き出しに失敗しました。`,
      toastMp4Unsupported: 'お使いのブラウザでは MP4 書き出しに非対応です。WebM または GIF をお試しください。',
      toastWebglError: 'WebGLの初期化に失敗しました。対応ブラウザでお試しください。',
      aboutTitle: 'このツールについて',
      helpTitle: 'ヘルプ',
      aboutMeta: {
        nameLabel: 'ツール名',
        nameValue: '何か画像が揺れるやつ加工機',
        versionLabel: 'バージョン',
        versionValue: VERSION,
        updatedLabel: '最終更新日',
        updatedValue: UPDATED_DATE_JA,
        copyrightLabel: '権利表記',
        copyrightValue: 'Copyright (c) 2026 しーさいど',
        licenseLabel: 'ライセンス',
        licenseValue: 'MIT License'
      },
      privacyHeading: 'プライバシーとデータの扱い',
      privacyLocalTitle: 'ブラウザ内での完結処理：',
      privacyLocalBody: '画像や録画データはすべてお使いのブラウザ内のみで処理されます。外部サーバーへの送信・保存や、AIの学習データとしての利用は一切行いません。',
      privacyTempTitle: 'データの一時保持と消去：',
      privacyTempBody: '本ツールはブラウザの一時メモリ上で動作しており、読み込んだ画像や設定はブラウザや端末に保存されません。ページの再読み込みやタブを閉じると、データは自動的に消去されます。',
      noticeHeading: 'ご利用上の注意・免責事項',
      noticeRightsTitle: '権利の遵守：',
      noticeRightsBody: '第三者の著作権や肖像権などの権利を侵害する素材はご利用いただけません。使用する素材の権利関係や、関連サービスの利用規約はご自身の責任においてご確認ください。',
      noticeDisclaimerTitle: '免責事項：',
      noticeDisclaimerBody: '本ツールの利用により生じた損害について、開発者は法令で認められる範囲において責任を負いかねます。大切なデータはあらかじめバックアップをお取りください。',
      aiNote: '※ 本ツールのコーディングには AI（Gemini）を使用しています。',
      characterNote: '※ 初期表示されているイラストの「架線柱ちゃん」はしーさいどによる鉄道系擬人化創作のキャラクターです。',
      helpOverview: '一般に「ラインボイル」（同トレス）と呼ばれる、手描きアニメ特有の線の震えを任意の画像から擬似的に再現するツールです。',
      helpUsageHeading: '基本操作・各機能',
      helpUsageItems: [
        'プレビュー枠へのドラッグ＆ドロップ、または「画像を読み込む」ボタンから PNG / JPEG / WebP / GIF の画像を読み込めます（GIF は静止画として読み込みます）。',
        '「揺れパターンを変更」ボタンを押すと、現在の「揺れの強さ」「揺れの細かさ」を保ったまま、歪む位置や形をランダムに引き直します。',
        '「詳細設定」をONにすると、揺れの強さ・細かさの上限が解放され、パターン数・更新レート・動画出力尺も調整できるようになります（OFF に戻すと通常範囲・標準値へ戻ります）。'
      ],
      helpFormatHeading: '出力ファイル形式のメリット・デメリット',
      helpMeritLabel: 'メリット',
      helpDemeritLabel: 'デメリット',
      helpFormats: [
        {
          name: 'MP4',
          merit: 'SNSや動画編集ソフトで最も広く使え、画質と容量のバランスに優れます。',
          demerit: '背景透過に非対応のため、透過PNGでも指定した背景色で塗り潰されます。'
        },
        {
          name: 'WebM',
          merit: '軽量かつ背景透過に対応しており、配信画面や動画合成の素材に便利です。',
          demerit: '一部のスマートフォンや古い編集ソフトでは再生・読み込みできない場合があります。'
        },
        {
          name: 'GIF',
          merit: 'ループ再生と透過に対応し、チャットやWeb上で手軽に貼って再生できます。',
          demerit: '最大256色の減色や長辺640px縮小がかかるため、写真や高解像度には不向きです。'
        }
      ]
    },
    en: {
      pageTitle: 'Something Wobbly Image Maker',
      appTitle: 'Something Wobbly Image Maker',
      headerDropHint: 'Drop an image inside the red frame to use!',
      aboutBtn: 'About',
      helpBtn: 'Help',
      closeBtn: 'Close',
      dropOverlayText: 'Drop an image here to load',
      playLabel: 'Play',
      pauseLabel: 'Pause',
      reseedLabel: 'Shuffle Pattern',
      selectFileLabel: 'Load Image',
      settingsHeading: 'Settings',
      presetWiggly: 'Wiggly',
      presetStandard: 'Standard',
      presetZappy: 'Zappy',
      advancedToggle: 'Advanced',
      strengthLabel: 'Wobble Strength',
      scaleLabel: 'Wobble Detail',
      patternsLabel: 'Patterns (Loop Frames)',
      fpsLabel: 'Update Rate (FPS)',
      durationLabel: 'Video Duration',
      bgColorLabel: 'Background Color',
      bgTransparentHint: 'Transparent preview is active. Background color is only applied when exporting MP4.',
      gifTransparentLabel: 'Transparent background for GIF / WebM (for transparent PNG)',
      exportMp4Label: 'Export MP4',
      exportWebmLabel: 'Export WebM',
      exportGifLabel: 'Export GIF',
      sampleCaption: 'Drop or select an image to start',
      frameBadge: (cur, total) => `Pattern ${cur} / ${total}`,
      patternsUnit: (n) => `${n} frames`,
      fpsUnit: (n) => `${n} fps`,
      durationUnit: (n) => `${n} s`,
      statusPreparing: 'Preparing...',
      statusEncodingMp4: 'Encoding MP4...',
      statusRecordingMp4: 'Recording MP4...',
      statusEncodingWebm: 'Encoding WebM...',
      statusRecordingWebm: 'Recording WebM...',
      statusEncodingGif: 'Generating GIF...',
      statusFinalizing: 'Finalizing file...',
      toastLoaded: (name) => `Loaded image: ${name}`,
      toastInvalidFile: 'Please select an image file (PNG / JPEG / WebP / GIF).',
      toastLoadError: 'Failed to load image.',
      toastReseed: 'Shuffled wobble patterns.',
      toastAdvancedReset: 'Advanced mode turned off; values were reset to standard defaults.',
      toastMp4Done: 'Exported MP4 video.',
      toastWebmDone: 'Exported WebM video.',
      toastGifDone: (w, h) => `Exported GIF (${w} × ${h} px).`,
      toastExportError: (fmt) => `Failed to export ${fmt}.`,
      toastMp4Unsupported: 'MP4 export is not supported in this browser. Please try WebM or GIF.',
      toastWebglError: 'Failed to initialize WebGL. Please use a supported browser.',
      aboutTitle: 'About This Tool',
      helpTitle: 'Help',
      aboutMeta: {
        nameLabel: 'Tool Name',
        nameValue: 'Something Wobbly Image Maker',
        versionLabel: 'Version',
        versionValue: VERSION,
        updatedLabel: 'Last Updated',
        updatedValue: UPDATED_DATE_EN,
        copyrightLabel: 'Copyright',
        copyrightValue: 'Copyright (c) 2026 Seaside',
        licenseLabel: 'License',
        licenseValue: 'MIT License'
      },
      privacyHeading: 'Privacy & Data Handling',
      privacyLocalTitle: '100% Browser-Side Processing: ',
      privacyLocalBody: 'All images and exported videos are processed solely inside your browser. Nothing is uploaded, stored on external servers, or used for AI training.',
      privacyTempTitle: 'Temporary Memory & Clearing: ',
      privacyTempBody: 'This tool runs in temporary browser memory and does not save your images or settings to your browser or device. All data is automatically cleared when you reload or close the tab.',
      noticeHeading: 'Terms of Use & Disclaimer',
      noticeRightsTitle: 'Respect Rights: ',
      noticeRightsBody: 'Do not use materials that infringe third-party copyrights, portrait rights, or other rights. You are responsible for verifying rights and service terms.',
      noticeDisclaimerTitle: 'Disclaimer: ',
      noticeDisclaimerBody: 'To the extent permitted by law, the developer assumes no liability for any damages arising from use of this tool. Please back up important data beforehand.',
      aiNote: '* AI (Gemini) was used in coding this tool.',
      characterNote: '* The default sample illustration "Kasenchu-chan" is an original railway anthropomorphism character created by Seaside.',
      helpOverview: 'A tool that simulates the hand-drawn animation effect commonly known as "line boil" on any image.',
      helpUsageHeading: 'Basic Usage & Features',
      helpUsageItems: [
        'Drag & drop an image onto the preview area or click "Load Image" to import PNG, JPEG, WebP, or GIF files (GIFs are loaded as a still frame).',
        'Clicking "Shuffle Pattern" randomizes the distortion positions and shapes while keeping your current Strength and Detail values.',
        'Enabling "Advanced" unlocks higher Strength/Detail ranges and reveals Pattern count, FPS, and Video Duration controls (turning it off resets them to standard defaults).'
      ],
      helpFormatHeading: 'Export Formats: Pros & Cons',
      helpMeritLabel: 'Pros',
      helpDemeritLabel: 'Cons',
      helpFormats: [
        {
          name: 'MP4',
          merit: 'Widely supported across social media and video editors with great quality-to-size balance.',
          demerit: 'Does not support transparency; transparent areas are filled with the selected background color.'
        },
        {
          name: 'WebM',
          merit: 'Lightweight and supports transparent backgrounds, ideal for overlays and compositing.',
          demerit: 'Some mobile devices and older video editors may not play or import WebM files.'
        },
        {
          name: 'GIF',
          merit: 'Supports looping and transparency, making it easy to share on chat apps and websites.',
          demerit: 'Limited to 256 colors and resized to max 640px, so it is less suited for photos or HD art.'
        }
      ]
    }
  };

  App.t = function t(key, ...args) {
    const dict = App.I18N[App.state.lang] || App.I18N.ja;
    const val = dict[key];
    return typeof val === 'function' ? val(...args) : val;
  };
})(window.WobbleApp);
