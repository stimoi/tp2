'use strict';
/* PyGUI Studio — génération du code Python (pygame_gui 0.6.x, pygame-ce) et du thème JSON. */

const CG = (() => {
  const I = '    ';
  const py = s => JSON.stringify(String(s ?? ''));
  const pad = (lines, n) => lines.map(l => (l.length ? I.repeat(n) + l : ''));
  const pyBool = b => (b ? 'True' : 'False');
  const pyNum = v => { const n = Number(v); return Number.isFinite(n) ? String(n) : '0'; };

  /* Code utilisateur : tabulations -> espaces, indentation commune retirée. */
  function userLines(code) {
    const raw = String(code || '').replace(/\t/g, I).replace(/\r/g, '').split('\n');
    while (raw.length && !raw[raw.length - 1].trim()) raw.pop();
    while (raw.length && !raw[0].trim()) raw.shift();
    if (!raw.length) return [];
    const ind = Math.min(...raw.filter(l => l.trim()).map(l => l.match(/^ */)[0].length));
    return raw.map(l => l.slice(ind).replace(/\s+$/, ''));
  }
  const orPass = lines => (lines.length ? lines : ['pass']);

  /* ---------- Thème ---------- */
  function cleanBlock(b, withFont, fullFont) {
    const o = {};
    const c = Object.fromEntries(Object.entries(b.colours || {}).filter(([, v]) => v));
    if (Object.keys(c).length) o.colours = c;
    const m = Object.fromEntries(Object.entries(b.misc || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)]));
    if (Object.keys(m).length) o.misc = m;
    const f = Object.fromEntries(Object.entries(b.font || {}).filter(([, v]) => v !== '' && v != null));
    if (withFont && Object.keys(f).length) o.font = fontBlock(Object.assign({}, fullFont || {}, f));
    const im = Object.fromEntries(Object.entries(b.images || {}).filter(([, v]) => v));
    if (Object.keys(im).length) o.images = Object.fromEntries(Object.entries(im).map(([k, v]) => [k, { path: v }]));
    return o;
  }
  function fontBlock(f) {
    if (f.name === 'fira_code') f = Object.assign({}, f, { name: 'fira_code_symbols' });
    const o = { name: f.name || 'noto_sans', size: String(f.size || 14), bold: f.bold === '1' ? '1' : '0', italic: f.italic === '1' ? '1' : '0' };
    if (o.name === 'custom' || (o.name !== 'noto_sans' && o.name !== 'fira_code_symbols')) {
      o.name = f.customName || slugify(f.regular_path || 'ma_police', 'ma_police');
      if (f.regular_path) o.regular_path = f.regular_path;
      if (f.bold_path) o.bold_path = f.bold_path;
      if (f.italic_path) o.italic_path = f.italic_path;
    }
    return o;
  }
  function buildTheme(p) {
    const t = {};
    const put = (key, block) => { if (Object.keys(block).length) t[key] = block; };
    const baseFont = Object.assign({}, BUILTIN.defaults.font, p.theme.defaults.font || {});
    put('defaults', cleanBlock(p.theme.defaults, true, BUILTIN.defaults.font));
    for (const [type, b] of Object.entries(p.theme.types || {})) {
      const T = TYPES[type]; if (!T) continue;
      put(T.theme, cleanBlock(b, true, baseFont));
    }
    for (const [cls, b] of Object.entries(p.theme.classes || {})) put(cls, cleanBlock(b, true, baseFont));
    for (const el of allElements(p)) {
      const eff = effStyle(p, el).font;
      put('#' + el.id, cleanBlock(el.style || {}, true, eff));
      for (const [part, b] of Object.entries((el.style && el.style.parts) || {})) put('#' + el.id + '.' + part, cleanBlock(b, false));
    }
    return t;
  }

  const PRELOAD = [I + 'try:', I + I + 'manager.preload_fonts(POLICES)', I + 'except Exception:', I + I + 'pass'];
  function fontsUsed(p) {
    const seen = new Map();
    for (const el of allElements(p)) {
      if (el.type === 'image' || el.type === 'shape') continue;
      const f = fontBlock(effStyle(p, el).font);
      const style = f.bold === '1' && f.italic === '1' ? 'bold_italic' : f.bold === '1' ? 'bold' : f.italic === '1' ? 'italic' : 'regular';
      const styles = el.type === 'text_box' ? ['regular', 'bold', 'italic', 'bold_italic'] : [style];
      for (const s of styles) { const o = { name: f.name, point_size: Math.round(num(f.size, 14)), style: s }; seen.set(JSON.stringify(o), o); }
    }
    return [...seen.values()];
  }

  /* ---------- Placement & ancrages ---------- */
  function rectAndAnchors(p, el) {
    const parent = el.parent ? findEl(p, el.parent) : null;
    const ps = contentSize(p, parent);
    let { x, y } = el; const { w, h } = el;
    const a = {}; const ah = el.anchors.h, av = el.anchors.v;
    if (el.type !== 'window') {
      if (ah === 'right') { x = x - ps.w; a.left = 'right'; a.right = 'right'; }
      else if (ah === 'center') { x = Math.round(x + w / 2 - ps.w / 2); a.centerx = 'centerx'; }
      else if (ah === 'stretch') { a.left = 'left'; a.right = 'right'; }
      if (av === 'bottom') { y = y - ps.h; a.top = 'bottom'; a.bottom = 'bottom'; }
      else if (av === 'center') { y = Math.round(y + h / 2 - ps.h / 2); a.centery = 'centery'; }
      else if (av === 'stretch') { a.top = 'top'; a.bottom = 'bottom'; }
      if (Object.keys(a).length && !a.left && !a.right && !a.centerx) a.left = 'left';
      if (Object.keys(a).length && !a.top && !a.bottom && !a.centery) a.top = 'top';
    }
    const anchors = Object.keys(a).length ? '{' + Object.entries(a).map(([k, v]) => `${py(k)}: ${py(v)}`).join(', ') + '}' : null;
    return { rect: `pygame.Rect(${Math.round(x)}, ${Math.round(y)}, ${Math.round(w)}, ${Math.round(h)})`, anchors };
  }

  /* ---------- Construction des éléments ---------- */
  function shapeCall(el) {
    const P = el.props;
    const args = [`(${el.w}, ${el.h})`, py(P.kind), py(P.fill || '#ffffffff')];
    const kw = [];
    if (P.fill2) kw.push(`couleur2=${py(P.fill2)}`, `sens_degrade=${py(P.gradDir || 'v')}`);
    if (num(P.strokeW) > 0) kw.push(`contour=${py(P.stroke)}`, `epaisseur=${num(P.strokeW) | 0}`);
    if (P.kind === 'rect' && num(P.radius) > 0) kw.push(`rayon=${num(P.radius) | 0}`);
    if (P.kind === 'polygone' || P.kind === 'etoile') kw.push(`cotes=${num(P.sides, 5) | 0}`);
    return `dessiner_forme(${args.concat(kw).join(', ')})`;
  }

  function buildLines(p, g) {
    const L = [];
    for (const [el] of treeOrder(g)) {
      const T = TYPES[el.type], P = el.props;
      const { rect, anchors } = rectAndAnchors(p, el);
      const target = `ui.${el.id}`;
      const kw = [];
      const common = () => {
        kw.push('manager=m');
        if (el.parent) kw.push(`container=ui.${el.parent}`);
        kw.push(`object_id=ObjectID(class_id=${el.cls ? py(el.cls) : 'None'}, object_id=${py('#' + el.id)})`);
        if (anchors) kw.push(`anchors=${anchors}`);
      };
      let ctor = `pygame_gui.elements.${T.py}`;
      const after = [];
      switch (el.type) {
        case 'button':
          kw.push(`relative_rect=${rect}`, `text=${py(P.text)}`); common();
          if (P.tooltip) kw.push(`tool_tip_text=${py(P.tooltip)}`);
          if (userLines(el.events.double).length) kw.push('allow_double_clicks=True');
          break;
        case 'label':
          kw.push(`relative_rect=${rect}`, `text=${py(P.text)}`); common(); break;
        case 'text_box':
          kw.push(`html_text=${py(P.html)}`, `relative_rect=${rect}`); common(); break;
        case 'text_entry_line':
          kw.push(`relative_rect=${rect}`); common();
          if (P.initial) kw.push(`initial_text=${py(P.initial)}`);
          if (P.placeholder) kw.push(`placeholder_text=${py(P.placeholder)}`);
          if (num(P.maxLen) > 0) after.push(`${target}.set_text_length_limit(${num(P.maxLen) | 0})`);
          if (P.numbersOnly) after.push(`${target}.set_allowed_characters("numbers")`);
          if (P.hidden) after.push(`${target}.set_text_hidden(True)`);
          break;
        case 'text_entry_box':
          kw.push(`relative_rect=${rect}`); common();
          if (P.initial) kw.push(`initial_text=${py(P.initial)}`);
          if (P.placeholder) kw.push(`placeholder_text=${py(P.placeholder)}`);
          break;
        case 'panel':
          kw.push(`relative_rect=${rect}`); common(); break;
        case 'window': {
          ctor = 'FenetreGUI';
          const body = userLines(el.events.close);
          const closeLines = [`def _fermer_${el.id}(gui=gui, ui=ui):`, ...pad(body, 1)];
          closeLines.push(I + (P.closeHidesGui ? 'gui.cacher()' : `ui.${el.id}.hide()`));
          L.push(...closeLines, '');
          kw.push(rect, 'manager=m', `window_display_title=${py(P.title)}`,
            `object_id=ObjectID(class_id=${el.cls ? py(el.cls) : 'None'}, object_id=${py('#' + el.id)})`,
            `resizable=${pyBool(P.resizable)}`, `draggable=${pyBool(P.draggable !== false)}`);
          if (P.onTop) kw.push('always_on_top=True');
          kw.push(`sur_fermeture=_fermer_${el.id}`);
          break;
        }
        case 'image':
          kw.push(`relative_rect=${rect}`, `image_surface=charger_image(${py(P.path)}, (${el.w}, ${el.h}))`); common(); break;
        case 'shape':
          kw.push(`relative_rect=${rect}`, `image_surface=${shapeCall(el)}`); common(); break;
        case 'horizontal_slider':
          kw.push(`relative_rect=${rect}`, `start_value=${pyNum(P.value)}`, `value_range=(${pyNum(P.min)}, ${pyNum(P.max)})`); common();
          if (num(P.step, 1) !== 1) kw.push(`click_increment=${pyNum(P.step)}`);
          break;
        case 'drop_down_menu': {
          const opts = String(P.options || '').split('\n').map(s => s.trim()).filter(Boolean);
          if (!opts.length) opts.push('Option');
          const start = opts.includes(P.selected) ? P.selected : opts[0];
          kw.push(`options_list=[${opts.map(py).join(', ')}]`, `starting_option=${py(start)}`, `relative_rect=${rect}`); common();
          break;
        }
        case 'selection_list': {
          const items = String(P.items || '').split('\n').map(s => s.trim()).filter(Boolean);
          kw.push(`relative_rect=${rect}`, `item_list=[${items.map(py).join(', ')}]`); common();
          if (P.multi) kw.push('allow_multi_select=True');
          break;
        }
        case 'progress_bar':
          kw.push(`relative_rect=${rect}`); common();
          after.push(`${target}.maximum_progress = ${pyNum(P.max || 100)}`, `${target}.set_current_progress(${pyNum(P.value)})`);
          break;
        case 'check_box':
          kw.push(`relative_rect=${rect}`, `text=${py(P.text)}`); common();
          if (P.checked) kw.push('initial_state=True');
          if (P.tooltip) kw.push(`tool_tip_text=${py(P.tooltip)}`);
          break;
      }
      L.push(`${target} = ${ctor}(`, ...kw.map(k => I + k + ','), ')');
      L.push(...after);
      if (!el.enabled) L.push(`${target}.disable()`);
      if (!el.parent) L.push(`gui._racines.append(${target})`);
      if (!el.visible) L.push(`gui._caches.append(${target})`, `${target}.hide()`);
    }
    return L;
  }

  /* ---------- Événements ---------- */
  function eventLines(p, g) {
    const V = g.visibility, L = [];
    const K = k => `pygame.${k || 'K_ESCAPE'}`;
    const keyIf = k => `event.type == pygame.KEYDOWN and event.key == ${K(k)} and not saisie_active(gui.manager)`;
    if (V.mode === 'toggle') L.push(`if ${keyIf(V.key)}:`, I + 'gui.basculer()', I + 'consomme = True');
    if (V.mode === 'open_close') {
      L.push(`if ${keyIf(V.key)} and not gui.visible:`, I + 'gui.afficher()', I + 'consomme = True');
      L.push(`elif ${keyIf(V.key2)} and gui.visible:`, I + 'gui.cacher()', I + 'consomme = True');
    }
    if (V.escCloses && !(V.mode === 'toggle' && V.key === 'K_ESCAPE') && !(V.mode === 'open_close' && V.key2 === 'K_ESCAPE')) {
      L.push(`if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE and gui.visible and not consomme:`, I + 'gui.cacher()', I + 'consomme = True');
    }
    const groups = {};
    for (const [el] of treeOrder(g)) {
      for (const ev of Object.keys(TYPES[el.type].events)) {
        if (ev === 'close') continue;
        const body = userLines(el.events[ev]);
        if (!body.length) continue;
        (groups[EVENTS[ev]] = groups[EVENTS[ev]] || []).push([el, body]);
      }
    }
    const entries = Object.entries(groups);
    if (entries.length) {
      L.push('if gui.visible:');
      entries.forEach(([evt, list], gi) => {
        L.push(I + `${gi ? 'elif' : 'if'} event.type == pygame_gui.${evt}:`);
        list.forEach(([el, body], i) => {
          L.push(I + I + `${i ? 'elif' : 'if'} event.ui_element == ui.${el.id}:`);
          L.push(...pad(body, 3));
        });
      });
    }
    return L;
  }

  /* ---------- Mise à jour par image ---------- */
  function updateLines(p, g) {
    const V = g.visibility, L = ['gui.temps += dt'];
    const want = expr => [`voulu = ${expr}`, 'if voulu and not gui.visible:', I + 'gui.afficher()', 'elif not voulu and gui.visible:', I + 'gui.cacher()'];
    if (V.mode === 'timer') {
      L.push(`if not gui._minuterie_faite and gui.temps >= ${pyNum(V.delay)}:`, I + 'gui._minuterie_faite = True', I + 'gui.afficher()');
      if (num(V.duration) > 0) L.push(`if gui._minuterie_faite and gui.visible and gui.temps >= ${pyNum(num(V.delay) + num(V.duration))}:`, I + 'gui.cacher()');
    }
    if (V.mode === 'hold') L.push('if not saisie_active(gui.manager):', ...pad(want(`pygame.key.get_pressed()[pygame.${V.key || 'K_TAB'}]`), 1));
    if (V.mode === 'condition' && V.condition.trim()) L.push(...want(`bool(evaluer(gui, ${py(V.condition.trim())}, False))`));
    const inner = [];
    for (const [el] of treeOrder(g)) {
      const b = (el.props.bind || '').trim(); if (!b) continue;
      if (el.type === 'label') inner.push(`valeur = evaluer(gui, ${py(b)})`, `if valeur is not None and str(valeur) != ui.${el.id}.text:`, I + `ui.${el.id}.set_text(str(valeur))`);
      if (el.type === 'progress_bar') inner.push(`valeur = evaluer(gui, ${py(b)})`, 'if valeur is not None:', I + `ui.${el.id}.set_current_progress(float(valeur))`);
    }
    inner.push(...userLines(g.code.update));
    if (inner.length) L.push('if gui.visible:', ...pad(inner, 1));
    return L;
  }

  /* ---------- Blocs communs ---------- */
  function usesType(p, type) { return allElements(p).some(e => e.type === type); }
  function header(p, opts) {
    const L = [
      '# ' + '='.repeat(66),
      `# GUI générés par PyGUI Studio — projet « ${p.name} »`,
      '# Nécessite : pip install pygame-ce pygame_gui   (pygame_gui 0.6.9 ou plus récent)',
      '# Dans votre code, utilisez :  gui.afficher()  gui.cacher()  gui.basculer()  gui.visible',
      '#                              ui.<id_element>  (ex. ui.btn_jouer.set_text("Go"))',
      '#                              GUIS["nom_du_gui"]  pour piloter un autre GUI',
      '# ' + '='.repeat(66),
      'import functools',
      'import math',
      'from types import SimpleNamespace',
      '',
      'import pygame',
      'import pygame_gui',
      'from pygame_gui.core import ObjectID',
      '',
    ];
    const gc = userLines(p.globalCode);
    if (gc.length && opts.globalCode !== false) L.push('# ---- Code global du projet ----', ...gc, '');
    L.push('GUIS = {}  # tous les GUI créés, par nom : GUIS["menu_pause"].afficher()', '');
    L.push('POLICES = ' + JSON.stringify(fontsUsed(p)).replace(/,"/g, ', "').replace(/":/g, '": ') + '  # préchargées pour éviter les avertissements', '');
    if (p.themeMode === 'embed') {
      L.push('THEME = ' + JSON.stringify(buildTheme(p), null, 4), '');
      L.push('', 'def charger_theme(manager, theme=THEME):',
        I + '"""Charge le thème. À appeler AVANT de créer les GUI."""',
        I + 'try:', I + I + 'manager.get_theme().load_theme(theme)',
        I + 'except Exception:  # anciennes versions de pygame_gui : passage par un fichier',
        I + I + 'import json, tempfile',
        I + I + 'with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:',
        I + I + I + 'json.dump(theme, f)', I + I + 'manager.get_theme().load_theme(f.name)', ...PRELOAD, '');
    } else {
      L.push('', 'def charger_theme(manager, chemin="theme.json"):',
        I + '"""Charge theme.json (à placer à côté du jeu). À appeler AVANT de créer les GUI."""',
        I + 'manager.get_theme().load_theme(chemin)', ...PRELOAD, '');
    }
    L.push('', 'def saisie_active(manager):',
      I + '"""Vrai si une zone de saisie a le focus (évite de déclencher les raccourcis en tapant)."""',
      I + 'focus = manager.get_focus_set() or set()',
      I + 'return any(isinstance(e, (pygame_gui.elements.UITextEntryLine, pygame_gui.elements.UITextEntryBox)) for e in focus)',
      '', '', 'def evaluer(gui, expression, defaut=None):',
      I + '"""Évalue une expression Python avec les variables du jeu (gui.contexte, ex. globals())."""',
      I + 'try:', I + I + 'return eval(expression, gui.contexte)', I + 'except Exception:', I + I + 'return defaut', '');
    if (usesType(p, 'image')) L.push('', 'def charger_image(chemin, taille):',
      I + '"""Charge une image ; si le fichier manque, affiche un carré rose à la place."""',
      I + 'try:', I + I + 'return pygame.image.load(chemin).convert_alpha()',
      I + 'except (pygame.error, FileNotFoundError):',
      I + I + 'surface = pygame.Surface(taille, pygame.SRCALPHA)', I + I + 'surface.fill((255, 0, 255, 140))', I + I + 'return surface', '');
    if (usesType(p, 'shape')) L.push('', ...SHAPE_PY, '');
    if (usesType(p, 'window')) L.push('', 'class FenetreGUI(pygame_gui.elements.UIWindow):',
      I + '"""UIWindow dont la croix cache la fenêtre au lieu de la détruire."""', '',
      I + 'def __init__(self, *args, sur_fermeture=None, **kwargs):', I + I + 'self._sur_fermeture = sur_fermeture', I + I + 'super().__init__(*args, **kwargs)', '',
      I + 'def on_close_window_button_pressed(self):', I + I + 'if self._sur_fermeture is not None:', I + I + I + 'self._sur_fermeture()',
      I + I + 'else:', I + I + I + 'self.hide()', '');
    return L;
  }

  const SHAPE_PY = [
    'def _points_forme(forme, l, h, cotes, m):',
    I + 'cx, cy, rx, ry = l / 2, h / 2, l / 2 - m, h / 2 - m',
    I + 'if forme == "triangle":', I + I + 'return [(cx, m), (l - m, h - m), (m, h - m)]',
    I + 'if forme == "losange":', I + I + 'return [(cx, m), (l - m, cy), (cx, h - m), (m, cy)]',
    I + 'if forme == "fleche":',
    I + I + 'pts = ((0, .3), (.6, .3), (.6, 0), (1, .5), (.6, 1), (.6, .7), (0, .7))',
    I + I + 'return [(m + (l - 2 * m) * x, m + (h - 2 * m) * y) for x, y in pts]',
    I + 'n = max(3, int(cotes))',
    I + 'if forme == "etoile":',
    I + I + 'return [(cx + rx * (0.45 if i % 2 else 1) * math.cos(-math.pi / 2 + i * math.pi / n),',
    I + I + '         cy + ry * (0.45 if i % 2 else 1) * math.sin(-math.pi / 2 + i * math.pi / n)) for i in range(n * 2)]',
    I + 'return [(cx + rx * math.cos(-math.pi / 2 + i * 2 * math.pi / n),',
    I + '         cy + ry * math.sin(-math.pi / 2 + i * 2 * math.pi / n)) for i in range(n)]',
    '', '',
    'def dessiner_forme(taille, forme, couleur, couleur2=None, sens_degrade="v", contour=None, epaisseur=0, rayon=0, cotes=5):',
    I + '"""Dessine une forme (rect, ellipse, triangle, losange, polygone, etoile, fleche, ligne) sur une surface transparente."""',
    I + 'l, h = max(1, int(taille[0])), max(1, int(taille[1]))',
    I + 'surface = pygame.Surface((l, h), pygame.SRCALPHA)',
    '',
    I + 'def tracer(cible, coul, largeur):',
    I + I + 'm = largeur / 2 if largeur else 0',
    I + I + 'if forme == "rect":',
    I + I + I + 'pygame.draw.rect(cible, coul, (0, 0, l, h), largeur, border_radius=rayon)',
    I + I + 'elif forme == "ellipse":',
    I + I + I + 'pygame.draw.ellipse(cible, coul, (0, 0, l, h), largeur)',
    I + I + 'elif forme == "ligne":',
    I + I + I + 'pygame.draw.line(cible, coul, (0, h // 2), (l, h // 2), max(1, largeur or h))',
    I + I + 'else:',
    I + I + I + 'pygame.draw.polygon(cible, coul, _points_forme(forme, l, h, cotes, m), largeur)',
    '',
    I + 'if couleur2:',
    I + I + 'c1, c2 = pygame.Color(couleur), pygame.Color(couleur2)',
    I + I + 'degrade = pygame.Surface((l, h), pygame.SRCALPHA)',
    I + I + 'pas = h if sens_degrade == "v" else l',
    I + I + 'for i in range(pas):',
    I + I + I + 'c = c1.lerp(c2, i / max(1, pas - 1))',
    I + I + I + 'if sens_degrade == "v":',
    I + I + I + I + 'pygame.draw.line(degrade, c, (0, i), (l, i))',
    I + I + I + 'else:',
    I + I + I + I + 'pygame.draw.line(degrade, c, (i, 0), (i, h))',
    I + I + 'masque = pygame.Surface((l, h), pygame.SRCALPHA)',
    I + I + 'tracer(masque, (255, 255, 255, 255), 0)',
    I + I + 'degrade.blit(masque, (0, 0), special_flags=pygame.BLEND_RGBA_MULT)',
    I + I + 'surface.blit(degrade, (0, 0))',
    I + 'else:',
    I + I + 'tracer(surface, pygame.Color(couleur), 0)',
    I + 'if contour and epaisseur > 0 and forme != "ligne":',
    I + I + 'tracer(surface, pygame.Color(contour), int(epaisseur))',
    I + 'return surface',
  ];

  function guiDoc(g) {
    const V = g.visibility;
    const m = {
      always: 'toujours visible', toggle: `la touche ${keyLabel(V.key)} l'ouvre et le ferme`,
      open_close: `${keyLabel(V.key)} ouvre, ${keyLabel(V.key2)} ferme`, hold: `visible tant que ${keyLabel(V.key)} est maintenue`,
      timer: `apparaît après ${V.delay} s` + (num(V.duration) > 0 ? `, disparaît ${V.duration} s plus tard` : ''),
      condition: `visible quand : ${V.condition}`, manual: 'piloté par votre code (afficher / cacher)',
    }[V.mode];
    return m + (V.escCloses ? ' ; Échap le ferme' : '') + (V.blocking ? ' ; bloque le jeu quand il est ouvert' : '');
  }
  function startsVisible(g) {
    const m = g.visibility.mode;
    if (m === 'always') return true;
    if (m === 'toggle' || m === 'open_close' || m === 'manual') return !!g.visibility.startVisible;
    return false;
  }

  /* ---------- Mode classe ---------- */
  function classCode(p, g) {
    const C = camel(g.name), n = slugify(g.name, 'gui');
    const L = [
      `class ${C}:`,
      I + `"""GUI « ${g.name} » : ${guiDoc(g)}.`,
      '',
      I + `Utilisation :  ${n} = ${C}(manager, contexte=globals())`,
      I + `               ${n}.gerer_evenement(event)   # dans la boucle d'événements`,
      I + `               ${n}.mettre_a_jour(dt)        # à chaque image`,
      I + '"""',
      '',
      I + `NOM = ${py(n)}`, '',
      I + 'def __init__(self, manager, contexte=None):',
      I + I + 'self.nom = self.NOM',
      I + I + 'self.manager = manager',
      I + I + 'self.contexte = contexte if contexte is not None else {}',
      I + I + 'self.ui = SimpleNamespace()',
      I + I + 'self.visible = True',
      I + I + `self.bloquant = ${pyBool(g.visibility.blocking)}`,
      I + I + 'self.temps = 0.0',
      I + I + 'self._minuterie_faite = False',
      I + I + 'self._racines = []',
      I + I + 'self._caches = []',
      I + I + 'GUIS[self.NOM] = self',
      I + I + 'self._construire()',
    ];
    if (!startsVisible(g)) L.push(I + I + 'self.visible = False', I + I + 'for e in self._racines:', I + I + I + 'e.hide()');
    const init = userLines(g.code.init);
    if (init.length) L.push(I + I + 'gui, ui = self, self.ui', ...pad(init, 2));
    L.push('', I + 'def _construire(self):', I + I + 'gui, ui, m = self, self.ui, self.manager', ...pad(buildLines(p, g), 2));
    L.push('', I + 'def afficher(self):', I + I + 'if self.visible:', I + I + I + 'return', I + I + 'self.visible = True',
      I + I + 'for e in self._racines:', I + I + I + 'e.show()', I + I + 'for e in self._caches:', I + I + I + 'e.hide()', I + I + 'self.sur_ouverture()',
      '', I + 'def cacher(self):', I + I + 'if not self.visible:', I + I + I + 'return', I + I + 'self.visible = False',
      I + I + 'for e in self._racines:', I + I + I + 'e.hide()', I + I + 'self.sur_fermeture()',
      '', I + 'def basculer(self):', I + I + 'if self.visible:', I + I + I + 'self.cacher()', I + I + 'else:', I + I + I + 'self.afficher()');
    const op = userLines(g.code.open), cl = userLines(g.code.close);
    L.push('', I + 'def sur_ouverture(self):', ...(op.length ? [I + I + 'gui, ui = self, self.ui', ...pad(op, 2)] : [I + I + 'pass']));
    L.push('', I + 'def sur_fermeture(self):', ...(cl.length ? [I + I + 'gui, ui = self, self.ui', ...pad(cl, 2)] : [I + I + 'pass']));
    L.push('', I + 'def gerer_evenement(self, event):', I + I + '"""À appeler pour chaque événement (après manager.process_events). Renvoie True si consommé."""',
      I + I + 'gui, ui = self, self.ui', I + I + 'consomme = False', ...pad(eventLines(p, g), 2), I + I + 'return consomme');
    L.push('', I + 'def mettre_a_jour(self, dt):', I + I + '"""À appeler à chaque image, avec dt en secondes."""', I + I + 'gui, ui = self, self.ui', ...pad(updateLines(p, g), 2));
    return L;
  }

  /* ---------- Mode fonctions ---------- */
  function guiNamespace(g, managerExpr, ctxExpr) {
    return [
      'gui = SimpleNamespace(',
      I + `nom=${py(slugify(g.name, 'gui'))}, manager=${managerExpr}, contexte=${ctxExpr},`,
      I + `ui=SimpleNamespace(), visible=True, bloquant=${pyBool(g.visibility.blocking)}, temps=0.0, _minuterie_faite=False,`,
      I + '_racines=[], _caches=[], sur_ouverture=None, sur_fermeture=None,',
      ')',
      'gui.afficher = functools.partial(afficher_gui, gui)',
      'gui.cacher = functools.partial(cacher_gui, gui)',
      'gui.basculer = functools.partial(basculer_gui, gui)',
      'ui, m = gui.ui, gui.manager',
    ];
  }
  function creationBody(p, g, managerExpr, ctxExpr) {
    const L = [...guiNamespace(g, managerExpr, ctxExpr), ...buildLines(p, g)];
    const op = userLines(g.code.open), cl = userLines(g.code.close);
    if (op.length) L.push('', 'def _ouverture(gui=gui, ui=ui):', ...pad(op, 1), 'gui.sur_ouverture = _ouverture');
    if (cl.length) L.push('', 'def _fermeture(gui=gui, ui=ui):', ...pad(cl, 1), 'gui.sur_fermeture = _fermeture');
    if (!startsVisible(g)) L.push('gui.visible = False', 'for e in gui._racines:', I + 'e.hide()');
    L.push('GUIS[gui.nom] = gui');
    L.push(...userLines(g.code.init));
    return L;
  }
  const FN_HELPERS = [
    'def afficher_gui(gui):', I + 'if gui.visible:', I + I + 'return', I + 'gui.visible = True',
    I + 'for e in gui._racines:', I + I + 'e.show()', I + 'for e in gui._caches:', I + I + 'e.hide()',
    I + 'if gui.sur_ouverture:', I + I + 'gui.sur_ouverture()', '', '',
    'def cacher_gui(gui):', I + 'if not gui.visible:', I + I + 'return', I + 'gui.visible = False',
    I + 'for e in gui._racines:', I + I + 'e.hide()', I + 'if gui.sur_fermeture:', I + I + 'gui.sur_fermeture()', '', '',
    'def basculer_gui(gui):', I + 'if gui.visible:', I + I + 'cacher_gui(gui)', I + 'else:', I + I + 'afficher_gui(gui)', '',
  ];
  function functionCode(p, g) {
    const n = slugify(g.name, 'gui');
    return [
      `def creer_${n}(manager, contexte=None):`,
      I + `"""Crée le GUI « ${g.name} » (${guiDoc(g)}). Renvoie l'objet gui."""`,
      ...pad(creationBody(p, g, 'manager', 'contexte if contexte is not None else {}'), 1),
      I + 'return gui', '', '',
      `def evenement_${n}(gui, event):`,
      I + '"""À appeler pour chaque événement. Renvoie True si consommé."""',
      I + 'ui = gui.ui', I + 'consomme = False', ...pad(eventLines(p, g), 1), I + 'return consomme', '', '',
      `def maj_${n}(gui, dt):`,
      I + '"""À appeler à chaque image (dt en secondes)."""',
      I + 'ui = gui.ui', ...pad(updateLines(p, g), 1), '',
    ];
  }

  /* ---------- Assemblage ---------- */
  function selectedGuis(p, opts) { return opts.scope === 'current' ? p.guis.filter(g => g.id === opts.currentId) : p.guis; }

  function generate(p, opts) {
    const gs = selectedGuis(p, opts);
    const out = { files: [], usage: '' };
    const theme = JSON.stringify(buildTheme(p), null, 4);
    const mainName = 'gui_' + slugify(p.name, 'jeu') + '.py';
    if (opts.mode === 'class' || opts.mode === 'program') {
      const L = header(p, opts);
      for (const g of gs) L.push('', ...classCode(p, g), '');
      if (opts.mode === 'program') L.push(...programLines(p, gs));
      out.files.push({ name: opts.mode === 'program' ? 'jeu.py' : mainName, code: L.join('\n') + '\n' });
      out.usage = opts.mode === 'program' ? usageProgram() : usageClass(p, gs, mainName);
    } else if (opts.mode === 'functions') {
      const L = header(p, opts); L.push('', ...FN_HELPERS);
      for (const g of gs) L.push('', ...functionCode(p, g));
      out.files.push({ name: mainName, code: L.join('\n') + '\n' });
      out.usage = usageFunctions(p, gs, mainName);
    } else {
      const H = header(p, Object.assign({}, opts)); H.push('', ...FN_HELPERS, '', 'charger_theme(manager)', '');
      for (const g of gs) {
        const n = slugify(g.name, 'gui');
        H.push(`# ---------- GUI « ${g.name} » : ${guiDoc(g)} ----------`, ...creationBody(p, g, 'manager', 'globals()'), `${n} = gui`, '');
      }
      const E = ['# ===== 2) DANS la boucle « for event in pygame.event.get(): » (après manager.process_events(event)) ====='];
      for (const g of gs) { const n = slugify(g.name, 'gui'); E.push(`gui, ui, consomme = ${n}, ${n}.ui, False`, ...eventLines(p, g)); }
      const U = ['# ===== 3) À CHAQUE IMAGE, avant manager.update(dt) ====='];
      for (const g of gs) { const n = slugify(g.name, 'gui'); U.push(`gui, ui = ${n}, ${n}.ui`, ...updateLines(p, g)); }
      out.files.push({ name: '1_creation.py', code: '# ===== 1) APRÈS la création de « manager = pygame_gui.UIManager(...) » =====\n' + H.join('\n') + '\n', note: 'À coller une fois, après la création du UIManager (nommé « manager »).' });
      out.files.push({ name: '2_evenements.py', code: pad(E, 2).join('\n').replace(/^ {8}#/, '#') + '\n', note: 'Déjà indenté pour l’intérieur de « for event in … » (8 espaces).' });
      out.files.push({ name: '3_mise_a_jour.py', code: pad(U, 1).join('\n').replace(/^ {4}#/, '#') + '\n', note: 'Déjà indenté pour l’intérieur de « while … » (4 espaces), dt en secondes.' });
      out.usage = usageDirect();
    }
    if (p.themeMode === 'file') out.files.push({ name: 'theme.json', code: theme + '\n', note: 'À placer à côté du jeu.' });
    return out;
  }

  function programLines(p, gs) {
    const R = p.resolution;
    const L = ['', '', 'def main():',
      I + 'pygame.init()',
      I + `ecran = pygame.display.set_mode((${R.w}, ${R.h}))`,
      I + `pygame.display.set_caption(${py(p.name)})`,
      I + 'horloge = pygame.time.Clock()',
      I + `manager = pygame_gui.UIManager((${R.w}, ${R.h}))`,
      I + 'charger_theme(manager)', ''];
    gs.forEach(g => L.push(I + `${slugify(g.name, 'gui')} = ${camel(g.name)}(manager, contexte=globals())`));
    L.push(I + `guis = [${gs.map(g => slugify(g.name, 'gui')).join(', ')}]`, '',
      I + '# Démo : un cercle qui rebondit, figé quand un GUI « bloquant » est ouvert',
      I + `x, y, vx, vy = ${R.w / 2 | 0}.0, ${R.h / 2 | 0}.0, 180.0, 130.0`, '',
      I + 'en_cours = True',
      I + 'while en_cours:',
      I + I + 'dt = horloge.tick(60) / 1000',
      I + I + 'for event in pygame.event.get():',
      I + I + I + 'if event.type == pygame.QUIT:',
      I + I + I + I + 'en_cours = False',
      I + I + I + 'manager.process_events(event)',
      I + I + I + 'for g in reversed(guis):  # le dernier GUI est prioritaire',
      I + I + I + I + 'if g.gerer_evenement(event):',
      I + I + I + I + I + 'break', '',
      I + I + 'for g in guis:',
      I + I + I + 'g.mettre_a_jour(dt)',
      I + I + 'manager.update(dt)', '',
      I + I + 'en_pause = any(g.visible and g.bloquant for g in guis)',
      I + I + 'if not en_pause:',
      I + I + I + '# ---- mettez à jour votre jeu ici ----',
      I + I + I + 'x, y = x + vx * dt, y + vy * dt',
      I + I + I + `if not 20 < x < ${R.w - 20}:`, I + I + I + I + 'vx = -vx',
      I + I + I + `if not 20 < y < ${R.h - 20}:`, I + I + I + I + 'vy = -vy', '',
      I + I + `ecran.fill(${py(p.game.bg || '#202020')})`,
      I + I + '# ---- dessinez votre jeu ici ----',
      I + I + 'pygame.draw.circle(ecran, (240, 240, 240), (int(x), int(y)), 20)',
      I + I + 'manager.draw_ui(ecran)',
      I + I + 'pygame.display.flip()',
      I + 'pygame.quit()', '', '',
      'if __name__ == "__main__":', I + 'main()');
    return L;
  }

  function usageClass(p, gs, file) {
    const mod = file.replace(/\.py$/, '');
    return `# 1) Placez ${file} à côté de votre jeu, puis :
from ${mod} import ${gs.map(g => camel(g.name)).join(', ')}, charger_theme, GUIS

manager = pygame_gui.UIManager((LARGEUR, HAUTEUR))
charger_theme(manager)                       # avant de créer les GUI
${gs.map(g => `${slugify(g.name, 'gui')} = ${camel(g.name)}(manager, contexte=globals())`).join('\n')}

# 2) Dans la boucle d'événements, après manager.process_events(event) :
${gs.map(g => `${slugify(g.name, 'gui')}.gerer_evenement(event)`).join('\n')}

# 3) À chaque image, avant manager.update(dt) :
${gs.map(g => `${slugify(g.name, 'gui')}.mettre_a_jour(dt)`).join('\n')}

# Pilotage : menu.afficher() / menu.cacher() / menu.basculer() / menu.visible
# Éléments : menu.ui.btn_jouer   ·   contexte=globals() donne accès à vos variables aux liaisons.`;
  }
  function usageFunctions(p, gs, file) {
    const mod = file.replace(/\.py$/, '');
    return `from ${mod} import *

manager = pygame_gui.UIManager((LARGEUR, HAUTEUR))
charger_theme(manager)
${gs.map(g => `${slugify(g.name, 'gui')} = creer_${slugify(g.name, 'gui')}(manager, contexte=globals())`).join('\n')}

# boucle d'événements :
${gs.map(g => `evenement_${slugify(g.name, 'gui')}(${slugify(g.name, 'gui')}, event)`).join('\n')}

# chaque image :
${gs.map(g => `maj_${slugify(g.name, 'gui')}(${slugify(g.name, 'gui')}, dt)`).join('\n')}

# ${gs[0] ? slugify(gs[0].name, 'gui') : 'gui'}.afficher() / .cacher() / .basculer()   (ou afficher_gui(gui) ...)`;
  }
  function usageDirect() {
    return `while en_cours:
    dt = horloge.tick(60) / 1000
    for event in pygame.event.get():
        manager.process_events(event)
        # <- coller 2_evenements.py ici
    # <- coller 3_mise_a_jour.py ici
    manager.update(dt)
    manager.draw_ui(ecran)

# 1_creation.py se colle une seule fois, juste après « manager = pygame_gui.UIManager(...) ».`;
  }
  function usageProgram() {
    return `# Programme complet et exécutable :
#   pip install pygame-ce pygame_gui
#   python jeu.py
# Remplacez le cercle de démo par votre jeu (zones « mettez à jour / dessinez votre jeu ici »).`;
  }

  return { generate, buildTheme, userLines };
})();
