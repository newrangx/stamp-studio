/* 도장 만들기 · 직인 시안 스튜디오
 * 입력 → 즉시 SVG(필터: feTurbulence + feDisplacementMap) 재생성
 * SVG 하나로 미리보기 / SVG 저장 / PNG(글꼴 서브셋 내장 후 래스터화) 저장
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CERT_URL = 'https://newrangx.github.io/mini-cert-studio/';

  /* ── 서체 ── */
  const FONTS = [
    { id:'gugi',     label:'구기 · 굵고 둥근 손맛 (기본)',     family:'Gugi',          google:'Gugi',                 mul:1.0,  strokeDef:8 },
    { id:'bagel',    label:'베이글팻원 · 동글동글 아주 굵게', family:'Bagel Fat One',  google:'Bagel+Fat+One',        mul:0.86, strokeDef:3 },
    { id:'jua',      label:'주아 · 둥근 귀여운 고딕',         family:'Jua',            google:'Jua',                  mul:1.0,  strokeDef:7 },
    { id:'blackhan', label:'블랙한산스 · 힘 있는 굵은 고딕',   family:'Black Han Sans', google:'Black+Han+Sans',       mul:0.92, strokeDef:2 },
    { id:'dohyeon',  label:'도현 · 단단한 고딕',              family:'Do Hyeon',       google:'Do+Hyeon',             mul:1.02, strokeDef:5 },
    { id:'dongle',   label:'동글 · 가늘고 귀여운 손글씨',      family:'Dongle',         google:'Dongle:wght@700',      weight:700, mul:1.3,  strokeDef:9 },
    { id:'gaegu',    label:'개구 · 삐뚤빼뚤 손글씨',          family:'Gaegu',          google:'Gaegu:wght@700',       weight:700, mul:1.26, strokeDef:7 },
    { id:'notoserif',label:'노토 명조 · 정석 명조 굵게',       family:'Noto Serif KR',  google:'Noto+Serif+KR:wght@900', weight:900, mul:1.0, strokeDef:5 },
    { id:'nanummy',  label:'나눔명조 · 명조 굵게',            family:'Nanum Myeongjo', google:'Nanum+Myeongjo:wght@800', weight:800, mul:1.0, strokeDef:4 },
  ];
  const FONT = (id) => FONTS.find(f => f.id === id) || FONTS[0];

  const SHAPES = { round:'둥근 사각', square:'각진 사각', circle:'원형', ellipse:'타원형' };

  const state = {
    text: '당근서비스',
    grid: 'auto',
    shape: 'round',
    radius: 14,
    border: 4.6,
    font: 'gugi',
    stroke: 8,
    ink: '#E5190F',
    rough: 55, speck: 45, bleed: 35,
    seed: 7,
    size: 15,
  };

  /* ── 글자 배치 ── */
  function autoGrid(n) {
    if (n <= 1) return [1, 1];
    if (n <= 3) return [n, 1];       // 2~3자: 세로 한 줄
    if (n === 4) return [2, 2];
    if (n <= 6) return [2, 3];       // 5~6자: 2줄 × 3자 (위 3, 아래 2~3)
    if (n <= 9) return [3, 3];
    if (n <= 12) return [3, 4];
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
  function layout() {
    const raw = state.text.replace(/\r/g, '');
    const manual = raw.includes('\n');
    let lines, rows, cols, mode;
    if (manual) {
      lines = raw.split('\n').map(s => [...s.replace(/\s+/g, '')]);
      rows = lines.length;
      cols = Math.max(1, ...lines.map(l => l.length));
      if (state.grid !== 'auto') { const [r, c] = state.grid.split('x').map(Number); rows = r; cols = c; mode = 'grid'; }
      else mode = 'manual';
    } else {
      const chars = [...raw.replace(/\s+/g, '')];
      let [r, c] = autoGrid(chars.length);
      if (state.grid !== 'auto') { [r, c] = state.grid.split('x').map(Number); mode = 'grid'; }
      else mode = 'auto';
      rows = r; cols = c;
      lines = distribute(chars, rows);
    }
    // 글자 수보다 줄이 많으면 빈 줄 정리
    lines = lines.slice(0, rows).map(l => l.slice(0, cols));
    return { lines, rows, cols, mode, count: lines.reduce((a, l) => a + l.length, 0) };
  }

  /* ── 도형·글자 영역 ── */
  function geometry() {
    const T = state.border, m = 1.2;
    if (state.shape === 'round' || state.shape === 'square') {
      return { x0: m + T, y0: m + T, x1: 100 - m - T, y1: 100 - m - T };
    }
    if (state.shape === 'circle') {
      const half = (48 - T) * 0.70;
      return { x0: 50 - half, y0: 50 - half, x1: 50 + half, y1: 50 + half };
    }
    const rxIn = 46 - T, ryIn = 36 - T;
    return { x0: 50 - rxIn * 0.74, y0: 50 - ryIn * 0.66, x1: 50 + rxIn * 0.74, y1: 50 + ryIn * 0.66 };
  }
  function shapeMarkup(ink) {
    const T = state.border, m = 1.2;
    const sw = T.toFixed(2);
    if (state.shape === 'circle') {
      return `<circle cx="50" cy="50" r="${(48 - T / 2).toFixed(2)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    }
    if (state.shape === 'ellipse') {
      return `<ellipse cx="50" cy="50" rx="${(46 - T / 2).toFixed(2)}" ry="${(36 - T / 2).toFixed(2)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    }
    const rx = state.shape === 'round' ? state.radius : 0;
    const s = 100 - 2 * m - T;
    return `<rect x="${(m + T / 2).toFixed(2)}" y="${(m + T / 2).toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${rx}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  }
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function textMarkup(lay, g, f, ink, fam) {
    const cw = (g.x1 - g.x0) / lay.cols, ch = (g.y1 - g.y0) / lay.rows;
    const fs = Math.min(cw, ch) * 0.95 * f.mul;
    const sw = (state.stroke / 100) * fs;
    let out = '';
    lay.lines.forEach((line, r) => {
      const n = line.length;
      const startC = (lay.cols - n) / 2;
      line.forEach((chr, i) => {
        const cx = g.x0 + (startC + i + 0.5) * cw;
        const cy = g.y0 + (r + 0.5) * ch;
        out += `<text x="${cx.toFixed(2)}" y="${cy.toFixed(2)}" font-family="${fam}" font-size="${fs.toFixed(2)}"${f.weight ? ` font-weight="${f.weight}"` : ''} text-anchor="middle" dominant-baseline="central" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill">${esc(chr)}</text>`;
      });
    });
    return out;
  }

  /* ── 손도장 질감 필터 (feTurbulence + feDisplacementMap + 스페클 + 번짐) ── */
  function filterDefs(fid) {
    const wob = (state.rough / 100) * 4.6;
    const spk = state.speck / 100;
    const bleed = (state.bleed / 100) * 0.55;
    const seed = state.seed;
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

  function buildSvg({ suffix = 'p', embed = null, px = null } = {}) {
    const f = FONT(state.font);
    const ink = state.ink;
    const lay = layout();
    const g = geometry();
    const fam = embed ? "'StampEmbed', serif" : `'${f.family}', sans-serif`;
    const style = embed
      ? `<style>@font-face{font-family:'StampEmbed';font-weight:${f.weight || 400};src:url(data:font/woff2;base64,${embed}) format('woff2');}</style>`
      : '';
    const dim = px ? ` width="${px}" height="${px}"` : '';
    const fid = 'ink-' + suffix;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${dim} role="img" aria-label="${esc(lay.lines.map(l => l.join('')).join(' ')) || '도장'}">
<defs>${style}${filterDefs(fid)}</defs>
<g filter="url(#${fid})" fill="${ink}">
${shapeMarkup(ink)}
${textMarkup(lay, g, f, ink, fam)}
</g>
</svg>`;
  }

  /* ── 렌더 ── */
  const bigEl = $('stampBig');
  function render() {
    const lay = layout();
    bigEl.innerHTML = buildSvg({ suffix: 'p' });
    ['m10', 'm12', 'm15'].forEach(sfx => { $('mini' + sfx.slice(1)).innerHTML = buildSvg({ suffix: sfx }); });
    const gridTxt = `${lay.rows}줄 × ${lay.cols}자`;
    $('gridChip').textContent = lay.mode === 'manual' ? `직접 줄바꿈 · ${lay.rows}줄` : `자동 격자 · ${gridTxt}`;
    if (lay.mode !== 'auto') $('gridChip').textContent = lay.mode === 'manual' ? `직접 줄바꿈 · ${lay.rows}줄` : `선택 격자 · ${gridTxt}`;
    $('stageGrid').textContent = gridTxt;
    $('stageInfo').textContent = `· ${SHAPES[state.shape]} · ${FONT(state.font).family} · ${state.size}mm`;
    bigEl.style.setProperty('--mm', state.size);
    if (bigEl.classList.contains('actual')) bigEl.style.width = state.size + 'mm';
  }

  /* ── 글꼴 서브셋 내장 (PNG·SVG 저장용) ── */
  const fontCache = new Map();
  function b64(buf) {
    const bytes = new Uint8Array(buf); let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }
  async function getSubsetB64(f, chars) {
    const key = f.id + '|' + chars;
    if (fontCache.has(key)) return fontCache.get(key);
    const url = 'https://fonts.googleapis.com/css2?family=' + f.google + '&text=' + encodeURIComponent(chars) + '&display=swap';
    const css = await (await fetch(url)).text();
    const m = css.match(/url\((https:[^)]+)\)/);
    if (!m) throw new Error('글꼴 주소 없음');
    const buf = await (await fetch(m[1])).arrayBuffer();
    const out = b64(buf);
    fontCache.set(key, out);
    return out;
  }

  async function svgToPngBlob(svgStr, px) {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res; img.onerror = () => rej(new Error('SVG 렌더 실패'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    });
    const c = document.createElement('canvas'); c.width = px; c.height = px;
    c.getContext('2d').drawImage(img, 0, 0, px, px);
    return await new Promise(r => c.toBlob(r, 'image/png'));
  }

  function charsForEmbed() {
    const set = new Set();
    layout().lines.forEach(l => l.forEach(c => set.add(c)));
    set.add(' ');
    return [...set].join('');
  }
  async function exportSvgString(px = null) {
    const f = FONT(state.font);
    const emb = await getSubsetB64(f, charsForEmbed());
    return buildSvg({ suffix: 'e', embed: emb, px });
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const safeName = () => (state.text.replace(/\s+/g, '').slice(0, 12) || '도장').replace(/[\\/:*?"<>|]/g, '');

  /* ── 저장 버튼 ── */
  let busy = false;
  async function savePng() {
    if (busy) return; busy = true;
    const px = +$('pngSize').value;
    try {
      const svg = await exportSvgString(px);
      const blob = await svgToPngBlob(svg, px);
      if (!blob) throw new Error('PNG 변환 실패');
      download(blob, `도장_${safeName()}_${px}.png`);
      toast(`투명 PNG 저장 — ${px}×${px}px`);
      addRecent();
    } catch (e) { toast('저장 실패: ' + (e.message || e)); }
    busy = false;
  }
  async function saveSvg() {
    if (busy) return; busy = true;
    try {
      const svg = await exportSvgString();
      download(new Blob([svg], { type: 'image/svg+xml' }), `도장_${safeName()}.svg`);
      toast('SVG 저장 — 글꼴이 안에 들어 있어 어디서나 같은 모양');
    } catch (e) { toast('저장 실패: ' + (e.message || e)); }
    busy = false;
  }
  async function sendToCert() {
    if (busy) return; busy = true;
    try {
      const svg = await exportSvgString(1024);
      const blob = await svgToPngBlob(svg, 1024);
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      try { localStorage.setItem('nr_stamp_last_png', dataUrl); } catch (_) { throw new Error('저장 공간 부족'); }
      addRecent();
      toast('저장 완료 — 미니 상장 생성기로 이동합니다…');
      setTimeout(() => { window.location.href = CERT_URL; }, 700);
    } catch (e) { toast('저장 실패: ' + (e.message || e)); busy = false; }
  }

  /* ── 최근 만든 도장 ── */
  async function addRecent() {
    try {
      const svg = await exportSvgString(96);
      const blob = await svgToPngBlob(svg, 96);
      const thumb = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
      let list = [];
      try { list = JSON.parse(localStorage.getItem('nr_stamp_recent') || '[]'); } catch (_) {}
      list.unshift({ s: { ...state }, t: thumb });
      list = list.slice(0, 6);
      localStorage.setItem('nr_stamp_recent', JSON.stringify(list));
      renderRecent();
    } catch (_) {}
  }
  function renderRecent() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('nr_stamp_recent') || '[]'); } catch (_) {}
    const wrap = $('recentWrap'), row = $('recentRow');
    wrap.hidden = !list.length;
    row.innerHTML = '';
    list.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'recent-item'; b.title = '이 설정 불러오기';
      const im = document.createElement('img'); im.src = it.t; im.alt = '최근 도장';
      b.appendChild(im);
      b.addEventListener('click', () => { Object.assign(state, it.s); syncUI(); render(); toast('최근 도장 설정을 불러왔습니다.'); });
      row.appendChild(b);
    });
  }

  /* ── UI 동기화 ── */
  function syncUI() {
    $('stampText').value = state.text;
    $('gridSel').value = state.grid;
    document.querySelectorAll('#shapeGrid .shape-b').forEach(b => b.classList.toggle('on', b.dataset.shape === state.shape));
    $('radius').value = state.radius; $('radiusVal').textContent = state.radius;
    $('radiusRow').classList.toggle('off', state.shape !== 'round');
    $('border').value = state.border; $('borderVal').textContent = state.border + '%';
    $('fontSel').value = state.font;
    $('stroke').value = state.stroke; $('strokeVal').textContent = state.stroke + '%';
    $('inkColor').value = state.ink;
    document.querySelectorAll('#inkPresets .ink-sw').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === state.ink.toLowerCase()));
    $('rough').value = state.rough; $('roughVal').textContent = state.rough + '%';
    $('speck').value = state.speck; $('speckVal').textContent = state.speck + '%';
    $('bleed').value = state.bleed; $('bleedVal').textContent = state.bleed + '%';
    $('sizeSel').value = String(state.size);
    autoGrow();
  }
  function autoGrow() {
    const ta = $('stampText');
    ta.style.height = 'auto';
    ta.style.height = Math.min(120, Math.max(48, ta.scrollHeight)) + 'px';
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
      document.querySelectorAll('#shapeGrid .shape-b').forEach(x => x.classList.toggle('on', x === b));
      $('radiusRow').classList.toggle('off', state.shape !== 'round');
      render();
    }));
    $('radius').addEventListener('input', e => { state.radius = +e.target.value; $('radiusVal').textContent = state.radius; render(); });
    $('border').addEventListener('input', e => { state.border = +e.target.value; $('borderVal').textContent = state.border + '%'; render(); });

    const sel = $('fontSel');
    FONTS.forEach(f => { const o = document.createElement('option'); o.value = f.id; o.textContent = f.label; sel.appendChild(o); });
    sel.value = state.font;
    sel.addEventListener('change', e => {
      state.font = e.target.value;
      const f = FONT(state.font);
      state.stroke = f.strokeDef; $('stroke').value = state.stroke; $('strokeVal').textContent = state.stroke + '%';
      render();
    });
    $('stroke').addEventListener('input', e => { state.stroke = +e.target.value; $('strokeVal').textContent = state.stroke + '%'; render(); });

    document.querySelectorAll('#inkPresets .ink-sw').forEach(b => b.addEventListener('click', () => {
      state.ink = b.dataset.c; $('inkColor').value = state.ink;
      document.querySelectorAll('#inkPresets .ink-sw').forEach(x => x.classList.toggle('on', x === b));
      render();
    }));
    $('inkColor').addEventListener('input', e => {
      state.ink = e.target.value;
      document.querySelectorAll('#inkPresets .ink-sw').forEach(x => x.classList.remove('on'));
      render();
    });

    $('rough').addEventListener('input', e => { state.rough = +e.target.value; $('roughVal').textContent = state.rough + '%'; render(); });
    $('speck').addEventListener('input', e => { state.speck = +e.target.value; $('speckVal').textContent = state.speck + '%'; render(); });
    $('bleed').addEventListener('input', e => { state.bleed = +e.target.value; $('bleedVal').textContent = state.bleed + '%'; render(); });
    $('reseed').addEventListener('click', () => { state.seed = Math.floor(Math.random() * 900) + 10; render(); toast('질감 무늬를 새로 뽑았습니다.'); });

    $('sizeSel').addEventListener('change', e => { state.size = +e.target.value; render(); });

    let actual = false;
    $('sizeToggle').addEventListener('click', () => {
      actual = !actual;
      bigEl.classList.toggle('actual', actual);
      bigEl.style.width = actual ? `${state.size}mm` : '';
      $('sizeToggle').textContent = actual ? '크게 보기' : '실물 크기로 보기';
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
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem('nr_theme'); } catch (_) {}
    const dark = saved ? saved === 'dark' : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }

  initTheme();
  bind();
  syncUI();
  render();
  renderRecent();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());
})();
