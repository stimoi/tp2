'use strict';
/* PyGUI Studio — éditeur. */
{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t] || ''}</svg>`;
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const LS = 'pygui-studio-v1';
const stage = $('#stage'), root = $('#root'), overlay = $('#overlay'), viewport = $('#viewport'), sizer = $('#sizer'), inspector = $('#inspector'), picker = $('#picker');
const EYE = svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
const EYE_OFF = svg('<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.2M6.1 6.1C3.6 7.8 2 12 2 12s3.5 7 10 7a9.7 9.7 0 005-1.4"/>');
const LOCK = svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>');
const ALIGN = {
  l: '<path d="M4 3v18"/><rect x="7" y="6" width="10" height="4"/><rect x="7" y="14" width="6" height="4"/>',
  ch: '<path d="M12 3v18"/><rect x="6" y="6" width="12" height="4"/><rect x="8" y="14" width="8" height="4"/>',
  r: '<path d="M20 3v18"/><rect x="7" y="6" width="10" height="4"/><rect x="11" y="14" width="6" height="4"/>',
  t: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="10"/><rect x="14" y="7" width="4" height="6"/>',
  cv: '<path d="M3 12h18"/><rect x="6" y="6" width="4" height="12"/><rect x="14" y="8" width="4" height="8"/>',
  b: '<path d="M3 20h18"/><rect x="6" y="7" width="4" height="10"/><rect x="14" y="11" width="4" height="6"/>',
  dh: '<path d="M4 4v16M20 4v16"/><rect x="9" y="8" width="6" height="8"/>',
  dv: '<path d="M4 4h16M4 20h16"/><rect x="8" y="9" width="8" height="6"/>',
};
const ALIGN_NAMES = { l: 'Aligner à gauche', ch: 'Centrer horizontalement', r: 'Aligner à droite', t: 'Aligner en haut', cv: 'Centrer verticalement', b: 'Aligner en bas', dh: 'Répartir horizontalement', dv: 'Répartir verticalement' };
const RES = [[800, 600], [960, 600], [1024, 768], [1280, 720], [1366, 768], [1600, 900], [1920, 1080]];

let P = null;
const S = { gui: null, sel: [], zoom: 1, grid: true, gridSize: 8, snap: true, guides: true, ghost: false, state: 'normal', tab: null, preview: false, run: null, clip: null, styleClip: null, exp: { mode: 'class', scope: 'all', file: 0 }, themeTarget: 'defaults', styleLevel: 'el', guidesLines: [], dropTarget: null, hover: null, band: null, mouse: { x: 0, y: 0 }, capture: null, pick: null, modal: null };
const H = { stack: [], i: -1 };

/* ---------- Projet, historique, sauvegarde ---------- */
function emptyGui(name) {
  return { id: uid(), name, visibility: { mode: 'toggle', key: 'K_ESCAPE', key2: 'K_ESCAPE', delay: 3, duration: 0, condition: '', startVisible: false, escCloses: false, blocking: false }, code: { init: '', open: '', close: '', update: '' }, elements: [] };
}
function emptyProject() {
  return { version: 1, name: 'Nouveau jeu', resolution: { w: 800, h: 600 }, game: { bg: '#24303c', image: '' }, globalCode: '', theme: PRESETS.defaut.theme(), palette: ['#ffffff', '#000000', '#3b6cff', '#ff6b5b', '#ffd166', '#2bd9b9'], themeMode: 'embed', guis: [emptyGui('menu')] };
}
function migrate(p) {
  p.theme = p.theme || {}; p.theme.defaults = p.theme.defaults || { colours: {}, font: {}, misc: {} };
  p.theme.types = p.theme.types || {}; p.theme.classes = p.theme.classes || {};
  p.palette = p.palette || []; p.game = p.game || { bg: '#24303c', image: '' }; p.themeMode = p.themeMode || 'embed';
  p.globalCode = p.globalCode || ''; p.resolution = p.resolution || { w: 800, h: 600 }; p.name = p.name || 'Mon jeu';
  if (!Array.isArray(p.guis) || !p.guis.length) p.guis = [emptyGui('menu')];
  for (const g of p.guis) {
    const d = emptyGui(g.name || 'gui');
    g.id = g.id || uid(); g.visibility = Object.assign(d.visibility, g.visibility || {}); g.code = Object.assign(d.code, g.code || {}); g.elements = g.elements || [];
    for (const e of g.elements) {
      if (!TYPES[e.type]) continue;
      e.style = Object.assign({ colours: {}, font: {}, misc: {}, images: {}, parts: {} }, e.style || {});
      e.props = Object.assign(clone(TYPES[e.type].props), e.props || {});
      e.anchors = e.anchors || { h: 'left', v: 'top' }; e.events = e.events || {};
      for (const k of ['enabled', 'visible']) if (e[k] === undefined) e[k] = true;
    }
    g.elements = g.elements.filter(e => TYPES[e.type]);
  }
  return p;
}
function save() {
  try { localStorage.setItem(LS, JSON.stringify({ p: P, ui: { gui: S.gui, grid: S.grid, gridSize: S.gridSize, snap: S.snap, guides: S.guides, ghost: S.ghost, exp: S.exp } })); }
  catch (e) { if (!save.warned) { save.warned = true; toast('Sauvegarde locale impossible (images trop lourdes ?) — pensez à « Projet › Enregistrer »'); } }
}
function commit() {
  H.stack = H.stack.slice(0, H.i + 1); H.stack.push(JSON.stringify(P));
  if (H.stack.length > 150) H.stack.shift();
  H.i = H.stack.length - 1; save(); updateUndo();
}
function updateUndo() { $('#btnUndo').disabled = H.i <= 0; $('#btnRedo').disabled = H.i >= H.stack.length - 1; }
function restore(i) {
  H.i = i; P = JSON.parse(H.stack[i]);
  if (!P.guis.find(g => g.id === S.gui)) S.gui = P.guis[0].id;
  S.sel = S.sel.filter(id => findEl(P, id)); save(); updateUndo(); renderAll();
}
const undo = () => { if (H.i > 0) restore(H.i - 1); };
const redo = () => { if (H.i < H.stack.length - 1) restore(H.i + 1); };
function setProject(p, msg) {
  P = migrate(p); S.gui = P.guis[0].id; S.sel = []; H.stack = []; H.i = -1; commit();
  renderAll(); fitZoom(); if (msg) toast(msg);
}

const G = () => P.guis.find(g => g.id === S.gui) || P.guis[0];
const sels = () => S.sel.map(id => findEl(P, id)).filter(Boolean);
const gname = g => slugify(g.name, 'gui');

/* ---------- Couleurs ---------- */
const hex2 = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
function parseCol(s) {
  const m = String(s || '').trim().match(/^#?([0-9a-f]{3,8})$/i);
  if (!m) return { hex: '#000000', a: 255 };
  let h = m[1]; if (h.length <= 4) h = [...h].map(c => c + c).join('');
  return { hex: '#' + h.slice(0, 6).toLowerCase(), a: h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255 };
}
function isGrad(v) { const p = String(v || '').split(','); return p.length >= 3 && !p[p.length - 1].trim().startsWith('#'); }
function parseVal(v) {
  if (!v) return null;
  if (isGrad(v)) { const p = v.split(',').map(s => s.trim()); const angle = parseFloat(p.pop()) || 0; return { grad: true, stops: p.map(parseCol), angle }; }
  return { grad: false, stops: [parseCol(v)], angle: 0 };
}
function fmtVal(o) {
  const s = o.stops.map(c => c.hex + (c.a < 255 ? hex2(c.a) : ''));
  return o.grad ? s.join(',') + ',' + (o.angle | 0) : s[0];
}
function solid(s) { s = String(s).trim(); return /^[0-9a-f]{3,8}$/i.test(s) ? '#' + s : s; }
function cssCol(v) {
  if (!v) return 'transparent';
  if (isGrad(v)) { const p = v.split(',').map(s => s.trim()); const a = parseFloat(p.pop()) || 0; return `linear-gradient(${90 - a}deg, ${p.map(solid).join(', ')})`; }
  return solid(v);
}
const firstCol = v => (!v ? 'transparent' : isGrad(v) ? solid(v.split(',')[0]) : solid(v));

/* ---------- Rendu des éléments ---------- */
function fontCSS(f) {
  const fam = /^fira_code/.test(f.name || '') ? '"Fira Code",monospace' : (!f.name || f.name === 'noto_sans') ? '"Noto Sans",sans-serif' : 'sans-serif';
  return `font-family:${fam};font-size:${num(f.size, 14)}px;font-weight:${f.bold === '1' ? 700 : 400};font-style:${f.italic === '1' ? 'italic' : 'normal'}`;
}
function radiusCSS(m) {
  if (m.shape === 'ellipse') return '50%';
  if (m.shape !== 'rounded_rectangle') return '0';
  const r = String(m.shape_corner_radius || '2').split(',').map(v => num(v) + 'px');
  return r.length === 4 ? r.join(' ') : r[0];
}
function boxCSS(m, bg, border, outerShadow) {
  const bw = num(m.border_width), sw = num(m.shadow_width);
  const ins = outerShadow ? 0 : sw;
  return `inset:${ins}px;background:${cssCol(bg)};border:${bw}px solid ${firstCol(border)};border-radius:${radiusCSS(m)};` + (sw ? `box-shadow:0 0 ${Math.max(2, sw * (outerShadow ? 1 : 1.5))}px ${outerShadow ? 0 : sw / 2}px rgba(0,0,0,.45);` : '');
}
function alignCSS(m, padH) {
  const h = m.text_horiz_alignment || 'center', v = m.text_vert_alignment || 'center';
  const ph = num(m.text_horiz_alignment_padding, padH), pv = num(m.text_vert_alignment_padding, 0);
  return `justify-content:${{ left: 'flex-start', right: 'flex-end' }[h] || 'center'};align-items:${{ top: 'flex-start', bottom: 'flex-end' }[v] || 'center'};padding:${pv}px ${Math.max(0, ph)}px;text-align:${h}`;
}
function textShadow(m, c) { const s = num(m.text_shadow_size); if (!s) return ''; const [ox, oy] = String(m.text_shadow_offset || '0,0').split(',').map(v => num(v)); return `text-shadow:${ox}px ${oy}px ${s}px ${firstCol(c.text_shadow)};`; }
function stateOf(el) {
  if (!el.enabled) return 'disabled';
  if (S.preview) return S.run.press === el.id ? 'active' : S.hover === el.id ? 'hovered' : 'normal';
  return S.state;
}
const pick3 = (c, st, kind) => c[st + '_' + kind] || c['normal_' + kind];
function richHTML(src, link) {
  const doc = new DOMParser().parseFromString('<div>' + String(src || '') + '</div>', 'text/html');
  const walk = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return esc(c.textContent);
    if (c.nodeType !== 1) return '';
    const t = c.tagName.toLowerCase(), inner = walk(c);
    if (t === 'br') return '<br>';
    if (['b', 'strong', 'i', 'em', 'u', 'p'].includes(t)) return `<${t}>${inner}</${t}>`;
    if (t === 'font') {
      let st = ''; const col = c.getAttribute('color'), sz = parseFloat(c.getAttribute('size'));
      if (col && /^#?[0-9a-f]{3,8}$/i.test(col)) st += `color:${solid(col)};`; else if (col && /^[a-z]+$/i.test(col)) st += `color:${col};`;
      if (sz) st += `font-size:${(sz * 3.5).toFixed(1)}px;`;
      return `<span style="${st}">${inner}</span>`;
    }
    if (t === 'a') return `<a data-link="${esc(c.getAttribute('href') || '')}" style="color:${link};text-decoration:underline">${inner}</a>`;
    return inner;
  }).join('');
  return walk(doc.body.firstChild);
}
function shapeSVG(el) {
  const p = el.props, w = el.w, h = el.h, sw = Math.max(0, num(p.strokeW)), gid = 'g_' + el.id;
  const f = parseCol(p.fill), f2 = p.fill2 ? parseCol(p.fill2) : null, sc = parseCol(p.stroke);
  let defs = '', fill = `fill="${f.hex}" fill-opacity="${(f.a / 255).toFixed(3)}"`;
  if (f2) {
    defs = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="${p.gradDir === 'h' ? 1 : 0}" y2="${p.gradDir === 'h' ? 0 : 1}"><stop offset="0" stop-color="${f.hex}" stop-opacity="${(f.a / 255).toFixed(3)}"/><stop offset="1" stop-color="${f2.hex}" stop-opacity="${(f2.a / 255).toFixed(3)}"/></linearGradient></defs>`;
    fill = `fill="url(#${gid})"`;
  }
  const stroke = sw > 0 ? `stroke="${sc.hex}" stroke-opacity="${(sc.a / 255).toFixed(3)}" stroke-width="${sw}"` : 'stroke="none"';
  let shape;
  if (p.kind === 'rect') shape = `<rect x="${sw / 2}" y="${sw / 2}" width="${Math.max(0, w - sw)}" height="${Math.max(0, h - sw)}" rx="${num(p.radius)}" ${fill} ${stroke}/>`;
  else if (p.kind === 'ellipse') shape = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${Math.max(0, w / 2 - sw / 2)}" ry="${Math.max(0, h / 2 - sw / 2)}" ${fill} ${stroke}/>`;
  else if (p.kind === 'ligne') shape = `<line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="${f2 ? `url(#${gid})` : f.hex}" stroke-opacity="${(f.a / 255).toFixed(3)}" stroke-width="${sw || h}"/>`;
  else shape = `<polygon points="${shapePoints(p.kind, w, h, p.sides, sw / 2).map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" ${fill} ${stroke}/>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;stroke-linecap:butt">${defs}${shape}</svg>`;
}
function visual(el, st) {
  const c = st.colours, m = st.misc, p = el.props, state = stateOf(el), F = fontCSS(st.font);
  const run = S.preview ? S.run : null;
  switch (el.type) {
    case 'button':
      return `<div class="vis" style="${boxCSS(m, pick3(c, state, 'bg'), pick3(c, state, 'border'))};color:${firstCol(pick3(c, state, 'text'))};${F};${alignCSS(m, 10)};${textShadow(m, c)}">${esc(p.text)}</div>`;
    case 'label': {
      const txt = run && run.texts[el.id] != null ? run.texts[el.id] : p.text;
      return `<div class="vis" style="inset:0;background:${cssCol(c.dark_bg)};color:${firstCol(state === 'disabled' ? c.disabled_text : c.normal_text)};${F};${alignCSS(m, 0)};${textShadow(m, c)}">${esc(txt)}</div>`;
    }
    case 'text_box': {
      const [px, py] = String(m.padding || '5,5').split(',').map(v => num(v));
      return `<div class="vis" style="${boxCSS(m, c.dark_bg, c.normal_border)};color:${firstCol(c.normal_text)};${F};display:block;white-space:normal;padding:${py}px ${px}px;line-height:${num(m.line_spacing, 1.25)}">${richHTML(p.html, firstCol(c.link_text))}</div>`;
    }
    case 'text_entry_line': case 'text_entry_box': {
      const [px, py] = String(m.padding || (el.type === 'text_entry_line' ? '2,2' : '5,5')).split(',').map(v => num(v));
      const multi = el.type === 'text_entry_box';
      const bg = state === 'disabled' ? (c.disabled_dark_bg || c.dark_bg) : c.dark_bg;
      const base = `${boxCSS(m, bg, c.normal_border)};color:${firstCol(c.normal_text)};${F};justify-content:flex-start;align-items:${multi ? 'flex-start' : 'center'};padding:${py}px ${px + 2}px;white-space:${multi ? 'pre-wrap' : 'pre'}`;
      if (run) {
        const val = run.texts[el.id] ?? p.initial ?? '';
        const tag = multi ? `<textarea data-entry="${esc(el.id)}" placeholder="${esc(p.placeholder)}" style="all:unset;width:100%;height:100%;caret-color:${firstCol(c.text_cursor)}">${esc(val)}</textarea>` : `<input data-entry="${esc(el.id)}" ${p.hidden ? 'type="password"' : ''} value="${esc(val)}" placeholder="${esc(p.placeholder)}" style="all:unset;width:100%;caret-color:${firstCol(c.text_cursor)}">`;
        return `<div class="vis" style="${base}">${tag}</div>`;
      }
      const shown = p.initial ? (p.hidden ? '•'.repeat(p.initial.length) : esc(p.initial)) : `<span style="opacity:.5">${esc(p.placeholder)}</span>`;
      return `<div class="vis" style="${base}">${shown}</div>`;
    }
    case 'panel':
      return `<div class="vis" style="${boxCSS(m, c.dark_bg, c.normal_border)}"></div>`;
    case 'window': {
      const parts = (el.style && el.style.parts) || {}, tbp = (parts['#title_bar'] || {}).colours || {}, cbp = (parts['#close_button'] || {}).colours || {};
      const bw = num(m.border_width), tb = m.enable_title_bar === '0' ? 0 : num(m.title_bar_height, 28), close = m.enable_close_button !== '0';
      let h = `<div class="vis" style="${boxCSS(m, c.dark_bg, c.normal_border, true)}"></div>`;
      if (tb) {
        h += `<div class="win-title" style="height:${tb}px;left:${bw}px;right:${bw + (close ? tb : 0)}px;top:${bw}px;background:${cssCol(tbp.normal_bg || c.normal_bg)};color:${firstCol(tbp.normal_text || c.normal_text)};border-bottom:1px solid ${firstCol(tbp.normal_border || c.normal_border)};${F}">${esc(p.title)}</div>`;
        if (close) h += `<div class="win-close" style="width:${tb}px;height:${tb}px;top:${bw}px;right:${bw}px;background:${cssCol(cbp.normal_bg || c.normal_bg)};color:${firstCol(cbp.normal_text || c.normal_text)};font:14px 'Fira Code',monospace">✕</div>`;
      }
      return h;
    }
    case 'image': {
      const ok = /^data:image\//.test(p.preview || '');
      return `<div class="vis" style="inset:0">${ok ? `<img src="${esc(p.preview)}" alt="" style="width:100%;height:100%;display:block">` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:center;white-space:normal;padding:4px;font:11px Inter,sans-serif;color:#fff;background:repeating-linear-gradient(45deg,#ff00ff55 0 8px,#ff00ff30 8px 16px);outline:1px dashed #ff00ffaa;outline-offset:-1px">${esc((p.path || '').split('/').pop() || 'image')}</div>`}</div>`;
    }
    case 'shape':
      return `<div class="vis" style="inset:0">${shapeSVG(el)}</div>`;
    case 'horizontal_slider': {
      const parts = (el.style.parts || {})['#sliding_button'] || {}, pc = parts.colours || {};
      const bw = num(m.border_width), sw = num(m.shadow_width), arrows = m.enable_arrow_buttons !== '0', aw = arrows ? 20 : 0, sbw = num(m.sliding_button_width, 20);
      const lo = num(p.min), hi = num(p.max, 100), val = run && run.values[el.id] != null ? run.values[el.id] : num(p.value);
      const inner = Math.max(0, el.w - 2 * sw - 2 * bw - 2 * aw - sbw), pos = aw + (hi > lo ? (val - lo) / (hi - lo) : 0) * inner;
      const btn = (l, w, txt, bg) => `<div style="position:absolute;top:0;bottom:0;left:${l}px;width:${w}px;background:${cssCol(bg)};color:${firstCol(c.normal_text)};display:flex;align-items:center;justify-content:center;font-size:10px">${txt}</div>`;
      return `<div class="vis" style="${boxCSS(m, c.dark_bg, c.normal_border)}">${arrows ? btn(0, aw, '◀', c.normal_bg) + `<div style="position:absolute;top:0;bottom:0;right:0;width:${aw}px;background:${cssCol(c.normal_bg)};color:${firstCol(c.normal_text)};display:flex;align-items:center;justify-content:center;font-size:10px">▶</div>` : ''}<div style="position:absolute;top:0;bottom:0;left:${pos}px;width:${sbw}px;background:${cssCol(pc.normal_bg || c.normal_bg)};border:1px solid ${firstCol(pc.normal_border || c.normal_border)};box-sizing:border-box"></div></div>`;
    }
    case 'drop_down_menu': {
      const opts = String(p.options || '').split('\n').map(s => s.trim()).filter(Boolean);
      const sel = run && run.values[el.id] != null ? run.values[el.id] : (opts.includes(p.selected) ? p.selected : opts[0] || '');
      const ow = num(m.open_button_width, 20);
      let h = `<div class="vis" style="${boxCSS(m, pick3(c, state, 'bg'), pick3(c, state, 'border'))};color:${firstCol(pick3(c, state, 'text'))};${F};justify-content:center;padding-right:${ow}px">${esc(sel)}<span style="position:absolute;right:0;top:0;bottom:0;width:${ow}px;display:flex;align-items:center;justify-content:center;font-size:10px;border-left:1px solid ${firstCol(c.normal_border)}">${m.expand_direction === 'up' ? '▲' : '▼'}</span></div>`;
      if (run && run.dd === el.id) {
        const up = m.expand_direction === 'up';
        h += `<div style="position:absolute;left:0;right:0;${up ? 'bottom:100%' : 'top:100%'};background:${cssCol(c.dark_bg)};border:1px solid ${firstCol(c.normal_border)};z-index:5">${opts.map(o => `<div data-opt="${esc(o)}" style="height:${el.h - 6}px;display:flex;align-items:center;justify-content:center;color:${firstCol(c.normal_text)};background:${cssCol(o === sel ? c.selected_bg : c.normal_bg)};${F};cursor:pointer">${esc(o)}</div>`).join('')}</div>`;
      }
      return h;
    }
    case 'selection_list': {
      const items = String(p.items || '').split('\n').map(s => s.trim()).filter(Boolean);
      const pc = ((el.style.parts || {})['#item_list_item'] || {}).colours || {};
      const ih = num(m.list_item_height, 20), chosen = run ? (run.values[el.id] || []) : [];
      return `<div class="vis" style="${boxCSS(m, c.dark_bg, c.normal_border)};display:block">${items.map(it => { const on = chosen.includes(it); return `<div data-item="${esc(it)}" style="height:${ih}px;display:flex;align-items:center;justify-content:center;background:${cssCol(on ? (pc.selected_bg || c.selected_bg) : (pc.normal_bg || c.normal_bg))};color:${firstCol(on ? (pc.selected_text || c.selected_text) : (pc.normal_text || c.normal_text))};${F}">${esc(it)}</div>`; }).join('')}</div>`;
    }
    case 'progress_bar': {
      const mx = num(p.max, 100) || 100, v = Math.max(0, Math.min(mx, num(p.value)));
      return `<div class="vis" style="${boxCSS(m, c.unfilled_bar, c.normal_border)};color:${firstCol(c.normal_text)};${F};justify-content:center;align-items:center"><div style="position:absolute;left:0;top:0;bottom:0;width:${(v / mx) * 100}%;background:${cssCol(c.filled_bar)}"></div><span style="position:relative;${textShadow(m, c) || `text-shadow:0 1px 2px ${firstCol(c.text_shadow)}`}">${v.toFixed(1)}/${mx.toFixed(1)}</span></div>`;
    }
    case 'check_box': {
      const on = run && run.values[el.id] != null ? run.values[el.id] : !!p.checked;
      return `<div class="vis" style="${boxCSS(m, on ? c.selected_bg : pick3(c, state, 'bg'), on ? (c.selected_border || c.normal_border) : c.normal_border)};color:${firstCol(c.normal_text)};justify-content:center;align-items:center;font:${Math.round(el.h * .7)}px 'Noto Sans',sans-serif">${on ? esc(m.check_symbol || '✓') : ''}</div><div style="position:absolute;left:100%;top:0;bottom:0;margin-left:6px;display:flex;align-items:center;white-space:nowrap;color:${firstCol(c.normal_text)};${F}">${esc(p.text)}</div>`;
    }
  }
  return '';
}
function elHTML(g, el, ghost) {
  if (el.hiddenInEditor && !S.preview && !ghost) return '';
  if (S.preview && (S.run.hidden[el.id] ?? !el.visible)) return '';
  const T = TYPES[el.type], st = effStyle(P, el);
  const cls = ['el']; if (!el.visible && !S.preview) cls.push('hid'); if (el.locked) cls.push('lockd'); if (S.dropTarget === el.id) cls.push('dropTarget');
  let h = visual(el, st);
  if (T.container) {
    const i = contentInset(P, el);
    h += `<div class="content" style="left:${i.l}px;top:${i.t}px;right:${i.r}px;bottom:${i.b}px;overflow:hidden">${childrenOf(g, el.id).map(c => elHTML(g, c, ghost)).join('')}</div>`;
  }
  return `<div class="${cls.join(' ')}" ${ghost ? '' : `data-id="${esc(el.id)}"`} style="left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px">${h}</div>`;
}
const guiHTML = (g, ghost) => childrenOf(g, null).map(el => elHTML(g, el, ghost)).join('');

/* ---------- Géométrie ---------- */
function absOrigin(el) {
  if (!el.parent) return { x: 0, y: 0 };
  const p = findEl(P, el.parent); if (!p) return { x: 0, y: 0 };
  const o = absOrigin(p), i = contentInset(P, p);
  return { x: o.x + p.x + i.l, y: o.y + p.y + i.t };
}
function absRect(el) { const o = absOrigin(el); return { x: o.x + el.x, y: o.y + el.y, w: el.w, h: el.h }; }
function contentRect(el) { const r = absRect(el), i = contentInset(P, el); return { x: r.x + i.l, y: r.y + i.t, w: r.w - i.l - i.r, h: r.h - i.t - i.b }; }
const inside = (pt, r) => pt.x >= r.x && pt.y >= r.y && pt.x <= r.x + r.w && pt.y <= r.y + r.h;
function stagePt(e) { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / S.zoom, y: (e.clientY - r.top) / S.zoom }; }
const snapV = v => S.snap ? Math.round(v / S.gridSize) * S.gridSize : Math.round(v);
function containerAt(pt, movers) {
  const g = G(), ex = new Set();
  for (const m of movers) { ex.add(m.id || m.el.id); descendants(g, m.id || m.el.id).forEach(d => ex.add(d.id)); }
  let best = null, bd = -1;
  for (const [el, d] of treeOrder(g)) {
    if (!TYPES[el.type].container || ex.has(el.id) || el.hiddenInEditor) continue;
    if (inside(pt, contentRect(el)) && d >= bd) { best = el.id; bd = d; }
  }
  return best;
}

/* ---------- Rendu général ---------- */
function renderAll() { syncStagebar(); renderTabs(); renderStage(); renderLayers(); renderInspector(); renderStatus(); updateUndo(); }
function renderTabs() {
  const badge = g => { const V = g.visibility; return { always: 'toujours', toggle: keyLabel(V.key), open_close: keyLabel(V.key) + '/' + keyLabel(V.key2), hold: 'maintenir ' + keyLabel(V.key), timer: V.delay + ' s', condition: 'si…', manual: 'manuel' }[V.mode]; };
  $('#guiTabs').innerHTML = P.guis.map(g => `<button class="tab ${g.id === S.gui && !S.preview ? 'on' : ''} ${S.preview && !S.run.vis[g.id] ? 'hiddenGui' : ''}" data-gui="${g.id}" title="Visibilité : ${esc(badge(g))}">${esc(g.name)}<span class="vm">${esc(badge(g))}</span></button>`).join('') + `<button class="tab add" data-gui="+" title="Nouveau GUI">+ GUI</button>`;
}
function renderStage() {
  const R = P.resolution, z = S.zoom;
  stage.style.width = R.w + 'px'; stage.style.height = R.h + 'px'; stage.style.transform = `scale(${z})`;
  sizer.style.width = R.w * z + 'px'; sizer.style.height = R.h * z + 'px';
  const gb = $('#gameBg'); gb.style.backgroundColor = P.game.bg || '#202020';
  gb.style.backgroundImage = /^data:image\//.test(P.game.image || '') ? `url("${P.game.image}")` : 'none';
  const gl = $('#gridLayer'), gs = Math.max(2, S.gridSize);
  gl.style.display = S.grid && !S.preview ? '' : 'none';
  gl.style.backgroundImage = 'linear-gradient(to right,rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.08) 1px,transparent 1px)';
  gl.style.backgroundSize = `${gs}px ${gs}px`;
  document.body.classList.toggle('preview', S.preview);
  if (S.preview) { root.innerHTML = P.guis.filter(g => S.run.vis[g.id]).map(g => guiHTML(g)).join(''); $('#ghost').innerHTML = ''; }
  else { root.innerHTML = guiHTML(G()); $('#ghost').innerHTML = S.ghost ? P.guis.filter(g => g !== G()).map(g => guiHTML(g, true)).join('') : ''; }
  $('#zoomFit').textContent = Math.round(z * 100) + '%';
  renderOverlay();
}
function renderOverlay() {
  if (S.preview) { overlay.innerHTML = ''; return; }
  const z = S.zoom, list = sels().filter(e => guiOf(P, e) === G() && !e.hiddenInEditor);
  let h = '';
  for (const el of list) {
    const r = absRect(el);
    h += `<div class="selbox ${list.length > 1 ? 'multi' : ''}" data-id="${esc(el.id)}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;border-width:${1.5 / z}px">`;
    if (list.length === 1) {
      h += `<span class="tagname" style="transform:scale(${1 / z});transform-origin:0 100%">${esc(el.id)}</span>`;
      if (!el.locked) {
        const s = 9 / z;
        for (const d of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
          const x = d.includes('w') ? -s / 2 : d.includes('e') ? r.w - s / 2 : r.w / 2 - s / 2;
          const y = d.includes('n') ? -s / 2 : d.includes('s') ? r.h - s / 2 : r.h / 2 - s / 2;
          h += `<div class="hdl" data-h="${d}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-width:${1.5 / z}px;cursor:${d}-resize"></div>`;
        }
      }
    }
    h += '</div>';
  }
  h += guidesHTML();
  if (S.band) h += `<div class="band" style="left:${S.band.x}px;top:${S.band.y}px;width:${S.band.w}px;height:${S.band.h}px;border-width:${1 / z}px"></div>`;
  overlay.innerHTML = h;
}
function guidesHTML() {
  const z = S.zoom;
  return S.guidesLines.map(gl => gl.v ? `<div class="guide" style="left:${gl.p}px;top:0;bottom:0;width:${1 / z}px"></div>` : `<div class="guide" style="top:${gl.p}px;left:0;right:0;height:${1 / z}px"></div>`).join('');
}
/* Mises à jour légères pendant un glisser : on déplace les nœuds existants au lieu de tout reconstruire. */
const nodeOf = id => root.querySelector(`.el[data-id="${CSS.escape(id)}"]`);
function placeNodes(list) { for (const el of list) { const n = nodeOf(el.id); if (n) { n.style.left = el.x + 'px'; n.style.top = el.y + 'px'; } } }
function syncOverlay() {
  for (const b of overlay.querySelectorAll('.selbox[data-id]')) { const el = findEl(P, b.dataset.id); if (!el) continue; const r = absRect(el); b.style.left = r.x + 'px'; b.style.top = r.y + 'px'; }
  overlay.querySelectorAll('.guide').forEach(x => x.remove());
  overlay.insertAdjacentHTML('beforeend', guidesHTML());
}
function setDropTarget(id) {
  if (S.dropTarget === id) return;
  const o = S.dropTarget && nodeOf(S.dropTarget); if (o) o.classList.remove('dropTarget');
  S.dropTarget = id; const n = id && nodeOf(id); if (n) n.classList.add('dropTarget');
}
function applyZoom() {
  const R = P.resolution, z = S.zoom;
  stage.style.transform = `scale(${z})`; sizer.style.width = R.w * z + 'px'; sizer.style.height = R.h * z + 'px';
  $('#zoomFit').textContent = Math.round(z * 100) + '%';
  renderOverlay();
}
function renderLayers() {
  const rows = treeOrder(G());
  $('#layers').innerHTML = rows.length ? rows.map(([el, d]) => `<div class="lay ${S.sel.includes(el.id) ? 'on' : ''}" draggable="true" data-id="${esc(el.id)}" style="padding-left:${6 + d * 14}px">${icon(el.type)}<span class="nm">${esc(el.id)}</span><span class="t">${esc(TYPES[el.type].name)}</span><button data-eye title="Masquer dans l’éditeur" class="${el.hiddenInEditor ? 'act' : ''}">${el.hiddenInEditor ? EYE_OFF : EYE}</button><button data-lock title="Verrouiller" class="${el.locked ? 'act' : ''}">${LOCK}</button></div>`).join('')
    : '<p class="empty">Ce GUI est vide : cliquez un élément ci-dessus ou glissez-le sur l’écran.</p>';
}
function renderStatus() {
  const st = $('#status');
  if (S.preview) {
    const keys = P.guis.map(g => { const V = g.visibility; const k = { toggle: `${keyLabel(V.key)} → ${g.name}`, open_close: `${keyLabel(V.key)} ouvre / ${keyLabel(V.key2)} ferme ${g.name}`, hold: `maintenir ${keyLabel(V.key)} → ${g.name}`, timer: `${g.name} après ${V.delay} s` }[V.mode]; return k; }).filter(Boolean);
    st.innerHTML = `<span><b style="color:var(--live)">Mode test</b></span><span>${esc(keys.join(' · ') || 'Aucun raccourci')}</span><span>clics : boutons, cases, curseurs, menus</span>`;
    return;
  }
  const g = G(), s = sels();
  let t = `<span>${esc(g.name)} · ${g.elements.length} élément${g.elements.length > 1 ? 's' : ''}</span>`;
  if (s.length === 1) { const e = s[0]; t += `<span>${esc(e.id)} : x ${e.x}, y ${e.y} · ${e.w}×${e.h}${e.parent ? ' · dans ' + esc(e.parent) : ''}</span>`; }
  else if (s.length) t += `<span>${s.length} éléments sélectionnés</span>`;
  t += `<span>curseur ${S.mouse.x | 0}, ${S.mouse.y | 0}</span>`;
  st.innerHTML = t;
}
function renderSelection() { renderOverlay(); renderLayers(); renderInspector(); renderStatus(); }
function fitZoom() {
  const vw = viewport.clientWidth - 80, vh = viewport.clientHeight - 80;
  S.zoom = Math.max(0.1, Math.min(1.5, Math.floor(Math.min(vw / P.resolution.w, vh / P.resolution.h) * 100) / 100 || 1));
  renderStage();
}
function setZoom(z, anchor) {
  const old = S.zoom; S.zoom = Math.max(0.1, Math.min(4, Math.round(z * 1000) / 1000));
  if (S.zoom === old) return;
  applyZoom();
  if (anchor) { viewport.scrollLeft += (anchor.x * S.zoom - anchor.x * old); viewport.scrollTop += (anchor.y * S.zoom - anchor.y * old); }
}
function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), 2600);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}

/* ---------- Opérations sur les éléments ---------- */
function addElement(type, pt) {
  if (S.preview) togglePreview(false);
  const g = G(), T = TYPES[type];
  let parent = null;
  if (pt) parent = T.rootOnly ? null : containerAt(pt, []);
  else { const s = sels()[0]; if (s && !T.rootOnly && guiOf(P, s) === g) parent = TYPES[s.type].container ? s.id : (s.parent || null); }
  let x, y;
  if (pt) { const o = parent ? contentRect(findEl(P, parent)) : { x: 0, y: 0 }; x = pt.x - o.x - T.w / 2; y = pt.y - o.y - T.h / 2; }
  else { const cs = contentSize(P, parent ? findEl(P, parent) : null); const n = childrenOf(g, parent).length % 6; x = (cs.w - T.w) / 2 + n * 12; y = (cs.h - T.h) / 2 + n * 12; }
  const el = newElement(P, type, snapV(x), snapV(y), parent);
  g.elements.push(el); S.sel = [el.id]; S.tab = 'el'; commit(); renderAll();
  toast(`${T.name} ajouté : ${el.id}`);
}
function subtree(g, el) { return [el, ...descendants(g, el.id)].map(clone); }
function pasteClones(list, dx = 16, dy = 16) {
  const g = G(), map = {}, out = [];
  for (const c of list) { const old = c.id; c.id = uniqueId(P, old); map[old] = c.id; g.elements.push(c); out.push(c); }
  for (const c of out) {
    if (c.parent && map[c.parent]) c.parent = map[c.parent];
    else { if (!(c.parent && g.elements.some(e => e.id === c.parent))) c.parent = null; c.x += dx; c.y += dy; }
  }
  S.sel = out.filter(c => !out.some(o => o.id === c.parent)).map(c => c.id);
  commit(); renderAll();
}
function copySel() { const g = G(); const top = sels().filter(e => !S.sel.includes(e.parent)); S.clip = top.flatMap(e => subtree(guiOf(P, e) || g, e)); if (S.clip.length) toast(`${top.length} élément(s) copié(s)`); }
function duplicateSel() { copySel(); if (S.clip) pasteClones(clone(S.clip)); }
function deleteSel() {
  const g = G(), ids = new Set();
  for (const e of sels()) { ids.add(e.id); descendants(guiOf(P, e), e.id).forEach(d => ids.add(d.id)); }
  if (!ids.size) return;
  for (const gg of P.guis) gg.elements = gg.elements.filter(e => !ids.has(e.id));
  S.sel = []; commit(); renderAll(); toast(`${ids.size} élément(s) supprimé(s) — Ctrl+Z pour annuler`);
}
function zorder(front) {
  for (const e of sels()) { const g = guiOf(P, e); g.elements.splice(g.elements.indexOf(e), 1); front ? g.elements.push(e) : g.elements.unshift(e); }
  commit(); renderAll();
}
function reparent(el, target) {
  if (el.type === 'window' && target) return false;
  const abs = absRect(el), g = guiOf(P, el);
  el.parent = target || null;
  const o = absOrigin(el); el.x = Math.round(abs.x - o.x); el.y = Math.round(abs.y - o.y);
  g.elements.splice(g.elements.indexOf(el), 1); g.elements.push(el);
  for (const d of descendants(g, el.id)) { g.elements.splice(g.elements.indexOf(d), 1); g.elements.push(d); }
  return true;
}
function align(kind) {
  const list = sels().filter(e => !e.locked); if (!list.length) return;
  let box;
  if (list.length === 1) { const el = list[0], o = absOrigin(el), cs = contentSize(P, el.parent ? findEl(P, el.parent) : null); box = { x: o.x, y: o.y, w: cs.w, h: cs.h }; }
  else { const rs = list.map(absRect); const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)); box = { x: x0, y: y0, w: Math.max(...rs.map(r => r.x + r.w)) - x0, h: Math.max(...rs.map(r => r.y + r.h)) - y0 }; }
  const setAbs = (el, ax, ay) => { const o = absOrigin(el); if (ax != null) el.x = Math.round(ax - o.x); if (ay != null) el.y = Math.round(ay - o.y); };
  if (kind === 'dh' || kind === 'dv') {
    if (list.length < 3) return toast('Sélectionnez au moins 3 éléments pour répartir');
    const hz = kind === 'dh', sorted = [...list].sort((a, b) => hz ? absRect(a).x - absRect(b).x : absRect(a).y - absRect(b).y);
    const total = sorted.reduce((s, e) => s + (hz ? e.w : e.h), 0), gap = ((hz ? box.w : box.h) - total) / (sorted.length - 1);
    let pos = hz ? box.x : box.y;
    for (const e of sorted) { hz ? setAbs(e, pos, null) : setAbs(e, null, pos); pos += (hz ? e.w : e.h) + gap; }
  } else for (const el of list) {
    if (kind === 'l') setAbs(el, box.x, null); if (kind === 'ch') setAbs(el, box.x + (box.w - el.w) / 2, null); if (kind === 'r') setAbs(el, box.x + box.w - el.w, null);
    if (kind === 't') setAbs(el, null, box.y); if (kind === 'cv') setAbs(el, null, box.y + (box.h - el.h) / 2); if (kind === 'b') setAbs(el, null, box.y + box.h - el.h);
  }
  commit(); renderAll();
}
function renameEl(el, raw) {
  const nid = slugify(raw); if (nid === el.id) return;
  if (allElements(P).some(e => e.id === nid)) { toast(`L’identifiant « ${nid} » existe déjà`); return; }
  const old = el.id, re = new RegExp(`\\bui\\.${old}\\b`, 'g');
  el.id = nid;
  for (const g of P.guis) {
    for (const k in g.code) g.code[k] = String(g.code[k] || '').replace(re, 'ui.' + nid);
    for (const e of g.elements) { if (e.parent === old) e.parent = nid; for (const k in e.events) e.events[k] = String(e.events[k] || '').replace(re, 'ui.' + nid); }
  }
  S.sel = S.sel.map(i => i === old ? nid : i);
}
function renameGui(g, raw) {
  const n = slugify(raw, 'gui'), old = gname(g);
  if (n === old) return;
  if (P.guis.some(x => x !== g && gname(x) === n)) { toast(`Un GUI « ${n} » existe déjà`); return; }
  g.name = n;
  const re = new RegExp(`GUIS\\[(["'])${old}\\1\\]`, 'g');
  for (const gg of P.guis) { for (const k in gg.code) gg.code[k] = String(gg.code[k] || '').replace(re, `GUIS["${n}"]`); for (const e of gg.elements) for (const k in e.events) e.events[k] = String(e.events[k] || '').replace(re, `GUIS["${n}"]`); }
}

/* ---------- Souris sur la scène ---------- */
/* Glisser : au plus un calcul par image (requestAnimationFrame), le dernier mouvement gagne. */
function drag(onMove, onUp) {
  let last = null, raf = 0;
  const run = () => { raf = 0; if (last) { const ev = last; last = null; onMove(ev); } };
  const mv = ev => { last = ev; if (!raf) raf = requestAnimationFrame(run); };
  const up = ev => {
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    if (raf) cancelAnimationFrame(raf); run(); onUp(ev);
  };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
function smartGuides(el, nx, ny, ex) {
  const g = G(), sib = childrenOf(g, el.parent || null).filter(s => !ex.has(s.id) && !s.hiddenInEditor);
  const ps = contentSize(P, el.parent ? findEl(P, el.parent) : null);
  const xs = [0, ps.w / 2, ps.w], ys = [0, ps.h / 2, ps.h];
  for (const s of sib) { xs.push(s.x, s.x + s.w / 2, s.x + s.w); ys.push(s.y, s.y + s.h / 2, s.y + s.h); }
  const th = 6 / S.zoom;
  const fit = (pos, size, lines) => { let best = null; for (const off of [0, size / 2, size]) for (const L of lines) { const d = L - (pos + off); if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, L }; } return best; };
  const bx = fit(nx, el.w, xs), by = fit(ny, el.h, ys), o = absOrigin(el);
  if (bx) { nx += bx.d; S.guidesLines.push({ v: true, p: o.x + bx.L }); }
  if (by) { ny += by.d; S.guidesLines.push({ v: false, p: o.y + by.L }); }
  return [nx, ny];
}
function startMove(el, pt) {
  const g = G(), items = sels().filter(x => !x.locked && guiOf(P, x) === g), set = new Set(items.map(x => x.id));
  const movers = items.filter(x => { let p = x.parent; while (p) { if (set.has(p)) return false; const pe = findEl(P, p); p = pe && pe.parent; } return true; });
  const start = movers.map(x => ({ el: x, x: x.x, y: x.y })), prim = start.find(s => s.el === el) || start[0];
  if (!prim) return;
  let moved = false;
  drag(ev => {
    const q = stagePt(ev); let dx = q.x - pt.x, dy = q.y - pt.y;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 3 / S.zoom) return;
    if (!moved) { for (const s of start) { const n = nodeOf(s.el.id); if (n) n.classList.add('moving'); } overlay.querySelectorAll('.selbox').forEach(b => b.classList.add('moving')); document.body.classList.add('dragging'); }
    moved = true; S.guidesLines = [];
    let nx = prim.x + dx, ny = prim.y + dy;
    if (!ev.altKey) { nx = snapV(nx); ny = snapV(ny); }
    if (S.guides && !ev.altKey) [nx, ny] = smartGuides(prim.el, nx, ny, set);
    dx = nx - prim.x; dy = ny - prim.y;
    for (const s of start) { s.el.x = Math.round(s.x + dx); s.el.y = Math.round(s.y + dy); }
    const r = absRect(prim.el);
    setDropTarget(movers.every(m => m.type !== 'window') ? containerAt({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, movers) : null);
    placeNodes(start.map(s => s.el)); syncOverlay(); renderStatus();
  }, () => {
    S.guidesLines = []; S.dropTarget = null; document.body.classList.remove('dragging');
    if (moved) {
      let n = 0;
      for (const s of start) {
        if (s.el.type === 'window') continue;
        const r = absRect(s.el), t = containerAt({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, movers);
        if (t !== (s.el.parent || null) && reparent(s.el, t)) n++;
      }
      commit(); if (n) toast(n === 1 ? `Déplacé ${movers[0].parent ? 'dans ' + movers[0].parent : 'à la racine'}` : `${n} éléments changés de conteneur`);
    }
    renderAll();
  });
}
function startResize(dir, pt) {
  const el = sels()[0]; if (!el) return;
  const s = { x: el.x, y: el.y, w: el.w, h: el.h }, ratio = s.w / s.h;
  drag(ev => {
    const q = stagePt(ev), dx = q.x - pt.x, dy = q.y - pt.y, snap = v => ev.altKey ? Math.round(v) : snapV(v);
    let x = s.x, y = s.y, r = s.x + s.w, b = s.y + s.h;
    if (dir.includes('e')) r = snap(s.x + s.w + dx); if (dir.includes('w')) x = snap(s.x + dx);
    if (dir.includes('s')) b = snap(s.y + s.h + dy); if (dir.includes('n')) y = snap(s.y + dy);
    let w = Math.max(4, r - x), h = Math.max(4, b - y);
    if (ev.shiftKey && dir.length === 2) { h = Math.max(4, Math.round(w / ratio)); if (dir.includes('n')) y = s.y + s.h - h; }
    if (dir.includes('w') && r - x < 4) x = r - 4;
    if (dir.includes('n') && !ev.shiftKey && b - y < 4) y = b - 4;
    Object.assign(el, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
    const n = nodeOf(el.id); if (n) n.outerHTML = elHTML(G(), el); else renderStage();
    renderOverlay(); renderStatus();
  }, () => { commit(); renderAll(); });
}
function startBand(pt, additive) {
  const base = additive ? [...S.sel] : [];
  drag(ev => {
    const q = stagePt(ev);
    S.band = { x: Math.min(pt.x, q.x), y: Math.min(pt.y, q.y), w: Math.abs(q.x - pt.x), h: Math.abs(q.y - pt.y) };
    const B = S.band;
    const hit = G().elements.filter(el => { if (el.hiddenInEditor) return false; const r = absRect(el); return r.x >= B.x && r.y >= B.y && r.x + r.w <= B.x + B.w && r.y + r.h <= B.y + B.h; }).map(el => el.id);
    S.sel = [...new Set([...base, ...hit])];
    renderOverlay(); renderStatus();
  }, () => { S.band = null; renderSelection(); });
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  closePicker();
  if (S.preview) return previewDown(e);
  const pt = stagePt(e), hd = e.target.closest('.hdl');
  if (hd) { e.preventDefault(); return startResize(hd.dataset.h, pt); }
  const node = e.target.closest('#root .el');
  if (node) {
    e.preventDefault();
    const el = findEl(P, node.dataset.id); if (!el) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) { S.sel = S.sel.includes(el.id) ? S.sel.filter(i => i !== el.id) : [...S.sel, el.id]; renderSelection(); return; }
    if (!S.sel.includes(el.id)) { S.sel = [el.id]; if (S.tab !== 'style' && S.tab !== 'code') S.tab = 'el'; }
    renderSelection();
    if (!el.locked) startMove(el, pt);
    return;
  }
  startBand(pt, e.shiftKey);
});
stage.addEventListener('dblclick', e => {
  if (S.preview) return;
  const node = e.target.closest('#root .el'); if (!node) return;
  const el = findEl(P, node.dataset.id);
  if (el && el.parent) { S.sel = [el.parent]; renderSelection(); toast('Parent sélectionné : ' + el.parent); }
});
viewport.addEventListener('pointermove', e => {
  const q = stagePt(e); S.mouse = q;
  if (S.preview) {
    if (root.contains(document.activeElement) && document.activeElement !== root) return renderStatus();
    const node = e.target.closest('#root .el'), id = node ? node.dataset.id : null;
    const el = id && findEl(P, id), hov = el && ['button', 'drop_down_menu', 'check_box'].includes(el.type) ? id : null;
    if (hov !== S.hover) { S.hover = hov; renderStage(); }
  } else renderStatus();
});
/* Zoom à la molette (Ctrl) ou au pincement : progressif, regroupé par image. */
let wheelAcc = 0, wheelPt = null, wheelRaf = 0;
viewport.addEventListener('wheel', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  wheelAcc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY; wheelPt = stagePt(e);
  if (!wheelRaf) wheelRaf = requestAnimationFrame(() => {
    wheelRaf = 0; const f = Math.exp(-Math.max(-250, Math.min(250, wheelAcc)) * 0.0022); wheelAcc = 0;
    setZoom(S.zoom * f, wheelPt);
  });
}, { passive: false });
/* Se déplacer dans la scène : Espace + glisser, ou clic molette. */
let spaceDown = false;
const panKeyTarget = t => t === document.body || t === document.documentElement || viewport.contains(t);
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || S.preview || S.capture || !$('#modal').hidden || !panKeyTarget(e.target)) return;
  e.preventDefault(); if (!spaceDown) { spaceDown = true; viewport.classList.add('canpan'); }
}, true);
const stopPanKey = () => { spaceDown = false; viewport.classList.remove('canpan'); };
document.addEventListener('keyup', e => { if (e.code === 'Space') stopPanKey(); }, true);
window.addEventListener('blur', stopPanKey);
viewport.addEventListener('pointerdown', e => {
  if (!(e.button === 1 || (e.button === 0 && spaceDown))) return;
  e.preventDefault(); e.stopPropagation(); closePicker();
  const sx = viewport.scrollLeft, sy = viewport.scrollTop, cx = e.clientX, cy = e.clientY;
  viewport.classList.add('panning');
  drag(ev => { viewport.scrollLeft = sx - (ev.clientX - cx); viewport.scrollTop = sy - (ev.clientY - cy); }, () => viewport.classList.remove('panning'));
}, true);
viewport.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
viewport.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/x-pygui')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
viewport.addEventListener('drop', e => { const t = e.dataTransfer.getData('text/x-pygui'); if (!t || !TYPES[t]) return; e.preventDefault(); const pt = stagePt(e); addElement(t, { x: Math.max(0, pt.x), y: Math.max(0, pt.y) }); });

/* ---------- Boîte à outils & calques ---------- */
$('#toolbox').innerHTML = Object.entries(TYPES).map(([t, T]) => `<button class="tool" draggable="true" data-type="${t}" title="pygame_gui.elements.${T.py}${t === 'shape' ? ' (forme dessinée)' : ''}">${icon(t)}<span>${T.name}</span></button>`).join('');
$('#toolbox').addEventListener('click', e => { const b = e.target.closest('.tool'); if (b) addElement(b.dataset.type); });
$('#toolbox').addEventListener('dragstart', e => { const b = e.target.closest('.tool'); if (b) { e.dataTransfer.setData('text/x-pygui', b.dataset.type); e.dataTransfer.effectAllowed = 'copy'; } });
const layers = $('#layers');
layers.addEventListener('click', e => {
  const row = e.target.closest('.lay'); if (!row) return;
  const el = findEl(P, row.dataset.id); if (!el) return;
  if (e.target.closest('[data-eye]')) { el.hiddenInEditor = !el.hiddenInEditor; commit(); return renderAll(); }
  if (e.target.closest('[data-lock]')) { el.locked = !el.locked; commit(); return renderAll(); }
  if (e.shiftKey || e.ctrlKey || e.metaKey) S.sel = S.sel.includes(el.id) ? S.sel.filter(i => i !== el.id) : [...S.sel, el.id];
  else S.sel = [el.id];
  if (S.preview) togglePreview(false);
  renderSelection();
});
let layDrag = null;
layers.addEventListener('dragstart', e => { const row = e.target.closest('.lay'); if (row) { layDrag = row.dataset.id; e.dataTransfer.setData('text/plain', layDrag); e.dataTransfer.effectAllowed = 'move'; } });
const layZone = (row, e) => { const r = row.getBoundingClientRect(), y = (e.clientY - r.top) / r.height, el = findEl(P, row.dataset.id); return el && TYPES[el.type].container && y > .28 && y < .72 ? 'in' : y < .5 ? 'before' : 'after'; };
layers.addEventListener('dragover', e => {
  const row = e.target.closest('.lay'); if (!row || !layDrag) return;
  e.preventDefault();
  layers.querySelectorAll('.dropin,.dropbefore').forEach(n => n.classList.remove('dropin', 'dropbefore'));
  const z = layZone(row, e); row.classList.add(z === 'in' ? 'dropin' : 'dropbefore');
  if (z === 'after') { row.classList.remove('dropbefore'); const nx = row.nextElementSibling; if (nx) nx.classList.add('dropbefore'); }
});
layers.addEventListener('dragleave', e => { if (!layers.contains(e.relatedTarget)) layers.querySelectorAll('.dropin,.dropbefore').forEach(n => n.classList.remove('dropin', 'dropbefore')); });
layers.addEventListener('drop', e => {
  const row = e.target.closest('.lay'); if (!row || !layDrag) return;
  e.preventDefault();
  const g = G(), el = findEl(P, layDrag), tgt = findEl(P, row.dataset.id), zone = layZone(row, e); layDrag = null;
  if (!el || !tgt || el === tgt || descendants(g, el.id).includes(tgt)) return renderLayers();
  const np = zone === 'in' ? tgt.id : (tgt.parent || null);
  if (el.type === 'window' && np) { toast('Une fenêtre reste toujours à la racine du GUI'); return renderLayers(); }
  const abs = absRect(el);
  g.elements.splice(g.elements.indexOf(el), 1);
  if (zone === 'in') g.elements.push(el); else g.elements.splice(g.elements.indexOf(tgt) + (zone === 'after' ? 1 : 0), 0, el);
  el.parent = np; const o = absOrigin(el); el.x = Math.round(abs.x - o.x); el.y = Math.round(abs.y - o.y);
  S.sel = [el.id]; commit(); renderAll();
});
layers.addEventListener('dragend', () => { layDrag = null; renderLayers(); });

/* ---------- Champs de l'inspecteur ---------- */
const F = {
  text: (label, b, v, o = {}) => `<label class="f ${o.full ? 'full' : ''}"><span>${label}</span><input type="text" data-b="${esc(b)}" ${o.t ? `data-t="${o.t}"` : ''} value="${esc(v ?? '')}" placeholder="${esc(o.ph ?? '')}" spellcheck="false" autocomplete="off"></label>`,
  num: (label, b, v, o = {}) => `<label class="f ${o.full ? 'full' : ''}"><span>${label}</span><input type="number" data-b="${esc(b)}" data-t="${o.t || 'num'}" value="${esc(v ?? '')}" placeholder="${esc(o.ph ?? '')}" step="${o.step || 'any'}"></label>`,
  sel: (label, b, v, opts, o = {}) => `<label class="f ${o.full ? 'full' : ''}"><span>${label}</span><select data-b="${esc(b)}" ${o.t ? `data-t="${o.t}"` : ''}>${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`,
  chk: (label, b, v) => `<label class="chk"><input type="checkbox" data-b="${esc(b)}" data-t="bool" ${v ? 'checked' : ''}> ${label}</label>`,
  area: (label, b, v, o = {}) => `<label class="f full"><span>${label}</span><textarea data-b="${esc(b)}" class="${o.code ? 'code' : ''}" rows="${o.rows || 4}" spellcheck="false" placeholder="${esc(o.ph || '')}">${esc(v ?? '')}</textarea></label>`,
  color: (label, b, v, inh, o = {}) => `<div class="f ${o.full ? 'full' : ''}"><span>${label}</span>${colorInput(b, v, inh, o)}</div>`,
};
function colorInput(b, v, inh, o = {}) {
  const shown = v || inh || '';
  return `<div class="cf" data-cf="${esc(b)}"><button type="button" class="sw" data-pick="${esc(b)}" data-inh="${esc(inh || '')}" data-t="${o.t || 'inh'}" ${o.noGrad ? 'data-ng="1"' : ''} aria-label="Choisir la couleur"><i style="background:${cssCol(shown)}"></i></button><input class="hex ${v ? '' : 'inh'}" data-b="${esc(b)}" data-t="${o.t || 'inh'}" value="${esc(v || '')}" placeholder="${esc(inh || 'hérité')}" spellcheck="false">${o.noClear ? '' : `<button type="button" class="x" data-clear="${esc(b)}" title="Revenir à la valeur héritée">×</button>`}</div>`;
}
function targets(prefix) {
  if (prefix === 'e') return sels();
  if (prefix === 'e1') return sels().slice(0, 1);
  if (prefix === 'g') return [G()];
  if (prefix === 'p') return [P];
  return [];
}
function readPath(path) { const [pre, ...k] = path.split('.'); let o = targets(pre)[0]; for (const x of k) { if (o == null) return undefined; o = o[x]; } return o; }
function setPath(obj, keys, v, keep) {
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) { if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {}; o = o[keys[i]]; }
  const k = keys[keys.length - 1];
  if (!keep && (v === '' || v == null)) delete o[k]; else o[k] = v;
}
function applyBinding(path, raw, t) {
  const [pre, ...keys] = path.split('.');
  let v = raw, keep = true;
  if (t === 'num') { if (raw === '' || isNaN(Number(raw))) return false; v = Number(raw); }
  else if (t === 'bool') v = !!raw;
  else if (t === 'inh') { keep = false; v = String(raw).trim(); }
  for (const o of targets(pre)) setPath(o, keys, v, keep);
  return true;
}
function readInput(t) { return t.type === 'checkbox' ? t.checked : t.value; }
function bindHost(host) {
  host.addEventListener('input', e => {
    const t = e.target, b = t.dataset && t.dataset.b; if (!b || b === 'e1.id' || b === 'g.name') return;
    if (applyBinding(b, readInput(t), t.dataset.t)) {
      if (t.classList.contains('hex')) { const cf = t.closest('.cf'); const i = cf && cf.querySelector('.sw i'); if (i) i.style.background = cssCol(t.value || t.placeholder); t.classList.toggle('inh', !t.value); }
      liveRefresh(b);
    }
  });
  host.addEventListener('change', e => {
    const t = e.target, b = t.dataset && t.dataset.b; if (!b) return;
    if (b === 'e1.id') { const el = sels()[0]; if (el) renameEl(el, t.value); }
    else if (b === 'g.name') renameGui(G(), t.value);
    else applyBinding(b, readInput(t), t.dataset.t);
    if (b.startsWith('p.resolution')) fitZoom();
    commit(); keepScroll(() => { renderAll(); if (S.modal) renderModal(); });
  });
  host.addEventListener('keydown', e => {
    if (e.key === 'Tab' && e.target.tagName === 'TEXTAREA' && !e.shiftKey) {
      e.preventDefault(); const t = e.target, s = t.selectionStart;
      t.setRangeText('    ', s, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}
function liveRefresh(b) {
  if (/^e1?\.(id|events|props\.bind)/.test(b) || /^g\.code/.test(b) || b === 'p.globalCode') return;
  renderStage(); renderStatus();
  if (b.startsWith('g.visibility') || b.startsWith('p.')) renderTabs();
}
function keepScroll(fn) { const a = inspector.scrollTop, mb = $('#modalBody'), m = mb.scrollTop; fn(); inspector.scrollTop = a; $('#modalBody').scrollTop = m; }

/* ---------- Éditeur de style (inspecteur + modale thème) ---------- */
function layered(layers) {
  const r = { colours: {}, font: {}, misc: {}, images: {} };
  for (const L of layers) for (const k of Object.keys(r)) Object.assign(r[k], (L && L[k]) || {});
  return r;
}
function inheritedFor(level, el, type) {
  const T = TYPES[type];
  const L = [BUILTIN.defaults];
  if (level !== 'defaults') L.push(P.theme.defaults);
  if (level === 'type' || level === 'class' || level === 'el') L.push(BUILTIN.types[T.theme] || {});
  if (level === 'class' || level === 'el') L.push(P.theme.types[type] || {});
  if (level === 'el' && el && el.cls) L.push(P.theme.classes[el.cls] || {});
  return layered(L);
}
const ALL_COLOURS = Object.keys(COLOUR_NAMES);
const COMMON_MISC = ['shape', 'shape_corner_radius', 'border_width', 'shadow_width', 'text_horiz_alignment', 'text_vert_alignment', 'text_horiz_alignment_padding', 'text_vert_alignment_padding', 'text_shadow_size', 'text_shadow_offset'];
function styleEditor(base, block, inh, spec) {
  block = block || {};
  const c = block.colours || {}, f = block.font || {}, m = block.misc || {};
  let h = '';
  if (spec.colours.length) h += `<fieldset><legend>Couleurs</legend>${spec.colours.map(k => F.color(COLOUR_NAMES[k] || k, `${base}.colours.${k}`, c[k], inh.colours[k])).join('')}<p class="hint">Opacité et dégradés dans le sélecteur (pastille). × = revenir à l’hérité.</p></fieldset>`;
  if (spec.font) {
    const tri = [['', 'hérité'], ['1', 'oui'], ['0', 'non']];
    h += `<fieldset><legend>Police</legend>
      ${F.sel('Police', `${base}.font.name`, f.name, [['', `hérité (${inh.font.name || 'noto_sans'})`], ...FONTS], { t: 'inh', full: true })}
      ${F.num('Taille', `${base}.font.size`, f.size, { t: 'inh', ph: inh.font.size || '14' })}
      ${F.sel('Gras', `${base}.font.bold`, f.bold, tri, { t: 'inh' })}
      ${F.sel('Italique', `${base}.font.italic`, f.italic, tri, { t: 'inh' })}
      ${f.name === 'custom' ? F.text('Fichier .ttf (normal)', `${base}.font.regular_path`, f.regular_path, { t: 'inh', ph: 'polices/MaPolice.ttf', full: true }) + F.text('Fichier gras (optionnel)', `${base}.font.bold_path`, f.bold_path, { t: 'inh', full: true }) : ''}
    </fieldset>`;
  }
  if (spec.misc.length) h += `<fieldset><legend>Forme, bordure, texte</legend>${spec.misc.map(k => { const d = MISC[k]; const iv = inh.misc[k];
    if (d.type === 'select') return F.sel(d.label, `${base}.misc.${k}`, m[k], [['', `hérité${iv != null ? ' (' + ((d.options.find(o => o[0] === iv) || [0, iv])[1]) + ')' : ''}`], ...d.options], { t: 'inh' });
    if (d.type === 'number') return F.num(d.label, `${base}.misc.${k}`, m[k], { t: 'inh', ph: iv ?? '' });
    return F.text(d.label, `${base}.misc.${k}`, m[k], { t: 'inh', ph: iv ?? d.ph });
  }).join('')}</fieldset>`;
  if (spec.parts) for (const [pk, pd] of Object.entries(spec.parts)) {
    const pc = ((block.parts || {})[pk] || {}).colours || {};
    h += `<fieldset><legend>${esc(pd.name)} <code>${esc(pk)}</code></legend>${pd.colours.map(k => F.color(COLOUR_NAMES[k] || k, `${base}.parts.${pk}.colours.${k}`, pc[k], (spec.partInh || {})[k] || inh.colours[k])).join('')}</fieldset>`;
  }
  if (spec.images) {
    const im = block.images || {};
    h += `<fieldset><legend>Images du bouton</legend><p class="hint">Chemins relatifs au jeu (PNG). Remplacent le fond dessiné.</p>${['normal_image', 'hovered_image', 'selected_image', 'disabled_image'].map(k => F.text({ normal_image: 'Normal', hovered_image: 'Survolé', selected_image: 'Sélectionné', disabled_image: 'Désactivé' }[k], `${base}.images.${k}`, im[k], { t: 'inh', ph: 'images/bouton.png' })).join('')}</fieldset>`;
  }
  return h;
}

/* ---------- Inspecteur ---------- */
function renderInspector() {
  if (S.preview) {
    inspector.innerHTML = `<div class="ibody"><div class="ihead">${svg('<path d="M7 5l12 7-12 7z"/>')}<div><div class="ty">Mode test</div><div class="py">simulation dans le navigateur</div></div></div>
    <p class="hint">Le jeu réagit comme en Python : touches d’ouverture/fermeture, minuteries, boutons. Le code des boutons est simulé pour <code>gui.cacher()</code>, <code>gui.afficher()</code>, <code>GUIS["nom"].basculer()</code>, <code>ui.x.set_text(…)</code> et <code>print()</code>.</p>
    <fieldset><legend>GUI visibles</legend>${P.guis.map(g => `<label class="chk" style="grid-column:1/-1"><input type="checkbox" data-run="${g.id}" ${S.run.vis[g.id] ? 'checked' : ''}> ${esc(g.name)}</label>`).join('')}</fieldset>
    <button class="b" data-act="restartRun">Recommencer (minuteries à zéro)</button><button class="b live" data-act="stopRun">Quitter le mode test</button></div>`;
    return;
  }
  const s = sels().filter(e => guiOf(P, e) === G());
  let tabs, body;
  if (!s.length) {
    if (!['gui', 'proj'].includes(S.tab)) S.tab = 'gui';
    tabs = [['gui', 'GUI'], ['proj', 'Projet']];
    body = S.tab === 'gui' ? guiPanel() : projectPanel();
  } else {
    if (!['el', 'style', 'code'].includes(S.tab)) S.tab = 'el';
    tabs = [['el', 'Élément'], ['style', 'Style'], ['code', 'Code']];
    body = S.tab === 'el' ? (s.length > 1 ? multiPanel(s) : elementPanel(s[0])) : S.tab === 'style' ? stylePanel(s) : codePanel(s);
  }
  inspector.innerHTML = `<div class="itabs" role="tablist">${tabs.map(([k, l]) => `<button class="itab ${S.tab === k ? 'on' : ''}" data-tab="${k}" role="tab">${l}</button>`).join('')}</div><div class="ibody">${body}</div>`;
}
function head(el) {
  const T = TYPES[el.type];
  return `<div class="ihead">${icon(el.type)}<div><div class="ty">${esc(T.name)}</div><div class="py">pygame_gui.elements.${T.py}${el.type === 'shape' ? ' · surface dessinée' : ''}</div></div></div>`;
}
const alignBar = () => `<div class="algn">${Object.keys(ALIGN).map(k => `<button data-align="${k}" title="${ALIGN_NAMES[k]}" aria-label="${ALIGN_NAMES[k]}">${svg(ALIGN[k])}</button>`).join('')}</div>`;
function anchorPicker(el) {
  const hs = [['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite'], ['stretch', 'Étirer']], vs = [['top', 'Haut'], ['center', 'Centre'], ['bottom', 'Bas'], ['stretch', 'Étirer']];
  return `<div class="f full"><span>Ancrage horizontal</span><div class="anch">${hs.map(([k, l]) => `<button data-anchor="h:${k}" class="${el.anchors.h === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  <div class="f full"><span>Ancrage vertical</span><div class="anch">${vs.map(([k, l]) => `<button data-anchor="v:${k}" class="${el.anchors.v === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  <p class="hint">L’ancrage décide où l’élément reste collé si l’écran ou le conteneur change de taille (anchors de pygame_gui).</p>`;
}
function clsOptions(v) { return [['', 'aucune'], ...Object.keys(P.theme.classes).map(k => [k, k])].concat(v && !P.theme.classes[v] ? [[v, v + ' (vide)']] : []); }
function elementPanel(el) {
  const T = TYPES[el.type], p = el.props, B = 'e.props.';
  let content = '';
  switch (el.type) {
    case 'button': content = F.text('Texte', B + 'text', p.text, { full: true }) + F.text('Info-bulle', B + 'tooltip', p.tooltip, { full: true, ph: 'affichée au survol' }); break;
    case 'label': content = F.text('Texte', B + 'text', p.text, { full: true }) + `<p class="hint">Pour un texte qui suit une variable (score, PV…), voir l’onglet Code › Liaison.</p>`; break;
    case 'text_box': content = F.area('Texte HTML', B + 'html', p.html, { rows: 6 }) + `<p class="hint">Balises pygame_gui : <code>&lt;b&gt;</code> <code>&lt;i&gt;</code> <code>&lt;u&gt;</code> <code>&lt;br&gt;</code> <code>&lt;font color="#f00" size="5"&gt;</code> <code>&lt;a href="id"&gt;</code></p>`; break;
    case 'text_entry_line': content = F.text('Texte initial', B + 'initial', p.initial) + F.text('Indication (vide)', B + 'placeholder', p.placeholder) + F.num('Longueur max (0 = libre)', B + 'maxLen', p.maxLen) + `<div class="f">${F.chk('Chiffres uniquement', B + 'numbersOnly', p.numbersOnly)}${F.chk('Mot de passe (masqué)', B + 'hidden', p.hidden)}</div>`; break;
    case 'text_entry_box': content = F.area('Texte initial', B + 'initial', p.initial, { rows: 3 }) + F.text('Indication (vide)', B + 'placeholder', p.placeholder, { full: true }); break;
    case 'panel': content = `<p class="hint">Conteneur : glissez des éléments dedans. Les enfants bougent, s’affichent et se cachent avec lui.</p>`; break;
    case 'window': content = F.text('Titre', B + 'title', p.title, { full: true }) + `<div class="f full">${F.chk('Redimensionnable', B + 'resizable', p.resizable)}${F.chk('Déplaçable à la souris', B + 'draggable', p.draggable)}${F.chk('Toujours au premier plan', B + 'onTop', p.onTop)}${F.chk('La croix ferme tout le GUI (sinon : seulement la fenêtre)', B + 'closeHidesGui', p.closeHidesGui)}</div>`; break;
    case 'image': content = F.text('Chemin du fichier dans le jeu', B + 'path', p.path, { full: true, ph: 'images/logo.png' }) + `<div class="row wide"><button class="b sm" data-act="pickImage">Choisir une image pour l’aperçu…</button>${p.preview ? '<button class="b sm" data-act="clearImage">Retirer l’aperçu</button>' : ''}</div><p class="hint">L’aperçu reste dans l’éditeur ; le jeu charge le fichier au chemin indiqué (carré rose s’il manque).</p>`; break;
    case 'shape':
      content = F.sel('Forme', B + 'kind', p.kind, SHAPE_KINDS) +
        (p.kind === 'rect' ? F.num('Coins arrondis', B + 'radius', p.radius) : (p.kind === 'polygone' || p.kind === 'etoile') ? F.num(p.kind === 'etoile' ? 'Branches' : 'Côtés', B + 'sides', p.sides, { step: 1 }) : '<span></span>') +
        F.color('Remplissage', B + 'fill', p.fill, '', { t: 'str', noGrad: true, noClear: true }) +
        F.color('2ᵉ couleur (dégradé)', B + 'fill2', p.fill2, '', { t: 'str', noGrad: true }) +
        (p.fill2 ? F.sel('Sens du dégradé', B + 'gradDir', p.gradDir, [['v', 'Vertical'], ['h', 'Horizontal']]) : '') +
        F.color('Contour', B + 'stroke', p.stroke, '', { t: 'str', noGrad: true, noClear: true }) + F.num('Épaisseur contour', B + 'strokeW', p.strokeW, { step: 1 }) +
        `<p class="hint">Dessinée avec pygame.draw sur une surface transparente, affichée par un UIImage.</p>`;
      break;
    case 'horizontal_slider': content = F.num('Valeur', B + 'value', p.value) + F.num('Pas (clic)', B + 'step', p.step) + F.num('Minimum', B + 'min', p.min) + F.num('Maximum', B + 'max', p.max); break;
    case 'drop_down_menu': { const opts = String(p.options || '').split('\n').map(x => x.trim()).filter(Boolean); content = F.area('Options (une par ligne)', B + 'options', p.options, { rows: 4 }) + F.sel('Option de départ', B + 'selected', p.selected, opts.map(o => [o, o]), { full: true }); break; }
    case 'selection_list': content = F.area('Éléments (un par ligne)', B + 'items', p.items, { rows: 5 }) + F.chk('Sélection multiple', B + 'multi', p.multi); break;
    case 'progress_bar': content = F.num('Valeur', B + 'value', p.value) + F.num('Maximum', B + 'max', p.max) + `<p class="hint">Liaison à une variable (ex. <code>joueur_pv</code>) : onglet Code.</p>`; break;
    case 'check_box': content = F.text('Texte', B + 'text', p.text) + F.text('Info-bulle', B + 'tooltip', p.tooltip) + F.chk('Cochée au départ', B + 'checked', p.checked) + `<p class="hint">UICheckBox demande une version récente de pygame_gui (0.6.14 testée).</p>`; break;
  }
  const parent = el.parent ? findEl(P, el.parent) : null;
  return head(el) + `
  <fieldset><legend>Identité</legend>
    ${F.text('Identifiant Python', 'e1.id', el.id, { full: true })}
    <p class="hint">Dans le code : <code>ui.${esc(el.id)}</code> · thème : <code>#${esc(el.id)}</code></p>
    ${F.sel('Classe de style', 'e.cls', el.cls, clsOptions(el.cls))}
    <div class="f"><span>&nbsp;</span><button class="b sm" data-act="newClass">Nouvelle classe…</button></div>
  </fieldset>
  <fieldset><legend>Position et taille</legend>
    ${F.num('X', 'e1.x', el.x, { step: 1 })}${F.num('Y', 'e1.y', el.y, { step: 1 })}${F.num('Largeur', 'e1.w', el.w, { step: 1 })}${F.num('Hauteur', 'e1.h', el.h, { step: 1 })}
    <p class="hint">${parent ? `Relatif à <code>${esc(parent.id)}</code>. <button class="b sm" data-act="unparent">Sortir du conteneur</button>` : 'Relatif à l’écran du jeu.'}</p>
    ${alignBar()}
    ${T.rootOnly ? '<p class="hint">Une fenêtre se place librement (pas d’ancrage).</p>' : anchorPicker(el)}
  </fieldset>
  ${content ? `<fieldset><legend>Contenu</legend>${content}</fieldset>` : ''}
  <fieldset><legend>État</legend>
    <div class="f full">${F.chk('Actif (sinon désactivé, grisé)', 'e.enabled', el.enabled)}${F.chk('Visible à l’ouverture du GUI', 'e.visible', el.visible)}${F.chk('Verrouillé dans l’éditeur', 'e.locked', el.locked)}</div>
  </fieldset>
  <div class="row"><button class="b sm" data-act="front">Premier plan</button><button class="b sm" data-act="back">Arrière-plan</button><button class="b sm" data-act="dup">Dupliquer</button><button class="b sm danger" data-act="del">Supprimer</button></div>`;
}
function multiPanel(s) {
  const types = [...new Set(s.map(e => TYPES[e.type].name))];
  return `<div class="ihead">${svg('<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>')}<div><div class="ty">${s.length} éléments</div><div class="py">${esc(types.join(', '))}</div></div></div>
  <fieldset><legend>Aligner et répartir</legend>${alignBar()}<p class="hint">Alignés entre eux. Avec un seul élément, l’alignement se fait dans son conteneur.</p></fieldset>
  <fieldset><legend>Commun</legend>${F.sel('Classe de style', 'e.cls', s[0].cls, clsOptions(s[0].cls))}<div class="f">${F.chk('Actifs', 'e.enabled', s.every(e => e.enabled))}${F.chk('Visibles', 'e.visible', s.every(e => e.visible))}</div>
  ${F.num('Largeur (tous)', 'e.w', s.every(e => e.w === s[0].w) ? s[0].w : '', { step: 1, ph: 'variable' })}${F.num('Hauteur (tous)', 'e.h', s.every(e => e.h === s[0].h) ? s[0].h : '', { step: 1, ph: 'variable' })}</fieldset>
  <p class="hint">L’onglet Style modifie tous les éléments sélectionnés à la fois.</p>
  <div class="row"><button class="b sm" data-act="dup">Dupliquer</button><button class="b sm danger" data-act="del">Supprimer</button></div>`;
}
function stylePanel(s) {
  const el = s[0], T = TYPES[el.type];
  if (!T.colours.length && !T.misc.length) return head(el) + `<p class="hint">${el.type === 'shape' ? 'Une forme se règle dans l’onglet Élément (couleurs, dégradé, contour).' : 'Un UIImage n’a pas de style de thème : seule l’image compte.'}</p>`;
  const lv = S.styleLevel === 'class' && !el.cls ? 'el' : S.styleLevel;
  const base = lv === 'el' ? 'e.style' : lv === 'class' ? `p.theme.classes.${el.cls}` : `p.theme.types.${el.type}`;
  const block = lv === 'el' ? el.style : lv === 'class' ? P.theme.classes[el.cls] : P.theme.types[el.type];
  const inh = inheritedFor(lv, el, el.type);
  const effC = effStyle(P, el).colours;
  return head(el) + `
  <div class="f full"><span>Modifier le style de</span><div class="seg">
    <button data-level="el" class="${lv === 'el' ? 'on' : ''}">${s.length > 1 ? s.length + ' éléments' : 'Cet élément'}</button>
    <button data-level="class" class="${lv === 'class' ? 'on' : ''}" ${el.cls ? '' : 'disabled title="Aucune classe"'}>${el.cls ? esc(el.cls) : 'Classe'}</button>
    <button data-level="type" class="${lv === 'type' ? 'on' : ''}">Tous : ${esc(T.name)}</button></div></div>
  <p class="hint">${lv === 'el' ? `Bloc de thème <code>#${esc(el.id)}</code> : priorité la plus haute.` : lv === 'class' ? `Bloc <code>${esc(el.cls)}</code> : partagé par tous les éléments de cette classe.` : `Bloc <code>${T.theme}</code> : tous les ${esc(T.name.toLowerCase())}s du jeu.`}</p>
  <div class="row"><button class="b sm" data-act="copyStyle">Copier le style</button><button class="b sm" data-act="pasteStyle" ${S.styleClip ? '' : 'disabled'}>Coller</button><button class="b sm" data-act="resetStyle">Réinitialiser</button>${lv === 'el' ? '<button class="b sm" data-act="newClass">En faire une classe…</button>' : ''}</div>
  ${styleEditor(base, block, inh, { colours: T.colours, font: !['image', 'shape', 'panel'].includes(el.type), misc: T.misc, parts: lv === 'el' ? T.parts : null, partInh: effC, images: T.images })}`;
}
function snippetOptions(el) {
  const g = G(), out = [['', 'Insérer…'], ['gui.cacher()', 'Fermer ce GUI'], ['gui.basculer()', 'Basculer ce GUI']];
  for (const o of P.guis) if (o !== g) out.push([`GUIS["${gname(o)}"].afficher()`, `Ouvrir « ${o.name} »`], [`GUIS["${gname(o)}"].cacher()`, `Fermer « ${o.name} »`]);
  out.push(['pygame.event.post(pygame.event.Event(pygame.QUIT))', 'Quitter le jeu'], ['print("Clic !")', 'Afficher dans la console'], ['gui.contexte["score"] += 10', 'Modifier une variable du jeu']);
  for (const e of g.elements) if (e.type === 'label' || e.type === 'button') out.push([`ui.${e.id}.set_text("Nouveau texte")`, `Changer le texte de ${e.id}`]);
  for (const e of g.elements) if (e !== el && e.type !== 'window') out.push([`ui.${e.id}.hide()`, `Cacher ${e.id}`], [`ui.${e.id}.show()`, `Montrer ${e.id}`]);
  if (el && el.type === 'text_entry_line') out.push([`print("Saisi :", ui.${el.id}.get_text())`, 'Lire le texte saisi']);
  return out;
}
function codePanel(s) {
  if (s.length > 1) return `<p class="hint">Sélectionnez un seul élément pour écrire son code.</p>`;
  const el = s[0], T = TYPES[el.type];
  const evs = Object.entries(T.events);
  let h = head(el);
  if (!evs.length && !['label', 'progress_bar'].includes(el.type)) h += `<p class="hint">Cet élément ne produit pas d’événement. Pilotez-le depuis un autre élément ou depuis le code du GUI : <code>ui.${esc(el.id)}</code>.</p>`;
  for (const [ev, label] of evs) {
    const extra = EVENT_VARS[ev] ? ` · <code>${EVENT_VARS[ev]}</code>` : '';
    h += `<fieldset><legend>${esc(label)}</legend>
      <p class="hint">${ev === 'close' ? 'Quand on clique la croix de la fenêtre.' : `<code>pygame_gui.${EVENTS[ev]}</code>${extra}`}</p>
      ${F.area('Code Python', `e1.events.${ev}`, el.events[ev], { code: true, rows: 4, ph: ev === 'pressed' ? 'gui.cacher()' : '# votre code' })}
      <label class="f full"><select data-snip="${ev}">${snippetOptions(el).map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>
    </fieldset>`;
  }
  if (el.type === 'label' || el.type === 'progress_bar') {
    h += `<fieldset><legend>Liaison (chaque image)</legend>${F.text(el.type === 'label' ? 'Texte = expression Python' : 'Valeur = expression Python', 'e1.props.bind', el.props.bind, { full: true, ph: el.type === 'label' ? 'f"Score : {score}"' : 'joueur_pv' })}
    <p class="hint">Évaluée à chaque image avec les variables du jeu (<code>contexte=globals()</code>). Laissez vide pour un ${el.type === 'label' ? 'texte fixe' : 'réglage manuel'}.</p></fieldset>`;
  }
  h += `<p class="hint">Variables disponibles : <code>gui</code> (ce GUI : <code>.afficher() .cacher() .basculer() .visible</code>), <code>ui</code> (ses éléments), <code>event</code>, <code>GUIS</code> (tous les GUI), <code>gui.contexte</code> (variables du jeu). Pas de <code>return</code> : le code est inséré tel quel.</p>`;
  return h;
}
function keyField(label, b, v) {
  return `<div class="f full"><span>${label}</span><div class="row"><select data-b="${b}" style="flex:1;width:auto">${KEYS.map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(keyLabel(k))} · ${k}</option>`).join('')}</select><button class="b sm keycap ${S.capture === b ? 'wait' : ''}" data-capture="${b}">${S.capture === b ? 'Appuyez…' : 'Capturer'}</button></div></div>`;
}
function guiPanel() {
  const g = G(), V = g.visibility, m = V.mode;
  let vis = F.sel('Mode d’affichage', 'g.visibility.mode', m, VIS_MODES, { full: true });
  if (m === 'toggle' || m === 'hold') vis += keyField(m === 'hold' ? 'Touche à maintenir' : 'Touche', 'g.visibility.key', V.key);
  if (m === 'open_close') vis += keyField('Touche pour ouvrir', 'g.visibility.key', V.key) + keyField('Touche pour fermer', 'g.visibility.key2', V.key2);
  if (m === 'timer') vis += F.num('Apparaît après (s)', 'g.visibility.delay', V.delay) + F.num('Disparaît après (s, 0 = reste)', 'g.visibility.duration', V.duration);
  if (m === 'condition') vis += F.text('Condition Python', 'g.visibility.condition', V.condition, { full: true, ph: 'joueur_pv <= 0' }) + `<p class="hint">Évaluée à chaque image avec vos variables (contexte=globals()). Ex. : <code>joueur_pv &lt;= 0</code>, <code>niveau_termine</code>.</p>`;
  if (['toggle', 'open_close', 'manual'].includes(m)) vis += `<div class="f full">${F.chk('Ouvert au lancement du jeu', 'g.visibility.startVisible', V.startVisible)}</div>`;
  if (m !== 'always') vis += `<div class="f full">${F.chk('Échap le ferme', 'g.visibility.escCloses', V.escCloses)}</div>`;
  vis += `<div class="f full">${F.chk('Bloque le jeu quand il est ouvert (pause)', 'g.visibility.blocking', V.blocking)}</div>`;
  return `<div class="ihead">${svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>')}<div><div class="ty">GUI « ${esc(g.name)} »</div><div class="py">${g.elements.length} élément(s) · aucun sélectionné</div></div></div>
  <fieldset><legend>GUI</legend>${F.text('Nom (Python)', 'g.name', g.name, { full: true })}<p class="hint">Classe <code>${camel(g.name)}</code> · <code>GUIS["${esc(gname(g))}"]</code></p>
    <div class="row wide"><button class="b sm" data-act="dupGui">Dupliquer</button><button class="b sm danger" data-act="delGui" ${P.guis.length < 2 ? 'disabled' : ''}>Supprimer ce GUI</button></div></fieldset>
  <fieldset><legend>Quand le voit-on ?</legend>${vis}</fieldset>
  <fieldset><legend>Code du GUI</legend>
    ${F.area('À la création', 'g.code.init', g.code.init, { code: true, rows: 3, ph: '# une seule fois, au lancement' })}
    ${F.area('À l’ouverture', 'g.code.open', g.code.open, { code: true, rows: 3, ph: 'print("ouvert")' })}
    ${F.area('À la fermeture', 'g.code.close', g.code.close, { code: true, rows: 3 })}
    ${F.area('À chaque image (si visible) — dt en secondes', 'g.code.update', g.code.update, { code: true, rows: 3, ph: 'ui.lbl_temps.set_text(f"{gui.temps:.0f} s")' })}
    <p class="hint">Variables : <code>gui</code>, <code>ui</code>, <code>dt</code>, <code>GUIS</code>, <code>gui.contexte</code>.</p>
  </fieldset>`;
}
function projectPanel() {
  const pal = P.palette.map((c, i) => `<button style="background:${esc(c)}" data-palrm="${i}" title="${esc(c)} — cliquer pour retirer"></button>`).join('');
  return `<div class="ihead">${svg('<path d="M4 4h16v16H4z"/><path d="M4 9h16M9 9v11"/>')}<div><div class="ty">Projet</div><div class="py">${P.guis.length} GUI · ${allElements(P).length} éléments</div></div></div>
  <fieldset><legend>Jeu</legend>${F.text('Nom du jeu', 'p.name', P.name, { full: true })}${F.num('Largeur écran', 'p.resolution.w', P.resolution.w, { step: 1 })}${F.num('Hauteur écran', 'p.resolution.h', P.resolution.h, { step: 1 })}
    ${F.color('Fond du jeu (aperçu)', 'p.game.bg', P.game.bg, '', { t: 'str', noGrad: true, noClear: true, full: true })}
    <div class="row wide"><button class="b sm" data-act="pickBg">Capture du jeu en fond…</button>${P.game.image ? '<button class="b sm" data-act="clearBg">Retirer</button>' : ''}</div>
    <p class="hint">Mettez une capture d’écran de votre jeu en fond pour placer le GUI au bon endroit.</p></fieldset>
  <fieldset><legend>Code global</legend>${F.area('Imports et variables (en haut du fichier)', 'p.globalCode', P.globalCode, { code: true, rows: 5, ph: 'score = 0' })}</fieldset>
  <fieldset><legend>Thème</legend>${F.sel('Thème dans l’export', 'p.themeMode', P.themeMode, [['embed', 'Intégré au code (dict THEME)'], ['file', 'Fichier theme.json séparé']], { full: true })}
    <div class="row wide"><button class="b sm" data-act="openTheme">Ouvrir l’éditeur de thème</button></div></fieldset>
  <fieldset><legend>Palette</legend><div class="pal f full">${pal}</div><p class="hint">Couleurs proposées dans le sélecteur ; ajoutez-en avec le bouton + du sélecteur.</p></fieldset>`;
}

/* Clics dans l'inspecteur */
inspector.addEventListener('click', e => {
  const t = e.target.closest('button,[data-run]'); if (!t) return;
  const d = t.dataset;
  if (d.tab) { S.tab = d.tab; return renderInspector(); }
  if (d.level) { S.styleLevel = d.level; return renderInspector(); }
  if (d.align) return align(d.align);
  if (d.anchor) { const [ax, v] = d.anchor.split(':'); for (const el of sels()) el.anchors[ax] = v; commit(); return renderInspector(); }
  if (d.capture) { S.capture = S.capture === d.capture ? null : d.capture; return renderInspector(); }
  if (d.palrm != null) { P.palette.splice(+d.palrm, 1); commit(); return renderInspector(); }
  if (d.run) { S.run.vis[d.run] = t.checked; renderStage(); renderTabs(); return; }
  if (d.act) return act(d.act);
});
inspector.addEventListener('change', e => {
  const s = e.target.closest('[data-snip]'); if (!s || !s.value) return;
  const el = sels()[0], ev = s.dataset.snip; if (!el) return;
  const cur = String(el.events[ev] || '').replace(/\s+$/, '');
  el.events[ev] = (cur ? cur + '\n' : '') + s.value; commit(); renderInspector();
});
bindHost(inspector);
function act(a) {
  const el = sels()[0], g = G();
  switch (a) {
    case 'front': return zorder(true);
    case 'back': return zorder(false);
    case 'dup': return duplicateSel();
    case 'del': return deleteSel();
    case 'unparent': for (const e of sels()) reparent(e, null); commit(); return renderAll();
    case 'pickImage': S.imgTarget = 'el'; return $('#fileImage').click();
    case 'clearImage': for (const e of sels()) e.props.preview = ''; commit(); return renderAll();
    case 'pickBg': S.imgTarget = 'bg'; return $('#fileImage').click();
    case 'clearBg': P.game.image = ''; commit(); return renderAll();
    case 'openTheme': return openModal('theme');
    case 'newClass': return openModal('newClass');
    case 'copyStyle': S.styleClip = clone(el.style); toast('Style copié'); return renderInspector();
    case 'pasteStyle': if (S.styleClip) { for (const e of sels()) e.style = clone(S.styleClip); commit(); renderAll(); toast('Style collé'); } return;
    case 'resetStyle': {
      const lv = S.styleLevel === 'class' && !el.cls ? 'el' : S.styleLevel;
      if (lv === 'el') for (const e of sels()) e.style = { colours: {}, font: {}, misc: {}, images: {}, parts: {} };
      else if (lv === 'class') P.theme.classes[el.cls] = { colours: {}, font: {}, misc: {} };
      else delete P.theme.types[el.type];
      commit(); renderAll(); return toast('Style réinitialisé');
    }
    case 'dupGui': {
      const ng = clone(g); ng.id = uid(); ng.name = slugify(g.name + '_copie', 'gui'); const map = {};
      P.guis.push(ng);
      for (const e of ng.elements) { const old = e.id; e.id = ' '; const n = uniqueId(P, old); map[old] = n; e.id = n; }
      for (const e of ng.elements) if (e.parent) e.parent = map[e.parent]; S.gui = ng.id; S.sel = []; commit(); renderAll(); return toast('GUI dupliqué : ' + ng.name);
    }
    case 'delGui': return openModal('confirmDelGui');
    case 'restartRun': return startRun();
    case 'stopRun': return togglePreview(false);
  }
}
$('#fileImage').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 3e6) toast('Image lourde : la sauvegarde automatique pourrait échouer');
  const r = new FileReader();
  r.onload = () => {
    if (S.imgTarget === 'bg') P.game.image = r.result;
    else for (const el of sels()) if (el.type === 'image') { el.props.preview = r.result; if (!el.props.path || el.props.path === 'images/icone.png') el.props.path = 'images/' + f.name; }
    commit(); renderAll();
  };
  r.readAsDataURL(f);
});

/* ---------- Sélecteur de couleur ---------- */
picker.addEventListener('pointerdown', e => e.stopPropagation());
document.addEventListener('pointerdown', e => { if (!picker.hidden && !picker.contains(e.target) && !e.target.closest('[data-pick]')) closePicker(); });
document.addEventListener('click', e => {
  const sw = e.target.closest('[data-pick]');
  if (sw) { openPicker(sw); return; }
  const cl = e.target.closest('[data-clear]');
  if (cl) { applyBinding(cl.dataset.clear, '', 'inh'); commit(); keepScroll(() => { renderAll(); if (S.modal) renderModal(); }); }
});
function openPicker(btn) {
  const path = btn.dataset.pick, cur = readPath(path) || btn.dataset.inh || '#ffffff';
  S.pick = { path, t: btn.dataset.t || 'inh', noGrad: btn.dataset.ng === '1', val: parseVal(cur) || parseVal('#ffffff'), si: 0, dirty: false, clearable: !btn.closest('.cf').querySelector('.x') ? false : true };
  renderPicker(); picker.hidden = false;
  const r = btn.getBoundingClientRect(), pw = 264, ph = picker.offsetHeight;
  picker.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.left - pw / 2)) + 'px';
  picker.style.top = (r.bottom + ph + 8 > innerHeight ? Math.max(8, r.top - ph - 8) : r.bottom + 6) + 'px';
}
function renderPicker() {
  const v = S.pick.val;
  picker.innerHTML = `<div class="pv"><i style="background:${cssCol(fmtVal(v))}"></i></div>
  ${S.pick.noGrad ? '' : `<div class="seg"><button data-pm="0" class="${!v.grad ? 'on' : ''}">Uni</button><button data-pm="1" class="${v.grad ? 'on' : ''}">Dégradé</button></div>`}
  <div class="stops">${v.stops.map((s, i) => `<div class="stop"><input type="color" value="${s.hex}" data-si="${i}" aria-label="Couleur ${i + 1}"><input type="range" min="0" max="255" value="${s.a}" data-sa="${i}" aria-label="Opacité ${i + 1}"><span class="al" data-al="${i}">${Math.round(s.a / 2.55)}%</span>${v.grad && v.stops.length > 2 ? `<button class="x" data-sd="${i}" aria-label="Retirer">×</button>` : ''}</div>`).join('')}</div>
  ${v.grad ? `<div class="row"><span>Angle</span><input type="range" min="0" max="359" value="${v.angle}" data-ang style="flex:1"><span class="al" data-angl>${v.angle}°</span>${v.stops.length < 3 ? '<button class="b sm" data-sadd>+ couleur</button>' : ''}</div>` : ''}
  <div class="pal">${P.palette.map(c => `<button style="background:${esc(c)}" data-pc="${esc(c)}" title="${esc(c)}"></button>`).join('')}<button data-padd title="Ajouter à la palette" style="background:var(--panel2)">+</button></div>
  <div class="row"><input class="hexin" value="${esc(fmtVal(v))}" spellcheck="false" style="flex:1;border:1px solid var(--line);background:var(--panel2);border-radius:6px;padding:5px 7px;font:12px 'Fira Code',monospace">${S.pick.clearable ? '<button class="b sm" data-pclr>Hériter</button>' : ''}<button class="b sm primary" data-pok>OK</button></div>`;
}
function pushPick(rerender) {
  const val = fmtVal(S.pick.val);
  applyBinding(S.pick.path, val, S.pick.t); S.pick.dirty = true;
  if (rerender) renderPicker();
  else { picker.querySelector('.pv i').style.background = cssCol(val); const hi = picker.querySelector('.hexin'); if (hi) hi.value = val; }
  document.querySelectorAll('.cf').forEach(cf => { if (cf.dataset.cf === S.pick.path) { cf.querySelector('.sw i').style.background = cssCol(val); const h = cf.querySelector('.hex'); h.value = val; h.classList.remove('inh'); } });
  renderStage();
}
picker.addEventListener('input', e => {
  const t = e.target, d = t.dataset, v = S.pick.val;
  if (d.si != null) { v.stops[+d.si].hex = t.value; S.pick.si = +d.si; pushPick(); }
  else if (d.sa != null) { v.stops[+d.sa].a = +t.value; picker.querySelector(`[data-al="${d.sa}"]`).textContent = Math.round(t.value / 2.55) + '%'; pushPick(); }
  else if (d.ang != null) { v.angle = +t.value; picker.querySelector('[data-angl]').textContent = t.value + '°'; pushPick(); }
});
picker.addEventListener('change', e => { if (e.target.classList.contains('hexin')) { const pv = parseVal(e.target.value.trim()); if (pv) { S.pick.val = pv; pushPick(true); } } });
picker.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset, v = S.pick.val;
  if (d.pm != null) { v.grad = d.pm === '1'; if (v.grad && v.stops.length < 2) v.stops.push({ hex: '#000000', a: 255 }); if (!v.grad) v.stops = v.stops.slice(0, 1); if (v.grad && !v.angle) v.angle = 90; pushPick(true); }
  else if (d.sadd != null) { v.stops.push({ ...v.stops[v.stops.length - 1] }); pushPick(true); }
  else if (d.sd != null) { v.stops.splice(+d.sd, 1); pushPick(true); }
  else if (d.pc) { const c = parseCol(d.pc); v.stops[Math.min(S.pick.si, v.stops.length - 1)] = { hex: c.hex, a: c.a }; pushPick(true); }
  else if (d.padd != null) { const c = fmtVal({ grad: false, stops: [v.stops[S.pick.si] || v.stops[0]] }); if (!P.palette.includes(c)) P.palette.push(c); S.pick.dirty = true; renderPicker(); }
  else if (d.pclr != null) { applyBinding(S.pick.path, '', 'inh'); S.pick.dirty = true; closePicker(); }
  else if (d.pok != null) closePicker();
});
function closePicker() {
  if (picker.hidden) return;
  picker.hidden = true;
  if (S.pick && S.pick.dirty) { commit(); keepScroll(() => { renderAll(); if (S.modal) renderModal(); }); }
  S.pick = null;
}

/* ---------- Mode test ---------- */
function startVis(g) {
  const V = g.visibility;
  if (V.mode === 'always') return true;
  if (V.mode === 'hold' || V.mode === 'timer') return false;
  return !!V.startVisible;
}
function startRun() {
  S.run = { vis: {}, t0: performance.now(), held: new Set(), values: {}, texts: {}, hidden: {}, dd: null, press: null, timer: {} };
  for (const g of P.guis) S.run.vis[g.id] = startVis(g);
  renderAll();
}
function togglePreview(on) {
  S.preview = on === undefined ? !S.preview : on;
  $('#btnPreview').setAttribute('aria-pressed', S.preview);
  $('#btnPreview').lastChild.textContent = S.preview ? 'Arrêter le test' : 'Tester';
  closePicker(); S.hover = null;
  if (S.preview) { startRun(); toast('Mode test : utilisez les touches et cliquez sur le GUI'); tick(); }
  else { S.run = null; renderAll(); }
}
function tick() {
  if (!S.preview) return;
  const t = (performance.now() - S.run.t0) / 1000; let changed = false;
  for (const g of P.guis) {
    const V = g.visibility, r = S.run.timer[g.id] || (S.run.timer[g.id] = {});
    if (V.mode === 'timer') {
      if (!r.done && t >= num(V.delay)) { r.done = true; if (!S.run.vis[g.id]) { S.run.vis[g.id] = true; changed = true; } }
      if (r.done && !r.ended && num(V.duration) > 0 && t >= num(V.delay) + num(V.duration)) { r.ended = true; if (S.run.vis[g.id]) { S.run.vis[g.id] = false; changed = true; } }
    }
    if (V.mode === 'hold') { const w = S.run.held.has(V.key); if (w !== S.run.vis[g.id]) { S.run.vis[g.id] = w; changed = true; } }
  }
  if (changed && !(root.contains(document.activeElement) && document.activeElement !== root)) { renderStage(); renderTabs(); renderInspector(); }
  requestAnimationFrame(tick);
}
function setVis(g, v) { if (S.run.vis[g.id] === v) return; S.run.vis[g.id] = v; S.run.dd = null; renderStage(); renderTabs(); renderInspector(); }
function previewKey(e, down) {
  const k = jsKeyToPygame(e); if (!k) return;
  if (!down) { S.run.held.delete(k); return; }
  if (e.repeat) return;
  S.run.held.add(k);
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  for (const g of [...P.guis].reverse()) {
    const V = g.visibility, vis = !!S.run.vis[g.id];
    let used = false;
    if (V.mode === 'toggle' && V.key === k) { setVis(g, !vis); used = true; }
    else if (V.mode === 'open_close' && V.key === k && !vis) { setVis(g, true); used = true; }
    else if (V.mode === 'open_close' && V.key2 === k && vis) { setVis(g, false); used = true; }
    if (!used && V.escCloses && k === 'K_ESCAPE' && vis) { setVis(g, false); used = true; }
    if (V.mode === 'hold' && V.key === k) used = true;
    if (used) { e.preventDefault(); break; }
  }
}
function simulate(g, el, ev, extra = {}) {
  const code = el ? el.events[ev] : '';
  const notes = [], fill = s => s.replace(/\{[^}]*\}/g, () => String(extra.value ?? extra.text ?? '…'));
  for (const raw of String(code || '').split('\n')) {
    const l = raw.trim(); let m;
    if ((m = l.match(/^gui\.(cacher|afficher|basculer)\(\)/))) visAct(g, m[1]);
    else if ((m = l.match(/^GUIS\[["'](\w+)["']\]\.(afficher|cacher|basculer)\(\)/))) { const t = P.guis.find(x => gname(x) === m[1]); if (t) visAct(t, m[2]); else notes.push(`GUI « ${m[1]} » introuvable`); }
    else if (/pygame\.QUIT/.test(l)) notes.push('le jeu se fermerait');
    else if ((m = l.match(/^print\((.*)\)\s*$/))) notes.push('console : ' + fill(m[1].replace(/^f?["']|["']$/g, '')));
    else if ((m = l.match(/^ui\.(\w+)\.set_text\(f?["'](.*)["']\)/))) S.run.texts[m[1]] = fill(m[2]);
    else if ((m = l.match(/^ui\.(\w+)\.(hide|show)\(\)/))) S.run.hidden[m[1]] = m[2] === 'hide';
  }
  const label = el ? `${el.id} → ${TYPES[el.type].events[ev] || ev}` : '';
  if (label) toast(label + (notes.length ? ' · ' + notes.join(' · ') : ''));
  renderStage(); renderTabs(); renderInspector();
}
function visAct(g, what) { const v = S.run.vis[g.id]; setVis(g, what === 'afficher' ? true : what === 'cacher' ? false : !v); }
function previewDown(e) {
  const node = e.target.closest('#root .el');
  if (!node) { if (S.run.dd) { S.run.dd = null; renderStage(); } return; }
  const el = findEl(P, node.dataset.id); if (!el || !el.enabled) return;
  const g = guiOf(P, el);
  if (e.target.closest('.win-close') && el.type === 'window') {
    simulate(g, el, 'close');
    if (el.props.closeHidesGui) setVis(g, false); else { S.run.hidden[el.id] = true; renderStage(); }
    return;
  }
  const opt = e.target.closest('[data-opt]');
  if (el.type === 'drop_down_menu') {
    if (opt) { S.run.values[el.id] = opt.dataset.opt; S.run.dd = null; simulate(g, el, 'dd_changed', { text: opt.dataset.opt }); }
    else { S.run.dd = S.run.dd === el.id ? null : el.id; renderStage(); }
    return;
  }
  if (el.type === 'button') {
    S.run.press = el.id; renderStage();
    window.addEventListener('pointerup', ev => {
      S.run.press = null;
      const n = document.elementFromPoint(ev.clientX, ev.clientY), over = n && n.closest('#root .el');
      if (over && over.dataset.id === el.id) simulate(g, el, 'pressed'); else renderStage();
    }, { once: true });
    return;
  }
  if (el.type === 'check_box') { const v = !(S.run.values[el.id] ?? el.props.checked); S.run.values[el.id] = v; simulate(g, el, v ? 'checked' : 'unchecked'); return; }
  if (el.type === 'horizontal_slider') {
    const set = ev => { const r = absRect(el), q = stagePt(ev), lo = num(el.props.min), hi = num(el.props.max, 100), st = num(el.props.step, 1) || 1; let v = lo + (q.x - r.x - 20) / Math.max(1, r.w - 40) * (hi - lo); v = Math.max(lo, Math.min(hi, Math.round(v / st) * st)); S.run.values[el.id] = v; renderStage(); return v; };
    set(e); drag(set, ev => simulate(g, el, 'moved', { value: set(ev) }));
    return;
  }
  if (el.type === 'selection_list') {
    const it = e.target.closest('[data-item]'); if (!it) return;
    const cur = S.run.values[el.id] || [], v = it.dataset.item;
    S.run.values[el.id] = el.props.multi ? (cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]) : [v];
    simulate(g, el, 'sel', { text: v }); return;
  }
  if (el.type === 'text_box') { const a = e.target.closest('[data-link]'); if (a) simulate(g, el, 'link', { text: a.dataset.link }); }
}
root.addEventListener('input', e => { const id = e.target.dataset.entry; if (id && S.preview) S.run.texts[id] = e.target.value; });
root.addEventListener('keydown', e => {
  const id = e.target.dataset.entry; if (!id || !S.preview) return;
  if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const el = findEl(P, id); e.target.blur(); simulate(guiOf(P, el), el, 'finished', { text: e.target.value }); }
});

/* ---------- Modales ---------- */
function openModal(kind) { closePicker(); S.modal = kind; $('#modal').hidden = false; renderModal(); setTimeout(() => { const f = $('#modalBody input,#modalBody button'); if (f && kind === 'newClass') f.focus(); }, 30); }
function closeModal() { $('#modal').hidden = true; S.modal = null; closePicker(); }
$('#modalClose').addEventListener('click', closeModal);
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });
bindHost($('#modalBody'));
function hl(code) {
  const re = /(#[^\n]*)|((?:\b[rRbBfF]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|\b(\d+(?:\.\d+)?)\b|\b(def|class|import|from|as|if|elif|else|for|while|in|not|and|or|return|try|except|with|pass|break|continue|True|False|None|lambda|is|global|raise)\b|([A-Za-z_]\w*)(?=\()/g;
  let out = '', last = 0, m;
  while ((m = re.exec(code))) { out += esc(code.slice(last, m.index)); out += `<span class="${m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] ? 'k' : 'fn'}">${esc(m[0])}</span>`; last = m.index + m[0].length; }
  return out + esc(code.slice(last));
}
function warnings() {
  const w = [], els = allElements(P);
  const ids = els.map(e => e.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) w.push('Identifiants en double : ' + [...new Set(dup)].join(', '));
  if (els.some(e => e.type === 'check_box')) w.push('UICheckBox : pygame_gui récent requis (testé avec 0.6.14).');
  for (const e of els) if (e.type === 'image') w.push(`Image « ${e.id} » : placez le fichier ${e.props.path} à côté du jeu.`);
  for (const g of P.guis) {
    if (g.visibility.mode === 'condition' && !g.visibility.condition.trim()) w.push(`GUI « ${g.name} » : condition vide.`);
    for (const e of g.elements) {
      for (const [k, c] of Object.entries(e.events)) if (/^\s*return\b/m.test(c || '')) w.push(`${e.id} (${k}) : « return » interdit dans le code d’événement.`);
      const ps = contentSize(P, e.parent ? findEl(P, e.parent) : null);
      if (e.x + e.w < 0 || e.y + e.h < 0 || e.x > ps.w || e.y > ps.h) w.push(`${e.id} est hors de ${e.parent || 'l’écran'} : il sera invisible.`);
    }
  }
  return w;
}
let dlCap;
async function download(name, text) {
  if (window.claude && window.claude.use) {
    try {
      if (dlCap === undefined) dlCap = await window.claude.use('downloads');
      if (dlCap) { await dlCap.save({ filename: name, data: text }); toast('Enregistré : ' + name); return; }
    } catch (err) { toast('Téléchargement refusé : utilisez Copier'); return; }
  }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Téléchargement de ' + name + ' — s’il est bloqué ici, utilisez Copier');
  } catch (err) { toast('Téléchargement impossible ici : utilisez Copier'); }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copié dans le presse-papiers'); }
  catch (err) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copié'); } catch (e2) { toast('Copie refusée : sélectionnez le code à la main'); } ta.remove(); }
}
let lastGen = null;
function renderModal() {
  const body = $('#modalBody'), title = $('#modalTitle'), k = S.modal;
  if (k === 'export') {
    title.textContent = 'Exporter en Python';
    const gen = lastGen = CG.generate(P, { mode: S.exp.mode, scope: S.exp.scope, currentId: S.gui });
    if (S.exp.file >= gen.files.length) S.exp.file = 0;
    const f = gen.files[S.exp.file], w = warnings();
    const modes = [['class', 'Classe', 'Une classe par GUI. Le plus simple à brancher.'], ['functions', 'Fonctions', 'creer_…(), evenement_…(), maj_…()'], ['direct', 'Code direct', 'Trois blocs à coller dans votre boucle'], ['program', 'Programme complet', 'jeu.py exécutable tout de suite']];
    body.innerHTML = `<div class="cols"><div class="opts">
      <div class="radio" role="radiogroup" aria-label="Format">${modes.map(([v, l, d]) => `<label><input type="radio" name="xm" value="${v}" ${S.exp.mode === v ? 'checked' : ''}><span><b>${l}</b><small>${d}</small></span></label>`).join('')}</div>
      ${F.sel('Thème', 'p.themeMode', P.themeMode, [['embed', 'Intégré au code'], ['file', 'Fichier theme.json']], { full: true })}
      <label class="f"><span>GUI exportés</span><select id="xScope"><option value="all" ${S.exp.scope === 'all' ? 'selected' : ''}>Tous (${P.guis.length})</option><option value="current" ${S.exp.scope === 'current' ? 'selected' : ''}>Seulement « ${esc(G().name)} »</option></select></label>
      <div class="row"><button class="b primary" data-x="copy">Copier ${esc(f.name)}</button><button class="b" data-x="dl">Télécharger</button>${gen.files.length > 1 ? '<button class="b" data-x="dlall">Tout télécharger</button>' : ''}</div>
      ${w.length ? `<div><h2>À vérifier</h2><ul class="hint" style="margin:0;padding-left:18px">${w.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    </div><div style="display:flex;flex-direction:column;gap:10px;min-width:0">
      <div class="ftabs">${gen.files.map((x, i) => `<button data-xf="${i}" class="${i === S.exp.file ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
      ${f.note ? `<p class="hint">${esc(f.note)}</p>` : ''}
      <pre class="code">${hl(f.code)}</pre>
      <h2>Comment l’intégrer</h2><pre class="code" style="max-height:none">${hl(gen.usage)}</pre>
    </div></div>`;
    return;
  }
  if (k === 'theme') { title.textContent = 'Thème du jeu (pygame_gui)'; body.innerHTML = themeModal(); return; }
  if (k === 'project') {
    title.textContent = 'Projet';
    body.innerHTML = `<p>Le projet est enregistré automatiquement dans ce navigateur. Gardez une copie du fichier pour le retrouver ailleurs.</p>
    <div class="row"><button class="b primary" data-x="saveProj">Enregistrer le projet (.json)</button><button class="b" data-x="copyProj">Copier le JSON</button><button class="b" data-x="openProj">Ouvrir un fichier…</button></div>
    <label class="f full"><span>Ou collez un projet JSON</span><textarea id="pasteProj" rows="5" spellcheck="false" placeholder='{"version":1,"name":…}'></textarea></label>
    <div class="row"><button class="b" data-x="loadPaste">Charger le JSON collé</button></div>
    <h2>Recommencer</h2><div class="row"><button class="b" data-x="newProj">Nouveau projet vide</button><button class="b" data-x="demoProj">Projet d’exemple (HUD, pause, options)</button></div>
    <p class="hint">Les deux remplacent le projet actuel (Ctrl+Z ne revient pas en arrière : enregistrez d’abord).</p>`;
    return;
  }
  if (k === 'newClass') {
    title.textContent = 'Nouvelle classe de style';
    body.innerHTML = `<p>Une classe (<code>@nom</code>) partage un style entre plusieurs éléments, comme <code>class_id</code> dans <code>ObjectID</code>.</p>
    <label class="f"><span>Nom de la classe</span><input type="text" id="clsName" placeholder="bouton_menu" spellcheck="false"></label>
    <label class="chk"><input type="checkbox" id="clsMove" checked> Déplacer le style actuel de l’élément dans la classe</label>
    <div class="row"><button class="b primary" data-x="mkClass">Créer et appliquer</button></div>`;
    return;
  }
  if (k === 'confirmDelGui') {
    title.textContent = 'Supprimer le GUI';
    body.innerHTML = `<p>Supprimer « ${esc(G().name)} » et ses ${G().elements.length} éléments ? Ctrl+Z permet d’annuler.</p><div class="row"><button class="b danger" data-x="delGuiOk">Supprimer</button><button class="b" data-x="close">Annuler</button></div>`;
    return;
  }
  if (k === 'import') { title.textContent = 'Importer un GUI Python (pygame_gui)'; body.innerHTML = importModal(); renderImportReport(); return; }
  if (k === 'help') { title.textContent = 'Aide'; body.innerHTML = HELP; }
}

/* ---------- Import de code Python ---------- */
const IMP = { code: '', theme: '', replace: false, single: false, files: [] };
const IMP_PH = "import pygame, pygame_gui\n\nmanager = pygame_gui.UIManager((800, 600))\nbouton = pygame_gui.elements.UIButton(\n    relative_rect=pygame.Rect(350, 275, 100, 50),\n    text='Jouer', manager=manager)\n\n# … ou tout un fichier : classes, fonctions, boucle d'événements";
function importModal() {
  return `<div class="cols"><div class="opts">
    <p class="hint" style="margin:0">Collez le code d’un jeu qui utilise pygame_gui, ou ouvrez ses fichiers. Le code est lu, jamais exécuté.</p>
    <div class="row"><button class="b" data-x="impOpen">Ouvrir .py / theme.json…</button></div>
    ${IMP.files.length ? `<p class="hint" style="margin:0">Ouverts : ${IMP.files.map(f => `<code>${esc(f)}</code>`).join(' ')}</p>` : ''}
    <div class="radio" role="radiogroup" aria-label="Destination">
      <label><input type="radio" name="impMode" value="add" ${IMP.replace ? '' : 'checked'}><span><b>Ajouter au projet</b><small>De nouveaux onglets GUI ; le reste est gardé</small></span></label>
      <label><input type="radio" name="impMode" value="replace" ${IMP.replace ? 'checked' : ''}><span><b>Remplacer le projet</b><small>Reprend aussi le thème, l’écran et le code global</small></span></label>
    </div>
    <label class="chk"><input type="checkbox" id="impSingle" ${IMP.single ? 'checked' : ''}> Tout mettre dans un seul GUI</label>
    <div id="impReport" aria-live="polite"></div>
    <div class="row"><button class="b primary" data-x="impGo" id="impGo">Importer</button><button class="b" data-x="close">Annuler</button></div>
  </div><div style="display:flex;flex-direction:column;gap:10px;min-width:0">
    <label class="f full"><span>Code Python</span><textarea id="impCode" rows="20" spellcheck="false" class="codearea" placeholder="${esc(IMP_PH).replace(/\n/g, '&#10;')}">${esc(IMP.code)}</textarea></label>
    <details ${IMP.theme ? 'open' : ''}><summary>theme.json (si le thème du jeu est dans un fichier)</summary><textarea id="impTheme" rows="6" spellcheck="false" class="codearea" placeholder='{"button": {"colours": {"normal_bg": "#3060ff"}}}'>${esc(IMP.theme)}</textarea></details>
  </div></div>`;
}
let impTimer = null;
function renderImportReport() {
  const box = $('#impReport'), go = $('#impGo'); if (!box) return;
  if (!IMP.code.trim()) { box.innerHTML = '<p class="hint">En attente de code…</p>'; go.disabled = true; return; }
  let R;
  try { R = PYIMPORT.parse(IMP.code, { themeJson: IMP.theme }); }
  catch (err) { box.innerHTML = `<p class="hint">Lecture impossible : ${esc(err.message)}</p>`; go.disabled = true; return; }
  const st = PYIMPORT.stats(R), total = st.reduce((a, s) => a + s.count, 0);
  const modeName = s => (VIS_MODES.find(v => v[0] === s.mode) || [0, s.mode])[1] + (s.mode === 'toggle' || s.mode === 'hold' ? ' (' + keyLabel(s.key) + ')' : '');
  const msgs = [...R.notes, ...R.warnings];
  if (!IMP.replace && R.resolutionFound && (R.resolution.w !== P.resolution.w || R.resolution.h !== P.resolution.h)) msgs.unshift(`Le code vise un écran ${R.resolution.w}×${R.resolution.h}, le projet ${P.resolution.w}×${P.resolution.h} : choisissez « Remplacer » ou changez la taille d’écran ensuite.`);
  go.disabled = !total;
  box.innerHTML = `<h2>Trouvé</h2>` + (total
    ? `<ul class="implist">${st.map(s => `<li><b>${esc(s.name)}</b> <small>${esc(modeName(s))}</small><span>${s.count} élément${s.count > 1 ? 's' : ''} : ${Object.entries(s.byType).map(([t, n]) => n + ' × ' + esc(TYPES[t].name.toLowerCase())).join(', ')}${s.events ? ` · ${s.events} code${s.events > 1 ? 's' : ''} d’événement` : ''}</span></li>`).join('')}</ul>`
    : '<p class="hint">Aucun élément pygame_gui pour l’instant.</p>')
    + `<p class="hint" style="margin:6px 0 0">Écran ${R.resolution.w}×${R.resolution.h}${R.theme ? ' · thème trouvé' : ''}${R.fromStudio ? ' · code exporté par PyGUI Studio (retour à l’identique)' : ''}</p>`
    + (msgs.length ? `<h2>À vérifier</h2><ul class="hint" style="margin:0;padding-left:18px">${msgs.slice(0, 10).map(w => `<li>${esc(w)}</li>`).join('')}${msgs.length > 10 ? `<li>… et ${msgs.length - 10} autre(s)</li>` : ''}</ul>` : '');
}
function doImport() {
  let R; try { R = PYIMPORT.parse(IMP.code, { themeJson: IMP.theme }); } catch (err) { return toast('Lecture impossible : ' + err.message); }
  if (!R.guis.length) return toast('Aucun élément à importer');
  if (S.preview) togglePreview(false);
  const res = PYIMPORT.apply(P, R, { replace: IMP.replace, single: IMP.single });
  migrate(P);
  S.gui = res.guis[0].id; S.sel = []; S.tab = 'gui';
  commit(); closeModal(); renderAll(); fitZoom();
  toast(`${res.elements} élément${res.elements > 1 ? 's' : ''} importé${res.elements > 1 ? 's' : ''} dans ${res.guis.length} GUI — Ctrl+Z pour annuler`);
}
$('#filePy').addEventListener('change', async e => {
  const files = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name)); e.target.value = '';
  if (!files.length) return;
  const py = [], names = [];
  for (const f of files) {
    const txt = await f.text(); names.push(f.name);
    if (/\.json$/i.test(f.name)) IMP.theme = txt; else py.push(txt);
  }
  if (py.length) IMP.code = py.join('\n\n');
  IMP.files = names;
  if (S.modal === 'import') renderModal(); else openModal('import');
});
$('#modalBody').addEventListener('input', e => {
  if (e.target.id === 'impCode') IMP.code = e.target.value;
  else if (e.target.id === 'impTheme') IMP.theme = e.target.value;
  else return;
  clearTimeout(impTimer); impTimer = setTimeout(renderImportReport, 250);
});
function themeModal() {
  const tt = S.themeTarget;
  const list = [['defaults', 'Défauts (tout le jeu)', P.theme.defaults]].concat(Object.entries(TYPES).filter(([t]) => t !== 'shape' && t !== 'image').map(([t, T]) => ['type:' + t, T.name, P.theme.types[t]])).concat(Object.keys(P.theme.classes).map(c => ['class:' + c, c, P.theme.classes[c]]));
  const has = b => b && ['colours', 'font', 'misc'].some(k => b[k] && Object.keys(b[k]).length);
  let base, block, inh, spec, extra = '';
  if (tt === 'defaults') { base = 'p.theme.defaults'; block = P.theme.defaults; inh = layered([BUILTIN.defaults]); spec = { colours: ALL_COLOURS, font: true, misc: COMMON_MISC }; }
  else if (tt.startsWith('type:')) { const t = tt.slice(5), T = TYPES[t]; base = `p.theme.types.${t}`; block = P.theme.types[t]; inh = inheritedFor('type', null, t); spec = { colours: T.colours, font: true, misc: T.misc, images: T.images }; }
  else { const c = tt.slice(6); base = `p.theme.classes.${c}`; block = P.theme.classes[c]; inh = layered([BUILTIN.defaults, P.theme.defaults]); spec = { colours: ALL_COLOURS, font: true, misc: COMMON_MISC };
    const users = allElements(P).filter(e => e.cls === c).map(e => e.id);
    extra = `<p class="hint">Utilisée par : ${users.length ? users.map(u => `<code>${esc(u)}</code>`).join(' ') : 'aucun élément'}</p><div class="row"><button class="b sm danger" data-x="delClass" data-c="${esc(c)}">Supprimer la classe</button></div>`; }
  return `<h2>Partir d’un thème prêt à l’emploi</h2>
  <div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button class="preset" data-preset="${k}"><span class="sws">${p.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${esc(p.name)}</b></button>`).join('')}</div>
  <p class="hint">Appliquer un thème remplace les défauts et les styles par type (vos classes et styles d’éléments sont gardés). Ctrl+Z pour revenir.</p>
  <div class="cols"><div class="opts"><div class="tlist">${list.map(([k, l, b]) => `<button data-tt="${esc(k)}" class="${k === tt ? 'on' : ''}"><span>${esc(l)}</span>${has(b) ? '<span class="dot" title="modifié"></span>' : ''}</button>`).join('')}</div>
    <div class="row"><input id="newCls" type="text" placeholder="nouvelle_classe" style="flex:1;border:1px solid var(--line);background:var(--panel2);border-radius:6px;padding:5px 7px" spellcheck="false"><button class="b sm" data-x="addClass">+ Classe</button></div>
    <details><summary>Importer un theme.json existant</summary><textarea id="importTheme" rows="6" style="width:100%;margin-top:6px;font:12px 'Fira Code',monospace" spellcheck="false" placeholder='{"button": {"colours": {...}}}'></textarea><button class="b sm" data-x="importTheme">Importer</button></details>
  </div><div style="display:flex;flex-direction:column;gap:12px;min-width:0">${extra}${styleEditor(base, block, inh, spec)}</div></div>`;
}
const HELP = `<div class="helpgrid">
<section><h3>Concevoir</h3><ul><li>Cliquez un élément à gauche, ou glissez-le sur l’écran.</li><li>Glissez pour déplacer, poignées pour redimensionner (Maj = garder les proportions, Alt = sans aimant).</li><li>Lâchez un élément sur un panneau ou une fenêtre pour l’y ranger.</li><li>Double-clic : sélectionner le parent. Cadre de sélection : glisser dans le vide.</li></ul></section>
<section><h3>Styler</h3><ul><li>Onglet Style : couleurs (opacité, dégradés), police, forme, bordure, ombre, alignement.</li><li>Trois niveaux : l’élément (#id), une classe (@nom), tous les éléments d’un type.</li><li>Bouton Thème : thèmes prêts, défauts globaux, import d’un theme.json.</li><li>Sélecteur « État » : voir survolé, appuyé, désactivé.</li></ul></section>
<section><h3>Coder</h3><ul><li>Onglet Code : un bloc Python par événement (clic, saisie, curseur…).</li><li><code>gui.cacher()</code>, <code>GUIS["options"].afficher()</code>, <code>ui.titre.set_text("…")</code>.</li><li>Liaisons : un texte ou une barre suit une variable du jeu.</li><li>Sans sélection : code du GUI (création, ouverture, fermeture, chaque image).</li></ul></section>
<section><h3>Afficher</h3><ul><li>Chaque onglet en haut est un GUI : HUD, menu pause, inventaire…</li><li>Toujours visible, touche bascule, touche ouvrir/fermer, maintenir, minuterie, condition Python ou manuel.</li><li>« Tester » simule touches, minuteries et clics.</li></ul></section>
<section><h3>Exporter</h3><ul><li><b>Classe</b> : <code>menu = MenuPause(manager, contexte=globals())</code>.</li><li><b>Fonctions</b> : <code>creer_menu_pause(manager)</code>.</li><li><b>Code direct</b> : 3 blocs à coller.</li><li><b>Programme complet</b> : un jeu.py qui tourne seul.</li><li>pip install pygame-ce pygame_gui</li></ul></section>
<section><h3>Importer</h3><ul><li><b>Importer .py</b> lit un jeu pygame_gui existant, sans l’exécuter : éléments, positions, ancrages, ObjectID, thème, événements.</li><li>Un code exporté par l’éditeur revient à l’identique (affichage, touches, liaisons, code des GUI).</li><li>Thème dans un fichier : collez aussi le theme.json.</li><li>Éléments créés dans une boucle : un seul est repris, à dupliquer.</li></ul></section>
<section><h3>Raccourcis</h3><ul><li><span class="kbd">Ctrl Z</span> / <span class="kbd">Ctrl Y</span> annuler, rétablir</li><li><span class="kbd">Ctrl C</span> <span class="kbd">Ctrl V</span> <span class="kbd">Ctrl D</span> copier, coller, dupliquer</li><li><span class="kbd">Suppr</span> supprimer · <span class="kbd">flèches</span> déplacer (Maj ×10)</li><li><span class="kbd">Ctrl molette</span> ou pincement : zoom · <span class="kbd">Ctrl A</span> tout sélectionner</li><li><span class="kbd">Espace</span> + glisser, ou clic molette : se déplacer dans l’écran</li></ul></section>
</div>`;
$('#modalBody').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.xf != null) { S.exp.file = +d.xf; return renderModal(); }
  if (d.tt) { S.themeTarget = d.tt; return renderModal(); }
  if (d.preset) {
    const keepClasses = P.theme.classes; P.theme = PRESETS[d.preset].theme(); P.theme.classes = keepClasses;
    commit(); renderAll(); renderModal(); return toast('Thème « ' + PRESETS[d.preset].name + ' » appliqué');
  }
  const x = d.x; if (!x) return;
  const f = lastGen && lastGen.files[S.exp.file];
  switch (x) {
    case 'copy': return copyText(f.code);
    case 'dl': return download(f.name, f.code);
    case 'dlall': lastGen.files.forEach((ff, i) => setTimeout(() => download(ff.name, ff.code), i * 300)); return;
    case 'saveProj': return download(slugify(P.name, 'projet') + '.pygui.json', JSON.stringify(P, null, 1));
    case 'copyProj': return copyText(JSON.stringify(P));
    case 'openProj': return $('#fileProject').click();
    case 'loadPaste': try { const p = JSON.parse($('#pasteProj').value); if (!p || !Array.isArray(p.guis)) throw 0; setProject(p, 'Projet chargé'); closeModal(); } catch (err) { toast('JSON de projet invalide'); } return;
    case 'newProj': setProject(emptyProject(), 'Nouveau projet'); return closeModal();
    case 'demoProj': setProject(demoProject(), 'Projet d’exemple chargé'); return closeModal();
    case 'close': return closeModal();
    case 'delGuiOk': { const g = G(); P.guis = P.guis.filter(x => x !== g); S.gui = P.guis[0].id; S.sel = []; commit(); renderAll(); return closeModal(); }
    case 'mkClass': {
      const n = '@' + slugify($('#clsName').value || 'classe', 'classe'); const el = sels()[0];
      if (!P.theme.classes[n]) P.theme.classes[n] = { colours: {}, font: {}, misc: {} };
      if (el && $('#clsMove').checked) { const st = el.style; for (const k of ['colours', 'font', 'misc', 'images']) Object.assign(P.theme.classes[n][k] = P.theme.classes[n][k] || {}, st[k] || {}); for (const e of sels()) { e.style = { colours: {}, font: {}, misc: {}, images: {}, parts: e.style.parts || {} }; } }
      for (const e of sels()) e.cls = n;
      S.styleLevel = 'class'; commit(); closeModal(); renderAll(); return toast('Classe ' + n + ' créée');
    }
    case 'addClass': { const n = '@' + slugify($('#newCls').value || 'classe', 'classe'); if (!P.theme.classes[n]) P.theme.classes[n] = { colours: {}, font: {}, misc: {} }; S.themeTarget = 'class:' + n; commit(); renderAll(); return renderModal(); }
    case 'delClass': { const c = d.c; delete P.theme.classes[c]; for (const e of allElements(P)) if (e.cls === c) e.cls = ''; S.themeTarget = 'defaults'; commit(); renderAll(); return renderModal(); }
    case 'importTheme': return importTheme($('#importTheme').value);
    case 'impOpen': return $('#filePy').click();
    case 'impGo': return doImport();
  }
});
$('#modalBody').addEventListener('change', e => {
  if (e.target.name === 'xm') { S.exp.mode = e.target.value; S.exp.file = 0; save(); renderModal(); }
  if (e.target.id === 'xScope') { S.exp.scope = e.target.value; save(); renderModal(); }
  if (e.target.name === 'impMode') { IMP.replace = e.target.value === 'replace'; renderImportReport(); }
  if (e.target.id === 'impSingle') IMP.single = e.target.checked;
});
function importTheme(txt) {
  let j; try { j = JSON.parse(txt); } catch (e) { return toast('JSON invalide'); }
  const r = PYIMPORT.applyTheme(P, j);
  commit(); renderAll(); renderModal(); toast(`${r.n} bloc(s) de thème importé(s)` + (r.skipped ? ` · ${r.skipped} ignoré(s)` : ''));
}
$('#fileProject').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  f.text().then(t => { const p = JSON.parse(t); if (!p || !Array.isArray(p.guis)) throw 0; setProject(p, 'Projet ouvert : ' + f.name); closeModal(); }).catch(() => toast('Fichier de projet invalide'));
});

/* ---------- Barre du haut & barre de scène ---------- */
$('#guiTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-gui]'); if (!b) return;
  if (b.dataset.gui === '+') {
    let n = P.guis.length + 1, name = 'gui_' + n; while (P.guis.some(g => gname(g) === name)) name = 'gui_' + (++n);
    const g = emptyGui(name); P.guis.push(g); S.gui = g.id; S.sel = []; S.tab = 'gui'; commit();
    if (S.preview) togglePreview(false); renderAll(); return toast('GUI créé : réglez son affichage à droite');
  }
  if (S.preview) { const g = P.guis.find(x => x.id === b.dataset.gui); setVis(g, !S.run.vis[g.id]); return; }
  S.gui = b.dataset.gui; S.sel = []; S.tab = 'gui'; save(); renderAll();
});
$('#btnUndo').addEventListener('click', undo);
$('#btnRedo').addEventListener('click', redo);
$('#btnTheme').addEventListener('click', () => openModal('theme'));
$('#btnImport').addEventListener('click', () => openModal('import'));
$('#btnProject').addEventListener('click', () => openModal('project'));
$('#btnHelp').addEventListener('click', () => openModal('help'));
$('#btnExport').addEventListener('click', () => { if (S.preview) togglePreview(false); openModal('export'); });
$('#btnPreview').addEventListener('click', () => togglePreview());
const resSel = $('#resSel');
function syncStagebar() {
  const R = P.resolution, k = R.w + 'x' + R.h, known = RES.some(([w, h]) => w + 'x' + h === k);
  resSel.innerHTML = RES.map(([w, h]) => `<option value="${w}x${h}">${w} × ${h}</option>`).join('') + '<option value="custom">Personnalisée…</option>';
  resSel.value = known ? k : 'custom'; $('#resCustom').hidden = known; $('#resW').value = R.w; $('#resH').value = R.h;
  $('#optGrid').checked = S.grid; $('#optSnap').checked = S.snap; $('#optGuides').checked = S.guides; $('#optGhost').checked = S.ghost; $('#optGridSize').value = S.gridSize;
}
resSel.addEventListener('change', () => {
  if (resSel.value === 'custom') { $('#resCustom').hidden = false; return; }
  const [w, h] = resSel.value.split('x').map(Number); P.resolution = { w, h }; commit(); syncStagebar(); fitZoom(); renderAll();
});
['resW', 'resH'].forEach(id => $('#' + id).addEventListener('change', () => { const w = +$('#resW').value, h = +$('#resH').value; if (w >= 100 && h >= 100) { P.resolution = { w, h }; commit(); fitZoom(); renderAll(); } }));
$('#optGrid').addEventListener('change', e => { S.grid = e.target.checked; save(); renderStage(); });
$('#optSnap').addEventListener('change', e => { S.snap = e.target.checked; save(); });
$('#optGuides').addEventListener('change', e => { S.guides = e.target.checked; save(); });
$('#optGhost').addEventListener('change', e => { S.ghost = e.target.checked; save(); renderStage(); });
$('#optGridSize').addEventListener('change', e => { S.gridSize = Math.max(2, Math.min(100, +e.target.value || 8)); save(); renderStage(); });
$('#optState').addEventListener('change', e => { S.state = e.target.value; renderStage(); });
$('#zoomIn').addEventListener('click', () => setZoom(S.zoom * 1.25));
$('#zoomOut').addEventListener('click', () => setZoom(S.zoom / 1.25));
$('#zoomFit').addEventListener('click', () => { if (Math.abs(S.zoom - 1) < .01) fitZoom(); else setZoom(1); });

/* ---------- Clavier ---------- */
document.addEventListener('keydown', e => {
  if (S.capture) {
    const k = jsKeyToPygame(e);
    if (k) { e.preventDefault(); applyBinding(S.capture, k, 'str'); S.capture = null; commit(); renderAll(); toast('Touche : ' + keyLabel(k) + ' (pygame.' + k + ')'); }
    return;
  }
  if (!picker.hidden && e.key === 'Escape') { closePicker(); return; }
  if (!$('#modal').hidden) { if (e.key === 'Escape') closeModal(); return; }
  if (S.preview) return previewKey(e, true);
  const tag = e.target.tagName, mod = e.ctrlKey || e.metaKey;
  if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
  const k = e.key.toLowerCase();
  if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); return undo(); }
  if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); return redo(); }
  if (mod && k === 'c') { e.preventDefault(); return copySel(); }
  if (mod && k === 'x') { e.preventDefault(); copySel(); return deleteSel(); }
  if (mod && k === 'v') { e.preventDefault(); if (S.clip) pasteClones(clone(S.clip)); return; }
  if (mod && k === 'd') { e.preventDefault(); return duplicateSel(); }
  if (mod && k === 'a') { e.preventDefault(); S.sel = G().elements.map(x => x.id); return renderSelection(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return deleteSel(); }
  if (e.key === 'Escape') { S.sel = []; return renderSelection(); }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key] && S.sel.length) {
    e.preventDefault(); const st = e.shiftKey ? 10 : 1;
    for (const el of sels()) if (!el.locked) { el.x += arrows[e.key][0] * st; el.y += arrows[e.key][1] * st; }
    clearTimeout(S.nudgeT); S.nudgeT = setTimeout(commit, 400); placeNodes(sels()); syncOverlay(); renderStatus(); renderInspectorSoon();
  }
});
document.addEventListener('keyup', e => { if (S.preview) previewKey(e, false); });
let inspT; function renderInspectorSoon() { clearTimeout(inspT); inspT = setTimeout(() => keepScroll(renderInspector), 120); }
window.addEventListener('resize', () => renderOverlay());

/* ---------- Démarrage ---------- */
function start(data) {
  let d = null;
  if (data && data.p) d = data;
  else { try { d = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { d = null; } }
  P = migrate(d && d.p && Array.isArray(d.p.guis) ? d.p : demoProject());
  if (d && d.ui) { const u = d.ui; Object.assign(S, { gui: u.gui, grid: u.grid ?? true, gridSize: u.gridSize || 8, snap: u.snap ?? true, guides: u.guides ?? true, ghost: !!u.ghost }); if (u.exp) S.exp = Object.assign(S.exp, u.exp); }
  if (!P.guis.find(g => g.id === S.gui)) S.gui = (P.guis[1] || P.guis[0]).id;
  if (!d) { const pause = P.guis.find(g => g.name === 'menu_pause'); if (pause) { S.gui = pause.id; S.sel = ['btn_reprendre']; } }
  H.stack = [JSON.stringify(P)]; H.i = 0;
  syncStagebar(); renderAll(); requestAnimationFrame(fitZoom);
  window.claude?.hot?.snapshot?.(() => ({ p: P, ui: { gui: S.gui, grid: S.grid, gridSize: S.gridSize, snap: S.snap, guides: S.guides, ghost: S.ghost, exp: S.exp } }));
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
