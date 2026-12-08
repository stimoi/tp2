/* PyGUI Studio — import d'un GUI pygame_gui existant écrit en Python.
   Le code n'est jamais exécuté : il est découpé en jetons, les appels UI…(…) sont analysés
   (positions, ancrages, ObjectID, textes…), puis le thème, les événements et, pour le code
   exporté par l'éditeur, l'affichage (touches, minuterie…), les liaisons et le code des GUI. */
const PYIMPORT = (() => {
  const CLASS_MAP = {
    UIButton: 'button', UILabel: 'label', UITextBox: 'text_box', UITextEntryLine: 'text_entry_line', UITextEntryBox: 'text_entry_box',
    UIPanel: 'panel', UIScrollingContainer: 'panel', UIAutoResizingContainer: 'panel',
    UIWindow: 'window', UIImage: 'image', UIHorizontalSlider: 'horizontal_slider', UIDropDownMenu: 'drop_down_menu',
    UISelectionList: 'selection_list', UIProgressBar: 'progress_bar', UIStatusBar: 'progress_bar', UIScreenSpaceHealthBar: 'progress_bar',
    UICheckBox: 'check_box',
  };
  const SIG = {
    UIButton: ['relative_rect', 'text', 'manager', 'container', 'tool_tip_text', 'starting_height', 'parent_element', 'object_id', 'anchors', 'allow_double_clicks', 'generate_click_events_from', 'visible'],
    UILabel: ['relative_rect', 'text', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UITextBox: ['html_text', 'relative_rect', 'manager', 'wrap_to_height', 'starting_height', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UITextEntryLine: ['relative_rect', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UITextEntryBox: ['relative_rect', 'initial_text', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UIPanel: ['relative_rect', 'starting_height', 'manager'],
    UIScrollingContainer: ['relative_rect', 'manager'],
    UIAutoResizingContainer: ['relative_rect', 'min_edges_rect', 'max_edges_rect', 'resize_left', 'resize_right', 'resize_top', 'resize_bottom', 'manager'],
    UIWindow: ['relative_rect', 'manager', 'window_display_title', 'element_id', 'object_id', 'resizable', 'visible', 'draggable'],
    UIImage: ['relative_rect', 'image_surface', 'manager', 'image_is_alpha_premultiplied', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UIHorizontalSlider: ['relative_rect', 'start_value', 'value_range', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible', 'click_increment'],
    UIDropDownMenu: ['options_list', 'starting_option', 'relative_rect', 'manager', 'container', 'parent_element', 'object_id', 'expansion_height_limit', 'anchors', 'visible'],
    UISelectionList: ['relative_rect', 'item_list', 'manager'],
    UIProgressBar: ['relative_rect', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UIStatusBar: ['relative_rect', 'manager', 'sprite', 'follow_sprite', 'percent_method', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UIScreenSpaceHealthBar: ['relative_rect', 'manager', 'sprite_to_monitor', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
    UICheckBox: ['relative_rect', 'text', 'manager', 'container', 'parent_element', 'object_id', 'anchors', 'visible'],
  };
  const UNSUPPORTED = new Set(['UI2DSlider', 'UIForm', 'UIHorizontalScrollBar', 'UIVerticalScrollBar', 'UITabContainer', 'UITooltip', 'UIWorldSpaceHealthBar', 'UIMessageWindow', 'UIConfirmationDialog', 'UIFileDialog', 'UIColourPickerDialog', 'UIConsoleWindow']);
  const EV_FROM_CONST = Object.fromEntries(Object.entries(EVENTS).map(([k, v]) => [v, k]));
  EV_FROM_CONST.UI_BUTTON_START_PRESS = 'pressed';
  const NOTE_TYPE = { UIScrollingContainer: 'UIScrollingContainer importé comme panneau (sans défilement)', UIAutoResizingContainer: 'UIAutoResizingContainer importé comme panneau', UIStatusBar: 'UIStatusBar importée comme barre de progression', UIScreenSpaceHealthBar: 'UIScreenSpaceHealthBar importée comme barre de progression' };

  /* ================= Jetons ================= */
  const OPS3 = ['**=', '//=', '>>=', '<<=', '...'];
  const OPS2 = ['**', '//', '==', '!=', '<=', '>=', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ':=', '<<', '>>', '@='];
  function lex(src) {
    const T = []; const n = src.length; let i = 0, line = 0, depth = 0;
    const push = (t, v, s, e, ln, extra) => { const k = { t, v, s, e, line: ln, d: depth }; if (extra) Object.assign(k, extra); T.push(k); return k; };
    while (i < n) {
      const c = src[i];
      if (c === '\n') { if (depth === 0 && T.length && T[T.length - 1].t !== 'nl') push('nl', '\n', i, i + 1, line); line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f') { i++; continue; }
      if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; continue; }
      if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      const sm = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(src.slice(i, i + 5));
      if (sm) {
        const pre = sm[1].toLowerCase(), q = sm[2], start = i, ln = line, raw = pre.includes('r');
        i += sm[0].length; let val = '';
        while (i < n) {
          if (src.startsWith(q, i)) { i += q.length; break; }
          const ch = src[i];
          if (ch === '\n') { line++; if (q.length === 1) break; }
          if (ch === '\\' && i + 1 < n) {
            const e = src[i + 1];
            if (raw) { val += ch + e; if (e === '\n') line++; i += 2; continue; }
            i += 2;
            const map = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b', f: '\f', v: '\v', 0: '\0' };
            if (e === '\n') { line++; continue; }
            if (e === 'x') { val += String.fromCharCode(parseInt(src.substr(i, 2), 16) || 0); i += 2; continue; }
            if (e === 'u') { val += String.fromCharCode(parseInt(src.substr(i, 4), 16) || 0); i += 4; continue; }
            if (e === 'U') { try { val += String.fromCodePoint(parseInt(src.substr(i, 8), 16) || 0); } catch (err) { /* ignore */ } i += 8; continue; }
            val += e in map ? map[e] : '\\' + e; continue;
          }
          val += ch; i++;
        }
        push('str', val, start, i, ln, { f: pre.includes('f'), b: pre.includes('b') });
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)[jJ]?/.exec(src.slice(i, i + 60));
        const txt = m[0], clean = txt.replace(/_/g, '');
        const v = /[jJ]$/.test(clean) ? NaN : /^0[oO]/.test(clean) ? parseInt(clean.slice(2), 8) : /^0[bB]/.test(clean) ? parseInt(clean.slice(2), 2) : Number(clean);
        push('num', v, i, i + txt.length, line); i += txt.length; continue;
      }
      const nm = /^[A-Za-z_\u00C0-\uFFFF][\w\u00C0-\uFFFF]*/.exec(src.slice(i, i + 200));
      if (nm) { push('name', nm[0], i, i + nm[0].length, line); i += nm[0].length; continue; }
      let op = OPS3.find(o => src.startsWith(o, i)) || OPS2.find(o => src.startsWith(o, i)) || c;
      if ('([{'.includes(op)) { push('op', op, i, i + 1, line); depth++; i++; continue; }
      if (')]}'.includes(op)) { depth = Math.max(0, depth - 1); push('op', op, i, i + 1, line); i++; continue; }
      push('op', op, i, i + op.length, line); i += op.length;
    }
    push('nl', '\n', n, n, line); push('eof', '', n, n, line);
    return T;
  }

  /* ================= Expressions ================= */
  function makeParser(T, src) {
    let i = 0;
    const EOF = T[T.length - 1];
    const peek = (k = 0) => T[i + k] || EOF;
    const isOp = (v, k = 0) => { const t = peek(k); return t.t === 'op' && t.v === v; };
    const isName = (v, k = 0) => { const t = peek(k); return t.t === 'name' && t.v === v; };
    const mk = (type, s, props) => Object.assign({ type, s, e: T[Math.max(0, i - 1)].e }, props);
    const fail = () => { throw new Error('syntaxe'); };
    const expect = v => { if (!isOp(v)) fail(); i++; };
    const COMP = ['<', '>', '==', '>=', '<=', '!='];

    function skipArg(argD) {
      for (;;) {
        const t = peek();
        if (t.t === 'eof' || t.t === 'nl') return;
        if (t.t === 'op' && t.v === ',' && t.d === argD) return;
        if (t.t === 'op' && ')]}'.includes(t.v) && t.d === argD - 1) return;
        i++;
      }
    }
    function safeArg(argD) {
      const s0 = i;
      try {
        const nd = expr();
        const t = peek();
        if (!(t.t === 'op' && (((t.v === ',' || t.v === ':') && t.d === argD) || (')]}'.includes(t.v) && t.d === argD - 1))) && !(t.t === 'name' && (t.v === 'for' || t.v === 'async'))) throw new Error('reste');
        return nd;
      } catch (err) { i = s0; skipArg(argD); return { type: 'raw', s: T[s0].s, e: T[Math.max(s0, i - 1)].e }; }
    }
    function expr() {
      const s = peek().s;
      if (isName('lambda')) { const d = peek().d; i++; while (!isOp(':') || peek().d !== d) { if (peek().t === 'eof' || peek().t === 'nl') fail(); i++; } i++; const body = expr(); return mk('lambda', s, { body }); }
      const a = orTest();
      if (isName('if')) { i++; orTest(); if (!isName('else')) fail(); i++; expr(); return mk('raw', s); }
      return a;
    }
    function orTest() { const s = peek().s; let a = andTest(); while (isName('or')) { i++; const b = andTest(); a = mk('bin', s, { op: 'or', a, b }); } return a; }
    function andTest() { const s = peek().s; let a = notTest(); while (isName('and')) { i++; const b = notTest(); a = mk('bin', s, { op: 'and', a, b }); } return a; }
    function notTest() { const s = peek().s; if (isName('not')) { i++; const a = notTest(); return mk('un', s, { op: 'not', a }); } return comparison(); }
    function comparison() {
      const s = peek().s; let a = bitOr(); let cmp = false;
      for (;;) {
        const t = peek();
        if (t.t === 'op' && COMP.includes(t.v)) i++;
        else if (isName('in')) i++;
        else if (isName('not') && isName('in', 1)) i += 2;
        else if (isName('is')) { i++; if (isName('not')) i++; }
        else break;
        bitOr(); cmp = true;
      }
      return cmp ? mk('raw', s) : a;
    }
    function binLevel(next, ops) {
      return () => { const s = peek().s; let a = next(); while (peek().t === 'op' && ops.includes(peek().v)) { const op = peek().v; i++; const b = next(); a = mk('bin', s, { op, a, b }); } return a; };
    }
    const term = binLevel(factor, ['*', '/', '//', '%', '@']);
    const arith = binLevel(term, ['+', '-']);
    const shift = binLevel(arith, ['<<', '>>']);
    const bitAnd = binLevel(shift, ['&']);
    const bitXor = binLevel(bitAnd, ['^']);
    const bitOr = binLevel(bitXor, ['|']);
    function factor() {
      const s = peek().s;
      if (peek().t === 'op' && ['-', '+', '~'].includes(peek().v)) { const op = peek().v; i++; const a = factor(); return mk('un', s, { op, a }); }
      return power();
    }
    function power() {
      const s = peek().s;
      if (isName('await')) i++;
      const a = primary();
      if (isOp('**')) { i++; const b = factor(); return mk('bin', s, { op: '**', a, b }); }
      return a;
    }
    function primary() {
      const s = peek().s; let a = atom();
      for (;;) {
        if (isOp('.')) { i++; if (peek().t !== 'name') fail(); const name = peek().v; i++; a = mk('attr', s, { obj: a, name }); }
        else if (isOp('(')) { const d = peek().d + 1; i++; const { args, kw } = callArgs(d); expect(')'); a = mk('call', s, { f: a, args, kw }); }
        else if (isOp('[')) { const d = peek().d + 1; i++; const idx = safeArg(d); while (isOp(',') || isOp(':')) { i++; if (!isOp(']')) safeArg(d); } expect(']'); a = mk('sub', s, { obj: a, index: idx }); }
        else return a;
      }
    }
    function callArgs(d) {
      const args = [], kw = {};
      while (!isOp(')')) {
        if (peek().t === 'eof') fail();
        if (isOp('*') || isOp('**')) { i++; safeArg(d); }
        else if (peek().t === 'name' && isOp('=', 1)) { const k = peek().v; i += 2; kw[k] = safeArg(d); }
        else args.push(safeArg(d));
        if (isOp(',')) i++; else if (!isOp(')')) { skipArg(d); if (isOp(',')) i++; else if (!isOp(')')) fail(); }
      }
      return { args, kw };
    }
    function seqItems(close, d) {
      const items = [];
      while (!isOp(close)) {
        if (peek().t === 'eof') fail();
        if (isName('for') || isName('async')) { skipArg(d); continue; }
        if (isOp('*')) { i++; }
        items.push(safeArg(d));
        if (isName('for')) return null;
        if (isOp(',')) i++; else if (!isOp(close)) fail();
      }
      return items;
    }
    function skipToClose(close, d) { while (!(isOp(close) && peek().d === d - 1)) { if (peek().t === 'eof') fail(); i++; } }
    function atom() {
      const t = peek(), s = t.s;
      if (t.t === 'num') { i++; return mk('num', s, { v: t.v }); }
      if (t.t === 'str') {
        let v = '', f = false, b = false;
        while (peek().t === 'str') { v += peek().v; f = f || peek().f; b = b || peek().b; i++; }
        return mk('str', s, { v, f, b });
      }
      if (t.t === 'name') {
        i++;
        if (t.v === 'True') return mk('const', s, { v: true });
        if (t.v === 'False') return mk('const', s, { v: false });
        if (t.v === 'None') return mk('const', s, { v: null });
        return mk('name', s, { v: t.v });
      }
      if (isOp('...')) { i++; return mk('const', s, { v: null }); }
      if (isOp('(')) {
        const d = t.d + 1; i++;
        if (isOp(')')) { i++; return mk('tuple', s, { items: [] }); }
        const first = safeArg(d);
        if (isName('for')) { skipToClose(')', d); i++; return mk('raw', s); }
        if (isOp(')')) { i++; return first; }
        const items = [first];
        while (isOp(',')) { i++; if (isOp(')')) break; items.push(safeArg(d)); }
        expect(')'); return mk('tuple', s, { items });
      }
      if (isOp('[')) {
        const d = t.d + 1; i++;
        const items = seqItems(']', d);
        if (!items) { skipToClose(']', d); i++; return mk('raw', s); }
        expect(']'); return mk('list', s, { items });
      }
      if (isOp('{')) {
        const d = t.d + 1; i++;
        const keys = [], vals = [], set = [];
        while (!isOp('}')) {
          if (peek().t === 'eof') fail();
          if (isOp('**')) { i++; safeArg(d); }
          else {
            const k = safeArg(d);
            if (isOp(':')) { i++; keys.push(k); vals.push(safeArg(d)); }
            else if (isName('for')) { skipToClose('}', d); break; }
            else set.push(k);
          }
          if (isOp(',')) i++; else if (!isOp('}')) { skipToClose('}', d); break; }
        }
        expect('}');
        return set.length && !keys.length ? mk('raw', s) : mk('dict', s, { keys, vals });
      }
      fail();
    }
    return {
      at(idx) { i = idx; try { const nd = expr(); return { node: nd, end: i }; } catch (err) { return { node: null, end: idx + 1 }; } },
      listAt(idx) {
        i = idx;
        try {
          const s = peek().s, d = peek().d, first = expr();
          if (!(isOp(',') && peek().d === d)) return { node: first, end: i };
          const items = [first];
          while (isOp(',') && peek().d === d) { i++; if (peek().t === 'nl' || peek().t === 'eof' || isOp(';')) break; items.push(expr()); }
          return { node: mk('tuple', s, { items }), end: i };
        } catch (err) { return { node: null, end: idx + 1 }; }
      },
      primaryAt(idx) { i = idx; try { const nd = primary(); return { node: nd, end: i }; } catch (err) { return { node: null, end: idx + 1 }; } },
    };
  }

  /* ================= Utilitaires de lignes ================= */
  const indentOf = l => (/^ */.exec(l) || [''])[0].length;
  const isBlank = l => /^\s*(#.*)?$/.test(l);
  function dedent(lines) {
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const ind = Math.min(...lines.filter(l => l.trim()).map(indentOf));
    return lines.map(l => l.slice(Math.min(ind, indentOf(l)))).join('\n');
  }
  function stripDoc(lines) {
    let k = 0; while (k < lines.length && !lines[k].trim()) k++;
    const f = (lines[k] || '').trim(), q = f.startsWith('"""') ? '"""' : f.startsWith("'''") ? "'''" : null;
    if (!q) return lines;
    if (f.length > 3 && f.slice(3).includes(q)) return lines.slice(k + 1);
    for (let j = k + 1; j < lines.length; j++) if (lines[j].includes(q)) return lines.slice(j + 1);
    return lines;
  }
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const snake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').toLowerCase();
  const normRef = s => String(s || '').replace(/\s+/g, '').replace(/\.get_container\(\)$/, '').replace(/^\(|\)$/g, '');
  const lastSeg = s => { const m = /([A-Za-z_]\w*)(?:\[['"]?([\w ]+)['"]?\])?$/.exec(s || ''); return m ? (m[2] || m[1]) : ''; };

  /* ================= Analyse ================= */
  function parse(source, opts = {}) {
    const src = String(source || '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/^\t+/, m => '    '.repeat(m.length))).join('\n');
    const L = src.split('\n');
    const T = lex(src);
    const P = makeParser(T, src);
    const warnings = [], notes = [];
    const warn = w => { if (!warnings.includes(w)) warnings.push(w); };
    const note = w => { if (!notes.includes(w)) notes.push(w); };

    /* Débuts d'instructions et portées de premier niveau (class / def en colonne 0) */
    const lineStart = [0]; for (let k = 0; k < src.length; k++) if (src[k] === '\n') lineStart.push(k + 1);
    const colOf = t => t.s - lineStart[t.line];
    const stmtStarts = [];
    for (let k = 0; k < T.length; k++) {
      const t = T[k]; if (t.t === 'nl' || t.t === 'eof') continue;
      const prev = T[k - 1];
      if (!prev || prev.t === 'nl' || (prev.t === 'op' && prev.v === ';' && prev.d === 0)) stmtStarts.push(k);
    }
    const scopes = []; let cur = null;
    for (const k of stmtStarts) {
      const t = T[k]; if (colOf(t) !== 0) continue;
      if (cur) { cur.end = t.line - 1; cur = null; }
      const isAsync = t.t === 'name' && t.v === 'async';
      const kw = isAsync ? T[k + 1] : t;
      if (kw.t === 'name' && (kw.v === 'class' || kw.v === 'def')) {
        const nameTok = T[(isAsync ? k + 1 : k) + 1];
        cur = { kind: kw.v, name: nameTok ? nameTok.v : '', start: t.line, end: L.length - 1, tok: k };
        scopes.push(cur);
      }
    }
    const scopeAt = ln => scopes.find(s => ln >= s.start && ln <= s.end) || null;

    /* Sous-classes d'éléments (class Bouton(pygame_gui.elements.UIButton): …) */
    const BASE = Object.assign({}, Object.fromEntries(Object.keys(CLASS_MAP).map(k => [k, k])));
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 0; k < T.length - 2; k++) {
        if (!(T[k].t === 'name' && T[k].v === 'class' && T[k + 1].t === 'name' && T[k + 2].v === '(')) continue;
        for (let j = k + 3; j < T.length && !(T[j].t === 'op' && T[j].v === ')' && T[j].d === T[k + 2].d); j++) {
          if (T[j].t === 'name' && BASE[T[j].v] && !BASE[T[k + 1].v]) BASE[T[k + 1].v] = BASE[T[j].v];
        }
      }
    }

    /* Marqueurs du code direct exporté (# ---- GUI « x » ----, gui, ui = x, x.ui) */
    const markers = [];
    L.forEach((l, n) => {
      let m;
      if ((m = /^#\s*-{3,}\s*GUI «\s*(.+?)\s*»/.exec(l))) markers.push({ line: n, name: m[1], ind: 0 });
      else if (/^#\s*={3,}/.test(l)) markers.push({ line: n, name: null, ind: 0 });
      else if ((m = /^(\s*)gui, ui(?:, consomme)? = (\w+), \2\.ui(?:, False)?\s*$/.exec(l)) && !scopeAt(n)) markers.push({ line: n, name: m[2], ind: m[1].length });
    });

    /* Nom du GUI d'une ligne */
    const DEFAULT = opts.defaultName || 'gui_importe';
    const GENERIC = new Set(['', 'main', 'run', 'jeu', 'game', 'gui', 'ui', 'boucle', 'loop', 'start', 'setup', 'init', 'demarrer', 'lancer']);
    const nameCache = new Map();
    function scopeName(sc) {
      if (nameCache.has(sc)) return nameCache.get(sc);
      let n;
      if (sc.kind === 'class') {
        let nom = null;
        for (let k = sc.start + 1; k <= sc.end; k++) { const m = /^\s+NOM\s*=\s*["']([^"']+)["']/.exec(L[k]); if (m) { nom = m[1]; break; } }
        n = nom || snake(sc.name).replace(/^gui_|_gui$/g, '') || DEFAULT;
      } else {
        n = sc.name.replace(/^(creer|create|build|make|construire|init|setup|evenements?|gerer|handle|maj|update|mettre_a_jour|draw|dessiner)_/, '');
        if (GENERIC.has(n.toLowerCase())) n = DEFAULT;
      }
      nameCache.set(sc, n); return n;
    }
    function guiAtLine(ln) {
      const sc = scopeAt(ln);
      if (sc && !(sc.kind === 'def' && (GENERIC.has(sc.name.toLowerCase()) || sc.name.startsWith('_')) && markers.length)) return scopeName(sc);
      let mk = null; for (const m of markers) { if (m.line <= ln && (m.ind === 0 || indentOf(L[ln]) >= m.ind || isBlank(L[ln]))) mk = m; }
      if (mk && mk.name) return mk.name;
      return DEFAULT;
    }

    /* Affectations (NOM = expr, a, b = 1, 2, self.x = …) pour évaluer les variables */
    const assigns = {};
    for (const k of stmtStarts) {
      let j = k, eq = -1; const d = T[k].d;
      while (T[j] && T[j].t !== 'nl' && T[j].t !== 'eof') { if (T[j].t === 'op' && T[j].v === '=' && T[j].d === d) { eq = j; break; } if (T[j].t === 'op' && T[j].v === ';' && T[j].d === 0) break; j++; }
      if (eq < 0) continue;
      const targets = []; let curT = '';
      for (let m = k; m < eq; m++) {
        const t = T[m];
        if (t.t === 'op' && t.v === ',' && t.d === d) { targets.push(curT); curT = ''; continue; }
        if (t.t === 'op' && (t.v === '(' || t.v === ')') && t.d === d && (m === k || m === eq - 1)) continue;
        curT += src.slice(t.s, t.e);
      }
      targets.push(curT);
      targets.forEach((tg, idx) => {
        if (!/^[A-Za-z_][\w.]*$/.test(tg)) return;
        (assigns[tg] = assigns[tg] || []).push({ pos: eq + 1, multi: targets.length > 1 ? idx : -1 });
      });
    }
    const nodeCache = new Map();
    const nodeAt = idx => { if (!nodeCache.has(idx)) nodeCache.set(idx, P.listAt(idx).node); return nodeCache.get(idx); };

    /* ---------- Évaluation d'expressions simples ---------- */
    let RES = { w: 800, h: 600 };
    const keyOf = nd => !nd ? null : nd.type === 'name' ? nd.v : nd.type === 'attr' ? (keyOf(nd.obj) ? keyOf(nd.obj) + '.' + nd.name : null) : null;
    const calleeName = nd => nd && nd.type === 'call' ? (nd.f.type === 'name' ? nd.f.v : nd.f.type === 'attr' ? nd.f.name : '') : '';
    const RECT_ATTRS = new Set(['x', 'y', 'w', 'h', 'width', 'height', 'left', 'top', 'right', 'bottom', 'centerx', 'centery', 'center', 'topleft', 'topright', 'bottomleft', 'bottomright', 'midtop', 'midbottom', 'midleft', 'midright', 'size']);
    function rectGet(r, a) {
      const [x, y, w, h] = r;
      switch (a) {
        case 'x': case 'left': return x; case 'y': case 'top': return y; case 'w': case 'width': return w; case 'h': case 'height': return h;
        case 'right': return x + w; case 'bottom': return y + h; case 'centerx': return x + w / 2; case 'centery': return y + h / 2;
        case 'center': return [x + w / 2, y + h / 2]; case 'topleft': return [x, y]; case 'size': return [w, h];
        case 'topright': return [x + w, y]; case 'bottomleft': return [x, y + h]; case 'bottomright': return [x + w, y + h];
        case 'midtop': return [x + w / 2, y]; case 'midbottom': return [x + w / 2, y + h]; case 'midleft': return [x, y + h / 2]; case 'midright': return [x + w, y + h / 2];
      }
      return undefined;
    }
    function rectSet(r, a, v) {
      const n = Array.isArray(v) ? v : [v, v];
      switch (a) {
        case 'x': case 'left': r[0] = v; break; case 'y': case 'top': r[1] = v; break;
        case 'w': case 'width': r[2] = v; break; case 'h': case 'height': r[3] = v; break;
        case 'right': r[0] = v - r[2]; break; case 'bottom': r[1] = v - r[3]; break;
        case 'centerx': r[0] = v - r[2] / 2; break; case 'centery': r[1] = v - r[3] / 2; break;
        case 'center': r[0] = n[0] - r[2] / 2; r[1] = n[1] - r[3] / 2; break;
        case 'topleft': r[0] = n[0]; r[1] = n[1]; break; case 'size': r[2] = n[0]; r[3] = n[1]; break;
        case 'topright': r[0] = n[0] - r[2]; r[1] = n[1]; break; case 'bottomleft': r[0] = n[0]; r[1] = n[1] - r[3]; break;
        case 'bottomright': r[0] = n[0] - r[2]; r[1] = n[1] - r[3]; break;
        case 'midtop': r[0] = n[0] - r[2] / 2; r[1] = n[1]; break; case 'midbottom': r[0] = n[0] - r[2] / 2; r[1] = n[1] - r[3]; break;
        case 'midleft': r[0] = n[0]; r[1] = n[1] - r[3] / 2; break; case 'midright': r[0] = n[0] - r[2]; r[1] = n[1] - r[3] / 2; break;
      }
    }
    const isRect = v => v && typeof v === 'object' && Array.isArray(v.R);
    function toRect(v) {
      if (isRect(v)) return v.R.slice();
      if (Array.isArray(v)) {
        if (v.length === 4 && v.every(x => typeof x === 'number')) return v.slice();
        if (v.length === 2 && Array.isArray(v[0]) && Array.isArray(v[1])) return [v[0][0], v[0][1], v[1][0], v[1][1]];
      }
      return null;
    }
    function lookup(key, pos, depth) {
      const list = assigns[key]; if (!list || depth > 25) return undefined;
      let a = null; for (const x of list) { if (x.pos < pos) a = x; }
      if (!a) a = list[0];
      let v = ev(nodeAt(a.pos), a.pos, depth + 1);
      if (a.multi >= 0) v = Array.isArray(v) ? v[a.multi] : isRect(v) ? v.R[a.multi] : undefined;
      if (isRect(v)) {
        const r = v.R.slice();
        const mods = [];
        for (const k of Object.keys(assigns)) {
          if (!k.startsWith(key + '.')) continue; const at = k.slice(key.length + 1);
          if (!RECT_ATTRS.has(at)) continue;
          for (const x of assigns[k]) if (x.pos > a.pos && x.pos < pos) mods.push([x.pos, at]);
        }
        mods.sort((p, q) => p[0] - q[0]);
        for (const [mp, at] of mods) { const mv = ev(nodeAt(mp), mp, depth + 1); if (mv !== undefined) rectSet(r, at, mv); }
        return { R: r };
      }
      return v;
    }
    function ev(nd, pos, depth = 0) {
      if (!nd || depth > 30) return undefined;
      switch (nd.type) {
        case 'num': return nd.v;
        case 'str': return nd.f ? undefined : nd.v;
        case 'const': return nd.v;
        case 'tuple': case 'list': { const r = nd.items.map(x => ev(x, pos, depth + 1)); return r; }
        case 'dict': { const o = {}; nd.keys.forEach((k, j) => { const kk = ev(k, pos, depth + 1); if (typeof kk === 'string' || typeof kk === 'number') o[kk] = ev(nd.vals[j], pos, depth + 1); }); return o; }
        case 'name': return lookup(nd.v, pos, depth);
        case 'attr': {
          const k = keyOf(nd); if (k && assigns[k]) return lookup(k, pos, depth);
          const o = ev(nd.obj, pos, depth + 1);
          if (isRect(o)) return rectGet(o.R, nd.name);
          if (o && typeof o === 'object' && !Array.isArray(o) && nd.name in o) return o[nd.name];
          return undefined;
        }
        case 'un': { const a = ev(nd.a, pos, depth + 1); if (nd.op === '-') return typeof a === 'number' ? -a : undefined; if (nd.op === '+') return a; if (nd.op === 'not') return a === undefined ? undefined : !a; return undefined; }
        case 'bin': {
          const a = ev(nd.a, pos, depth + 1), b = ev(nd.b, pos, depth + 1);
          if (nd.op === 'or') return a === undefined ? undefined : (a || b);
          if (nd.op === 'and') return a === undefined ? undefined : (a && b);
          if (typeof a === 'number' && typeof b === 'number') {
            switch (nd.op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b ? a / b : undefined; case '//': return b ? Math.floor(a / b) : undefined; case '%': return b ? ((a % b) + b) % b : undefined; case '**': return a ** b; }
          }
          if (nd.op === '+' && typeof a === 'string' && typeof b === 'string') return a + b;
          if (nd.op === '+' && Array.isArray(a) && Array.isArray(b)) return a.concat(b);
          if (nd.op === '*' && typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, b));
          return undefined;
        }
        case 'sub': {
          const o = ev(nd.obj, pos, depth + 1), k = ev(nd.index, pos, depth + 1);
          if (Array.isArray(o) && typeof k === 'number') return o[k < 0 ? o.length + k : k];
          if (isRect(o) && typeof k === 'number') return o.R[k];
          if (o && typeof o === 'object' && (typeof k === 'string' || typeof k === 'number')) return o[k];
          return undefined;
        }
        case 'call': {
          const fn = calleeName(nd), A = nd.args.map(x => ev(x, pos, depth + 1));
          const nums = A.every(x => typeof x === 'number');
          switch (fn) {
            case 'int': return typeof A[0] === 'number' ? Math.trunc(A[0]) : typeof A[0] === 'string' && /^-?\d+$/.test(A[0].trim()) ? +A[0] : undefined;
            case 'float': return typeof A[0] === 'number' ? A[0] : undefined;
            case 'round': return typeof A[0] === 'number' ? Math.round(A[0]) : undefined;
            case 'abs': return typeof A[0] === 'number' ? Math.abs(A[0]) : undefined;
            case 'min': case 'max': { const arr = A.length === 1 && Array.isArray(A[0]) ? A[0] : A; return arr.length && arr.every(x => typeof x === 'number') ? Math[fn](...arr) : undefined; }
            case 'str': return A[0] === undefined ? undefined : String(A[0]);
            case 'len': return Array.isArray(A[0]) || typeof A[0] === 'string' ? A[0].length : undefined;
            case 'tuple': case 'list': return Array.isArray(A[0]) ? A[0] : undefined;
            case 'dict': { const o = {}; for (const [k, v] of Object.entries(nd.kw)) o[k] = ev(v, pos, depth + 1); return o; }
            case 'Rect': case 'FRect': {
              if (A.length === 4 && nums) return { R: A.slice() };
              if (A.length === 2 && Array.isArray(A[0]) && Array.isArray(A[1])) return { R: [A[0][0], A[0][1], A[1][0], A[1][1]] };
              if (A.length === 1) { const r = toRect(A[0]); return r ? { R: r } : undefined; }
              return undefined;
            }
            case 'Vector2': return A.length === 2 ? A : undefined;
            case 'get_width': return RES.w; case 'get_height': return RES.h;
            case 'get_size': case 'get_window_size': case 'get_surface_size': return [RES.w, RES.h];
            case 'get_rect': return nd.f.type === 'attr' && /screen|ecran|fenetre|window|surface|display/i.test(keyOf(nd.f.obj) || calleeName(nd.f.obj) || '') ? { R: [0, 0, RES.w, RES.h] } : undefined;
            case 'ObjectID': { const o = { objectId: undefined, classId: undefined }; const kk = nd.kw; o.objectId = kk.object_id ? ev(kk.object_id, pos, depth + 1) : A[0]; o.classId = kk.class_id ? ev(kk.class_id, pos, depth + 1) : A[1]; return { OID: o }; }
          }
          return undefined;
        }
      }
      return undefined;
    }

    /* Résolution d'écran */
    for (let k = 0; k < T.length - 1; k++) {
      const t = T[k];
      if (t.t === 'name' && (t.v === 'set_mode' || t.v === 'UIManager') && T[k + 1].v === '(') {
        let st = k; while (st > 0 && T[st - 1].t === 'op' && T[st - 1].v === '.' && T[st - 2] && T[st - 2].t === 'name') st -= 2;
        const nd = P.primaryAt(st).node; if (!nd || nd.type !== 'call') continue;
        const a0 = nd.args[0] || nd.kw.size || nd.kw.window_resolution;
        const v = ev(a0, k);
        if (Array.isArray(v) && v.length >= 2 && typeof v[0] === 'number' && v[0] > 0 && v[1] > 0) { RES = { w: Math.round(v[0]), h: Math.round(v[1]) }; if (t.v === 'set_mode') break; }
      }
    }

    /* ---------- Éléments ---------- */
    const RAW = [];
    const groups = new Map();
    const groupOf = name => { if (!groups.has(name)) groups.set(name, { name, elements: [], visibility: null, code: { init: '', open: '', close: '', update: '' } }); return groups.get(name); };
    const textOf = (nd, pos) => {
      if (!nd) return { text: undefined };
      if (nd.type === 'str' && nd.f) return { text: nd.v.replace(/\{\{/g, '{').replace(/\}\}/g, '}'), fexpr: src.slice(nd.s, nd.e) };
      const v = ev(nd, pos);
      if (typeof v === 'string' || typeof v === 'number') return { text: String(v) };
      return { text: undefined, raw: src.slice(nd.s, nd.e) };
    };
    function findLoad(nd, pos, depth = 0) {
      if (!nd || depth > 6) return null;
      if (nd.type === 'call') {
        const fn = calleeName(nd);
        if (['load', 'charger_image', 'load_image', 'image_load', 'charger'].includes(fn) && nd.args[0]) { const v = ev(nd.args[0], pos); if (typeof v === 'string') return v; }
        for (const x of [nd.f, ...nd.args, ...Object.values(nd.kw)]) { const r = findLoad(x, pos, depth + 1); if (r) return r; }
      }
      if (nd.type === 'attr') return findLoad(nd.obj, pos, depth + 1);
      if (nd.type === 'name' && assigns[nd.v]) { const list = assigns[nd.v]; let a = null; for (const x of list) if (x.pos < pos) a = x; a = a || list[0]; return findLoad(nodeAt(a.pos), a.pos, depth + 1); }
      return null;
    }
    const defBody = name => {
      const re = new RegExp('^(\\s*)def ' + reEsc(name) + '\\s*\\(');
      for (let n = 0; n < L.length; n++) if (re.test(L[n])) return dedent(stripDoc(blockLines(n)));
      return null;
    };
    function blockLines(n) {
      const base = indentOf(L[n]), out = [];
      for (let k = n + 1; k < L.length; k++) { if (L[k].trim() && indentOf(L[k]) <= base) break; out.push(L[k]); }
      return out;
    }

    for (let k = 0; k < T.length - 1; k++) {
      const t = T[k];
      if (t.t !== 'name' || T[k + 1].t !== 'op' || T[k + 1].v !== '(') continue;
      const prev = T[k - 1];
      if (prev && prev.t === 'name' && (prev.v === 'class' || prev.v === 'def')) continue;
      if (!BASE[t.v]) {
        if (UNSUPPORTED.has(t.v)) warn(`${t.v} (ligne ${t.line + 1}) n’est pas pris en charge : ignoré.`);
        continue;
      }
      const base = BASE[t.v], type = CLASS_MAP[base];
      let st = k; while (st > 1 && T[st - 1].t === 'op' && T[st - 1].v === '.' && T[st - 2].t === 'name') st -= 2;
      if (T[st - 1] && T[st - 1].t === 'name' && T[st - 1].v === 'def') continue;
      const res = P.primaryAt(st); const nd = res.node;
      if (!nd || nd.type !== 'call') { warn(`Appel ${t.v} illisible (ligne ${t.line + 1}) : ignoré.`); continue; }
      if (NOTE_TYPE[base]) note(NOTE_TYPE[base] + '.');

      // instruction englobante et cible de l'affectation
      let s0 = st; while (s0 > 0 && !(T[s0 - 1].t === 'nl' || (T[s0 - 1].t === 'op' && (T[s0 - 1].v === ';' || T[s0 - 1].v === ':') && T[s0 - 1].d === t.d))) s0--;
      let target = null;
      for (let m = s0; m < st; m++) if (T[m].t === 'op' && T[m].v === '=' && T[m].d === t.d) { target = normRef(src.slice(T[s0].s, T[m].s)); break; }
      if (target && !/^[A-Za-z_][\w.]*(\[[^\]]+\])?$/.test(target)) target = null;
      const stmtLine = T[s0].line, stmtInd = colOf(T[s0]);
      const endLine = T[Math.max(0, res.end - 1)].line;

      // arguments par nom
      const sig = SIG[base] || [];
      const A = {}; nd.args.forEach((x, j) => { if (sig[j]) A[sig[j]] = x; });
      for (const [kk, v] of Object.entries(nd.kw)) A[kk] = v;
      if (A.rect && !A.relative_rect) A.relative_rect = A.rect;
      const pos = st;

      const re = { type, cls: '', key: target, line: stmtLine, ind: stmtInd, endLine, props: {}, visible: true, enabled: true, events: {}, anchors: null, rect: null, origObjId: null, parentRef: null, gui: guiAtLine(stmtLine), base };
      // rectangle
      const rv = ev(A.relative_rect, pos), r = toRect(rv);
      if (r && r.every(x => typeof x === 'number' && isFinite(x))) re.rect = r;
      else warn(`Position de ${target || t.v} (ligne ${stmtLine + 1}) non calculable${/\bfor\b|\bwhile\b/.test(L.slice(Math.max(0, stmtLine - 6), stmtLine).join('\n')) ? ' (créé dans une boucle ?)' : ''} : placé en haut à gauche.`);
      // ancrages
      const av = ev(A.anchors, pos);
      if (av && typeof av === 'object' && !Array.isArray(av)) {
        re.anchors = av;
        if (Object.keys(av).some(x => /_target$/.test(x))) warn(`Ancrages relatifs à un autre élément (${target || t.v}) non repris.`);
      }
      // ObjectID
      const ov = ev(A.object_id, pos);
      if (ov && ov.OID) { re.origObjId = typeof ov.OID.objectId === 'string' ? ov.OID.objectId : null; re.cls = typeof ov.OID.classId === 'string' ? ov.OID.classId : ''; }
      else if (typeof ov === 'string') re.origObjId = ov;
      if (re.origObjId) re.origObjId = re.origObjId.split('.').pop();
      if (re.cls) re.cls = re.cls.split('.').pop();
      if (re.cls && !re.cls.startsWith('@')) re.cls = '@' + re.cls;
      // conteneur
      const cont = A.container || A.parent_element;
      if (cont && !(cont.type === 'const')) re.parentRef = normRef(src.slice(cont.s, cont.e));
      if (A.visible) { const vv = ev(A.visible, pos); if (vv === 0 || vv === false) re.visible = false; }

      const Pp = re.props, txt = nd2 => textOf(nd2, pos);
      const setText = (key, nd2, label) => {
        if (!nd2) return;
        const tt = txt(nd2);
        if (tt.text !== undefined) Pp[key] = tt.text;
        if (tt.fexpr) { if (type === 'label') Pp.bind = tt.fexpr; else warn(`${label} de ${target || t.v} : f-string remplacée par son texte.`); }
        if (tt.raw !== undefined) { Pp[key] = tt.raw; if (type === 'label') Pp.bind = tt.raw; else warn(`${label} de ${target || t.v} calculé (${tt.raw}) : texte à vérifier.`); }
      };
      switch (type) {
        case 'button':
          setText('text', A.text, 'Texte');
          if (A.tool_tip_text) { const tt = txt(A.tool_tip_text); if (tt.text !== undefined) Pp.tooltip = tt.text; }
          if (A.command) {
            const c = A.command;
            if (c.type === 'lambda') re.events.pressed = [src.slice(c.body.s, c.body.e)];
            else if (c.type === 'name' || c.type === 'attr') { const b = defBody(c.type === 'name' ? c.v : c.name); if (b) re.events.pressed = [b]; else re.events.pressed = [src.slice(c.s, c.e) + '()']; }
          }
          break;
        case 'label': setText('text', A.text, 'Texte'); break;
        case 'text_box': setText('html', A.html_text, 'Texte'); break;
        case 'text_entry_line': case 'text_entry_box':
          if (A.initial_text) setText('initial', A.initial_text, 'Texte initial');
          if (A.placeholder_text) setText('placeholder', A.placeholder_text, 'Indication');
          break;
        case 'window': {
          if (A.window_display_title) setText('title', A.window_display_title, 'Titre');
          const b = (x, d) => { if (!x) return d; const v = ev(x, pos); return v === undefined ? d : !!v; };
          Pp.resizable = b(A.resizable, false); Pp.draggable = b(A.draggable, true); Pp.onTop = b(A.always_on_top, false);
          Pp.closeHidesGui = false;
          break;
        }
        case 'image': {
          const isrc = A.image_surface;
          if (isrc && isrc.type === 'call' && calleeName(isrc) === 'dessiner_forme') {
            re.type = 'shape';
            const S = {}; const sa = ['taille', 'forme', 'couleur', 'couleur2', 'sens_degrade', 'contour', 'epaisseur', 'rayon', 'cotes'];
            isrc.args.forEach((x, j) => { S[sa[j]] = ev(x, pos); }); for (const [kk, v] of Object.entries(isrc.kw)) S[kk] = ev(v, pos);
            if (typeof S.forme === 'string' && SHAPE_KINDS.some(s => (Array.isArray(s) ? s[0] : s) === S.forme)) Pp.kind = S.forme;
            if (typeof S.couleur === 'string') Pp.fill = S.couleur;
            Pp.fill2 = typeof S.couleur2 === 'string' ? S.couleur2 : '';
            if (S.sens_degrade === 'h' || S.sens_degrade === 'v') Pp.gradDir = S.sens_degrade;
            if (typeof S.contour === 'string') Pp.stroke = S.contour;
            Pp.strokeW = typeof S.epaisseur === 'number' ? S.epaisseur : 0;
            if (typeof S.rayon === 'number') Pp.radius = S.rayon;
            if (typeof S.cotes === 'number') Pp.sides = S.cotes;
            if (!re.rect && Array.isArray(S.taille)) re.rect = [0, 0, S.taille[0], S.taille[1]];
          } else {
            const pth = findLoad(isrc, pos);
            if (pth) Pp.path = pth; else warn(`Image de ${target || t.v} : chemin du fichier introuvable, à renseigner.`);
          }
          break;
        }
        case 'horizontal_slider': {
          const sv = ev(A.start_value, pos), vr = ev(A.value_range, pos), ci = ev(A.click_increment, pos);
          if (typeof sv === 'number') Pp.value = sv;
          if (Array.isArray(vr) && typeof vr[0] === 'number' && typeof vr[1] === 'number') { Pp.min = vr[0]; Pp.max = vr[1]; }
          if (typeof ci === 'number') Pp.step = ci;
          break;
        }
        case 'drop_down_menu': {
          const ol = ev(A.options_list, pos), so = ev(A.starting_option, pos);
          const items = Array.isArray(ol) ? ol.map(x => Array.isArray(x) ? x[0] : x).filter(x => typeof x === 'string') : null;
          if (items && items.length) Pp.options = items.join('\n'); else if (A.options_list) warn(`Options de ${target || t.v} calculées : à recopier.`);
          const sel = Array.isArray(so) ? so[0] : so;
          if (typeof sel === 'string') Pp.selected = sel; else if (items && items.length) Pp.selected = items[0];
          break;
        }
        case 'selection_list': {
          const il = ev(A.item_list, pos);
          const items = Array.isArray(il) ? il.map(x => Array.isArray(x) ? x[0] : x).filter(x => typeof x === 'string') : null;
          if (items) Pp.items = items.join('\n'); else if (A.item_list) warn(`Éléments de ${target || t.v} calculés : à recopier.`);
          const ms = ev(A.allow_multi_select, pos); if (ms) Pp.multi = true;
          break;
        }
        case 'progress_bar': Pp.value = 0; Pp.max = 100; break;
        case 'check_box': {
          setText('text', A.text, 'Texte');
          const is = ev(A.initial_state, pos); if (is) Pp.checked = true;
          if (A.tool_tip_text) { const tt = txt(A.tool_tip_text); if (tt.text !== undefined) Pp.tooltip = tt.text; }
          break;
        }
      }
      // appels qui suivent la création (même bloc, même indentation)
      if (target) {
        const K = reEsc(target);
        for (let n = endLine + 1; n < L.length; n++) {
          const l = L[n]; if (isBlank(l)) continue;
          const ind = indentOf(l); if (ind < stmtInd) break; if (ind !== stmtInd) continue;
          const s = l.trim(); let m;
          if (/^(def|class|async def)\s/.test(s)) break;
          if (new RegExp('^' + K + '\\s*=\\s*').test(s)) break;
          if (new RegExp('^' + K + '\\.hide\\(\\)$').test(s)) re.visible = false;
          else if (new RegExp('^' + K + '\\.show\\(\\)$').test(s)) re.visible = true;
          else if (new RegExp('^' + K + '\\.disable\\(\\)$').test(s)) re.enabled = false;
          else if ((m = new RegExp('^' + K + '\\.set_text_length_limit\\((\\d+)\\)$').exec(s))) Pp.maxLen = +m[1];
          else if (new RegExp('^' + K + '\\.set_allowed_characters\\(["\']numbers["\']\\)$').test(s)) Pp.numbersOnly = true;
          else if (new RegExp('^' + K + '\\.set_text_hidden\\((True)?\\)$').test(s)) Pp.hidden = true;
          else if ((m = new RegExp('^' + K + '\\.set_current_progress\\((-?[\\d.]+)\\)$').exec(s))) Pp.value = +m[1];
          else if ((m = new RegExp('^' + K + '\\.percent_full\\s*=\\s*(-?[\\d.]+)$').exec(s))) Pp.value = +m[1];
          else if ((m = new RegExp('^' + K + '\\.maximum_progress\\s*=\\s*(-?[\\d.]+)$').exec(s))) Pp.max = +m[1];
          else if ((m = new RegExp('^' + K + '\\.set_text\\((["\'])(.*)\\1\\)$').exec(s)) && (type === 'label' || type === 'button')) Pp.text = m[2];
        }
      }
      re.idBase = re.origObjId ? re.origObjId.replace(/^#/, '') : target ? lastSeg(target) : null;
      if (!re.idBase) {
        const short = { button: 'btn', label: 'texte', text_box: 'zone_texte', text_entry_line: 'saisie', text_entry_box: 'saisie_multi', panel: 'panneau', window: 'fenetre', image: 'image', shape: 'forme', horizontal_slider: 'curseur', drop_down_menu: 'menu', selection_list: 'liste', progress_bar: 'barre', check_box: 'case' }[re.type];
        const label = Pp.text || Pp.title || '';
        re.idBase = short + (label ? '_' + slugify(label, '') : '');
      }
      re.idBase = slugify(re.idBase, re.type);
      re.refs = [...new Set([target, 'ui.' + re.idBase].filter(Boolean))];
      RAW.push(re); groupOf(re.gui).elements.push(re);
    }

    /* Résolution d'une référence d'élément (texte Python) */
    function resolve(ref, gname) {
      const r = normRef(ref); if (!r) return null;
      const pick = list => list.find(x => x.gui === gname) || list[list.length - 1] || null;
      let c = RAW.filter(x => x.refs.includes(r)); if (c.length) return pick(c);
      const ls = lastSeg(r); c = RAW.filter(x => x.key && lastSeg(x.key) === ls); if (c.length) return pick(c);
      c = RAW.filter(x => x.idBase === ls || x.origObjId === '#' + ls || x.origObjId === ls); if (c.length) return pick(c);
      return null;
    }
    /* menu.btn (instance) ↔ self.btn (dans la classe) : mêmes éléments */
    function alias(ref, target) {
      if (!target.key || ref === target.key || ref.startsWith('#') || !ref.includes('.') || !target.key.includes('.')) return;
      const ls = lastSeg(ref); if (ls !== lastSeg(target.key)) return;
      const pa = ref.slice(0, ref.length - ls.length), pb = target.key.slice(0, target.key.length - ls.length);
      if (!pa || !pb || pa === pb) return;
      for (const x of RAW) if (x.gui === target.gui && x.key && x.key.startsWith(pb)) { const r = pa + x.key.slice(pb.length); if (!x.refs.includes(r)) x.refs.push(r); }
    }
    for (const re of RAW) if (re.parentRef) {
      const p = resolve(re.parentRef, re.gui);
      if (p && p !== re && RAW.indexOf(p) < RAW.indexOf(re) && ['panel', 'window'].includes(p.type)) {
        if (p.gui !== re.gui) { groupOf(re.gui).elements.splice(groupOf(re.gui).elements.indexOf(re), 1); re.gui = p.gui; groupOf(p.gui).elements.push(re); }
        re.parent = p;
      } else { re.parent = null; warn(`Conteneur « ${re.parentRef} » de ${re.key || re.idBase} introuvable : placé à la racine.`); }
    }
    // l'ordre des éléments d'un GUI suit la création
    for (const g of groups.values()) g.elements.sort((a, b) => RAW.indexOf(a) - RAW.indexOf(b));

    /* ---------- Événements ---------- */
    const stack = [];
    const evConst = s => { const m = /\bevent\.(?:type|user_type)\s*==\s*(?:pygame_gui\.)?(UI_[A-Z_]+)/.exec(s) || /^case\s+(?:pygame_gui\.)?(UI_[A-Z_]+)\s*:/.exec(s); return m ? m[1] : null; };
    for (let n = 0; n < L.length; n++) {
      const l = L[n]; if (isBlank(l)) continue;
      const ind = indentOf(l), s = l.trim();
      while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop();
      const c = evConst(s);
      if (c && /^(if|elif|case)\b/.test(s)) stack.push({ ind, c });
      let refs = null, inline = '', m;
      if ((m = /\bevent\.ui_element\s*(?:==|is)\s*([\w.]+(?:\[[^\]]*\])?(?:\.get_container\(\))?)\s*(?:and\b[^:]*)?:\s*(.*)$/.exec(s))) { refs = [m[1]]; inline = m[2]; }
      else if ((m = /\bevent\.ui_element\s+in\s+[([{]([^)\]}]*)[)\]}]\s*:\s*(.*)$/.exec(s))) { refs = m[1].split(',').map(x => x.trim()).filter(Boolean); inline = m[2]; }
      else if ((m = /\bevent\.ui_object_id\s*==\s*(['"])(.+?)\1\s*(?:and\b[^:]*)?:\s*(.*)$/.exec(s))) { refs = ['#' + m[2].split('.').pop().replace(/^#/, '')]; inline = m[3]; }
      if (!refs || !/^(if|elif)\b/.test(s)) continue;
      const evc = c || (stack.length ? stack[stack.length - 1].c : null);
      const body = inline.trim() ? inline.trim() : dedent(blockLines(n));
      if (!body.trim()) continue;
      const gname = guiAtLine(n);
      for (const ref of refs) {
        const target = ref.startsWith('#') ? RAW.find(x => x.origObjId === ref) || resolve(ref.slice(1), gname) : resolve(ref, gname);
        if (!target) { warn(`Événement ligne ${n + 1} : élément « ${ref} » inconnu, code ignoré.`); continue; }
        alias(normRef(ref), target);
        let key = evc ? EV_FROM_CONST[evc] : (target.type === 'button' ? 'pressed' : null);
        if (key && !(key in TYPES[target.type].events)) key = null;
        if (!key) { warn(`Événement ${evc || '?'} ligne ${n + 1} non pris en charge pour ${target.idBase} : code ignoré.`); continue; }
        (target.events[key] = target.events[key] || []).push(body);
        if (/\bself\./.test(body)) note(`Le code d’événement de ${target.idBase} utilise self. : adaptez-le (gui, ui, GUIS[…]).`);
      }
    }
    // croix des fenêtres (code exporté : def _fermer_<id>(gui=gui, ui=ui):)
    for (let n = 0; n < L.length; n++) {
      const m = /^\s*def _fermer_(\w+)\(gui=gui, ui=ui\):/.exec(L[n]); if (!m) continue;
      const w = RAW.find(x => x.idBase === m[1] && x.type === 'window'); if (!w) continue;
      const lines = blockLines(n).filter(l => l.trim()); const last = (lines.pop() || '').trim();
      w.props.closeHidesGui = last === 'gui.cacher()';
      if (lines.length) w.events.close = [dedent(lines)];
    }

    /* ---------- GUI : affichage, liaisons, code ---------- */
    const guiLines = name => L.map((l, n) => [l, n]).filter(([, n]) => guiAtLine(n) === name);
    for (const g of groups.values()) {
      const lines = guiLines(g.name), text = lines.map(x => x[0]).join('\n');
      const ours = /_racines/.test(text);
      const V = { mode: 'always', key: 'K_ESCAPE', key2: 'K_ESCAPE', delay: 3, duration: 0, condition: '', startVisible: true, escCloses: false, blocking: /bloquant\s*=\s*True/.test(text) };
      let m;
      const hiddenStart = /self\._construire\(\)\s*\n\s*self\.visible = False/.test(text) || /^\s*gui\.visible = False\s*\n\s*for e in gui\._racines:/m.test(text);
      if ((m = /not gui\._minuterie_faite and gui\.temps >= ([\d.]+)/.exec(text))) {
        V.mode = 'timer'; V.delay = +m[1];
        const m2 = /gui\._minuterie_faite and gui\.visible and gui\.temps >= ([\d.]+)/.exec(text); if (m2) V.duration = Math.round((+m2[1] - V.delay) * 1000) / 1000;
      } else if ((m = /voulu = pygame\.key\.get_pressed\(\)\[pygame\.(K_\w+)\]/.exec(text))) { V.mode = 'hold'; V.key = m[1]; }
      else if ((m = /voulu = bool\(evaluer\(gui, ("(?:\\.|[^"\\])*"), False\)\)/.exec(text))) { V.mode = 'condition'; try { V.condition = JSON.parse(m[1]); } catch (err) { V.condition = m[1].slice(1, -1); } }
      else if ((m = /event\.key == pygame\.(K_\w+) and not saisie_active\(gui\.manager\) and not gui\.visible:[\s\S]*?elif .*?event\.key == pygame\.(K_\w+) and not saisie_active\(gui\.manager\) and gui\.visible:/.exec(text))) { V.mode = 'open_close'; V.key = m[1]; V.key2 = m[2]; }
      else if ((m = /event\.key == pygame\.(K_\w+) and not saisie_active\(gui\.manager\):\s*\n\s*gui\.basculer\(\)/.exec(text))) { V.mode = 'toggle'; V.key = m[1]; }
      else if (ours) { const d = /GUI « [^»]+ »\s*[:(]\s*([^\n]*)/.exec(text); V.mode = d && /toujours visible/.test(d[1]) ? 'always' : 'manual'; }
      if (['toggle', 'open_close', 'manual'].includes(V.mode)) V.startVisible = !hiddenStart;
      V.escCloses = /event\.key == pygame\.K_ESCAPE and gui\.visible and not consomme/.test(text);
      if (!ours) {
        // code écrit à la main : GUI caché au départ si toutes ses racines le sont, touche détectée si elle montre/cache une racine
        const roots = g.elements.filter(e => !e.parent);
        if (roots.length && roots.every(e => !e.visible)) { V.mode = 'manual'; V.startVisible = false; roots.forEach(e => { e.visible = true; }); }
        for (let n = 0; n < L.length; n++) {
          const km = /event\.key\s*==\s*(?:pygame\.)?(K_\w+)/.exec(L[n]); if (!km) continue;
          const body = blockLines(n).join('\n');
          if (roots.some(e => e.refs.some(r => !r.startsWith('ui.') && new RegExp('(?<![\\w.])' + reEsc(r) + '\\.(show|hide|visible)\\b').test(body)))) { V.mode = 'toggle'; V.key = km[1]; break; }
        }
        if (V.mode === 'always' && roots.length && roots.every(e => e.visible)) { /* toujours visible */ }
      }
      g.visibility = V;
      const dn = /GUI « (.+?) »/.exec(text);
      if (dn && slugify(dn[1], 'gui') === slugify(g.name, 'gui')) g.name = dn[1];

      // code d'ouverture / fermeture / création
      const findLine = re => { const x = lines.find(([l]) => re.test(l)); return x ? x[1] : -1; };
      const hook = re => {
        const n = findLine(re); if (n < 0) return '';
        const all = blockLines(n), b = all.filter(l => !/^\s*gui, ui = self, self\.ui\s*$/.test(l));
        if (L[n].includes('(self)') && b.length === all.length && b.filter(l => l.trim()).every(l => l.trim() === 'pass')) return '';
        return b.some(l => l.trim()) ? dedent(b) : '';
      };
      g.code.open = hook(/^\s*def (sur_ouverture\(self\)|_ouverture\(gui=gui, ui=ui\)):/);
      g.code.close = hook(/^\s*def (sur_fermeture\(self\)|_fermeture\(gui=gui, ui=ui\)):/);
      let n0 = findLine(/^\s+def __init__\(self, manager/);
      if (n0 >= 0) {
        const b = blockLines(n0); const k = b.findIndex(l => /^\s*gui, ui = self, self\.ui\s*$/.test(l));
        if (k >= 0) g.code.init = dedent(b.slice(k + 1));
      } else if ((n0 = findLine(/^\s*GUIS\[gui\.nom\] = gui\s*$/)) >= 0) {
        const ind = indentOf(L[n0]), out = [];
        for (let k = n0 + 1; k < L.length; k++) { const l = L[k]; if (l.trim() && (indentOf(l) < ind || /^\s*return gui\s*$/.test(l) || /^\w+ = gui\s*$/.test(l) || /^#\s*-{3,}/.test(l))) break; out.push(l); }
        if (out.some(l => l.trim())) g.code.init = dedent(out);
      }
      // mise à jour : bloc « if gui.visible: » de mettre_a_jour / maj_x / section 3 du code direct
      let un = findLine(/^\s*def (mettre_a_jour\(self, dt\)|maj_\w+\(gui, dt\)):/);
      let ub = un >= 0 ? blockLines(un) : null;
      if (!ub) { const mk = markers.find(x => x.name === g.name && /gui, ui = (\w+), \1\.ui\s*$/.test(L[x.line])); if (mk) { ub = []; for (let k = mk.line + 1; k < L.length; k++) { const l = L[k]; if (l.trim() && (indentOf(l) < mk.ind || /^\s*gui, ui/.test(l) || /^#/.test(l))) break; ub.push(l); } } }
      if (ub) {
        const bi = ub.filter(l => l.trim()).map(indentOf)[0];
        const k = ub.findIndex(l => indentOf(l) === bi && /^\s*if gui\.visible:\s*$/.test(l));
        if (k >= 0) {
          const inner = []; for (let j = k + 1; j < ub.length; j++) { if (ub[j].trim() && indentOf(ub[j]) <= bi) break; inner.push(ub[j]); }
          const rest = [];
          for (let j = 0; j < inner.length; j++) {
            const mb = /^\s*valeur = evaluer\(gui, ("(?:\\.|[^"\\])*")\)\s*$/.exec(inner[j]);
            const tgt = mb && /^\s*ui\.(\w+)\.(set_text\(str\(valeur\)\)|set_current_progress\(float\(valeur\)\))\s*$/.exec(inner[j + 2] || '');
            if (mb && tgt) { const e = RAW.find(x => x.idBase === tgt[1]); if (e) { try { e.props.bind = JSON.parse(mb[1]); } catch (err) { e.props.bind = mb[1].slice(1, -1); } } j += 2; continue; }
            rest.push(inner[j]);
          }
          if (rest.some(l => l.trim())) g.code.update = dedent(rest);
        }
      }
    }

    /* ---------- Thème ---------- */
    let theme = null;
    if (opts.themeJson && opts.themeJson.trim()) { try { theme = JSON.parse(opts.themeJson); } catch (err) { warn('theme.json collé : JSON invalide, ignoré.'); } }
    if (!theme) {
      const keys = Object.keys(assigns).filter(k => /theme/i.test(k) && !k.includes('.'));
      keys.sort((a, b) => (b === 'THEME') - (a === 'THEME'));
      for (const k of keys) { const v = lookup(k, T.length, 0); if (v && typeof v === 'object' && !Array.isArray(v) && !isRect(v) && Object.keys(v).length) { theme = v; break; } }
    }
    for (let k = 0; k < T.length - 1; k++) {
      const t = T[k];
      if (t.t !== 'name' || T[k + 1].v !== '(' || !['load_theme', 'UIManager'].includes(t.v)) continue;
      const nd = P.primaryAt(k).node; if (!nd || nd.type !== 'call') continue;
      const a = t.v === 'load_theme' ? nd.args[0] : (nd.args[1] || nd.kw.theme_path);
      if (!a) continue;
      const v = ev(a, k);
      if (typeof v === 'string' && /\.json$/i.test(v) && !(opts.themeJson && opts.themeJson.trim())) note(`Le thème est dans « ${v} » : collez son contenu dans la case theme.json pour récupérer les couleurs.`);
      else if (!theme && v && typeof v === 'object' && !Array.isArray(v)) theme = v;
    }

    /* ---------- Divers ---------- */
    const gm = /# ---- Code global du projet ----\n([\s\S]*?)\n\s*GUIS = \{\}/.exec(src);
    const pm = /GUI générés par PyGUI Studio — projet « (.+?) »/.exec(src);
    let gameBg = null;
    for (let k = 0; k < T.length - 2; k++) {
      if (!(T[k].t === 'name' && T[k].v === 'fill' && T[k - 1] && T[k - 1].v === '.' && T[k + 1].v === '(')) continue;
      const nd = P.at(k + 2).node; const v = ev(nd, k);
      if (typeof v === 'string' && /^#[\da-f]{6}$/i.test(v)) gameBg = v;
      else if (Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every(x => typeof x === 'number')) gameBg = '#' + v.slice(0, 3).map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
      if (gameBg) break;
    }
    const out = {
      guis: [...groups.values()].filter(g => g.elements.length),
      theme, resolution: RES, gameBg, globalCode: gm ? gm[1].trim() + '\n' : '', projectName: pm ? pm[1] : null,
      warnings, notes, fromStudio: /_racines/.test(src), resolutionFound: RES.w !== 800 || RES.h !== 600 || /set_mode|UIManager\(/.test(src),
    };
    if (!RAW.length) warn('Aucun élément pygame_gui trouvé (UIButton, UILabel, UIPanel…).');
    return out;
  }

  /* ================= Thème : JSON pygame_gui → projet ================= */
  function convBlock(b, withFont = true) {
    const o = { colours: {}, font: {}, misc: {} };
    for (const [k, v] of Object.entries(b.colours || b.colors || {})) if (typeof v === 'string' || typeof v === 'number') o.colours[k] = String(v);
    const f = Array.isArray(b.font) ? b.font[0] : b.font;
    if (f && withFont && typeof f === 'object') {
      for (const k of ['name', 'size', 'bold', 'italic', 'regular_path', 'bold_path', 'italic_path']) if (f[k] != null) o.font[k] = String(f[k]);
      if (o.font.bold === 'True' || o.font.bold === 'true') o.font.bold = '1'; if (o.font.italic === 'True' || o.font.italic === 'true') o.font.italic = '1';
      if (o.font.name === 'fira_code') o.font.name = 'fira_code_symbols';
      if (o.font.name && !['noto_sans', 'fira_code_symbols'].includes(o.font.name)) { o.font.customName = o.font.name; o.font.name = 'custom'; }
    }
    for (const [k, v] of Object.entries(b.misc || {})) if (v != null && typeof v !== 'object') o.misc[k] = String(v);
    const im = {};
    for (const [k, v] of Object.entries(b.images || {})) { const x = Array.isArray(v) ? v[0] : v; if (x && typeof x === 'object' && x.path) im[k] = String(x.path); else if (typeof x === 'string') im[k] = x; }
    if (Object.keys(im).length) o.images = im;
    return o;
  }
  /* idMap : identifiant d'origine (#x) → identifiant dans l'éditeur. global=false : ignore défauts et types. */
  function applyTheme(p, j, { idMap = null, global = true } = {}) {
    let n = 0, skipped = 0;
    if (!j || typeof j !== 'object') return { n, skipped };
    const byTheme = Object.fromEntries(Object.entries(TYPES).map(([t, T]) => [T.theme, t]));
    const findId = raw => { const id = raw.replace(/^#/, ''); if (idMap && idMap[raw]) return idMap[raw]; if (idMap && idMap['#' + id]) return idMap['#' + id]; return findEl(p, id) ? id : null; };
    for (const [key, b] of Object.entries(j)) {
      if (!b || typeof b !== 'object') continue;
      const parts = key.split('.');
      if (key === 'defaults') { if (global) { p.theme.defaults = Object.assign({ colours: {}, font: {}, misc: {} }, convBlock(b)); n++; } else skipped++; continue; }
      if (parts.length === 1 && key.startsWith('@')) { p.theme.classes[key] = convBlock(b); n++; continue; }
      if (parts.length === 1 && byTheme[key]) { if (global) { p.theme.types[byTheme[key]] = convBlock(b); n++; } else skipped++; continue; }
      if (key.startsWith('#')) {
        const id = findId(parts[0]); const el = id && findEl(p, id);
        if (!el) { skipped++; continue; }
        if (parts.length === 1) { const c = convBlock(b); el.style = Object.assign({ colours: {}, font: {}, misc: {}, images: {}, parts: {} }, el.style, { colours: c.colours, font: c.font, misc: c.misc, images: c.images || el.style.images || {} }); n++; }
        else if (parts.length === 2 && !/^[#@]/.test(parts[1])) { el.style.parts = el.style.parts || {}; el.style.parts[parts[1]] = convBlock(b, false); n++; }
        else if (parts.length === 2 && parts[1].startsWith('#') && !/^[#@]/.test(parts[1].slice(1))) { el.style.parts = el.style.parts || {}; el.style.parts[parts[1].slice(1)] = convBlock(b, false); n++; }
        else skipped++;
        continue;
      }
      skipped++;
    }
    return { n, skipped };
  }
  /* Retire des polices les valeurs identiques à ce qui est déjà hérité (le code exporté les répète). */
  function tidyFonts(p, els) {
    const base = Object.assign({}, BUILTIN.defaults.font, p.theme.defaults.font || {});
    for (const b of [...Object.values(p.theme.types), ...Object.values(p.theme.classes)]) {
      if (!b || !b.font) continue;
      for (const k of Object.keys(b.font)) if (String(b.font[k]) === String(base[k] == null ? '' : base[k])) delete b.font[k];
    }
    for (const el of els) {
      const own = el.style.font || {}; el.style.font = {};
      const inh = effStyle(p, el).font;
      for (const k of Object.keys(own)) if (String(own[k]) !== String(inh[k] == null ? '' : inh[k])) el.style.font[k] = own[k];
    }
  }

  /* ================= Construction dans le projet ================= */
  function apply(p, R, opts = {}) {
    const replace = !!opts.replace;
    if (replace) {
      p.guis = []; p.theme = { defaults: { colours: {}, font: {}, misc: {} }, types: {}, classes: {} };
      p.resolution = clone(R.resolution); p.globalCode = R.globalCode || '';
      if (R.projectName) p.name = R.projectName;
      if (R.gameBg) p.game = Object.assign({}, p.game, { bg: R.gameBg });
    } else if (R.globalCode && !String(p.globalCode || '').includes(R.globalCode.trim())) {
      p.globalCode = (p.globalCode ? p.globalCode.replace(/\n*$/, '\n\n') : '') + R.globalCode;
    }
    let groups = R.guis;
    if (opts.single && groups.length > 1) {
      const first = groups[0];
      groups = [{ name: opts.singleName || first.name, visibility: first.visibility, code: { init: groups.map(g => g.code.init).filter(Boolean).join('\n'), open: groups.map(g => g.code.open).filter(Boolean).join('\n'), close: groups.map(g => g.code.close).filter(Boolean).join('\n'), update: groups.map(g => g.code.update).filter(Boolean).join('\n') }, elements: groups.flatMap(g => g.elements.map(e => Object.assign(e, { gui: opts.singleName || first.name }))) }];
    }
    const used = new Set(p.guis.map(g => slugify(g.name, 'gui')));
    const guiRename = {}, made = [];
    for (const rg of groups) {
      let name = rg.name; let k = 2; while (used.has(slugify(name, 'gui'))) name = rg.name + '_' + k++;
      used.add(slugify(name, 'gui')); guiRename[slugify(rg.name, 'gui')] = slugify(name, 'gui');
      const g = { id: uid(), name, visibility: Object.assign({ mode: 'always', key: 'K_ESCAPE', key2: 'K_ESCAPE', delay: 3, duration: 0, condition: '', startVisible: true, escCloses: false, blocking: false }, rg.visibility || {}), code: { init: '', open: '', close: '', update: '' }, elements: [] };
      p.guis.push(g); made.push([rg, g]);
      for (const re of rg.elements) {
        const el = newElement(p, re.type, 0, 0, null);
        el.id = uniqueId(p, re.idBase); re.el = el; g.elements.push(el);
      }
    }
    const idMap = {};
    for (const [rg] of made) for (const re of rg.elements) { if (re.origObjId) idMap[re.origObjId.startsWith('#') ? re.origObjId : '#' + re.origObjId] = re.el.id; idMap['#' + re.idBase] = idMap['#' + re.idBase] || re.el.id; }
    for (const [rg] of made) for (const re of rg.elements) if (re.parent && re.parent.el) re.el.parent = re.parent.el.id;
    const th = R.theme ? applyTheme(p, R.theme, { idMap, global: replace || !!opts.themeGlobal }) : { n: 0, skipped: 0 };

    // propriétés et géométrie (parents d'abord : ordre de création)
    for (const [rg] of made) for (const re of rg.elements) {
      const el = re.el, T = TYPES[el.type];
      Object.assign(el.props, re.props);
      el.cls = re.cls || ''; el.visible = re.visible; el.enabled = re.enabled;
      if (el.cls && !p.theme.classes[el.cls]) p.theme.classes[el.cls] = { colours: {}, font: {}, misc: {} };
      const parent = el.parent ? findEl(p, el.parent) : null;
      const ps = contentSize(p, parent);
      let [x, y, w, h] = re.rect || [0, 0, T.w, T.h];
      const label = el.props.text || el.props.title || '';
      if (!(w > 0)) w = label && (el.type === 'label' || el.type === 'button') ? Math.round(label.length * num(effStyle(p, el).font.size, 14) * 0.55 + 16) : T.w;
      if (!(h > 0)) h = T.h;
      const a = re.anchors || {}, A = { h: 'left', v: 'top' };
      if (el.type !== 'window') {
        if (a.centerx === 'centerx' || a.center === 'center') { A.h = 'center'; x = x + ps.w / 2 - w / 2; }
        else if (a.left === 'right' || (a.right === 'right' && a.left !== 'left')) { A.h = 'right'; x = x + ps.w; }
        else if (a.left === 'left' && a.right === 'right') A.h = 'stretch';
        if (a.centery === 'centery' || a.center === 'center') { A.v = 'center'; y = y + ps.h / 2 - h / 2; }
        else if (a.top === 'bottom' || (a.bottom === 'bottom' && a.top !== 'top')) { A.v = 'bottom'; y = y + ps.h; }
        else if (a.top === 'top' && a.bottom === 'bottom') A.v = 'stretch';
      }
      el.x = Math.round(x); el.y = Math.round(y); el.w = Math.round(w); el.h = Math.round(h); el.anchors = A;
    }
    const newEls = made.flatMap(([rg]) => rg.elements.map(re => re.el));
    tidyFonts(p, newEls);

    // code : références aux éléments → ui.<id>, GUIS["ancien"] → GUIS["nouveau"]
    const rewriterFor = rg => {
      const map = new Map();
      const add = re => { for (const r of re.refs) if (!map.has(r)) map.set(r, 'ui.' + re.el.id); };
      rg.elements.forEach(add); made.forEach(([og]) => og.elements.forEach(add));
      const keys = [...map.keys()].sort((a, b) => b.length - a.length);
      const re = keys.length ? new RegExp('(?<![\\w.])(' + keys.map(reEsc).join('|') + ')(?![\\w])', 'g') : null;
      return code => {
        let c = String(code || '');
        if (re) c = c.replace(re, m => map.get(m) || m);
        c = c.replace(/GUIS\[(["'])(\w+)\1\]/g, (m, q, n) => guiRename[n] && guiRename[n] !== n ? `GUIS["${guiRename[n]}"]` : m);
        return c;
      };
    };
    for (const [rg, g] of made) {
      const rw = rewriterFor(rg);
      for (const re of rg.elements) for (const [k, list] of Object.entries(re.events)) re.el.events[k] = rw(list.join('\n'));
      for (const k of ['init', 'open', 'close', 'update']) g.code[k] = rw(rg.code[k]);
    }
    return { guis: made.map(([, g]) => g), elements: newEls.length, theme: th };
  }

  function stats(R) {
    return R.guis.map(g => {
      const byType = {}; let events = 0;
      for (const e of g.elements) { byType[e.type] = (byType[e.type] || 0) + 1; events += Object.keys(e.events).length; }
      return { name: g.name, mode: g.visibility.mode, key: g.visibility.key, count: g.elements.length, byType, events };
    });
  }

  return { parse, apply, applyTheme, convBlock, stats, lex };
})();
if (typeof module !== 'undefined') module.exports = PYIMPORT;
