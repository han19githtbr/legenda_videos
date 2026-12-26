/* Francês com 3 Nativos — Web Studio (100% client-side, zero-build for Vercel) */

(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Defaults (mirrors config/brand.json)
  // ---------------------------------------------------------------------------
  const DEFAULT_BRAND = {
    page_name: "Francês com 3 Nativos",
    instagram_handle: "frances_com_tres_nativos",
    colors: {
      cream_bg: "#FAF8F4",
      navy: "#083656",
      red: "#D41722",
      white: "#FFFFFF",
      subtitle_bg: [8, 54, 86, 222],
      subtitle_fr: "#FFFFFF",
      subtitle_pt: "#FFE28A",
      pill_bg: "#FFFFFF",
      pill_border: "#DFDBD1",
      muted_text: "#4E6375",
    },
    subtitles: {
      mode: "bilingual",
      show_accent_bar: true,
      show_corner_handle: false,
    },
    outro: {
      duration_sec: 4.8,
      transition_sec: 0.45,
      cta_pt: "Siga nossa página!",
      cta_fr: "Suivez-nous sur Instagram",
    },
    presets: {
      stories_9x16: {
        label: "Stories / Reels (9:16)",
        width: 1080,
        height: 1920,
        fps: 30,
        fit_mode: "cover",
        subtitle_bottom_margin: 350,
        subtitle_max_width: 940,
        subtitle_font_fr: 46,
        subtitle_font_pt: 37,
        outro_safe_top: 320,
        outro_safe_bottom: 270,
        outro_logo_max_w: 420,
        outro_logo_max_h: 450,
      },
      feed_4x5: {
        label: "Feed Instagram / Facebook (4:5)",
        width: 1080,
        height: 1350,
        fps: 30,
        fit_mode: "crop_top",
        subtitle_bottom_margin: 85,
        subtitle_max_width: 900,
        subtitle_font_fr: 42,
        subtitle_font_pt: 34,
        outro_safe_top: 90,
        outro_safe_bottom: 90,
        outro_logo_max_w: 360,
        outro_logo_max_h: 390,
      },
      feed_1x1: {
        label: "Feed Quadrado (1:1)",
        width: 1080,
        height: 1080,
        fps: 30,
        fit_mode: "crop_top",
        crop_y_bias: 0.24,
        subtitle_bottom_margin: 26,
        subtitle_max_width: 940,
        subtitle_font_fr: 33,
        subtitle_font_pt: 27,
        outro_safe_top: 60,
        outro_safe_bottom: 60,
        outro_logo_max_w: 290,
        outro_logo_max_h: 315,
      },
    },
  };

  const DEFAULT_SEGMENTS = [
    { start: 1.1, end: 4.35, fr: "Un joyeux Noël à tous les abonnés de ce canal", pt: "Um feliz Natal a todos os inscritos deste canal" },
    { start: 5.1, end: 7.35, fr: "et à ceux qui ne sont pas encore abonnés,", pt: "e a quem ainda não é inscrito," },
    { start: 7.9, end: 11.55, fr: "ainsi qu'à tous ceux qui vous sont chers.", pt: "bem como a todos aqueles que vocês amam." },
    { start: 12.4, end: 15.15, fr: "Merci du fond du cœur pour votre présence.", pt: "Obrigado de coração pela presença de vocês." },
    { start: 15.55, end: 18.25, fr: "Que cette belle fête vous apporte", pt: "Que esta linda festa traga a vocês" },
    { start: 18.55, end: 20.8, fr: "joie, santé,", pt: "alegria, saúde," },
    { start: 21.25, end: 23.55, fr: "douceur et paix.", pt: "doçura e paz." },
    { start: 23.7, end: 27.85, fr: "Et qu'elle soit remplie de beaux moments", pt: "E que ela seja cheia de bons momentos" },
    { start: 28.1, end: 31.25, fr: "et de merveilleux souvenirs.", pt: "e de lembranças maravilhosas." },
    { start: 31.7, end: 33.4, fr: "Joyeux Noël à vous !", pt: "Feliz Natal a vocês!" },
    { start: 34.15, end: 35.15, fr: "Merci !", pt: "Obrigado!" },
    { start: 35.35, end: 37.1, fr: "Bisous !", pt: "Beijos!" },
  ];

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    brand: structuredClone(DEFAULT_BRAND),
    projectName: "natal",
    presetKey: "stories_9x16",
    fitMode: "crop_top",
    subtitleMode: "bilingual",
    showAccentBar: true,
    showCornerHandle: false,
    audioBoost: true,
    handle: "frances_com_tres_nativos",
    ctaPt: "Siga nossa página!",
    ctaFr: "Suivez-nous sur Instagram",
    outroDur: 4.8,
    transDur: 0.45,
    segments: structuredClone(DEFAULT_SEGMENTS),
    videoLoaded: false,
    videoDuration: 37.72,
    videoObjectUrl: null,
    currentTime: 39.8, // start showing the animated outro when opened in Studio
    isPlaying: false,
    isExporting: false,
    cancelExport: false,
    logoCanvas: null,
    igIconCanvas: null,
    handCanvas: null,
    handTip: { tipX: 0, tipY: 0, drawW: 0, drawH: 0 },
    lastFrameTs: 0,
    rafId: null,
    exportAudioCtx: null,
    exportSourceNode: null,
    exportDestNode: null,
    exportGainNode: null,
    exportCompNode: null,
    sampleInputVideoName: "WhatsApp Video 2026-12-23 at 05.02.12.mp4",
  };

  // Offscreen cache for blurred background in blur_pad mode
  const blurCanvas = document.createElement("canvas");
  const blurCtx = blurCanvas.getContext("2d");

  // Offscreen cache for outro static background
  let cachedOutroBg = { key: "", canvas: null };

  // ---------------------------------------------------------------------------
  // DOM Refs
  // ---------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const el = {
    tabs: Array.from(document.querySelectorAll('[role="tab"]')),
    panels: Array.from(document.querySelectorAll('[role="tabpanel"]')),
    btnOpenNatal: $("btn-open-natal-studio"),
    btnLoadSample: $("btn-load-sample"),
    inputVideo: $("input-video-file"),
    inputLogo: $("input-logo-file"),
    videoInfo: $("video-file-info"),
    logoInfo: $("logo-file-info"),
    preset: $("select-preset"),
    fitMode: $("select-fit-mode"),
    subMode: $("select-sub-mode"),
    projectName: $("input-project-name"),
    chkAccentBar: $("chk-accent-bar"),
    chkCornerHandle: $("chk-corner-handle"),
    chkAudioBoost: $("chk-audio-boost"),
    igHandle: $("input-ig-handle"),
    outroDur: $("input-outro-dur"),
    ctaPt: $("input-cta-pt"),
    ctaFr: $("input-cta-fr"),
    segCount: $("seg-count"),
    segList: $("segments-list"),
    btnAddSeg: $("btn-add-seg"),
    importSrtFr: $("import-srt-fr"),
    importSrtPt: $("import-srt-pt"),
    importJson: $("import-json"),
    btnExportJson: $("btn-export-json"),
    btnExportSrtBi: $("btn-export-srt-bi"),
    canvas: $("preview-canvas"),
    previewMeta: $("preview-meta"),
    btnPreviewOutro: $("btn-preview-outro"),
    btnPreviewRestart: $("btn-preview-restart"),
    btnPlayPause: $("btn-play-pause"),
    seekSlider: $("seek-slider"),
    timeReadout: $("time-readout"),
    btnExportVideo: $("btn-export-video"),
    btnCancelExport: $("btn-cancel-export"),
    exportProgress: $("export-progress"),
    exportStatus: $("export-status"),
    exportDownload: $("export-download-link"),
    sourceVideo: $("source-video"),
  };
  const ctx = el.canvas.getContext("2d");

  // ---------------------------------------------------------------------------
  // Math & Easing helpers
  // ---------------------------------------------------------------------------
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (t) => {
    const u = clamp(t, 0, 1);
    return 1 - (1 - u) ** 3;
  };
  const easeOutBack = (t) => {
    const u = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
  };

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function formatSrtTime(sec) {
    const msTotal = Math.max(0, Math.round(sec * 1000));
    const h = Math.floor(msTotal / 3600000);
    const m = Math.floor((msTotal % 3600000) / 60000);
    const s = Math.floor((msTotal % 60000) / 1000);
    const ms = msTotal % 1000;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  }

  function parseSrtTime(str) {
    const m = str.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return null;
    const [, h, mn, s, ms] = m.map(Number);
    return h * 3600 + mn * 60 + s + ms / 1000;
  }

  function parseSrt(raw) {
    const blocks = raw.replace(/\r\n/g, "\n").replace(/^\uFEFF/, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    const items = [];
    for (const block of blocks) {
      const lines = block.split("\n");
      let ti = 0;
      if (!lines[0].includes("-->") && lines.length > 1 && lines[1].includes("-->")) ti = 1;
      if (!lines[ti] || !lines[ti].includes("-->")) continue;
      const [aStr, bStr] = lines[ti].split("-->");
      const start = parseSrtTime(aStr);
      const end = parseSrtTime(bStr);
      if (start == null || end == null) continue;
      const text = lines.slice(ti + 1).map((l) => l.trim()).filter(Boolean).join(" ");
      items.push({ start: Number(start.toFixed(2)), end: Number(end.toFixed(2)), text });
    }
    return items;
  }

  function getTotalDuration() {
    const vDur = state.videoLoaded ? state.videoDuration : Math.max(8, state.segments.reduce((m, s) => Math.max(m, s.end), 0) + 1);
    return vDur + state.outroDur;
  }

  function getMainDuration() {
    return state.videoLoaded ? state.videoDuration : Math.max(8, state.segments.reduce((m, s) => Math.max(m, s.end), 0) + 1);
  }

  function getActivePreset() {
    return state.brand.presets[state.presetKey] || DEFAULT_BRAND.presets.stories_9x16;
  }

  // ---------------------------------------------------------------------------
  // Accessible Tabs (following Modern Web Guidance)
  // ---------------------------------------------------------------------------
  function selectTab(tabBtn, { focus = false } = {}) {
    el.tabs.forEach((t, idx) => {
      const active = t === tabBtn;
      t.setAttribute("aria-selected", String(active));
      t.setAttribute("tabindex", active ? "0" : "-1");
      const panel = el.panels[idx];
      if (active) {
        panel.removeAttribute("hidden");
        panel.setAttribute("tabindex", "0");
      } else {
        panel.setAttribute("hidden", "until-found");
        panel.removeAttribute("tabindex");
      }
    });
    if (focus) tabBtn.focus();
    if (tabBtn.id === "tab-studio") {
      startAnimationLoop();
      drawCurrentFrame();
    } else if (state.isPlaying && !state.isExporting) {
      pausePlayback();
    }
  }

  el.tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectTab(el.tabs[(idx + 1) % el.tabs.length], { focus: true });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectTab(el.tabs[(idx - 1 + el.tabs.length) % el.tabs.length], { focus: true });
      }
    });
  });

  el.panels.forEach((panel, idx) => {
    panel.addEventListener("beforematch", () => selectTab(el.tabs[idx]));
  });

  // ---------------------------------------------------------------------------
  // High-res vector asset builders (matching scripts/graphics.py)
  // ---------------------------------------------------------------------------
  function cleanLogoImage(img) {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const cx = c.getContext("2d");
    cx.drawImage(img, 0, 0);
    const id = cx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    const w = c.width;
    const h = c.height;
    const margin = Math.max(2, Math.floor(Math.min(w, h) / 22));

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
        if (a < 250) continue; // already transparent PNG
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const bgScore = clamp((lum - 208) / 36, 0, 1) * clamp((24 - sat) / 16, 0, 1);
        d[i + 3] = Math.round((1 - bgScore) * 255);
        if ((x < margin && y < margin) || (x >= w - margin && y < margin) || (x < margin && y >= h - margin) || (x >= w - margin && y >= h - margin)) {
          d[i + 3] = 0;
        }
      }
    }
    cx.putImageData(id, 0, 0);
    return c;
  }

  function buildInstagramIcon(size) {
    const ss = 2;
    const s = size * ss;
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const g = c.getContext("2d");
    const id = g.createImageData(s, s);
    const d = id.data;

    for (let y = 0; y < s; y++) {
      const yy = y / Math.max(1, s - 1);
      for (let x = 0; x < s; x++) {
        const xx = x / Math.max(1, s - 1);
        const dy = Math.hypot(xx - 0.16, yy - 0.94);
        const dor = Math.hypot(xx - 0.25, yy - 0.72);
        const dp = Math.hypot(xx - 0.62, yy - 0.45);
        const dv = Math.hypot(xx - 0.88, yy - 0.08);

        const wy = Math.exp(-(dy * dy) / 0.16);
        const wo = Math.exp(-(dor * dor) / 0.20);
        const wp = Math.exp(-(dp * dp) / 0.28);
        const wv = Math.exp(-(dv * dv) / 0.26);
        const ws = wy + wo + wp + wv + 1e-6;

        const i = (y * s + x) * 4;
        d[i] = clamp(Math.round((wy * 255 + wo * 247 + wp * 225 + wv * 88) / ws), 0, 255);
        d[i + 1] = clamp(Math.round((wy * 214 + wo * 119 + wp * 48 + wv * 81) / ws), 0, 255);
        d[i + 2] = clamp(Math.round((wy * 85 + wo * 55 + wp * 108 + wv * 216) / ws), 0, 255);
        d[i + 3] = 255;
      }
    }
    g.putImageData(id, 0, 0);

    // Rounded square clip
    const out = document.createElement("canvas");
    out.width = s;
    out.height = s;
    const ox = out.getContext("2d");
    roundRectPath(ox, 0, 0, s, s, s * 0.24);
    ox.clip();
    ox.drawImage(c, 0, 0);

    const stroke = Math.max(2, s * 0.072);
    ox.strokeStyle = "#FFFFFF";
    ox.lineWidth = stroke;
    const pad = s * 0.19;
    roundRectPath(ox, pad, pad, s - pad * 2, s - pad * 2, s * 0.17);
    ox.stroke();

    ox.beginPath();
    ox.arc(s / 2, s / 2, s * 0.165, 0, Math.PI * 2);
    ox.stroke();

    ox.fillStyle = "#FFFFFF";
    ox.beginPath();
    ox.arc(s * 0.695, s * 0.305, s * 0.046, 0, Math.PI * 2);
    ox.fill();

    return out;
  }

  function buildPointingHand(size) {
    const ss = 2;
    const w = Math.round(size * 0.90) * ss;
    const h = Math.round(size * 1.15) * ss;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const d = c.getContext("2d");

    const skin = "#F7C69E";
    const skinShade = "#E5A97F";
    const skinHi = "#FFE0C2";
    const nail = "#FFF0E8";
    const cuff = "#083656";
    const cuffStripe = "#D41722";
    const outline = "#083656";
    const ow = Math.max(3, size * 0.042 * ss);
    const cx = w * 0.44;

    d.lineJoin = "round";
    d.lineCap = "round";

    // 1. Cuff
    const cuffTop = h * 0.80, cuffH = h * 0.16, cuffL = w * 0.25, cuffW = w * 0.52;
    roundRectPath(d, cuffL, cuffTop, cuffW, cuffH, w * 0.07);
    d.fillStyle = cuff;
    d.fill();
    d.strokeStyle = outline;
    d.lineWidth = ow;
    d.stroke();
    d.fillStyle = cuffStripe;
    d.fillRect(cuffL + ow * 0.5, cuffTop + h * 0.032, cuffW - ow, h * 0.024);
    d.fillStyle = "#FAF8F4";
    d.beginPath();
    d.arc(cuffL + cuffW - w * 0.10, cuffTop + h * 0.095, w * 0.025, 0, Math.PI * 2);
    d.fill();

    // 2. Palm
    roundRectPath(d, w * 0.26, h * 0.41, w * 0.50, h * 0.42, w * 0.18);
    d.fillStyle = skin;
    d.fill();
    d.stroke();

    // 3. Index finger pointing straight up
    const idxW = w * 0.205;
    const idxL = cx - idxW * 0.56;
    const idxT = h * 0.045;
    const idxH = h * 0.475;
    roundRectPath(d, idxL, idxT, idxW, idxH, idxW * 0.5);
    d.fillStyle = skin;
    d.fill();
    d.stroke();
    // Blend base into palm
    d.fillStyle = skin;
    d.fillRect(idxL + ow * 0.5, h * 0.42, idxW - ow, h * 0.12);

    // Fingernail
    const nailPad = idxW * 0.22;
    const nailT = idxT + idxW * 0.16;
    roundRectPath(d, idxL + nailPad, nailT, idxW - nailPad * 2, idxW * 0.42, idxW * 0.24);
    d.fillStyle = nail;
    d.fill();
    d.strokeStyle = "#D29472";
    d.lineWidth = Math.max(1.5, ow * 0.35);
    d.stroke();

    // Highlight streak
    d.fillStyle = skinHi;
    roundRectPath(d, idxL + ow * 0.9, nailT + idxW * 0.55, ow * 0.55, h * 0.18, ow * 0.25);
    d.fill();

    // 4. Three curled fingers
    const curled = [
      [w * 0.445, h * 0.365, w * 0.150, h * 0.205, skin],
      [w * 0.565, h * 0.405, w * 0.145, h * 0.195, skinShade],
      [w * 0.675, h * 0.455, w * 0.132, h * 0.180, skinShade],
    ];
    d.strokeStyle = outline;
    d.lineWidth = ow;
    for (const [fx, fy, fw, fh, fcol] of curled) {
      roundRectPath(d, fx, fy, fw, fh, fw * 0.48);
      d.fillStyle = fcol;
      d.fill();
      d.stroke();
      d.beginPath();
      d.moveTo(fx + fw * 0.24, fy + fh * 0.42);
      d.lineTo(fx + fw * 0.76, fy + fh * 0.42);
      d.strokeStyle = "rgba(195,130,92,0.85)";
      d.lineWidth = Math.max(1.5, ow * 0.35);
      d.stroke();
      d.strokeStyle = outline;
      d.lineWidth = ow;
    }

    // 5. Palm crease
    d.beginPath();
    d.ellipse(w * 0.49, h * 0.66, w * 0.17, h * 0.10, 0, 0.35, 2.55);
    d.strokeStyle = skinShade;
    d.lineWidth = ow * 0.85;
    d.stroke();

    // 6. Tucked thumb
    roundRectPath(d, w * 0.19, h * 0.48, w * 0.26, h * 0.18, w * 0.09);
    d.fillStyle = skin;
    d.fill();
    d.strokeStyle = outline;
    d.lineWidth = ow;
    d.stroke();

    return {
      canvas: c,
      tipX: (idxL + idxW * 0.5) / ss,
      tipY: idxT / ss,
      drawW: w / ss,
      drawH: h / ss,
    };
  }

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function wrapBalanced(text, font, maxW, measureCtx) {
    text = (text || "").trim();
    if (!text) return [];
    measureCtx.font = font;
    const words = text.split(/\s+/);
    const lines = [];
    let cur = "";
    for (const word of words) {
      const trial = cur ? `${cur} ${word}` : word;
      if (measureCtx.measureText(trial).width <= maxW || !cur) {
        cur = trial;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length === 2 && words.length >= 4) {
      let best = lines;
      let bestDiff = Math.abs(measureCtx.measureText(lines[0]).width - measureCtx.measureText(lines[1]).width);
      for (let i = 1; i < words.length; i++) {
        const l1 = words.slice(0, i).join(" ");
        const l2 = words.slice(i).join(" ");
        const w1 = measureCtx.measureText(l1).width;
        const w2 = measureCtx.measureText(l2).width;
        if (w1 <= maxW && w2 <= maxW && Math.abs(w1 - w2) < bestDiff) {
          bestDiff = Math.abs(w1 - w2);
          best = [l1, l2];
        }
      }
      return best;
    }
    return lines;
  }

  function getOutroBackground(preset) {
    const key = `${preset.width}x${preset.height}-${preset.outro_safe_top}-${preset.outro_safe_bottom}`;
    if (cachedOutroBg.key === key && cachedOutroBg.canvas) return cachedOutroBg.canvas;

    const { width: W, height: H } = preset;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // Cream base
    g.fillStyle = state.brand.colors.cream_bg;
    g.fillRect(0, 0, W, H);

    // Smooth halo-free radial highlight behind logo
    const gy = preset.outro_safe_top + (H - preset.outro_safe_top - preset.outro_safe_bottom) * 0.30;
    const rad = Math.max(W, H) * 0.45;
    const grad = g.createRadialGradient(W / 2, gy, 0, W / 2, gy, rad);
    grad.addColorStop(0, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(250,248,244,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // Top & bottom French tricolor ribbons
    const sh = H >= 1600 ? 16 : 12;
    const third = W / 3;
    for (const y0 of [0, H - sh]) {
      g.fillStyle = state.brand.colors.navy;
      g.fillRect(0, y0, third, sh);
      g.fillStyle = "#FFFFFF";
      g.fillRect(third, y0, third, sh);
      g.fillStyle = state.brand.colors.red;
      g.fillRect(third * 2, y0, W - third * 2, sh);
    }

    // Subtle inset rounded border
    const inset = 26;
    roundRectPath(g, inset, inset + sh, W - inset * 2, H - (inset + sh) * 2, 28);
    g.strokeStyle = "rgba(8, 54, 86, 0.12)";
    g.lineWidth = 2;
    g.stroke();

    cachedOutroBg = { key, canvas: c };
    return c;
  }

  // ---------------------------------------------------------------------------
  // Frame Drawing (Main video + Subtitles + Animated Outro)
  // ---------------------------------------------------------------------------
  function drawVideoFrame(targetCtx, preset) {
    const { width: W, height: H } = preset;
    const v = el.sourceVideo;

    if (!state.videoLoaded || v.readyState < 2 || !v.videoWidth) {
      // Stylized placeholder preview when no video is uploaded yet
      const grad = targetCtx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#15324a");
      grad.addColorStop(1, "#0b1c2a");
      targetCtx.fillStyle = grad;
      targetCtx.fillRect(0, 0, W, H);

      targetCtx.save();
      targetCtx.textAlign = "center";
      targetCtx.fillStyle = "rgba(255,255,255,0.88)";
      targetCtx.font = `700 ${Math.round(W * 0.044)}px "Segoe UI", sans-serif`;
      targetCtx.fillText("Envie um vídeo ou clique em", W / 2, H * 0.42);
      targetCtx.fillStyle = "#FFE28A";
      targetCtx.fillText("“Carregar exemplo de Natal”", W / 2, H * 0.465);
      targetCtx.font = `400 ${Math.round(W * 0.030)}px "Segoe UI", sans-serif`;
      targetCtx.fillStyle = "rgba(255,255,255,0.65)";
      targetCtx.fillText("Você já pode testar as legendas e a Tela Final!", W / 2, H * 0.515);
      targetCtx.restore();
      return;
    }

    const sw = v.videoWidth;
    const sh = v.videoHeight;

    if (state.fitMode === "crop_top") {
      const scale = Math.max(W / sw, H / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const biasY = Number(preset.crop_y_bias ?? 0);
      const dy = -Math.max(0, dh - H) * biasY;
      targetCtx.drawImage(v, (W - dw) / 2, dy, dw, dh);
    } else if (state.fitMode === "cover") {
      const scale = Math.max(W / sw, H / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      targetCtx.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      // Fast blur_pad: draw low-res blurred background -> draw full foreground video
      const bw = Math.max(1, Math.round(W / 6));
      const bh = Math.max(1, Math.round(H / 6));
      if (blurCanvas.width !== bw || blurCanvas.height !== bh) {
        blurCanvas.width = bw;
        blurCanvas.height = bh;
      }
      const bScale = Math.max(bw / sw, bh / sh);
      const bdw = sw * bScale;
      const bdh = sh * bScale;
      blurCtx.save();
      blurCtx.filter = "blur(8px) brightness(0.46)";
      blurCtx.drawImage(v, (bw - bdw) / 2, (bh - bdh) / 2, bdw, bdh);
      blurCtx.restore();
      targetCtx.drawImage(blurCanvas, 0, 0, W, H);

      const fScale = Math.min(W / sw, H / sh);
      const fw = sw * fScale;
      const fh = sh * fScale;
      const fx = (W - fw) / 2;
      const fy = (H - fh) / 2;
      targetCtx.fillStyle = "#12161E";
      if (fx >= 2) targetCtx.fillRect(fx - 2, fy, fw + 4, fh);
      targetCtx.drawImage(v, fx, fy, fw, fh);
    }
  }

  function drawCornerBadge(targetCtx, preset) {
    if (!state.showCornerHandle) return;
    const { width: W, height: H } = preset;
    const text = `@${state.handle.trim() || "frances_com_tres_nativos"}`;
    targetCtx.save();
    targetCtx.font = `700 26px "Segoe UI", sans-serif`;
    const tw = targetCtx.measureText(text).width;
    const padX = 18;
    const boxW = tw + padX * 2;
    const boxH = 48;
    const x0 = W - 38 - boxW;
    const y0 = H >= 1600 ? 180 : 36;
    roundRectPath(targetCtx, x0, y0, boxW, boxH, 24);
    targetCtx.fillStyle = "rgba(8, 54, 86, 0.72)";
    targetCtx.fill();
    targetCtx.fillStyle = "rgba(255, 255, 255, 0.94)";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText(text, x0 + padX, y0 + boxH / 2 + 1);
    targetCtx.restore();
  }

  function drawSubtitleCard(targetCtx, preset, seg) {
    const mode = state.subtitleMode;
    const { width: W, height: H } = preset;
    const maxInnerW = preset.subtitle_max_width - 68;
    const fontFr = `700 ${preset.subtitle_font_fr}px "Segoe UI", system-ui, sans-serif`;
    const ptSize = mode === "bilingual" ? preset.subtitle_font_pt : preset.subtitle_font_fr;
    const fontPt = mode === "bilingual"
      ? `italic 500 ${ptSize}px "Segoe UI", system-ui, sans-serif`
      : `700 ${ptSize}px "Segoe UI", system-ui, sans-serif`;

    const linesFr = (mode === "bilingual" || mode === "fr") ? wrapBalanced(seg.fr, fontFr, maxInnerW, targetCtx) : [];
    const linesPt = (mode === "bilingual" || mode === "pt") ? wrapBalanced(seg.pt, fontPt, maxInnerW, targetCtx) : [];
    if (!linesFr.length && !linesPt.length) return;

    const lineHFr = Math.round(preset.subtitle_font_fr * 1.24);
    const lineHPt = Math.round(ptSize * 1.24);
    const langGap = linesFr.length && linesPt.length ? 10 : 0;
    const blockH = linesFr.length * lineHFr + langGap + linesPt.length * lineHPt;

    let maxLineW = 0;
    targetCtx.font = fontFr;
    for (const ln of linesFr) maxLineW = Math.max(maxLineW, targetCtx.measureText(ln).width);
    targetCtx.font = fontPt;
    for (const ln of linesPt) maxLineW = Math.max(maxLineW, targetCtx.measureText(ln).width);

    const padX = 34;
    const padY = 22;
    const boxW = Math.min(preset.subtitle_max_width, Math.ceil(maxLineW + padX * 2));
    const boxH = blockH + padY * 2;
    const x0 = (W - boxW) / 2;
    const y1 = H - preset.subtitle_bottom_margin;
    const y0 = y1 - boxH;

    targetCtx.save();
    // Soft shadow
    targetCtx.shadowColor = "rgba(0,0,0,0.38)";
    targetCtx.shadowBlur = 18;
    targetCtx.shadowOffsetY = 6;
    roundRectPath(targetCtx, x0, y0, boxW, boxH, 24);
    targetCtx.fillStyle = "rgba(8, 54, 86, 0.87)";
    targetCtx.fill();

    // Reset shadow for crisp border & text
    targetCtx.shadowColor = "transparent";
    targetCtx.shadowBlur = 0;
    targetCtx.shadowOffsetY = 0;
    targetCtx.strokeStyle = "rgba(255,255,255,0.20)";
    targetCtx.lineWidth = 2;
    targetCtx.stroke();

    // French tricolor top bar
    if (state.showAccentBar) {
      const barW = Math.min(144, boxW - 60);
      const bx = (W - barW) / 2;
      const by = y0 + 2;
      const third = barW / 3;
      targetCtx.fillStyle = "#1D68C4";
      targetCtx.fillRect(bx, by, third, 6);
      targetCtx.fillStyle = "#FFFFFF";
      targetCtx.fillRect(bx + third, by, third, 6);
      targetCtx.fillStyle = "#E0202E";
      targetCtx.fillRect(bx + third * 2, by, third, 6);
    }

    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "top";
    let cy = y0 + padY;

    targetCtx.font = fontFr;
    for (const ln of linesFr) {
      targetCtx.fillStyle = "rgba(0,0,0,0.45)";
      targetCtx.fillText(ln, W / 2 + 1, cy + 2);
      targetCtx.fillStyle = state.brand.colors.subtitle_fr;
      targetCtx.fillText(ln, W / 2, cy);
      cy += lineHFr;
    }

    cy += langGap;

    targetCtx.font = fontPt;
    for (const ln of linesPt) {
      targetCtx.fillStyle = "rgba(0,0,0,0.4)";
      targetCtx.fillText(ln, W / 2 + 1, cy + 2);
      targetCtx.fillStyle = mode === "bilingual" ? state.brand.colors.subtitle_pt : state.brand.colors.subtitle_fr;
      targetCtx.fillText(ln, W / 2, cy);
      cy += lineHPt;
    }
    targetCtx.restore();
  }

  function drawOutroFrame(targetCtx, preset, ot) {
    const { width: W, height: H } = preset;
    const cx = W / 2;
    const isTall = H >= 1600;
    const isSquare = H <= 1120;
    const safeTop = preset.outro_safe_top;
    const safeBottom = preset.outro_safe_bottom;
    const usableH = H - safeTop - safeBottom;

    // 1. Halo-free background
    targetCtx.drawImage(getOutroBackground(preset), 0, 0);

    // Compute logo size
    let logoW = preset.outro_logo_max_w * 0.85;
    let logoH = preset.outro_logo_max_h * 0.85;
    if (state.logoCanvas) {
      const lw = state.logoCanvas.width;
      const lh = state.logoCanvas.height;
      const sc = Math.min(preset.outro_logo_max_w / lw, preset.outro_logo_max_h / lh);
      logoW = lw * sc;
      logoH = lh * sc;
    }

    const ctaSize = isTall ? 50 : isSquare ? 40 : 46;
    const subSize = isTall ? 30 : isSquare ? 25 : 28;
    let handleSize = isTall ? 40 : isSquare ? 34 : 38;
    const iconSize = isTall ? 86 : isSquare ? 72 : 80;
    const handleText = `@${state.handle.trim() || "frances_com_tres_nativos"}`;

    targetCtx.font = `700 ${handleSize}px "Segoe UI", system-ui, sans-serif`;
    let handleW = targetCtx.measureText(handleText).width;
    const pillPadL = 24, pillPadR = 38, pillGap = 22;
    while (pillPadL + iconSize + pillGap + handleW + pillPadR > W - 96 && handleSize > 22) {
      handleSize -= 2;
      targetCtx.font = `700 ${handleSize}px "Segoe UI", system-ui, sans-serif`;
      handleW = targetCtx.measureText(handleText).width;
    }
    const pillW = pillPadL + iconSize + pillGap + handleW + pillPadR;
    const pillH = iconSize + 36;

    const handSize = isTall ? 155 : isSquare ? 128 : 142;
    if (!state.handCanvas || state.handCanvas._size !== handSize) {
      const built = buildPointingHand(handSize);
      built.canvas._size = handSize;
      state.handCanvas = built.canvas;
      state.handTip = { tipX: built.tipX, tipY: built.tipY, drawW: built.drawW, drawH: built.drawH };
    }
    if (!state.igIconCanvas || state.igIconCanvas._size !== iconSize) {
      const ig = buildInstagramIcon(iconSize);
      ig._size = iconSize;
      state.igIconCanvas = ig;
    }

    let gapLogoDiv = isTall ? 36 : isSquare ? 22 : 30;
    let gapDivCta = isTall ? 34 : isSquare ? 20 : 28;
    const gapCtaSub = 12;
    let gapSubPill = isTall ? 42 : isSquare ? 24 : 34;
    const handReserve = state.handTip.drawH * 0.85;
    let totalH = logoH + gapLogoDiv + 6 + gapDivCta + ctaSize + gapCtaSub + subSize + gapSubPill + pillH + handReserve;
    if (totalH > usableH) {
      const k = Math.max(0.45, (usableH - logoH - ctaSize - subSize - pillH - handReserve) / Math.max(1, gapLogoDiv + 6 + gapDivCta + gapCtaSub + gapSubPill));
      gapLogoDiv *= k;
      gapDivCta *= k;
      gapSubPill *= k;
      totalH = logoH + gapLogoDiv + 6 + gapDivCta + ctaSize + gapCtaSub + subSize + gapSubPill + pillH + handReserve;
    }

    let y = safeTop + Math.max(0, (usableH - totalH) / 2);
    const logoTop = y;
    y += logoH + gapLogoDiv;
    const divY = y;
    y += 6 + gapDivCta;
    const ctaY = y;
    y += ctaSize + gapCtaSub;
    const subY = y;
    y += subSize + gapSubPill;
    const pillX = cx - pillW / 2;
    const pillY = y;
    const iconCx = pillX + pillPadL + iconSize / 2;
    const iconCy = pillY + pillH / 2;

    // 2. Animated Logo entrance
    const pLogo = easeOutBack(ot / 0.55);
    const aLogo = easeOutCubic(ot / 0.40);
    if (state.logoCanvas && aLogo > 0.01) {
      const sc = 0.88 + 0.12 * pLogo;
      const dw = logoW * sc;
      const dh = logoH * sc;
      targetCtx.save();
      targetCtx.globalAlpha = aLogo;
      targetCtx.drawImage(state.logoCanvas, cx - dw / 2, logoTop + (logoH - dh) / 2, dw, dh);
      targetCtx.restore();
    }

    // 3. Divider + CTA
    const pCta = easeOutCubic((ot - 0.22) / 0.48);
    if (pCta > 0.01) {
      targetCtx.save();
      targetCtx.globalAlpha = pCta;
      const divW = 200 * pCta;
      targetCtx.fillStyle = state.brand.colors.navy;
      roundRectPath(targetCtx, cx - divW / 2, divY, divW / 2, 5, 2);
      targetCtx.fill();
      targetCtx.fillStyle = state.brand.colors.red;
      roundRectPath(targetCtx, cx, divY, divW / 2, 5, 2);
      targetCtx.fill();

      const slide = (1 - pCta) * 20;
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "top";
      targetCtx.font = `700 ${ctaSize}px Georgia, "Times New Roman", serif`;
      targetCtx.fillStyle = state.brand.colors.navy;
      targetCtx.fillText(state.ctaPt, cx, ctaY + slide);

      targetCtx.font = `italic 400 ${subSize}px "Segoe UI", system-ui, sans-serif`;
      targetCtx.fillStyle = state.brand.colors.muted_text;
      targetCtx.fillText(state.ctaFr, cx, subY + slide);
      targetCtx.restore();
    }

    // 4. Instagram pill + expanding pulse ring
    const pPill = easeOutCubic((ot - 0.42) / 0.45);
    if (pPill > 0.01) {
      const slideP = (1 - pPill) * 26;
      targetCtx.save();
      targetCtx.globalAlpha = pPill;

      // Floating shadow
      targetCtx.shadowColor = "rgba(8,54,86,0.16)";
      targetCtx.shadowBlur = 24;
      targetCtx.shadowOffsetY = 10;
      roundRectPath(targetCtx, pillX, pillY + slideP, pillW, pillH, pillH / 2);
      targetCtx.fillStyle = "#FFFFFF";
      targetCtx.fill();
      targetCtx.shadowColor = "transparent";
      targetCtx.strokeStyle = "#DFDBD1";
      targetCtx.lineWidth = 3;
      targetCtx.stroke();

      // Instagram vector icon
      targetCtx.drawImage(
        state.igIconCanvas,
        iconCx - iconSize / 2,
        iconCy - iconSize / 2 + slideP,
        iconSize,
        iconSize
      );

      // Handle text
      targetCtx.textAlign = "left";
      targetCtx.textBaseline = "middle";
      targetCtx.font = `700 ${handleSize}px "Segoe UI", system-ui, sans-serif`;
      targetCtx.fillStyle = state.brand.colors.navy;
      targetCtx.fillText(handleText, pillX + pillPadL + iconSize + pillGap, iconCy + slideP + 1);

      // Expanding pulse ring around icon
      const pulseT = Math.max(0, ot - 0.85);
      if (pulseT > 0) {
        const cycle = (pulseT * 1.15) % 1;
        const ringR = iconSize * (0.50 + 0.34 * cycle);
        const ringAlpha = 0.78 * (1 - cycle) * pPill;
        targetCtx.beginPath();
        targetCtx.arc(iconCx, iconCy + slideP, ringR, 0, Math.PI * 2);
        targetCtx.strokeStyle = `rgba(225, 48, 108, ${ringAlpha.toFixed(3)})`;
        targetCtx.lineWidth = 6;
        targetCtx.stroke();
      }
      targetCtx.restore();
    }

    // 5. Animated pointing hand tilted +22° clockwise (pointing up-right directly at IG icon)
    const pHand = easeOutCubic((ot - 0.68) / 0.42);
    if (pHand > 0.01) {
      const bounce = Math.sin(Math.max(0, ot - 0.85) * 1.15 * Math.PI * 2);
      const tap = (1 - bounce) * 0.5;
      const travel = 36 * (1 - tap) + 65 * (1 - pHand);

      const rad = (22 * Math.PI) / 180; // clockwise tilt = points up-right (+sin, -cos)
      const tipDestX = iconCx - iconSize * 0.14 - Math.sin(rad) * travel;
      const tipDestY = pillY + pillH - pillH * 0.06 + Math.cos(rad) * travel;

      targetCtx.save();
      targetCtx.globalAlpha = pHand;
      targetCtx.shadowColor = "rgba(8,54,86,0.22)";
      targetCtx.shadowBlur = 14;
      targetCtx.shadowOffsetX = 6;
      targetCtx.shadowOffsetY = 10;

      targetCtx.translate(tipDestX, tipDestY);
      targetCtx.rotate(rad);
      targetCtx.drawImage(
        state.handCanvas,
        -state.handTip.tipX,
        -state.handTip.tipY,
        state.handTip.drawW,
        state.handTip.drawH
      );
      targetCtx.restore();
    }
  }

  function renderFrameAt(t) {
    const preset = getActivePreset();
    if (el.canvas.width !== preset.width || el.canvas.height !== preset.height) {
      el.canvas.width = preset.width;
      el.canvas.height = preset.height;
    }

    const mainDur = getMainDuration();
    const transDur = Math.min(state.transDur, state.outroDur * 0.4, mainDur * 0.3);

    if (t < mainDur) {
      drawVideoFrame(ctx, preset);
      drawCornerBadge(ctx, preset);
      const active = state.segments.filter((s) => s.start <= t && t <= s.end);
      for (const seg of active) drawSubtitleCard(ctx, preset, seg);
    } else {
      const ot = t - mainDur;
      if (ot < transDur) {
        drawVideoFrame(ctx, preset);
        const alpha = easeOutCubic(ot / transDur);
        ctx.save();
        ctx.globalAlpha = alpha;
        drawOutroFrame(ctx, preset, ot);
        ctx.restore();
      } else {
        drawOutroFrame(ctx, preset, ot);
      }
    }
  }

  function drawCurrentFrame() {
    renderFrameAt(state.currentTime);
    const total = getTotalDuration();
    el.seekSlider.max = total.toFixed(2);
    el.seekSlider.value = clamp(state.currentTime, 0, total).toFixed(2);
    el.timeReadout.textContent = `${formatMMSS(state.currentTime)} / ${formatMMSS(total)}`;

    // Highlight active segment row
    const rows = el.segList.querySelectorAll(".seg-item");
    rows.forEach((row) => {
      const idx = Number(row.dataset.index);
      const seg = state.segments[idx];
      const active = seg && state.currentTime < getMainDuration() && seg.start <= state.currentTime && state.currentTime <= seg.end;
      row.classList.toggle("is-active", Boolean(active));
    });
  }

  // ---------------------------------------------------------------------------
  // Playback loop
  // ---------------------------------------------------------------------------
  function startAnimationLoop() {
    if (state.rafId) return;
    state.lastFrameTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, (now - state.lastFrameTs) / 1000);
      state.lastFrameTs = now;

      const studioVisible = !el.panels[1].hasAttribute("hidden");
      if (!studioVisible && !state.isExporting) {
        state.rafId = null;
        return;
      }

      const mainDur = getMainDuration();
      const totalDur = getTotalDuration();

      if (state.isPlaying) {
        if (state.currentTime < mainDur && state.videoLoaded && !el.sourceVideo.paused) {
          state.currentTime = el.sourceVideo.currentTime;
        } else {
          state.currentTime += dt;
          if (state.currentTime >= mainDur && state.videoLoaded && !el.sourceVideo.paused) {
            el.sourceVideo.pause();
          }
        }

        if (state.currentTime >= totalDur) {
          if (state.isExporting) {
            state.currentTime = totalDur;
            drawCurrentFrame();
            state.rafId = null;
            return;
          }
          state.currentTime = 0;
          if (state.videoLoaded) {
            el.sourceVideo.currentTime = 0;
            el.sourceVideo.play().catch(() => {});
          }
        }
        drawCurrentFrame();
      } else if (state.currentTime >= mainDur) {
        // Keep outro gently animated even while paused so users see the pointing finger!
        const localOt = (state.currentTime - mainDur) + dt;
        const wrappedOt = localOt > state.outroDur ? 0.85 : localOt;
        state.currentTime = mainDur + wrappedOt;
        drawCurrentFrame();
      }

      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function startPlayback() {
    state.isPlaying = true;
    el.btnPlayPause.textContent = "Pausar";
    const mainDur = getMainDuration();
    if (state.videoLoaded && state.currentTime < mainDur) {
      el.sourceVideo.currentTime = state.currentTime;
      el.sourceVideo.play().catch(() => {});
    }
    startAnimationLoop();
  }

  function pausePlayback() {
    state.isPlaying = false;
    el.btnPlayPause.textContent = "Reproduzir";
    if (state.videoLoaded && !el.sourceVideo.paused) el.sourceVideo.pause();
  }

  // ---------------------------------------------------------------------------
  // Segments Editor UI
  // ---------------------------------------------------------------------------
  function renderSegmentsEditor() {
    el.segCount.textContent = String(state.segments.length);
    el.segList.innerHTML = "";

    state.segments.forEach((seg, idx) => {
      const card = document.createElement("div");
      card.className = "seg-item";
      card.dataset.index = String(idx);

      card.innerHTML = `
        <div class="seg-top">
          <div class="seg-times">
            <span>#${idx + 1}</span>
            <input type="number" step="0.05" min="0" value="${Number(seg.start).toFixed(2)}" data-field="start" aria-label="Início fala ${idx + 1}">
            <button type="button" class="btn btn-outline btn-sm" data-act="cap-start" title="Usar tempo atual como início">↳ Início</button>
            <span>→</span>
            <input type="number" step="0.05" min="0" value="${Number(seg.end).toFixed(2)}" data-field="end" aria-label="Fim fala ${idx + 1}">
            <button type="button" class="btn btn-outline btn-sm" data-act="cap-end" title="Usar tempo atual como fim">↳ Fim</button>
          </div>
          <div class="seg-actions">
            <button type="button" class="btn btn-outline btn-sm" data-act="jump" title="Ir para este trecho">Ver</button>
            <button type="button" class="btn btn-outline btn-sm" data-act="del" title="Remover fala">Excluir</button>
          </div>
        </div>
        <div class="seg-texts">
          <label>Francês (FR)
            <textarea data-field="fr" rows="2"></textarea>
          </label>
          <label>Português (PT)
            <textarea data-field="pt" rows="2"></textarea>
          </label>
        </div>
      `;

      const frArea = card.querySelector('textarea[data-field="fr"]');
      const ptArea = card.querySelector('textarea[data-field="pt"]');
      frArea.value = seg.fr || "";
      ptArea.value = seg.pt || "";

      card.querySelectorAll("[data-field]").forEach((inp) => {
        inp.addEventListener("input", () => {
          const field = inp.dataset.field;
          seg[field] = field === "start" || field === "end" ? Number(inp.value) || 0 : inp.value;
          drawCurrentFrame();
        });
      });

      card.querySelector('[data-act="jump"]').addEventListener("click", () => {
        const targetT = Math.min(getMainDuration() - 0.05, Math.max(0, Number(seg.start) + 0.05));
        state.currentTime = targetT;
        if (state.videoLoaded) el.sourceVideo.currentTime = targetT;
        drawCurrentFrame();
      });

      card.querySelector('[data-act="cap-start"]').addEventListener("click", () => {
        seg.start = Number(Math.min(getMainDuration(), state.currentTime).toFixed(2));
        renderSegmentsEditor();
        drawCurrentFrame();
      });

      card.querySelector('[data-act="cap-end"]').addEventListener("click", () => {
        seg.end = Number(Math.min(getMainDuration(), state.currentTime).toFixed(2));
        renderSegmentsEditor();
        drawCurrentFrame();
      });

      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        state.segments.splice(idx, 1);
        renderSegmentsEditor();
        drawCurrentFrame();
      });

      el.segList.appendChild(card);
    });
  }

  // ---------------------------------------------------------------------------
  // Downloads / Import / Export (JSON & SRT)
  // ---------------------------------------------------------------------------
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function exportProjectJson() {
    const data = {
      project_name: state.projectName || "meu_video",
      input_video: state.sampleInputVideoName || "meu_video.mp4",
      subtitle_mode: state.subtitleMode,
      trim_start: 0.0,
      trim_end: null,
      presets: [state.presetKey],
      segments: state.segments.map((s) => ({
        start: Number(s.start),
        end: Number(s.end),
        fr: s.fr || "",
        pt: s.pt || "",
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    triggerDownload(blob, `legenda_${data.project_name}.json`);
  }

  function exportSrtBilingual() {
    const lines = state.segments.map((s, i) => {
      const txt = [s.fr?.trim(), s.pt?.trim()].filter(Boolean).join("\n");
      return `${i + 1}\n${formatSrtTime(s.start)} --> ${formatSrtTime(s.end)}\n${txt}\n`;
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    triggerDownload(blob, `${state.projectName || "video"}_bilingue.srt`);
  }

  // ---------------------------------------------------------------------------
  // Media Loading
  // ---------------------------------------------------------------------------
  function loadVideoUrl(url, displayName, seekTo = 2.0) {
    return new Promise((resolve, reject) => {
      pausePlayback();
      const v = el.sourceVideo;
      const onLoaded = () => {
        v.removeEventListener("loadedmetadata", onLoaded);
        v.removeEventListener("error", onErr);
        state.videoLoaded = true;
        state.videoDuration = v.duration || 30;
        state.sampleInputVideoName = displayName;
        el.videoInfo.textContent = `Carregado: ${displayName} (${v.videoWidth}×${v.videoHeight}, ${state.videoDuration.toFixed(1)}s)`;
        state.currentTime = Math.min(seekTo, Math.max(0, state.videoDuration - 0.1));
        v.currentTime = state.currentTime;
        el.exportStatus.textContent = "Pronto para pré-visualizar ou exportar o vídeo.";
        v.addEventListener("seeked", () => drawCurrentFrame(), { once: true });
        resolve();
      };
      const onErr = () => {
        v.removeEventListener("loadedmetadata", onLoaded);
        v.removeEventListener("error", onErr);
        reject(new Error("Não foi possível carregar este vídeo."));
      };
      v.addEventListener("loadedmetadata", onLoaded);
      v.addEventListener("error", onErr);
      v.src = url;
      v.load();
    });
  }

  async function loadChristmasExample({ openStudio = false } = {}) {
    if (openStudio) selectTab(el.tabs[1]);
    el.exportStatus.textContent = "Carregando vídeo original de Natal...";
    try {
      const cfgRes = await fetch("config/legenda_natal.json");
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        state.projectName = cfg.project_name || "natal";
        el.projectName.value = state.projectName;
        state.subtitleMode = cfg.subtitle_mode || "bilingual";
        el.subMode.value = state.subtitleMode;
        if (Array.isArray(cfg.segments)) state.segments = cfg.segments;
        renderSegmentsEditor();
      }
      await loadVideoUrl(encodeURI("WhatsApp Video 2026-12-23 at 05.02.12.mp4"), "WhatsApp Video 2026-12-23 at 05.02.12.mp4", 2.2);
    } catch (err) {
      el.exportStatus.textContent = `Erro ao carregar exemplo: ${err.message}`;
    }
  }

  // ---------------------------------------------------------------------------
  // Client-side Video + Audio Export via MediaRecorder
  // ---------------------------------------------------------------------------
  function pickSupportedMime() {
    const candidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const mime of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  function ensureAudioGraph() {
    if (state.exportAudioCtx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const src = ac.createMediaElementSource(el.sourceVideo);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;
    const gain = ac.createGain();
    gain.gain.value = 1.0;
    const dest = ac.createMediaStreamDestination();

    src.connect(comp);
    comp.connect(gain);
    gain.connect(dest);
    gain.connect(ac.destination);

    state.exportAudioCtx = ac;
    state.exportSourceNode = src;
    state.exportCompNode = comp;
    state.exportGainNode = gain;
    state.exportDestNode = dest;
  }

  async function exportRenderedVideo() {
    if (state.isExporting) return;
    if (!window.MediaRecorder || !el.canvas.captureStream) {
      el.exportStatus.textContent = "Seu navegador não suporta gravação de Canvas. Use Chrome/Edge ou baixe o JSON e rode scripts/render_video.py.";
      return;
    }

    const mime = pickSupportedMime();
    const isMp4 = mime.includes("mp4");
    const ext = isMp4 ? "mp4" : "webm";

    state.isExporting = true;
    state.cancelExport = false;
    pausePlayback();
    el.exportDownload.hidden = true;
    el.btnExportVideo.disabled = true;
    el.btnCancelExport.hidden = false;
    el.exportProgress.hidden = false;
    el.exportProgress.value = 0;

    const mainDur = getMainDuration();
    const totalDur = getTotalDuration();

    const stream = el.canvas.captureStream(30);

    // Attach original video audio track if loaded
    if (state.videoLoaded) {
      try {
        ensureAudioGraph();
        if (state.exportAudioCtx) {
          await state.exportAudioCtx.resume();
          state.exportGainNode.gain.value = state.audioBoost ? 2.2 : 1.0;
          state.exportCompNode.ratio.value = state.audioBoost ? 6 : 1;
          for (const track of state.exportDestNode.stream.getAudioTracks()) {
            stream.addTrack(track);
          }
        }
      } catch (e) {
        console.warn("Audio capture fallback:", e);
      }
    }

    const chunks = [];
    const options = mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 160_000 } : { videoBitsPerSecond: 6_000_000 };
    const recorder = new MediaRecorder(stream, options);
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    // Seek video cleanly to 0 before starting recording
    state.currentTime = 0;
    if (state.videoLoaded) {
      el.sourceVideo.currentTime = 0;
      await new Promise((res) => el.sourceVideo.addEventListener("seeked", res, { once: true }));
    }
    renderFrameAt(0);

    recorder.start(250);
    if (state.videoLoaded) {
      await el.sourceVideo.play().catch(() => {});
    }

    const startWall = performance.now();
    let outroWallStart = null;

    await new Promise((resolve) => {
      const step = () => {
        if (state.cancelExport) {
          resolve();
          return;
        }
        if (state.videoLoaded && state.currentTime < mainDur) {
          state.currentTime = el.sourceVideo.ended ? mainDur : el.sourceVideo.currentTime;
          if (el.sourceVideo.ended) state.currentTime = mainDur;
        } else {
          if (outroWallStart == null) outroWallStart = performance.now();
          state.currentTime = mainDur + (performance.now() - outroWallStart) / 1000;
        }

        if (!state.videoLoaded) {
          state.currentTime = (performance.now() - startWall) / 1000;
        }

        const clamped = Math.min(totalDur, state.currentTime);
        renderFrameAt(clamped);

        const pct = Math.min(100, (clamped / totalDur) * 100);
        el.exportProgress.value = pct;
        el.exportStatus.textContent = clamped < mainDur
          ? `Renderizando vídeo + legendas... ${pct.toFixed(0)}%`
          : `Renderizando tela final animada... ${pct.toFixed(0)}%`;

        if (clamped >= totalDur) {
          resolve();
          return;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    if (state.videoLoaded) el.sourceVideo.pause();
    recorder.stop();
    await donePromise;

    state.isExporting = false;
    el.btnExportVideo.disabled = false;
    el.btnCancelExport.hidden = true;

    if (state.cancelExport) {
      el.exportStatus.textContent = "Exportação cancelada.";
      el.exportProgress.hidden = true;
      startAnimationLoop();
      return;
    }

    const blob = new Blob(chunks, { type: mime || "video/webm" });
    const outUrl = URL.createObjectURL(blob);
    const outName = `${state.projectName || "video"}_${state.presetKey}.${ext}`;
    el.exportDownload.href = outUrl;
    el.exportDownload.download = outName;
    el.exportDownload.textContent = `Baixar ${outName} (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`;
    el.exportDownload.hidden = false;
    el.exportProgress.value = 100;
    el.exportStatus.textContent = `Concluído! Arquivo pronto em formato ${ext.toUpperCase()}.`;
    startAnimationLoop();
  }

  // ---------------------------------------------------------------------------
  // Event bindings
  // ---------------------------------------------------------------------------
  el.btnOpenNatal.addEventListener("click", () => loadChristmasExample({ openStudio: true }));
  el.btnLoadSample.addEventListener("click", () => loadChristmasExample({ openStudio: false }));

  el.inputVideo.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (state.videoObjectUrl) URL.revokeObjectURL(state.videoObjectUrl);
    state.videoObjectUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "_").toLowerCase();
    state.projectName = cleanName || "meu_video";
    el.projectName.value = state.projectName;
    try {
      await loadVideoUrl(state.videoObjectUrl, file.name, 0.2);
    } catch (err) {
      el.videoInfo.textContent = err.message;
    }
  });

  el.inputLogo.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      state.logoCanvas = cleanLogoImage(img);
      el.logoInfo.textContent = `Logo personalizada: ${file.name} (${img.naturalWidth}×${img.naturalHeight})`;
      URL.revokeObjectURL(url);
      drawCurrentFrame();
    };
    img.src = url;
  });

  el.preset.addEventListener("change", () => {
    state.presetKey = el.preset.value;
    const p = getActivePreset();
    state.fitMode = p.fit_mode;
    el.fitMode.value = state.fitMode;
    el.previewMeta.textContent = `${p.label} · ${p.width} × ${p.height}`;
    drawCurrentFrame();
  });

  el.fitMode.addEventListener("change", () => {
    state.fitMode = el.fitMode.value;
    drawCurrentFrame();
  });

  el.subMode.addEventListener("change", () => {
    state.subtitleMode = el.subMode.value;
    drawCurrentFrame();
  });

  el.projectName.addEventListener("input", () => {
    state.projectName = el.projectName.value.trim() || "meu_video";
  });

  el.chkAccentBar.addEventListener("change", () => {
    state.showAccentBar = el.chkAccentBar.checked;
    drawCurrentFrame();
  });

  el.chkCornerHandle.addEventListener("change", () => {
    state.showCornerHandle = el.chkCornerHandle.checked;
    drawCurrentFrame();
  });

  el.chkAudioBoost.addEventListener("change", () => {
    state.audioBoost = el.chkAudioBoost.checked;
  });

  el.igHandle.addEventListener("input", () => {
    state.handle = el.igHandle.value.replace(/^@+/, "");
    drawCurrentFrame();
  });

  el.outroDur.addEventListener("input", () => {
    state.outroDur = clamp(Number(el.outroDur.value) || 4.8, 2, 12);
    drawCurrentFrame();
  });

  el.ctaPt.addEventListener("input", () => {
    state.ctaPt = el.ctaPt.value;
    drawCurrentFrame();
  });

  el.ctaFr.addEventListener("input", () => {
    state.ctaFr = el.ctaFr.value;
    drawCurrentFrame();
  });

  el.btnPlayPause.addEventListener("click", () => {
    if (state.isPlaying) pausePlayback();
    else startPlayback();
  });

  el.btnPreviewOutro.addEventListener("click", () => {
    pausePlayback();
    state.currentTime = getMainDuration() + 1.1;
    drawCurrentFrame();
    startAnimationLoop();
  });

  el.btnPreviewRestart.addEventListener("click", () => {
    pausePlayback();
    state.currentTime = 0;
    if (state.videoLoaded) el.sourceVideo.currentTime = 0;
    drawCurrentFrame();
  });

  el.seekSlider.addEventListener("input", () => {
    const t = Number(el.seekSlider.value) || 0;
    state.currentTime = t;
    if (state.videoLoaded && t < getMainDuration()) {
      el.sourceVideo.currentTime = t;
    }
    drawCurrentFrame();
  });

  el.btnAddSeg.addEventListener("click", () => {
    const last = state.segments[state.segments.length - 1];
    const start = last ? Number((last.end + 0.3).toFixed(2)) : 0.5;
    const end = Number((start + 3.0).toFixed(2));
    state.segments.push({ start, end, fr: "Nouvelle phrase", pt: "Nova frase" });
    renderSegmentsEditor();
    drawCurrentFrame();
  });

  el.importSrtFr.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const items = parseSrt(await file.text());
    state.segments = items.map((it, idx) => ({
      start: it.start,
      end: it.end,
      fr: it.text,
      pt: state.segments[idx]?.pt || "",
    }));
    renderSegmentsEditor();
    drawCurrentFrame();
  });

  el.importSrtPt.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const items = parseSrt(await file.text());
    if (state.segments.length === items.length) {
      items.forEach((it, idx) => { state.segments[idx].pt = it.text; });
    } else {
      state.segments = items.map((it) => ({ start: it.start, end: it.end, fr: "", pt: it.text }));
    }
    renderSegmentsEditor();
    drawCurrentFrame();
  });

  el.importJson.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cfg = JSON.parse(await file.text());
      if (cfg.project_name) {
        state.projectName = cfg.project_name;
        el.projectName.value = state.projectName;
      }
      if (cfg.subtitle_mode) {
        state.subtitleMode = cfg.subtitle_mode;
        el.subMode.value = state.subtitleMode;
      }
      if (Array.isArray(cfg.segments)) state.segments = cfg.segments;
      renderSegmentsEditor();
      drawCurrentFrame();
    } catch {
      el.exportStatus.textContent = "Arquivo JSON inválido.";
    }
  });

  el.btnExportJson.addEventListener("click", exportProjectJson);
  el.btnExportSrtBi.addEventListener("click", exportSrtBilingual);
  el.btnExportVideo.addEventListener("click", exportRenderedVideo);
  el.btnCancelExport.addEventListener("click", () => { state.cancelExport = true; });

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------
  async function init() {
    // Load brand.json if reachable
    try {
      const bRes = await fetch("config/brand.json");
      if (bRes.ok) {
        const b = await bRes.json();
        state.brand = { ...DEFAULT_BRAND, ...b, presets: { ...DEFAULT_BRAND.presets, ...(b.presets || {}) } };
        state.handle = b.instagram_handle || state.handle;
        state.ctaPt = b.outro?.cta_pt || state.ctaPt;
        state.ctaFr = b.outro?.cta_fr || state.ctaFr;
        state.outroDur = b.outro?.duration_sec || state.outroDur;
        state.transDur = b.outro?.transition_sec || state.transDur;
        el.igHandle.value = state.handle;
        el.ctaPt.value = state.ctaPt;
        el.ctaFr.value = state.ctaFr;
        el.outroDur.value = String(state.outroDur);
      }
    } catch {
      // Fallback to built-in defaults
    }

    // Load clean logo image
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";
    logoImg.onload = () => {
      state.logoCanvas = cleanLogoImage(logoImg);
      drawCurrentFrame();
    };
    logoImg.src = "assets/logo_clean.png";

    renderSegmentsEditor();
    drawCurrentFrame();

    // Deep link from PWA shortcuts (?tab=studio or ?tab=downloads)
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get("tab");
    if (requestedTab === "studio") {
      selectTab(el.tabs[1]);
    } else if (requestedTab === "downloads") {
      selectTab(el.tabs[0]);
    }

    initPwa();
  }

  // ---------------------------------------------------------------------------
  // PWA: Service Worker, Install Prompt, Offline Banner & Update Toast
  // ---------------------------------------------------------------------------
  function initPwa() {
    const installBtn = $("btn-install-app");
    const offlineBanner = $("offline-banner");
    const toast = $("app-toast");
    const toastMsg = $("app-toast-msg");
    const toastAction = $("app-toast-action");
    const toastClose = $("app-toast-close");
    const iosDialog = $("ios-install-dialog");
    const iosDialogClose = $("ios-dialog-close");

    let toastTimer = null;
    function showToast(message, { actionLabel = null, onAction = null, duration = 6000 } = {}) {
      if (!toast || !toastMsg) return;
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      toastMsg.textContent = message;
      if (actionLabel && typeof onAction === "function" && toastAction) {
        toastAction.textContent = actionLabel;
        toastAction.hidden = false;
        toastAction.onclick = () => {
          toast.hidden = true;
          onAction();
        };
      } else if (toastAction) {
        toastAction.hidden = true;
        toastAction.onclick = null;
      }
      toast.hidden = false;
      if (duration > 0) {
        toastTimer = setTimeout(() => {
          toast.hidden = true;
        }, duration);
      }
    }

    toastClose?.addEventListener("click", () => {
      if (toast) toast.hidden = true;
      if (toastTimer) clearTimeout(toastTimer);
    });

    // Offline / online indicator
    const syncOnlineStatus = () => {
      if (!offlineBanner) return;
      offlineBanner.hidden = navigator.onLine !== false;
    };
    window.addEventListener("online", () => {
      syncOnlineStatus();
      showToast("Conexão restabelecida.", { duration: 3500 });
    });
    window.addEventListener("offline", syncOnlineStatus);
    syncOnlineStatus();

    // Standalone detection
    const isStandalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    const isIosSafari = () => {
      const ua = navigator.userAgent || "";
      const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
      return isIos && isSafari;
    };

    // Standard Chromium install prompt (beforeinstallprompt)
    let deferredPrompt = null;
    if (installBtn) {
      if (!isStandalone() && isIosSafari()) {
        installBtn.hidden = false;
      }

      window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        deferredPrompt = event;
        if (!isStandalone()) installBtn.hidden = false;
      });

      installBtn.addEventListener("click", async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try {
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === "accepted") {
              installBtn.hidden = true;
            }
          } catch {
            // User dismissed or browser aborted prompt
          }
          deferredPrompt = null;
        } else if (isIosSafari() && iosDialog && typeof iosDialog.showModal === "function") {
          iosDialog.showModal();
        }
      });

      window.addEventListener("appinstalled", () => {
        deferredPrompt = null;
        installBtn.hidden = true;
        showToast("F3N Studio instalado com sucesso!", { duration: 4500 });
      });
    }

    iosDialogClose?.addEventListener("click", () => iosDialog?.close());
    iosDialog?.addEventListener("click", (e) => {
      if (e.target === iosDialog) iosDialog.close();
    });

    // Register Service Worker on http/https origins
    const canUseSw =
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");

    if (canUseSw) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("./sw.js", { scope: "./" })
          .then((reg) => {
            if (reg.waiting && navigator.serviceWorker.controller) {
              showToast("Nova versão disponível.", {
                actionLabel: "Atualizar",
                duration: 0,
                onAction: () => reg.waiting?.postMessage({ type: "SKIP_WAITING" }),
              });
            }
            reg.addEventListener("updatefound", () => {
              const worker = reg.installing;
              if (!worker) return;
              worker.addEventListener("statechange", () => {
                if (worker.state === "installed" && navigator.serviceWorker.controller) {
                  showToast("Nova versão do Studio disponível.", {
                    actionLabel: "Atualizar",
                    duration: 0,
                    onAction: () => worker.postMessage({ type: "SKIP_WAITING" }),
                  });
                }
              });
            });
          })
          .catch(() => {
            // SW registration failed (e.g. restricted context)
          });

        let refreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      });
    }
  }

  init();
})();
