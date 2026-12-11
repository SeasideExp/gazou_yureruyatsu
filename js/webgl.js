// =========================================================================
// WebGL 初期化 & ライン・ボイル描画シェーダー
// =========================================================================
window.WobbleApp = window.WobbleApp || {};

(function (App) {
  let gl = null;
  let program = null;
  let texture = null;
  let uniforms = {};
  let hasTexture = false;
  let isContextLost = false;
  let contextEventsBound = false;
  let lastSourceCanvas = null;

  const VERTEX_SHADER_SRC = `
    attribute vec2 a_position;
    attribute vec2 a_texCoord;
    varying vec2 v_texCoord;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
      v_texCoord = a_texCoord;
    }
  `;

  const FRAGMENT_SHADER_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D u_image;
    uniform vec2 u_resolution;
    uniform float u_seed;
    uniform float u_strengthPx;
    uniform float u_scale;
    uniform vec3 u_bgColor;
    uniform float u_useBg;
    varying vec2 v_texCoord;

    // sin() を使わないオーバーフロー耐性の高いハッシュ（mediump GPU でも安定）
    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      // 小サイズ・細長画像でも端切れしないよう短辺基準でパディングを確保（アスペクト比維持）
      float minDim = max(1.0, min(u_resolution.x, u_resolution.y));
      float pad = clamp(12.0 / minDim, 0.025, 0.12);
      vec2 uv = (v_texCoord - vec2(pad)) / (1.0 - 2.0 * pad);

      // アスペクト比を保ったノイズ座標
      vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
      vec2 nCoord = uv * aspect * u_scale;
      vec2 offset = vec2(
        noise(nCoord + vec2(u_seed * 13.7, u_seed * 7.3)) - 0.5,
        noise(nCoord + vec2(u_seed * 29.3 + 53.1, u_seed * 17.9 + 97.7)) - 0.5
      );

      vec2 displacedUV = uv + (offset * 2.0 * u_strengthPx) / max(u_resolution, vec2(1.0));

      // 外周エッジの 1px ソフトクリップ（不透明画像の外枠ジャギー防止）
      vec2 px = 1.0 / max(u_resolution, vec2(1.0));
      vec2 edgeIn = smoothstep(vec2(0.0), px, displacedUV) * (1.0 - smoothstep(1.0 - px, vec2(1.0), displacedUV));
      float edgeMask = edgeIn.x * edgeIn.y;

      // テクスチャはプリマルチプライドアルファで保持されている
      vec4 texColor = vec4(0.0);
      if (edgeMask > 0.0) {
        texColor = texture2D(u_image, clamp(displacedUV, 0.0, 1.0)) * edgeMask;
      }

      if (u_useBg > 0.5) {
        // Porter-Duff source-over（プリマルチプライド）で黒フチなく背景色合成
        vec3 rgb = texColor.rgb + u_bgColor * (1.0 - texColor.a);
        gl_FragColor = vec4(rgb, 1.0);
      } else {
        gl_FragColor = texColor;
      }
    }
  `;

  function hexToRgb01(hex) {
    const clean = String(hex || '#ffffff').trim().replace(/^#/, '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, 'f').slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) {
      return [1, 1, 1];
    }
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`Shader compile error: ${info}`);
    }
    return shader;
  }

  function setupPipeline() {
    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      program = null;
      throw new Error(info || 'Program link error');
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, texBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]),
      gl.STATIC_DRAW
    );
    const texLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 0, 0);

    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    uniforms = {
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      seed: gl.getUniformLocation(program, 'u_seed'),
      strengthPx: gl.getUniformLocation(program, 'u_strengthPx'),
      scale: gl.getUniformLocation(program, 'u_scale'),
      bgColor: gl.getUniformLocation(program, 'u_bgColor'),
      useBg: gl.getUniformLocation(program, 'u_useBg')
    };
  }

  function bindContextEvents() {
    if (contextEventsBound || !App.dom.canvas) return;
    contextEventsBound = true;

    App.dom.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      isContextLost = true;
      hasTexture = false;
    });

    App.dom.canvas.addEventListener('webglcontextrestored', () => {
      isContextLost = false;
      try {
        setupPipeline();
        if (lastSourceCanvas) {
          uploadPreparedCanvas(lastSourceCanvas);
        }
      } catch (err) {
        console.error('WebGL restore error:', err);
        App.ui.showToast(App.t('toastWebglError'), true);
      }
    });
  }

  function init() {
    try {
      gl = App.dom.canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true
      });
      if (!gl) {
        App.ui.showToast(App.t('toastWebglError'), true);
        return false;
      }

      bindContextEvents();
      setupPipeline();
      return true;
    } catch (err) {
      console.error('WebGL init error:', err);
      App.ui.showToast(App.t('toastWebglError'), true);
      return false;
    }
  }

  function uploadPreparedCanvas(preparedCanvas) {
    if (!gl || !texture || isContextLost) return;
    const outW = preparedCanvas.width;
    const outH = preparedCanvas.height;

    App.state.width = outW;
    App.state.height = outH;
    App.dom.canvas.width = outW;
    App.dom.canvas.height = outH;
    gl.viewport(0, 0, outW, outH);

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, preparedCanvas);
    hasTexture = true;

    App.ui.syncValueDisplays();
    renderWobbleFrame(App.state.currentPatternIndex % App.state.patterns, false);
  }

  function uploadImageSource(source, srcW, srcH) {
    if (!gl || !texture || isContextLost) return;
    if (!source || !srcW || !srcH) return;

    const { MAX_DIMENSION } = App.CONFIG;
    const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    const maxAllowed = Math.min(MAX_DIMENSION, maxTexSize);

    let outW = Math.max(2, Math.round(srcW));
    let outH = Math.max(2, Math.round(srcH));
    const maxSide = Math.max(outW, outH);
    if (maxSide > maxAllowed) {
      const ratio = maxAllowed / maxSide;
      outW = Math.round(outW * ratio);
      outH = Math.round(outH * ratio);
    }

    // H.264（MP4）エンコードの偶数解像度制約に合わせる
    outW = Math.max(2, outW & ~1);
    outH = Math.max(2, outH & ~1);

    // 巨大画像のVRAM浪費・MAX_TEXTURE_SIZE超過・縮小モアレ防止のため出力解像度で事前リサイズ
    const preparedCanvas = document.createElement('canvas');
    preparedCanvas.width = outW;
    preparedCanvas.height = outH;
    const ctx = preparedCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(source, 0, 0, outW, outH);

    lastSourceCanvas = preparedCanvas;
    uploadPreparedCanvas(preparedCanvas);
  }

  function renderWobbleFrame(patternIdx, forceTransparent = false, overrideParams = null) {
    if (!gl || !program || !hasTexture || isContextLost) return;

    const { state } = App;
    const patterns = overrideParams ? overrideParams.patterns : state.patterns;
    const seeds = overrideParams ? overrideParams.seeds : state.seeds;
    const width = overrideParams ? overrideParams.width : state.width;
    const height = overrideParams ? overrideParams.height : state.height;
    const strength = overrideParams ? overrideParams.strength : state.strength;
    const scale = overrideParams ? overrideParams.scale : state.scale;
    const bgColor = overrideParams ? overrideParams.bgColor : state.bgColor;

    const idx = ((patternIdx % patterns) + patterns) % patterns;
    const seed = seeds[idx] ?? idx;
    const transparent = forceTransparent || (!state.isExporting && state.transparentExport);
    const [r, g, b] = hexToRgb01(bgColor);

    gl.useProgram(program);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform1f(uniforms.seed, seed);
    gl.uniform1f(uniforms.strengthPx, strength);
    gl.uniform1f(uniforms.scale, scale);
    gl.uniform3f(uniforms.bgColor, r, g, b);
    gl.uniform1f(uniforms.useBg, transparent ? 0.0 : 1.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  App.webgl = {
    init,
    uploadImageSource,
    renderWobbleFrame,
    isReady: () => Boolean(gl && program && hasTexture && !isContextLost)
  };
})(window.WobbleApp);
