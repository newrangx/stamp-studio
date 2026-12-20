/* 도장 만들기 · 직인 스타일 스튜디오 (v2 · 한글 전용 / 14종 스타일)
 * 글자(한글) → 실시간 SVG(사각형/동그라미 × 14가지 스타일) → 투명 PNG(1024px 고정) / SVG 저장
 * 스타일 구성: 양각·음각·음양각 혼합, 전통 전서풍(자체 기하 도형) · 고인/신고인/예서/손글씨/캘리
 * 전서풍 두 종(한전서·실전서)은 HJ한전서A·B 폰트를 쓰지 않고, 느낌만 참고해 직접 그린 기하 도형이다.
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
    gugi:      { family:'Gugi',         google:'Gugi',                  weight:0,   mul:1.00, stack:"'Gugi','Jua',sans-serif" },
    jua:       { family:'Jua',          google:'Jua',                   weight:0,   mul:0.98, stack:"'Jua','Gugi',sans-serif" },
    notosans:  { family:'Noto Sans KR', google:'Noto+Sans+KR:wght@900', weight:900, mul:0.92, stack:"'Noto Sans KR','Pretendard',sans-serif" },
    hahmlet:   { family:'Hahmlet',      google:'Hahmlet:wght@900',      weight:900, mul:0.93, stack:"'Hahmlet','Noto Serif KR',serif" },
    chosun:    { family:'ChosunGs',     google:null,                    weight:0,   mul:1.08, stack:"'ChosunGs','Hahmlet',serif", local:true },
    gasoek:    { family:'Gasoek One',   google:'Gasoek+One',            weight:400, mul:0.92, stack:"'Gasoek One','Gugi',sans-serif" },
    dohyeon:   { family:'Do Hyeon',     google:'Do+Hyeon',              weight:400, mul:0.95, stack:"'Do Hyeon','Jua',sans-serif" },
    songmyung: { family:'Song Myung',   google:'Song+Myung',            weight:400, mul:0.93, stack:"'Song Myung','Hahmlet',serif" },
    dokdo:     { family:'East Sea Dokdo', google:'East Sea Dokdo',      weight:400, mul:1.02, stack:"'East Sea Dokdo','Jua',cursive" },
  };

  /* ── 디자인 스타일 14종 ──
   * kind : 'font' | 'seal'(자체 기하 전서풍)
   * pol  : 'pos'(양각·빨간 글씨/흰 바탕) | 'neg'(음각·흰 글씨/빨간 바탕) | 'mix'(음양각 혼합)
   * fill : 글자 영역이 칸을 채우는 정도(1=꽉 참, 0.7=여백 많음)
   * block: 음각 바탕을 꽉 찬 도형으로 채움 / blockPad: 바탕 가장자리 여백
   */
  const STYLES = [
    { id:'hanjeon',  name:'한전서',       desc:'전통 전서풍 · 꽉 찬 격자',      kind:'seal', pol:'pos', stroke:10.5, border:6.2, rough:5,  speck:5,  bleed:3,  ink:'#D81F16', radius:1.5, rtl:true,  fill:0.99 },
    { id:'siljeon',  name:'실전서 음각',   desc:'가는 선 · 흰 글씨/빨간 바탕',   kind:'seal', pol:'neg', stroke:4.6,  border:2,   rough:5,  speck:6,  bleed:3,  ink:'#D81F16', radius:2.5, rtl:true,  fill:0.98, block:true, blockPad:8.5 },
    { id:'eumgak',   name:'꽉 찬 음각',    desc:'굵은 고딕 · 흰 글씨/빨간 바탕', kind:'font', font:'notosans', pol:'neg', stroke:2, border:2, rough:6, speck:5, bleed:3, ink:'#D01B18', radius:4,  fill:0.94, block:true, blockPad:9 },
    { id:'shingo',   name:'신고인체',      desc:'아주 굵고 둥근 사각',           kind:'font', font:'gasoek', pol:'pos', stroke:4,   border:5.6, rough:10, speck:8,  bleed:6,  ink:'#E0191B', radius:16, fill:0.97 },
    { id:'mixed',    name:'음양각',        desc:'첫 글자 반전 · 밀고 당김',      kind:'font', font:'notosans', pol:'mix', stroke:2, border:4.4, rough:10, speck:8, bleed:6, ink:'#C8102E', radius:6,  fill:0.94 },
    { id:'hand',     name:'손도장',        desc:'굵고 귀여운 지글지글',          kind:'font', font:'gugi', pol:'pos', stroke:9,   border:4.8, rough:60, speck:44, bleed:36, ink:'#E5190F', radius:18, jitter:1.5, fill:1 },
    { id:'modern',   name:'기본 직인',     desc:'깔끔한 고딕',                   kind:'font', font:'notosans', pol:'pos', stroke:2, border:5.4, rough:14, speck:12, bleed:10, ink:'#D6281F', radius:9,  fill:0.96 },
    { id:'official', name:'관인 · 법인',   desc:'두 줄 테두리 · 반듯한 명조',     kind:'font', font:'hahmlet', pol:'pos', stroke:3,   border:5.2, rough:10, speck:8,  bleed:8,  ink:'#C8102E', radius:0,  double:true, fill:0.95 },
    { id:'old',      name:'옛 도장 · 고인', desc:'궁서체 · 오른→왼 세로열',       kind:'font', font:'chosun', pol:'pos', stroke:6,   border:6.6, rough:60, speck:44, bleed:28, ink:'#C4161C', radius:3,  rtl:true, fill:0.97 },
    { id:'cute',     name:'동글 손글씨',   desc:'주아 · 캐주얼',                 kind:'font', font:'jua', pol:'pos', stroke:8,   border:5.2, rough:46, speck:26, bleed:34, ink:'#E2451C', radius:24, jitter:4, fill:0.97 },
    { id:'siljang',  name:'실장 도장',     desc:'둥근 음각 · 이름·상호',         kind:'font', font:'dohyeon', pol:'neg', stroke:3, border:2, rough:22, speck:18, bleed:14, ink:'#D7261E', radius:20, fill:0.9,  block:true, blockPad:9 },
    { id:'yeobaek',  name:'여백 낙관',     desc:'시원한 여백 · 얇은 테두리',     kind:'font', font:'hahmlet', pol:'pos', stroke:2,   border:3.0, rough:8,  speck:6,  bleed:5,  ink:'#B7201B', radius:20, fill:0.7 },
    { id:'yeser',    name:'예서 낙관',     desc:'묵직한 명조 · 둥근 테두리',     kind:'font', font:'songmyung', pol:'pos', stroke:11, border:4.6, rough:14, speck:10, bleed:8,  ink:'#C3231D', radius:22, fill:0.88 },
    { id:'calli',    name:'캘리 손도장',   desc:'굵은 붓글씨 · 흰 글씨/빨간 바탕', kind:'font', font:'dokdo', pol:'neg', stroke:11, border:2, rough:32, speck:18, bleed:16, ink:'#E0261C', radius:46, fill:0.88, block:true, blockPad:11, jitter:1.2 },
  ];
  const styleOf = (id) => STYLES.find(s => s.id === id) || STYLES[0];
  const SHAPES = { square:'사각형', circle:'동그라미' };

  const DEFAULT_TEXT = '뉴랑마켓';
  const initStyle = styleOf('hanjeon');
  const state = {
    text: DEFAULT_TEXT,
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

  /* ── 한글만 남기기 ── */
  function koreanOnly(s) {
    return String(s == null ? '' : s).replace(/[^\uAC00-\uD7A3\s]/g, '');
  }

  /* ── 글자 배치 ── */
  function autoGrid(n, shape) {
    if (n <= 1) return [1, 1];
    if (shape === 'circle') {
      if (n <= 2) return [1, n];       // 동그라미: 2자는 가로 한 줄
      if (n <= 4) return [2, 2];
      if (n <= 6) return [2, 3];
      if (n <= 9) return [3, 3];
      if (n <= 12) return [3, 4];
    } else {
      if (n <= 2) return [n, 1];       // 사각형: 2자는 세로 한 줄, 3자는 2×2(위 2 · 아래 1)
      if (n <= 4) return [2, 2];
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
    const m = 1.2;
    let x0, y0, x1, y1;
    if (c.shape === 'circle') {
      let R;
      if (c.block) R = 48 - c.blockPad;
      else {
        const { innerT, gap } = borderMetrics(c);
        R = 48 - c.border - (c.double ? gap + innerT + 0.8 : 0) - 1.0;
      }
      if (lay.rows === 1) {
        x0 = 50 - R * 0.84; y0 = 50 - R * 0.54; x1 = 50 + R * 0.84; y1 = 50 + R * 0.54;
      } else {
        const half = R * (lay.rows <= 2 ? 0.72 : 0.64);
        x0 = 50 - half; y0 = 50 - half; x1 = 50 + half; y1 = 50 + half;
      }
    } else {
      let inset;
      if (c.block) inset = m + c.blockPad;
      else {
        const { innerT, gap } = borderMetrics(c);
        inset = m + c.border + (c.double ? gap + innerT + 0.9 : 1.0);
      }
      x0 = y0 = inset; x1 = y1 = 100 - inset;
    }
    // 밀도(여백): 글자 영역을 가운데로 모은다
    const k = 1 - (c.fill == null ? 1 : c.fill);
    if (k > 0) {
      const dx = (x1 - x0) * k / 2, dy = (y1 - y0) * k / 2;
      x0 += dx; x1 -= dx; y0 += dy; y1 -= dy;
    }
    return { x0, y0, x1, y1 };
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
  /* 음각 바탕: 꽉 찬 빨간 도형 */
  function bgMarkup(c) {
    if (c.shape === 'circle') return `<circle cx="50" cy="50" r="48" fill="${c.ink}"/>`;
    const rx = c.blockRadius == null ? c.radius : c.blockRadius;
    return `<rect x="1.4" y="1.4" width="97.2" height="97.2" rx="${rx}" fill="${c.ink}"/>`;
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function rnd(i, seed) {
    const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* ── 글꼴 스타일 글자 (sel: 'all' 전체 / 'skip0' 첫 글자 제외 / 'only0' 첫 글자만) ── */
  function textMarkup(c, lay, g, color, sel) {
    const cw = (g.x1 - g.x0) / lay.cols, ch = (g.y1 - g.y0) / lay.rows;
    const f = c.font;
    const baseFs = Math.min(cw, ch) * 0.95 * f.mul;
    let out = '';
    lay.items.forEach((it, i) => {
      if (sel === 'skip0' && i === 0) return;
      if (sel === 'only0' && i !== 0) return;
      let cx = g.x0 + (it.c + 0.5) * cw;
      let cy = g.y0 + (it.r + 0.5) * ch;
      let fs = baseFs;
      // 손맛 배치: transform(rotate) 없이 좌표·글자 크기만 살짝 흔들어 Chrome 글자 잔상 버그를 피한다
      if (c.jitter) {
        cx += (rnd(i, c.seed) * 2 - 1) * c.jitter * 0.18;
        cy += (rnd(i + 50, c.seed) * 2 - 1) * c.jitter * 0.35;
        fs *= 1 + (rnd(i + 90, c.seed) * 2 - 1) * c.jitter * 0.012;
      }
      const sw = (c.stroke / 100) * fs;
      out += `<text x="${cx.toFixed(2)}" y="${cy.toFixed(2)}" font-family="${c.fam}" font-size="${fs.toFixed(2)}"${f.weight ? ` font-weight="${f.weight}"` : ''} text-anchor="middle" dominant-baseline="central" fill="${color}" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${esc(it.chr)}</text>`;
    });
    return out;
  }

  /* ══════════════════════════════════════════════════════════════
   * 자체 기하 전서풍 글자 (한전서·실전서) — HJ한전서A·B 폰트 미사용
   * 한글 음절을 초성·중성·종성 자모로 풀어 직각 획(폴리라인)로 조합한다.
   * ══════════════════════════════════════════════════════════════ */
  const INITIALS = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const MEDIALS  = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ','ㅘ','ㅙ','ㅚ','ㅝ','ㅞ','ㅟ','ㅢ'];
  const FINALS   = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const V_VERT = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ';
  const V_HORZ = 'ㅗㅛㅜㅠㅡ';

  /* 자모 획 (0~1 정사각 좌표, x→오른쪽, y→아래) */
  const JAMO = {
    'ㄱ': { s: [[[.10,.10],[.90,.10],[.90,.92]]] },
    'ㄴ': { s: [[[.10,.08],[.10,.90],[.90,.90]]] },
    'ㄷ': { s: [[[.90,.10],[.10,.10],[.10,.90],[.90,.90]]] },
    'ㄹ': { s: [[[.08,.08],[.92,.08],[.92,.50],[.08,.50],[.08,.92],[.92,.92]]] },
    'ㅁ': { s: [[[.10,.10],[.90,.10],[.90,.90],[.10,.90],[.10,.10]]] },
    'ㅂ': { s: [[[.10,.06],[.10,.94]],[[.90,.06],[.90,.94]],[[.10,.10],[.90,.10]],[[.10,.50],[.90,.50]],[[.10,.90],[.90,.90]]] },
    'ㅅ': { s: [[[.50,.08],[.10,.92]],[[.50,.08],[.90,.92]]] },
    'ㅇ': { c: [[.50,.50,.40]] },
    'ㅈ': { s: [[[.08,.10],[.92,.10]],[[.50,.10],[.10,.92]],[[.50,.10],[.90,.92]]] },
    'ㅊ': { s: [[[.32,.03],[.68,.03]],[[.08,.24],[.92,.24]],[[.50,.24],[.10,.94]],[[.50,.24],[.90,.94]]] },
    'ㅋ': { s: [[[.10,.10],[.90,.10],[.90,.92]],[[.10,.50],[.90,.50]]] },
    'ㅌ': { s: [[[.90,.10],[.10,.10],[.10,.90],[.90,.90]],[[.10,.50],[.90,.50]]] },
    'ㅍ': { s: [[[.08,.10],[.92,.10]],[[.08,.90],[.92,.90]],[[.32,.10],[.32,.90]],[[.68,.10],[.68,.90]]] },
    'ㅎ': { s: [[[.32,.03],[.68,.03]],[[.08,.22],[.92,.22]]], c: [[.50,.64,.30]] },
  };
  const DOUBLE = { 'ㄲ':'ㄱ', 'ㄸ':'ㄷ', 'ㅃ':'ㅂ', 'ㅆ':'ㅅ', 'ㅉ':'ㅈ' };
  const COMPOUND = { 'ㄳ':['ㄱ','ㅅ'], 'ㄵ':['ㄴ','ㅈ'], 'ㄶ':['ㄴ','ㅎ'], 'ㄺ':['ㄹ','ㄱ'], 'ㄻ':['ㄹ','ㅁ'], 'ㄼ':['ㄹ','ㅂ'], 'ㄽ':['ㄹ','ㅅ'], 'ㄾ':['ㄹ','ㅌ'], 'ㄿ':['ㄹ','ㅍ'], 'ㅀ':['ㄹ','ㅎ'], 'ㅄ':['ㅂ','ㅅ'] };

  const VOW_V = {
    'ㅏ': [[[.42,.04],[.42,.96]],[[.42,.50],[.98,.50]]],
    'ㅐ': [[[.12,.04],[.12,.96]],[[.86,.04],[.86,.96]],[[.12,.50],[.86,.50]]],
    'ㅑ': [[[.42,.04],[.42,.96]],[[.42,.33],[.98,.33]],[[.42,.67],[.98,.67]]],
    'ㅒ': [[[.12,.04],[.12,.96]],[[.86,.04],[.86,.96]],[[.12,.33],[.86,.33]],[[.12,.67],[.86,.67]]],
    'ㅓ': [[[.58,.04],[.58,.96]],[[.02,.50],[.58,.50]]],
    'ㅔ': [[[.36,.04],[.36,.96]],[[.90,.04],[.90,.96]],[[.02,.50],[.36,.50]]],
    'ㅕ': [[[.58,.04],[.58,.96]],[[.02,.33],[.58,.33]],[[.02,.67],[.58,.67]]],
    'ㅖ': [[[.36,.04],[.36,.96]],[[.90,.04],[.90,.96]],[[.02,.33],[.36,.33]],[[.02,.67],[.36,.67]]],
    'ㅣ': [[[.50,.04],[.50,.96]]],
  };
  const VOW_H = {
    'ㅗ': [[[.04,.62],[.96,.62]],[[.50,.06],[.50,.62]]],
    'ㅛ': [[[.04,.62],[.96,.62]],[[.34,.06],[.34,.62]],[[.66,.06],[.66,.62]]],
    'ㅜ': [[[.04,.40],[.96,.40]],[[.50,.40],[.50,.94]]],
    'ㅠ': [[[.04,.40],[.96,.40]],[[.34,.40],[.34,.94]],[[.66,.40],[.66,.94]]],
    'ㅡ': [[[.04,.50],[.96,.50]]],
  };
  /* 겹모음(ㅘㅙㅚㅝㅞㅟㅢ): 오른쪽 세로줄 + 아래 가로줄 조합 */
  const VOW_MIX = {
    'ㅘ': [[[.06,.68],[.88,.68]],[[.34,.52],[.34,.68]],[[.88,.04],[.88,.96]],[[.88,.38],[.995,.38]]],
    'ㅙ': [[[.06,.68],[.94,.68]],[[.34,.52],[.34,.68]],[[.76,.04],[.76,.96]],[[.94,.04],[.94,.96]],[[.76,.38],[.94,.38]]],
    'ㅚ': [[[.06,.68],[.92,.68]],[[.38,.52],[.38,.68]],[[.92,.04],[.92,.96]]],
    'ㅝ': [[[.06,.66],[.94,.66]],[[.34,.66],[.34,.96]],[[.94,.04],[.94,.96]],[[.66,.38],[.94,.38]]],
    'ㅞ': [[[.06,.66],[.94,.66]],[[.34,.66],[.34,.96]],[[.78,.04],[.78,.96]],[[.94,.04],[.94,.96]],[[.60,.38],[.78,.38]]],
    'ㅟ': [[[.06,.66],[.94,.66]],[[.38,.66],[.38,.96]],[[.94,.04],[.94,.96]]],
    'ㅢ': [[[.06,.50],[.94,.50]],[[.94,.04],[.94,.96]]],
  };

  function addJamo(j, bx, by, bw, bh, out) {
    if (!j) return;
    if (DOUBLE[j]) {
      addJamo(DOUBLE[j], bx, by, bw * 0.46, bh, out);
      addJamo(DOUBLE[j], bx + bw * 0.54, by, bw * 0.46, bh, out);
      return;
    }
    const comp = JAMO[j]; if (!comp) return;
    (comp.s || []).forEach(st => out.strokes.push(st.map(([x, y]) => [bx + x * bw, by + y * bh])));
    (comp.c || []).forEach(([cx, cy, r]) => out.ellipses.push([bx + cx * bw, by + cy * bh, r * bw, r * bh]));
  }
  function addFinal(t, bx, by, bw, bh, out) {
    if (!t) return;
    if (COMPOUND[t]) {
      addJamo(COMPOUND[t][0], bx, by, bw * 0.55, bh, out);
      addJamo(COMPOUND[t][1], bx + bw * 0.60, by, bw * 0.40, bh, out);
    } else addJamo(t, bx, by, bw, bh, out);
  }
  function addVowel(v, bx, by, bw, bh, out) {
    (VOW_V[v] || VOW_H[v] || []).forEach(st => out.strokes.push(st.map(([x, y]) => [bx + x * bw, by + y * bh])));
  }

  const glyphCache = new Map();
  function sealGlyph(chr) {
    if (glyphCache.has(chr)) return glyphCache.get(chr);
    const code = chr.codePointAt(0);
    if (code < 0xAC00 || code > 0xD7A3) { glyphCache.set(chr, null); return null; }
    const idx = code - 0xAC00;
    const l = INITIALS[Math.floor(idx / 588)];
    const v = MEDIALS[Math.floor((idx % 588) / 28)];
    const t = FINALS[idx % 28];
    const out = { strokes: [], ellipses: [] };
    if (V_VERT.includes(v)) {
      if (t) {
        addJamo(l, .03, .01, .54, .66, out);
        addVowel(v, .60, .01, .38, .66, out);
        addFinal(t, .05, .70, .90, .28, out);
      } else {
        addJamo(l, .03, .03, .54, .94, out);
        addVowel(v, .60, .02, .38, .96, out);
      }
    } else if (V_HORZ.includes(v)) {
      if (t) {
        addJamo(l, .05, .01, .90, .44, out);
        addVowel(v, .03, .47, .94, .26, out);
        addFinal(t, .05, .76, .90, .22, out);
      } else {
        addJamo(l, .05, .02, .90, .56, out);
        addVowel(v, .03, .60, .94, .38, out);
      }
    } else {
      const H = t ? .70 : 1.0;
      addJamo(l, .02, .02, .58, H * 0.76, out);
      (VOW_MIX[v] || []).forEach(st => out.strokes.push(st.map(([x, y]) => [x, y * H])));
      if (t) addFinal(t, .05, .74, .90, .24, out);
    }
    glyphCache.set(chr, out);
    return out;
  }

  /* 자체 기하 전서풍 글자를 SVG stroke로 */
  function sealMarkup(c, lay, g, color, sel) {
    const cw = (g.x1 - g.x0) / lay.cols, ch = (g.y1 - g.y0) / lay.rows;
    const sw = c.stroke / 100;             // 글자 칸 대비 획 굵기
    let out = '';
    lay.items.forEach((it, i) => {
      if (sel === 'skip0' && i === 0) return;
      if (sel === 'only0' && i !== 0) return;
      const gl = sealGlyph(it.chr);
      if (!gl) return;
      const s = Math.min(cw, ch) * 0.985;
      const x0 = g.x0 + (it.c + 0.5) * cw - s / 2;
      const y0 = g.y0 + (it.r + 0.5) * ch - s / 2;
      let inner = '';
      gl.strokes.forEach(st => {
        if (!st.length) return;
        inner += 'M' + st.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L');
      });
      let d = '';
      if (gl.strokes.length) d = `<path d="${inner}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(3)}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="6"/>`;
      let e = '';
      gl.ellipses.forEach(([cx, cy, rx, ry]) => {
        e += `<ellipse cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" rx="${rx.toFixed(3)}" ry="${ry.toFixed(3)}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(3)}"/>`;
      });
      out += `<g transform="translate(${x0.toFixed(2)} ${y0.toFixed(2)}) scale(${s.toFixed(2)})">${d}${e}</g>`;
    });
    return out;
  }

  function glyphMarkup(c, lay, g, color, sel) {
    if (c.kind === 'seal') return sealMarkup(c, lay, g, color, sel);
    return textMarkup(c, lay, g, color, sel);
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
    const fam = embed ? "'StampEmbed', serif" : (c.fam || "sans-serif");
    const style = (embed && f)
      ? `<style>@font-face{font-family:'StampEmbed';font-weight:${f.weight || 400};src:url(data:font/${embed.fmt};base64,${embed.b64}) format('${embed.fmt}');}</style>`
      : '';
    const dim = px ? ` width="${px}" height="${px}"` : '';
    const fid = 'ink-' + suffix;
    const mid = 'msk-' + suffix;
    const cc = { ...c, fam };
    const label = lay.items.map(i => i.chr).join('') || '도장';
    let defs = style + filterDefs(fid, cc);
    let body = '';
    const box = `<rect x="0" y="0" width="100" height="100" fill="#fff"/>`;

    if (c.pol === 'neg') {
      // 음각: 빨간 바탕을 mask로 뚫어 흰(투명) 글씨
      defs += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${box}${glyphMarkup(cc, lay, g, '#000')}</mask>`;
      body = `<g filter="url(#${fid})"><g mask="url(#${mid})">${bgMarkup(cc)}</g></g>`;
    } else if (c.pol === 'mix') {
      // 음양각: 첫 글자 칸만 빨간 블록 + 흰 글씨, 나머지는 빨간 글씨
      const cw = (g.x1 - g.x0) / lay.cols, ch = (g.y1 - g.y0) / lay.rows;
      const first = lay.items[0];
      let block = '';
      if (first) {
        const bx = g.x0 + first.c * cw + 1.6, by = g.y0 + first.r * ch + 1.6;
        block = `<rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${(cw - 3.2).toFixed(2)}" height="${(ch - 3.2).toFixed(2)}" rx="3.2" fill="${cc.ink}"/>`;
      }
      defs += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${box}${glyphMarkup(cc, lay, g, '#000', 'only0')}</mask>`;
      body = `<g filter="url(#${fid})" fill="${cc.ink}">${shapeMarkup(cc)}${glyphMarkup(cc, lay, g, cc.ink, 'skip0')}<g mask="url(#${mid})">${block}</g></g>`;
    } else {
      body = `<g filter="url(#${fid})" fill="${cc.ink}">${shapeMarkup(cc)}${glyphMarkup(cc, lay, g, cc.ink)}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${dim} role="img" aria-label="${esc(label)}">\n<defs>${defs}</defs>\n${body}\n</svg>`;
  }

  /* ── 설정 객체 만들기 ── */
  function cfgFrom(styleId, text, grid, shape, ink, seed, use) {
    const st = styleOf(styleId);
    const f = st.kind === 'seal' ? null : FONTS[st.font];
    return {
      style: st, font: f, text, grid, shape, ink, seed,
      stroke: use.stroke, border: use.border, rough: use.rough, speck: use.speck, bleed: use.bleed,
      radius: st.radius, jitter: st.jitter || 0, rtl: !!st.rtl, double: !!st.double,
      kind: st.kind, pol: st.pol || 'pos', block: !!st.block, blockPad: st.blockPad == null ? 9 : st.blockPad,
      blockRadius: st.blockRadius == null ? st.radius : st.blockRadius,
      fill: st.fill == null ? 1 : st.fill, pad: st.pad || 0,
      fam: f ? f.stack : '',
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
  function render() {
    const c = cfg(state.style, true);
    const lay = layout(c);
    bigEl.innerHTML = buildSvg(c, { suffix: 'p' + (++uid) });
    const gridTxt = `${lay.rows}줄 × ${lay.cols}자`;
    const chip = $('gridChip');
    if (!lay.items.length) chip.textContent = '글자를 입력하세요';
    else if (lay.mode === 'manual') chip.textContent = `직접 줄바꿈 · ${lay.rows}줄`;
    else if (lay.mode === 'grid') chip.textContent = `선택 격자 · ${gridTxt}`;
    else chip.textContent = `자동 격자 · ${gridTxt}`;
    $('stageGrid').textContent = lay.items.length ? gridTxt : '한글 입력';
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

  /* ── 글꼴 서브셋 내장 (PNG·SVG 저장용) — 기하 전서풍은 글꼴이 필요 없다 ── */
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
    if (!f) return null;
    if (f.local) {
      try {
        const buf = await loadOldFont();
        return { b64: b64(buf), fmt: 'woff' };
      } catch (_) {
        throw new Error('옛 도장 글꼴을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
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
    return buildSvg(c, { suffix: 'e' + (++uid), embed, px });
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
  function needText() {
    if (layout(cfg(state.style, true)).items.length) return true;
    toast('도장에 넣을 한글을 입력해 주세요.');
    return false;
  }
  async function savePng() {
    if (busy) return; if (!needText()) return; busy = true;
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
    if (busy) return; if (!needText()) return; busy = true;
    const c = cfg(state.style, true);
    try {
      const svg = await exportSvgString(c);
      download(new Blob([svg], { type: 'image/svg+xml' }), `도장_${safeName(state.text)}_${fileTag(c.style)}.svg`);
      toast('SVG 저장 — 어디서나 같은 모양');
    } catch (e) { toast('저장 실패: ' + (e.message || e)); }
    busy = false;
  }
  async function sendToCert() {
    if (busy) return; if (!needText()) return; busy = true;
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
    if (typeof s.text === 'string') out.text = koreanOnly(s.text);
    if (typeof s.grid === 'string') out.grid = s.grid;
    out.shape = (s.shape === 'circle' || s.shape === 'ellipse') ? 'circle' : 'square';
    out.style = STYLES.some(x => x.id === s.style) ? s.style : 'hanjeon';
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
    $('stroke').value = state.stroke; $('strokeVal').textContent = (+state.stroke).toFixed(1).replace(/\.0$/, '') + '%';
    $('border').value = state.border; $('borderVal').textContent = (+state.border).toFixed(1) + '%';
    $('rough').value = state.rough; $('roughVal').textContent = Math.round(state.rough) + '%';
    $('speck').value = state.speck; $('speckVal').textContent = Math.round(state.speck) + '%';
    $('bleed').value = state.bleed; $('bleedVal').textContent = Math.round(state.bleed) + '%';
    $('inkColor').value = /^#[0-9a-f]{6}$/i.test(state.ink) ? state.ink : '#D81F16';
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
    $('stampText').addEventListener('input', e => {
      const filtered = koreanOnly(e.target.value);
      if (filtered !== e.target.value) {
        const pos = Math.min(filtered.length, e.target.value.length);
        e.target.value = filtered;
        try { e.target.setSelectionRange(pos, pos); } catch (_) {}
        toastHint('한글만 넣을 수 있어요. 숫자·영문·한자는 지워졌습니다.');
      }
      state.text = filtered; autoGrow(); render();
    });
    $('examples').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      state.text = koreanOnly(b.dataset.t); $('stampText').value = state.text; state.grid = 'auto'; $('gridSel').value = 'auto'; autoGrow(); render();
    });
    $('gridSel').addEventListener('change', e => { state.grid = e.target.value; render(); });

    document.querySelectorAll('#shapeGrid .shape-b').forEach(b => b.addEventListener('click', () => {
      state.shape = b.dataset.shape;
      document.querySelectorAll('#shapeGrid .shape-b').forEach(x => {
        const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    }));

    $('stroke').addEventListener('input', e => { state.stroke = +e.target.value; $('strokeVal').textContent = (+state.stroke).toFixed(1).replace(/\.0$/, '') + '%'; render(); });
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

  let toastT = null, hintT = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function toastHint(msg) {
    const el = $('textHint'); if (!el) return;
    el.textContent = msg; el.classList.add('warn');
    clearTimeout(hintT); hintT = setTimeout(() => { el.classList.remove('warn'); el.textContent = el.dataset.def || ''; }, 2600);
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
