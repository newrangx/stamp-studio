/* 도장 만들기 · 직인 스타일 스튜디오
 * 글자 → 실시간 SVG(사각형/동그라미 × 5가지 스타일) → 투명 PNG(1024px 고정) / SVG 저장
 * SVG 하나(필터: feTurbulence + feDisplacementMap + 스페클 + 번짐)로 미리보기·저장 공유
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CERT_URL = 'https://newrangx.github.io/mini-cert-studio/';
  const STD_MM = 15;          // 도장 크기는 표준 15mm 하나로 고정
  const PNG_PX = 1024;        // PNG 저장 크기 고정
  const OLD_FONT_URL = 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_20-04@1.0/ChosunGs.woff';

  /* ── 글꼴 (모두 상업용 무료) ── */
  const FONTS = {
    gugi:      { family:'Gugi',        google:'Gugi',                  weight:0,   mul:1.00, stack:"'Gugi','Jua',sans-serif" },
    jua:       { family:'Jua',         google:'Jua',                   weight:0,   mul:0.98, stack:"'Jua','Gugi',sans-serif" },
    notosans:  { family:'Noto Sans KR',google:'Noto+Sans+KR:wght@900', weight:900, mul:0.92, stack:"'Noto Sans KR','Pretendard',sans-serif" },
    hahmlet:   { family:'Hahmlet',     google:'Hahmlet:wght@900',      weight:900, mul:0.93, stack:"'Hahmlet','Noto Serif KR',serif" },
    chosun:    { family:'ChosunGs',    google:null,                    weight:0,   mul:1.08, stack:"'ChosunGs','Hahmlet',serif", local:true },
  };

  /* ── 디자인 스타일 5종 ── */
  const STYLES = [
    { id:'hand',     name:'손도장',      desc:'굵고 귀여운 지글지글', font:'gugi',      stroke:9, border:4.8, rough:60, speck:44, bleed:36, ink:'#E5190F', radius:18, jitter:1.5, rtl:false },
    { id:'modern',   name:'기본 직인',   desc:'깔끔한 고딕',          font:'notosans',  stroke:2, border:5.4, rough:14, speck:12, bleed:10, ink:'#D6281F', radius:9,  jitter:0,   rtl:false },
    { id:'old',      name:'옛날 도장',   desc:'궁서체 · 오른→왼 세로열', font:'chosun',  stroke:6, border:6.6, rough:60, speck:44, bleed:28, ink:'#C4161C', radius:3,  jitter:0,   rtl:true  },
    { id:'official', name:'관인 · 법인', desc:'두 줄 테두리 · 반듯한 명조', font:'hahmlet', stroke:3, border:5.2, rough:10, speck:8,  bleed:8,  ink:'#C8102E', radius:0,  jitter:0,   rtl:false, double:true },
    { id:'cute',     name:'동글 손글씨', desc:'주아 · 캐주얼',        font:'jua',       stroke:8, border:5.2, rough:46, speck:26, bleed:34, ink:'#E2451C', radius:24, jitter:4,   rtl:false },
  ];
  const styleOf = (id) => STYLES.find(s => s.id === id) || STYLES[0];
  const SHAPES = { square:'사각형', circle:'동그라미' };

  const initStyle = styleOf('hand');
  const state = {
    text: '당근서비스',
    grid: 'auto',
    shape: 'square',
    style: initStyle.id,
    ink: initStyle.ink,
    inkTouched: false,
    stroke: initStyle.stroke,
    border: initStyle.border,
    rough: initStyle.rough,
    speck: initStyle.speck,
    bleed: initStyle.bleed,
    seed: 7,
  };

  /* ── 글자 배치 ── */
  function autoGrid(n, shape) {
    if (n <= 1) return [1, 1];
    if (shape === 'circle') {
      if (n <= 3) return [1, n];       // 동그라미: 2~3자는 가로 한 줄
      if (n === 4) return [2, 2];
      if (n <= 6) return [2, 3];
      if (n <= 9) return [3, 3];
      if (n <= 12) return [3, 4];
    } else {
      if (n <= 3) return [n, 1];       // 사각형: 2~3자는 세로 한 줄
      if (n === 4) return [2, 2];
      if (n <= 6) return [2, 3];       // 5~6자: 2줄 × 3자
      if (n <= 9) return [3, 3];
      if (n <= 12) return [3, 4];
    }
    const cols = Math.ceil(Math.sqrt(n));
    return [Math.ceil(n / cols), cols];
  }
  function distribute(chars, rows) {
    rows = Math.max(1, Math.min(rows, chars.length || 1));
    const n = chars.length;
    const base = Math.floor(n / rows), rem = n % rows;
    const lines = [];
    let i = 0;
    for (let r = 0; r < rows; r++) {
      const k = base + (r < rem ? 1 : 0);
      lines.push(chars.slice(i, i + k)); i += k;
    }
    return lines;
  }

  /* c: { text, grid, shape, rtl } */
  function layout(c) {
    const raw = String(c.text || '').replace(/\r/g, '');
    const manual = raw.includes('\n');
    const chars = [...raw.replace(/\s+/g, '')];
    let rows, cols, mode, lines = null;
    if (manual) {
      const rawLines = raw.split('\n').map(s => [...s.replace(/\s+/g, '')]);
      rows = Math.max(1, rawLines.length);
      cols = Math.max(1, ...rawLines.map(l => l.length));
      lines = rawLines;
      if (c.grid !== 'auto') { const g = c.grid.split('x').map(Number); rows = g[0]; cols = g[1]; mode = 'grid'; }
      else mode = 'manual';
    } else {
      let r, k;
      [r, k] = autoGrid(chars.length, c.shape);
      if (c.grid !== 'auto') { const g = c.grid.split('x').map(Number); r = g[0]; k = g[1]; mode = 'grid'; }
      else mode = 'auto';
      rows = Math.max(1, r); cols = Math.max(1, k);
    }
    const items = [];
    if (lines) {
      lines.slice(0, rows).forEach((line, r) => {
        const l = line.slice(0, cols);
        const startC = (cols - l.length) / 2;
        l.forEach((chr, i) => items.push({ chr, r, c: startC + i }));
      });
    } else if (c.rtl) {
      // 전통 인장 배치: 세로 열, 오른쪽 → 왼쪽
      const n = Math.min(chars.length, rows * cols);
      for (let i = 0; i < n; i++) {
        items.push({ chr: chars[i], r: i % rows, c: cols - 1 - Math.floor(i / rows) });
      }
    } else {
      const dist = distribute(chars, rows);
      dist.slice(0, rows).forEach((line, r) => {
        const l = line.slice(0, cols);
        const startC = (cols - l.length) / 2;
        l.forEach((chr, i) => items.push({ chr, r, c: startC + i }));
      });
    }
    return { items, rows, cols, mode, count: items.length };
  }

  /* ── 도형·글자 영역 ── */
  function borderMetrics(c) {
    const T = c.border;
    if (!c.double) return { T, innerT: 0, gap: 0 };
    return { T, innerT: Math.max(0.9, T * 0.28), gap: 1.5 };
  }
  function geometry(c, lay) {
    const T = c.border, m = 1.2;
    const { innerT, gap } = borderMetrics(c);
    if (c.shape === 'circle') {
      const R = 48 - T - (c.double ? gap + innerT + 0.8 : 0);
      if (lay.rows === 1) {
        return { x0: 50 - R * 0.84, y0: 50 - R * 0.54, x1: 50 + R * 0.84, y1: 50 + R * 0.54 };
      }
      const half = R * (lay.rows <= 2 ? 0.72 : 0.64);
      return { x0: 50 - half, y0: 50 - half, x1: 50 + half, y1: 50 + half };
    }
    const pad = c.double ? gap + innerT + 0.9 : 1.0;
    return { x0: m + T + pad, y0: m + T + pad, x1: 100 - m - T - pad, y1: 100 - m - T - pad };
  }
  function shapeMarkup(c) {
    const T = c.border, m = 1.2, sw = T.toFixed(2), ink = c.ink;
    const { innerT, gap } = borderMetrics(c);
    if (c.shape === 'circle') {
      let s = `<circle cx="50" cy="50" r="${(48 - T / 2).toFixed(2)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
      if (c.double) {
        const rin = 48 - T - gap - innerT / 2;
        s += `<circle cx="50" cy="50" r="${rin.toFixed(2)}" fill="none" stroke="${ink}" stroke-width="${innerT.toFixed(2)}"/>`;
      }
      return s;
    }
    const rx = c.radius;
    const s = 100 - 2 * m - T;
    let out = `<rect x="${(m + T / 2).toFixed(2)}" y="${(m + T / 2).toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${rx}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    if (c.double) {
      const ins = m + T + gap, sz = 100 - 2 * ins;
      out += `<rect x="${ins.toFixed(2)}" y="${ins.toFixed(2)}" width="${sz.toFixed(2)}" height="${sz.toFixed(2)}" rx="${Math.max(0, rx - gap * 0.6).toFixed(2)}" fill="none" stroke="${ink}" stroke-width="${innerT.toFixed(2)}"/>`;
    }
    return out;
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function rnd(i, seed) {
    const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function textMarkup(c, lay, g) {
    const cw = (g.x1 - g.x0) / lay.cols, ch = (g.y1 - g.y0) / lay.rows;
    const f = c.font;
    const fs = Math.min(cw, ch) * 0.95 * f.mul;
    const sw = (c.stroke / 100) * fs;
    let out = '';
    lay.items.forEach((it, i) => {
      const cx = g.x0 + (it.c + 0.5) * cw;
      const cy = g.y0 + (it.r + 0.5) * ch;
      let tr = '';
      if (c.jitter) {
        const ang = (rnd(i, c.seed) * 2 - 1) * c.jitter;
        const dx = (rnd(i + 50, c.seed) * 2 - 1) * c.jitter * 0.35;
        const dy = (rnd(i + 90, c.seed) * 2 - 1) * c.jitter * 0.35;
        tr = ` transform="rotate(${ang.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)}) translate(${dx.toFixed(2)} ${dy.toFixed(2)})"`;
      }
      // paint-order는 쓰지 않음: Chrome에서 변형(rotate)된 텍스트 + paint-order 조합 시 가는 잔상 줄이 그려지는 버그가 있음 (fill·stroke 같은 색이라 모양 차이 없음)
      out += `<text x="${cx.toFixed(2)}" y="${cy.toFixed(2)}" font-family="${c.fam}" font-size="${fs.toFixed(2)}"${f.weight ? ` font-weight="${f.weight}"` : ''} text-anchor="middle" dominant-baseline="central" stroke="${c.ink}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"${tr}>${esc(it.chr)}</text>`;
    });
    return out;
  }

  /* ── 손도장 질감 필터 (feTurbulence + feDisplacementMap + 스페클 + 번짐) ── */
  function filterDefs(fid, c) {
    const wob = (c.rough / 100) * 4.6;
    const spk = c.speck / 100;
    const bleed = (c.bleed / 100) * 0.55;
    const seed = c.seed;
    let s = `<filter id="${fid}" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">`;
    let cur = 'SourceGraphic', n = 0;
    const nx = () => `${fid}-s${++n}`;
    if (wob > 0.02) {
      const r1 = nx(), r2 = nx();
      s += `<feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="${seed}" result="${fid}-w1"/>`;
      s += `<feDisplacementMap in="${cur}" in2="${fid}-w1" scale="${wob.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${r1}"/>`;
      s += `<feTurbulence type="fractalNoise" baseFrequency="0.34" numOctaves="1" seed="${seed + 13}" result="${fid}-w2"/>`;
      s += `<feDisplacementMap in="${r1}" in2="${fid}-w2" scale="${(wob * 0.36).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${r2}"/>`;
      cur = r2;
    }
    if (spk > 0.01) {
      const t = 0.222 + spk * 0.14;            // alpha' = 24*(R - t) → 희끄무레 구멍
      const r1 = nx(), r2 = nx();
      s += `<feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="${seed + 5}" result="${fid}-g"/>`;
      s += `<feColorMatrix in="${fid}-g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  24 0 0 0 ${(-24 * t).toFixed(2)}" result="${r1}"/>`;
      s += `<feComposite in="${cur}" in2="${r1}" operator="in" result="${r2}"/>`;
      cur = r2;
    }
    if (bleed > 0.02) {
      const r1 = nx(), r2 = nx();
      s += `<feGaussianBlur in="${cur}" stdDeviation="${bleed.toFixed(2)}" result="${r1}"/>`;
      s += `<feComponentTransfer in="${r1}" result="${r2}"><feFuncA type="linear" slope="1.7" intercept="-0.2"/></feComponentTransfer>`;
      cur = r2;
    }
    if (n === 0) s += `<feOffset in="SourceGraphic" dx="0" dy="0"/>`;
    s += `</filter>`;
    return s;
  }

  function buildSvg(c, { suffix = 'p', embed = null, px = null } = {}) {
    const f = c.font;
    const lay = layout(c);
    const g = geometry(c, lay);
    const fam = embed ? "'StampEmbed', serif" : f.stack;
    const style = embed
      ? `<style>@font-face{font-family:'StampEmbed';font-weight:${f.weight || 400};src:url(data:font/${embed.fmt};base64,${embed.b64}) format('${embed.fmt}');}</style>`
      : '';
    const dim = px ? ` width="${px}" height="${px}"` : '';
    const fid = 'ink-' + suffix;
    const cc = { ...c, fam };
    const label = lay.items.map(i => i.chr).join('') || '도장';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${dim} role="img" aria-label="${esc(label)}">\n<defs>${style}${filterDefs(fid, cc)}</defs>\n<g filter="url(#${fid})" fill="${cc.ink}">\n${shapeMarkup(cc)}\n${textMarkup(cc, lay, g)}\n</g>\n</svg>`;
  }

  /* ── 설정 객체 만들기 ── */
  function cfgFrom(styleId, text, grid, shape, ink, seed, use) {
    const st = styleOf(styleId), f = FONTS[st.font];
    return {
      style: st, font: f, text, grid, shape, ink, seed,
      stroke: use.stroke, border: use.border, rough: use.rough, speck: use.speck, bleed: use.bleed,
      radius: st.radius, jitter: st.jitter, rtl: st.rtl, double: !!st.double, fam: f.stack,
    };
  }
  function cfg(styleId, live) {
    const st = styleOf(styleId || state.style);
    const use = live ? state : st;
    return cfgFrom(st.id, state.text, state.grid, state.shape, state.ink, state.seed, use);
  }
  function cfgFromState(s) {
    return cfgFrom(s.style, s.text, s.grid, s.shape, s.ink, s.seed, s);
  }

  /* ── 렌더 ── */
  const bigEl = $('stampBig');
  let uid = 0;   // 매 렌더마다 필터 id를 새로 발급 (같은 id 재사용 시 브라우저 캐시로 생기는 잔상 방지)
  // innerHTML로 넣은 SVG + transform 텍스트는 Chrome 첫 페인트에 가는 잔상 줄이 생길 수 있음.
  // 다음 프레임에 transform을 뺸뒀다가 다시 붙여 레이아웃 캐시를 새로 만든다.
  function paintFix(root) {
    if (!root) return;
    requestAnimationFrame(() => {
      const list = [...root.querySelectorAll('text[transform]')];
      if (!list.length) return;
      const vals = list.map(t => t.getAttribute('transform'));
      list.forEach(t => t.removeAttribute('transform'));
      requestAnimationFrame(() => {
        list.forEach((t, i) => { if (t.isConnected) t.setAttribute('transform', vals[i]); });
      });
    });
  }
  function render() {
    const c = cfg(state.style, true);
    const lay = layout(c);
    bigEl.innerHTML = buildSvg(c, { suffix: 'p' + (++uid) });
    paintFix(bigEl);
    const gridTxt = `${lay.rows}줄 × ${lay.cols}자`;
    const chip = $('gridChip');
    if (lay.mode === 'manual') chip.textContent = `직접 줄바꿈 · ${lay.rows}줄`;
    else if (lay.mode === 'grid') chip.textContent = `선택 격자 · ${gridTxt}`;
    else chip.textContent = `자동 격자 · ${gridTxt}`;
    $('stageGrid').textContent = gridTxt;
    $('stageInfo').textContent = `· ${SHAPES[state.shape]} · ${c.style.name} · 표준 ${STD_MM}mm`;
    renderThumbs();
  }

  function renderThumbs() {
    STYLES.forEach(st => {
      const b = document.querySelector(`#styleGrid [data-style="${st.id}"]`);
      if (!b) return;
      const on = st.id === state.style;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const th = b.querySelector('.th');
      th.innerHTML = buildSvg(cfg(st.id, on), { suffix: 't-' + st.id + '-' + (++uid) });
      paintFix(th);
    });
  }

  function buildStyleButtons() {
    const grid = $('styleGrid');
    grid.innerHTML = '';
    STYLES.forEach(st => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'style-b'; b.dataset.style = st.id;
      b.title = `${st.name} — ${st.desc}`;
      b.innerHTML = `<span class="th" aria-hidden="true"></span><span class="nm">${st.name}</span><em class="ds">${st.desc}</em>`;
      b.addEventListener('click', () => selectStyle(st.id));
      grid.appendChild(b);
    });
  }

  function selectStyle(id) {
    const st = styleOf(id);
    if (state.style === id) return;
    state.style = id;
    state.stroke = st.stroke; state.border = st.border; state.rough = st.rough;
    state.speck = st.speck; state.bleed = st.bleed;
    if (!state.inkTouched) state.ink = st.ink;
    syncUI(); render();
    if (st.font === 'chosun') loadOldFont().catch(() => {});
  }

  /* ── 글꼴 서브셋 내장 (PNG·SVG 저장용) ── */
  const fontCache = new Map();
  function b64(buf) {
    const bytes = new Uint8Array(buf); let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }

  let oldFontBuf = null, oldFontLoading = null;
  function loadOldFont() {
    if (oldFontBuf) return Promise.resolve(oldFontBuf);
    if (oldFontLoading) return oldFontLoading;
    oldFontLoading = fetch(OLD_FONT_URL)
      .then(r => { if (!r.ok) throw new Error('글꼴 응답 ' + r.status); return r.arrayBuffer(); })
      .then(async buf => {
        oldFontBuf = buf;
        try {
          const face = new FontFace('ChosunGs', buf);
          await face.load();
          document.fonts.add(face);
        } catch (_) {}
        oldFontLoading = null;
        render();
        return buf;
      })
      .catch(err => { oldFontLoading = null; throw err; });
    return oldFontLoading;
  }

  function charsForEmbed(c) {
    const set = new Set();
    layout(c).items.forEach(it => set.add(it.chr));
    set.add(' ');
    return [...set].join('');
  }

  async function getEmbed(c) {
    const f = c.font;
    if (f.local) {
      try {
        const buf = await loadOldFont();
        return { b64: b64(buf), fmt: 'woff' };
      } catch (_) {
        throw new Error('옛날 도장 글꼴을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    }
    const chars = charsForEmbed(c);
    const key = f.google + '|' + chars;
    if (fontCache.has(key)) return fontCache.get(key);
    const url = 'https://fonts.googleapis.com/css2?family=' + f.google + '&text=' + encodeURIComponent(chars) + '&display=swap';
    const res = await fetch(url);
    if (!res.ok) throw new Error('글꼴 요청 실패');
    const css = await res.text();
    const m = css.match(/url\((https:[^)]+)\)/);
    if (!m) throw new Error('글꼴 주소 없음');
    const buf = await (await fetch(m[1])).arrayBuffer();
    const out = { b64: b64(buf), fmt: 'woff2' };
    fontCache.set(key, out);
    return out;
  }

  async function exportSvgString(c, px = null) {
    const embed = await getEmbed(c);
    return buildSvg(c, { suffix: 'e', embed, px });
  }

  async function svgToPngBlob(svgStr, px) {
    const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('SVG 렌더 실패'));
        img.src = url;
      });
      const c = document.createElement('canvas'); c.width = px; c.height = px;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, px, px);
      ctx.drawImage(img, 0, 0, px, px);
      return await new Promise(r => c.toBlob(r, 'image/png'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const safeName = (text) => (String(text || '').replace(/\s+/g, '').slice(0, 12) || '도장').replace(/[\\/:*?"<>|]/g, '');
  const fileTag = (st) => st.name.replace(/\s+/g, '').replace(/·/g, '-');

  /* ── 저장 버튼 ── */
  let busy = false;
  async function savePng() {
    if (busy) return; busy = true;
    const c = cfg(state.style, true);
    try {
      const svg = await exportSvgString(c, PNG_PX);
      const blob = await svgToPngBlob(svg, PNG_PX);
      if (!blob) throw new Error('PNG 변환 실패');
      download(blob, `도장_${safeName(state.text)}_${fileTag(c.style)}.png`);
      toast(`투명 PNG 저장 — ${PNG_PX}×${PNG_PX}px`);
      addRecent();
    } catch (e) { toast('저장 실패: ' + (e.message || e)); }
    busy = false;
  }
  async function saveSvg() {
    if (busy) return; busy = true;
    const c = cfg(state.style, true);
    try {
      const svg = await exportSvgString(c);
      download(new Blob([svg], { type: 'image/svg+xml' }), `도장_${safeName(state.text)}_${fileTag(c.style)}.svg`);
      toast('SVG 저장 — 글꼴이 안에 들어 있어 어디서나 같은 모양');
    } catch (e) { toast('저장 실패: ' + (e.message || e)); }
    busy = false;
  }
  async function sendToCert() {
    if (busy) return; busy = true;
    const c = cfg(state.style, true);
    try {
      const svg = await exportSvgString(c, PNG_PX);
      const blob = await svgToPngBlob(svg, PNG_PX);
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      try { localStorage.setItem('nr_stamp_last_png', dataUrl); } catch (_) { throw new Error('저장 공간 부족'); }
      addRecent();
      toast('저장 완료 — 미니 상장 생성기로 이동합니다…');
      setTimeout(() => { window.location.href = CERT_URL; }, 700);
    } catch (e) { toast('저장 실패: ' + (e.message || e)); busy = false; }
  }

  /* ── 최근 만든 도장 (설정만 저장하고 미리보기는 SVG로 즉시 렌더) ── */
  const RECENT_KEY = 'nr_stamp_recent';
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  function sanitizeState(s) {
    const out = { ...state };
    if (!s || typeof s !== 'object') return out;
    if (typeof s.text === 'string') out.text = s.text;
    if (typeof s.grid === 'string') out.grid = s.grid;
    out.shape = (s.shape === 'circle' || s.shape === 'ellipse') ? 'circle' : 'square';
    out.style = STYLES.some(x => x.id === s.style) ? s.style : 'hand';
    const st = styleOf(out.style);
    out.stroke = num(s.stroke, st.stroke);
    out.border = num(s.border, st.border);
    out.rough = num(s.rough, st.rough);
    out.speck = num(s.speck, st.speck);
    out.bleed = num(s.bleed, st.bleed);
    out.ink = (typeof s.ink === 'string' && /^#[0-9a-f]{6}$/i.test(s.ink)) ? s.ink : st.ink;
    out.seed = num(s.seed, 7);
    out.inkTouched = true;
    return out;
  }
  function readRecent() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }
  function addRecent() {
    try {
      const list = readRecent();
      const snap = { text: state.text, grid: state.grid, shape: state.shape, style: state.style, ink: state.ink,
        stroke: state.stroke, border: state.border, rough: state.rough, speck: state.speck, bleed: state.bleed, seed: state.seed };
      const sig = JSON.stringify(snap);
      const kept = list.filter(it => JSON.stringify(sanitizeState(it.s)) !== sig);
      kept.unshift({ s: snap });
      localStorage.setItem(RECENT_KEY, JSON.stringify(kept.slice(0, 6)));
      renderRecent();
    } catch (_) {}
  }
  function renderRecent() {
    const list = readRecent();
    const wrap = $('recentWrap'), row = $('recentRow');
    wrap.hidden = !list.length;
    row.innerHTML = '';
    list.slice(0, 6).forEach((it, i) => {
      const s = sanitizeState(it.s);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'recent-item'; b.title = '이 설정 불러오기';
      b.setAttribute('aria-label', `최근 도장 불러오기: ${s.text}`);
      b.innerHTML = buildSvg(cfgFromState(s), { suffix: 'r' + i + '-' + (++uid) });
      paintFix(b);
      b.addEventListener('click', () => {
        Object.assign(state, sanitizeState(it.s));
        if (styleOf(state.style).font === 'chosun') loadOldFont().catch(() => {});
        syncUI(); render();
        toast('최근 도장 설정을 불러왔습니다.');
      });
      row.appendChild(b);
    });
  }

  /* ── UI 동기화 ── */
  function syncUI() {
    $('stampText').value = state.text;
    $('gridSel').value = state.grid;
    document.querySelectorAll('#shapeGrid .shape-b').forEach(b => {
      const on = b.dataset.shape === state.shape;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('stroke').value = state.stroke; $('strokeVal').textContent = Math.round(state.stroke) + '%';
    $('border').value = state.border; $('borderVal').textContent = (+state.border).toFixed(1) + '%';
    $('rough').value = state.rough; $('roughVal').textContent = Math.round(state.rough) + '%';
    $('speck').value = state.speck; $('speckVal').textContent = Math.round(state.speck) + '%';
    $('bleed').value = state.bleed; $('bleedVal').textContent = Math.round(state.bleed) + '%';
    $('inkColor').value = /^#[0-9a-f]{6}$/i.test(state.ink) ? state.ink : '#E5190F';
    document.querySelectorAll('#inkPresets .ink-sw').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === String(state.ink).toLowerCase()));
    autoGrow();
  }
  function autoGrow() {
    const ta = $('stampText');
    ta.style.height = 'auto';
    ta.style.height = Math.min(120, Math.max(52, ta.scrollHeight)) + 'px';
  }

  /* ── 이벤트 ── */
  function bind() {
    $('stampText').addEventListener('input', e => { state.text = e.target.value; autoGrow(); render(); });
    $('examples').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      state.text = b.dataset.t; $('stampText').value = state.text; state.grid = 'auto'; $('gridSel').value = 'auto'; autoGrow(); render();
    });
    $('gridSel').addEventListener('change', e => { state.grid = e.target.value; render(); });

    document.querySelectorAll('#shapeGrid .shape-b').forEach(b => b.addEventListener('click', () => {
      state.shape = b.dataset.shape;
      document.querySelectorAll('#shapeGrid .shape-b').forEach(x => {
        const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    }));

    $('stroke').addEventListener('input', e => { state.stroke = +e.target.value; $('strokeVal').textContent = Math.round(state.stroke) + '%'; render(); });
    $('border').addEventListener('input', e => { state.border = +e.target.value; $('borderVal').textContent = (+state.border).toFixed(1) + '%'; render(); });
    $('rough').addEventListener('input', e => { state.rough = +e.target.value; $('roughVal').textContent = Math.round(state.rough) + '%'; render(); });
    $('speck').addEventListener('input', e => { state.speck = +e.target.value; $('speckVal').textContent = Math.round(state.speck) + '%'; render(); });
    $('bleed').addEventListener('input', e => { state.bleed = +e.target.value; $('bleedVal').textContent = Math.round(state.bleed) + '%'; render(); });
    $('reseed').addEventListener('click', () => { state.seed = Math.floor(Math.random() * 900) + 10; render(); toast('질감 무늬를 새로 뽑았습니다.'); });

    document.querySelectorAll('#inkPresets .ink-sw').forEach(b => b.addEventListener('click', () => {
      state.ink = b.dataset.c; state.inkTouched = true;
      syncUI(); render();
    }));
    $('inkColor').addEventListener('input', e => {
      state.ink = e.target.value; state.inkTouched = true;
      document.querySelectorAll('#inkPresets .ink-sw').forEach(x => x.classList.remove('on'));
      render();
    });

    $('savePng').addEventListener('click', savePng);
    $('saveSvg').addEventListener('click', saveSvg);
    $('sendCert').addEventListener('click', sendToCert);

    $('themeBtn').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('nr_theme', next); } catch (_) {}
    });
  }

  let toastT = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  let renderTimer = 0;
  function scheduleRender(delay) {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(render, delay);
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem('nr_theme'); } catch (_) {}
    document.documentElement.dataset.theme = saved === 'dark' ? 'dark' : 'light';
  }

  initTheme();
  buildStyleButtons();
  bind();
  syncUI();
  render();
  renderRecent();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleRender(60));
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => scheduleRender(180));
  setTimeout(() => { loadOldFont().catch(() => {}); }, 400);
})();
