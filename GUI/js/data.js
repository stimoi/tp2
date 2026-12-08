'use strict';
/* PyGUI Studio — données : types d'éléments pygame_gui, thème par défaut, touches, préréglages. */

const ICONS = {
  button: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 12h8"/>',
  label: '<path d="M5 6h14M12 6v13"/>',
  text_box: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
  text_entry_line: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 10v4"/>',
  text_entry_box: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8v4"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/>',
  window: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M17 6.5h1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-6-6-9 9"/>',
  shape: '<circle cx="8" cy="9" r="4.5"/><path d="M14 13l6 7h-12z"/>',
  horizontal_slider: '<path d="M3 12h18"/><circle cx="14" cy="12" r="3"/>',
  drop_down_menu: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M14.5 11l2 2 2-2"/>',
  selection_list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  progress_bar: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M5 12h8" stroke-width="3"/>',
  check_box: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
};

const SHAPEY = ['shape', 'shape_corner_radius', 'border_width', 'shadow_width'];

/* Chaque type : nom FR, classe pygame_gui, id de thème, taille par défaut, propriétés, couleurs, misc, sous-parties, événements. */
const TYPES = {
  button: {
    name: 'Bouton', py: 'UIButton', theme: 'button', w: 160, h: 44, container: false,
    props: { text: 'Bouton', tooltip: '' },
    colours: ['normal_bg', 'hovered_bg', 'active_bg', 'selected_bg', 'disabled_bg', 'normal_text', 'hovered_text', 'active_text', 'selected_text', 'disabled_text', 'normal_border', 'hovered_border', 'active_border', 'selected_border', 'disabled_border', 'text_shadow'],
    misc: [...SHAPEY, 'text_horiz_alignment', 'text_vert_alignment', 'text_horiz_alignment_padding', 'text_vert_alignment_padding', 'text_shadow_size', 'text_shadow_offset', 'tool_tip_delay'],
    images: true,
    events: { pressed: 'Clic', double: 'Double-clic', hovered: 'Survol (entrée)', unhovered: 'Survol (sortie)' },
  },
  label: {
    name: 'Texte', py: 'UILabel', theme: 'label', w: 180, h: 32, container: false,
    props: { text: 'Texte', bind: '' },
    colours: ['normal_text', 'dark_bg', 'disabled_text', 'text_shadow'],
    misc: ['text_horiz_alignment', 'text_vert_alignment', 'text_horiz_alignment_padding', 'text_shadow_size', 'text_shadow_offset'],
    events: {},
  },
  text_box: {
    name: 'Zone HTML', py: 'UITextBox', theme: 'text_box', w: 260, h: 120, container: false,
    props: { html: '<b>Titre</b><br>Un texte <i>riche</i> avec <font color="#ffcc66">couleurs</font> et <a href="aide">liens</a>.' },
    colours: ['dark_bg', 'normal_border', 'normal_text', 'link_text', 'link_hover', 'link_selected'],
    misc: [...SHAPEY, 'padding', 'line_spacing'],
    events: { link: 'Lien cliqué' },
  },
  text_entry_line: {
    name: 'Saisie', py: 'UITextEntryLine', theme: 'text_entry_line', w: 220, h: 36, container: false,
    props: { initial: '', placeholder: 'Écrire ici…', maxLen: 0, numbersOnly: false, hidden: false },
    colours: ['dark_bg', 'normal_text', 'selected_bg', 'selected_text', 'text_cursor', 'normal_border', 'disabled_dark_bg', 'disabled_text'],
    misc: [...SHAPEY, 'padding', 'text_horiz_alignment'],
    events: { changed: 'Texte modifié', finished: 'Validé (Entrée)' },
  },
  text_entry_box: {
    name: 'Saisie multiligne', py: 'UITextEntryBox', theme: 'text_entry_box', w: 260, h: 110, container: false,
    props: { initial: '', placeholder: 'Notes…' },
    colours: ['dark_bg', 'normal_text', 'selected_bg', 'selected_text', 'text_cursor', 'normal_border'],
    misc: [...SHAPEY, 'padding'],
    events: { changed: 'Texte modifié' },
  },
  panel: {
    name: 'Panneau', py: 'UIPanel', theme: 'panel', w: 320, h: 240, container: true,
    props: {},
    colours: ['dark_bg', 'normal_border'],
    misc: [...SHAPEY],
    events: {},
  },
  window: {
    name: 'Fenêtre', py: 'UIWindow', theme: 'window', w: 360, h: 280, container: true, rootOnly: true,
    props: { title: 'Fenêtre', resizable: false, draggable: true, onTop: false, closeHidesGui: true },
    colours: ['dark_bg', 'normal_border'],
    misc: ['shape', 'shape_corner_radius', 'border_width', 'shadow_width', 'title_bar_height', 'enable_close_button', 'enable_title_bar'],
    parts: { '#title_bar': { name: 'Barre de titre', colours: ['normal_bg', 'hovered_bg', 'normal_text', 'normal_border'] }, '#close_button': { name: 'Bouton fermer', colours: ['normal_bg', 'hovered_bg', 'normal_text'] } },
    events: { close: 'Croix de fermeture' },
  },
  image: {
    name: 'Image', py: 'UIImage', theme: 'image', w: 96, h: 96, container: false,
    props: { path: 'images/icone.png', preview: '' },
    colours: [], misc: [], events: {},
  },
  shape: {
    name: 'Forme', py: 'UIImage', theme: 'image', w: 96, h: 96, container: false,
    props: { kind: 'rect', fill: '#2bd9b9ff', fill2: '', gradDir: 'v', stroke: '#ffffffff', strokeW: 0, radius: 12, sides: 5 },
    colours: [], misc: [], events: {},
  },
  horizontal_slider: {
    name: 'Curseur', py: 'UIHorizontalSlider', theme: 'horizontal_slider', w: 220, h: 28, container: false,
    props: { value: 50, min: 0, max: 100, step: 1 },
    colours: ['dark_bg', 'normal_border'],
    misc: [...SHAPEY, 'sliding_button_width', 'enable_arrow_buttons'],
    parts: { '#sliding_button': { name: 'Poignée', colours: ['normal_bg', 'hovered_bg', 'active_bg', 'normal_border'] } },
    events: { moved: 'Valeur changée' },
  },
  drop_down_menu: {
    name: 'Menu déroulant', py: 'UIDropDownMenu', theme: 'drop_down_menu', w: 200, h: 34, container: false,
    props: { options: 'Facile\nNormal\nDifficile', selected: 'Normal' },
    colours: ['normal_bg', 'hovered_bg', 'selected_bg', 'normal_text', 'hovered_text', 'selected_text', 'normal_border', 'dark_bg'],
    misc: [...SHAPEY, 'expand_direction', 'open_button_width'],
    events: { dd_changed: 'Option choisie' },
  },
  selection_list: {
    name: 'Liste', py: 'UISelectionList', theme: 'selection_list', w: 200, h: 140, container: false,
    props: { items: 'Épée\nBouclier\nPotion\nCarte', multi: false },
    colours: ['dark_bg', 'normal_border'],
    misc: [...SHAPEY, 'list_item_height'],
    parts: { '#item_list_item': { name: 'Lignes', colours: ['normal_bg', 'hovered_bg', 'selected_bg', 'normal_text', 'hovered_text', 'selected_text'] } },
    events: { sel: 'Sélection', sel_double: 'Double-clic' },
  },
  progress_bar: {
    name: 'Barre de progression', py: 'UIProgressBar', theme: 'progress_bar', w: 220, h: 26, container: false,
    props: { value: 65, max: 100, bind: '' },
    colours: ['filled_bar', 'unfilled_bar', 'normal_text', 'normal_border', 'text_shadow'],
    misc: [...SHAPEY],
    events: {},
  },
  check_box: {
    name: 'Case à cocher', py: 'UICheckBox', theme: 'check_box', w: 22, h: 22, container: false,
    props: { text: 'Option', checked: false, tooltip: '' },
    colours: ['normal_bg', 'hovered_bg', 'selected_bg', 'normal_text', 'normal_border', 'selected_border'],
    misc: ['shape', 'shape_corner_radius', 'border_width', 'check_symbol'],
    events: { checked: 'Cochée', unchecked: 'Décochée' },
  },
};

const EVENTS = {
  pressed: 'UI_BUTTON_PRESSED', double: 'UI_BUTTON_DOUBLE_CLICKED', hovered: 'UI_BUTTON_ON_HOVERED', unhovered: 'UI_BUTTON_ON_UNHOVERED',
  changed: 'UI_TEXT_ENTRY_CHANGED', finished: 'UI_TEXT_ENTRY_FINISHED', moved: 'UI_HORIZONTAL_SLIDER_MOVED',
  dd_changed: 'UI_DROP_DOWN_MENU_CHANGED', sel: 'UI_SELECTION_LIST_NEW_SELECTION', sel_double: 'UI_SELECTION_LIST_DOUBLE_CLICKED_SELECTION',
  checked: 'UI_CHECK_BOX_CHECKED', unchecked: 'UI_CHECK_BOX_UNCHECKED', link: 'UI_TEXT_BOX_LINK_CLICKED',
};
const EVENT_VARS = {
  changed: 'event.text', finished: 'event.text', moved: 'event.value', dd_changed: 'event.text',
  sel: 'event.text', sel_double: 'event.text', link: 'event.link_target',
};

const COLOUR_NAMES = {
  normal_bg: 'Fond', hovered_bg: 'Fond survolé', active_bg: 'Fond appuyé', selected_bg: 'Fond sélectionné', disabled_bg: 'Fond désactivé',
  dark_bg: 'Fond de zone', disabled_dark_bg: 'Fond de zone désactivé',
  normal_text: 'Texte', hovered_text: 'Texte survolé', active_text: 'Texte appuyé', selected_text: 'Texte sélectionné', disabled_text: 'Texte désactivé',
  normal_border: 'Bordure', hovered_border: 'Bordure survolée', active_border: 'Bordure appuyée', selected_border: 'Bordure sélectionnée', disabled_border: 'Bordure désactivée',
  text_shadow: 'Ombre du texte', link_text: 'Lien', link_hover: 'Lien survolé', link_selected: 'Lien cliqué',
  text_cursor: 'Curseur', filled_bar: 'Barre pleine', unfilled_bar: 'Barre vide',
};

const MISC = {
  shape: { label: 'Forme', type: 'select', options: [['rectangle', 'Rectangle'], ['rounded_rectangle', 'Rectangle arrondi'], ['ellipse', 'Ellipse']] },
  shape_corner_radius: { label: 'Rayon des coins', type: 'text', ph: '8  ou  8,8,0,0' },
  border_width: { label: 'Épaisseur bordure', type: 'number' },
  shadow_width: { label: 'Ombre', type: 'number' },
  text_horiz_alignment: { label: 'Alignement horizontal', type: 'select', options: [['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']] },
  text_vert_alignment: { label: 'Alignement vertical', type: 'select', options: [['top', 'Haut'], ['center', 'Centre'], ['bottom', 'Bas']] },
  text_horiz_alignment_padding: { label: 'Marge horizontale', type: 'number' },
  text_vert_alignment_padding: { label: 'Marge verticale', type: 'number' },
  text_shadow_size: { label: 'Taille ombre texte', type: 'number' },
  text_shadow_offset: { label: 'Décalage ombre (x,y)', type: 'text', ph: '1,1' },
  tool_tip_delay: { label: 'Délai info-bulle (s)', type: 'text', ph: '1.0' },
  padding: { label: 'Marge intérieure (x,y)', type: 'text', ph: '5,5' },
  line_spacing: { label: 'Interligne', type: 'text', ph: '1.25' },
  title_bar_height: { label: 'Hauteur barre de titre', type: 'number' },
  enable_close_button: { label: 'Bouton fermer', type: 'select', options: [['1', 'Oui'], ['0', 'Non']] },
  enable_title_bar: { label: 'Barre de titre', type: 'select', options: [['1', 'Oui'], ['0', 'Non']] },
  sliding_button_width: { label: 'Largeur poignée', type: 'number' },
  enable_arrow_buttons: { label: 'Flèches', type: 'select', options: [['1', 'Oui'], ['0', 'Non']] },
  expand_direction: { label: 'Ouverture', type: 'select', options: [['down', 'Vers le bas'], ['up', 'Vers le haut']] },
  open_button_width: { label: 'Largeur bouton ▼', type: 'number' },
  list_item_height: { label: 'Hauteur des lignes', type: 'number' },
  check_symbol: { label: 'Symbole coché', type: 'text', ph: '✓' },
};

/* Thème par défaut de pygame_gui 0.6.x (repris de default_theme.json) : sert à l'aperçu. */
const BUILTIN = {
  defaults: {
    colours: {
      normal_bg: '#4c5052', hovered_bg: '#63686b', disabled_bg: '#25292e', selected_bg: '#365880', active_bg: '#365880',
      dark_bg: '#21282d', disabled_dark_bg: '#181818', normal_text: '#bbbbbb', hovered_text: '#bbbbbb', disabled_text: '#808080',
      selected_text: '#bbbbbb', active_text: '#bbbbbb', normal_border: '#5c6062', hovered_border: '#73787b', disabled_border: '#35393e',
      selected_border: '#466890', active_border: '#466890', link_text: '#6897bb', link_hover: '#84bfed', link_selected: '#84bfed',
      text_shadow: '#777777', filled_bar: '#f4251b', unfilled_bar: '#CCCCCC', text_cursor: '#FFFFFF',
    },
    font: { name: 'noto_sans', size: '14', bold: '0', italic: '0' },
    misc: { shape: 'rectangle', border_width: '0', shadow_width: '0', shape_corner_radius: '2', text_horiz_alignment: 'center', text_vert_alignment: 'center' },
  },
  types: {
    button: { misc: { border_width: '1', shadow_width: '2', text_horiz_alignment_padding: '10' } },
    panel: { misc: { border_width: '1', shadow_width: '2' } },
    drop_down_menu: { misc: { border_width: '1', shadow_width: '2', expand_direction: 'down' } },
    horizontal_slider: { misc: { border_width: '1', shadow_width: '2', sliding_button_width: '20', enable_arrow_buttons: '1' } },
    label: { colours: { dark_bg: '#21282d00' } },
    progress_bar: { colours: { filled_bar: '#6c7062', unfilled_bar: '#21382d' }, misc: { border_width: '1', shadow_width: '2' } },
    selection_list: { misc: { border_width: '1', shadow_width: '2', list_item_height: '20' } },
    text_box: { misc: { border_width: '1', shadow_width: '2', padding: '5,5', text_horiz_alignment: 'left', text_vert_alignment: 'top' } },
    text_entry_box: { misc: { border_width: '1', shadow_width: '2', padding: '5,5', text_horiz_alignment: 'left', text_vert_alignment: 'top' } },
    text_entry_line: { misc: { border_width: '1', shadow_width: '2', padding: '2,2', text_horiz_alignment: 'left' } },
    window: { misc: { shadow_width: '15', border_width: '1', title_bar_height: '28', enable_close_button: '1', enable_title_bar: '1' } },
    check_box: { misc: { border_width: '1', check_symbol: '✓' } },
  },
};

const FONTS = [['noto_sans', 'Noto Sans (intégrée)'], ['fira_code_symbols', 'Fira Code (intégrée, chasse fixe)'], ['custom', 'Police perso (.ttf)']];

/* Touches pygame. */
const KEYS = (() => {
  const k = ['K_ESCAPE', 'K_TAB', 'K_RETURN', 'K_SPACE', 'K_BACKSPACE', 'K_DELETE', 'K_UP', 'K_DOWN', 'K_LEFT', 'K_RIGHT', 'K_LSHIFT', 'K_LCTRL', 'K_LALT', 'K_HOME', 'K_END', 'K_PAGEUP', 'K_PAGEDOWN'];
  for (let i = 1; i <= 12; i++) k.push('K_F' + i);
  for (const c of 'abcdefghijklmnopqrstuvwxyz') k.push('K_' + c);
  for (let i = 0; i <= 9; i++) k.push('K_' + i);
  return k;
})();
const JS_KEYS = { Escape: 'K_ESCAPE', Tab: 'K_TAB', Enter: 'K_RETURN', ' ': 'K_SPACE', Backspace: 'K_BACKSPACE', Delete: 'K_DELETE', ArrowUp: 'K_UP', ArrowDown: 'K_DOWN', ArrowLeft: 'K_LEFT', ArrowRight: 'K_RIGHT', Shift: 'K_LSHIFT', Control: 'K_LCTRL', Alt: 'K_LALT', Home: 'K_HOME', End: 'K_END', PageUp: 'K_PAGEUP', PageDown: 'K_PAGEDOWN' };
function jsKeyToPygame(e) {
  if (JS_KEYS[e.key]) return JS_KEYS[e.key];
  if (/^F([1-9]|1[0-2])$/.test(e.key)) return 'K_' + e.key;
  const c = e.key.toLowerCase();
  if (/^[a-z0-9]$/.test(c)) return 'K_' + c;
  return null;
}
function keyLabel(k) {
  const m = { K_ESCAPE: 'Échap', K_TAB: 'Tab', K_RETURN: 'Entrée', K_SPACE: 'Espace', K_BACKSPACE: 'Retour', K_DELETE: 'Suppr', K_UP: '↑', K_DOWN: '↓', K_LEFT: '←', K_RIGHT: '→', K_LSHIFT: 'Maj', K_LCTRL: 'Ctrl', K_LALT: 'Alt' };
  return m[k] || (k || '').replace('K_', '').toUpperCase();
}

const VIS_MODES = [
  ['always', 'Toujours visible'],
  ['toggle', 'Touche : ouvrir / fermer'],
  ['open_close', 'Une touche ouvre, une autre ferme'],
  ['hold', 'Visible tant que la touche est maintenue'],
  ['timer', 'Après un délai (minuterie)'],
  ['condition', 'Quand une condition Python est vraie'],
  ['manual', 'Manuel (gui.afficher() / gui.cacher())'],
];

/* Préréglages de thème pour le jeu. */
function makePreset(c) {
  const R = String(c.radius);
  const shape = c.radius > 0 ? 'rounded_rectangle' : 'rectangle';
  return {
    defaults: {
      colours: {
        normal_bg: c.btn, hovered_bg: c.hover, active_bg: c.press, selected_bg: c.press, disabled_bg: c.disabled || '#55555580',
        dark_bg: c.panel, normal_text: c.text, hovered_text: c.textHover || c.text, active_text: c.textPress || c.text, selected_text: c.textPress || c.text,
        disabled_text: c.muted || '#888888', normal_border: c.border, hovered_border: c.accent, active_border: c.accent, selected_border: c.accent,
        text_cursor: c.accent, link_text: c.accent, link_hover: c.textHover || c.text, filled_bar: c.accent, unfilled_bar: c.track || c.btn,
      },
      font: { name: c.font || 'noto_sans', size: String(c.size || 15), bold: c.bold ? '1' : '0', italic: '0' },
      misc: {},
    },
    types: {
      button: { misc: { shape, shape_corner_radius: R, border_width: String(c.bw ?? 1), shadow_width: String(c.shadow ?? 0) } },
      panel: { misc: { shape, shape_corner_radius: String(c.radius * 1.5 | 0), border_width: String(c.bw ?? 1), shadow_width: String(c.shadow ?? 0) } },
      window: { misc: { shape, shape_corner_radius: R, border_width: String(c.bw ?? 1) } },
      progress_bar: { colours: { filled_bar: c.accent, unfilled_bar: c.track || c.btn }, misc: { shape, shape_corner_radius: R, border_width: String(c.bw ?? 1), shadow_width: '0' } },
      label: { colours: { dark_bg: '#00000000' } },
      text_entry_line: { colours: { dark_bg: c.field || c.panel }, misc: { shape, shape_corner_radius: R, shadow_width: '0' } },
      drop_down_menu: { misc: { shape, shape_corner_radius: R, shadow_width: '0' } },
      horizontal_slider: { misc: { shape, shape_corner_radius: R, shadow_width: '0' } },
    },
    classes: {},
  };
}
const PRESETS = {
  defaut: { name: 'pygame_gui (d’origine)', sw: ['#4c5052', '#21282d', '#bbbbbb', '#365880'], theme: () => ({ defaults: { colours: {}, font: {}, misc: {} }, types: {}, classes: {} }) },
  ardoise: { name: 'Ardoise', sw: ['#262c33', '#2f3740', '#e6edf3', '#2bd9b9'], theme: () => makePreset({ panel: '#1e242bee', btn: '#2f3740', hover: '#3a4552', press: '#1f9e89', text: '#e6edf3', border: '#3d4652', accent: '#2bd9b9', radius: 8, track: '#141a20' }) },
  papier: { name: 'Papier', sw: ['#f4f1ea', '#ffffff', '#2b2620', '#c0532b'], theme: () => makePreset({ panel: '#f4f1ea', btn: '#ffffff', hover: '#efe7d6', press: '#e3d4b4', text: '#2b2620', border: '#cbbfa6', accent: '#c0532b', radius: 6, field: '#ffffff', track: '#e6dfcf', muted: '#a39a88' }) },
  arcade: { name: 'Arcade', sw: ['#1a1033', '#ff3d7f', '#ffffff', '#ffe14d'], theme: () => makePreset({ panel: '#1a1033', btn: '#ff3d7f', hover: '#ff6b9b', press: '#c21f5a', text: '#ffffff', border: '#ffe14d', accent: '#ffe14d', radius: 0, font: 'fira_code_symbols', bw: 3, size: 16, track: '#2d1d55' }) },
  grimoire: { name: 'Grimoire', sw: ['#3b2a1a', '#6b4a2b', '#f3e2c0', '#d9a441'], theme: () => { const t = makePreset({ panel: '#2e2014f0', btn: '#6b4a2b', hover: '#80593a', press: '#a8782f', text: '#f3e2c0', border: '#c9a25a', accent: '#d9a441', radius: 4, bw: 2, track: '#1d140c' }); t.defaults.colours.normal_bg = '#7a5530,#4e341c,90'; t.defaults.colours.hovered_bg = '#8e6438,#5e4022,90'; return t; } },
  cockpit: { name: 'Cockpit', sw: ['#0c1a24', '#0f2a3a', '#bfefff', '#1ec8ff'], theme: () => makePreset({ panel: '#0c1a24d9', btn: '#0f2a3a', hover: '#15415a', press: '#1e6f99', text: '#bfefff', textHover: '#ffffff', border: '#1ec8ff', accent: '#1ec8ff', radius: 2, track: '#08131b', field: '#08131b' }) },
  bonbon: { name: 'Bonbon', sw: ['#fff4fb', '#ffc2dd', '#5a2a48', '#ff6fae'], theme: () => makePreset({ panel: '#fff4fb', btn: '#ffc2dd', hover: '#ffd6e8', press: '#ff9cc7', text: '#5a2a48', border: '#ff9cc7', accent: '#ff6fae', radius: 16, bw: 2, field: '#ffffff', track: '#ffe3ef', muted: '#c49ab4', bold: true }) },
};

/* ---------- Utilitaires de modèle ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);
const PY_KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield gui ui m event dt self pygame pygame_gui manager'.split(' '));

function slugify(s, fallback = 'element') {
  let r = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  if (!r) r = fallback;
  if (/^[0-9]/.test(r)) r = '_' + r;
  if (PY_KEYWORDS.has(r)) r += '_';
  return r;
}
function camel(s) {
  return slugify(s, 'gui').split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Gui';
}

function allElements(p) { return p.guis.flatMap(g => g.elements); }
function findEl(p, id) { for (const g of p.guis) { const e = g.elements.find(x => x.id === id); if (e) return e; } return null; }
function guiOf(p, el) { return p.guis.find(g => g.elements.includes(el)); }
function childrenOf(g, parentId) { return g.elements.filter(e => (e.parent || null) === (parentId || null)); }
function descendants(g, id) { const out = []; const rec = pid => childrenOf(g, pid).forEach(c => { out.push(c); rec(c.id); }); rec(id); return out; }
function treeOrder(g) { const out = []; const rec = (pid, d) => childrenOf(g, pid).forEach(c => { out.push([c, d]); rec(c.id, d + 1); }); rec(null, 0); return out; }

function uniqueId(p, base) {
  base = slugify(base);
  const used = new Set(allElements(p).map(e => e.id));
  if (!used.has(base)) return base;
  let i = 2; while (used.has(base + '_' + i)) i++;
  return base + '_' + i;
}

/* Style effectif : intégré < défauts projet < type intégré < type projet < classe < élément (même ordre de priorité que pygame_gui). */
function effStyle(p, el, typeOverride) {
  const T = TYPES[el ? el.type : typeOverride];
  const layers = [BUILTIN.defaults, p.theme.defaults, BUILTIN.types[T.theme] || BUILTIN.types[el && el.type] || {}, p.theme.types[el ? el.type : typeOverride] || {}];
  if (el && el.cls && p.theme.classes[el.cls]) layers.push(p.theme.classes[el.cls]);
  if (el) layers.push(el.style || {});
  const r = { colours: {}, font: {}, misc: {}, images: {} };
  for (const L of layers) for (const k of ['colours', 'font', 'misc', 'images']) Object.assign(r[k], (L && L[k]) || {});
  return r;
}
function num(v, d = 0) { const n = parseFloat(v); return isNaN(n) ? d : n; }

/* Décalage de la zone de contenu d'un conteneur (où se placent les enfants). */
function contentInset(p, el) {
  const s = effStyle(p, el).misc;
  const b = num(s.border_width), sh = num(s.shadow_width);
  if (el.type === 'window') {
    const tb = s.enable_title_bar === '0' ? 0 : num(s.title_bar_height, 28);
    return { l: b, t: b + tb, r: b, b: b };
  }
  return { l: b + sh, t: b + sh, r: b + sh, b: b + sh };
}
function contentSize(p, el) {
  if (!el) return { w: p.resolution.w, h: p.resolution.h };
  const i = contentInset(p, el);
  return { w: el.w - i.l - i.r, h: el.h - i.t - i.b };
}

/* Formes : points normalisés partagés entre l'aperçu SVG et le code Python généré. */
function shapePoints(kind, w, h, sides, m) {
  const cx = w / 2, cy = h / 2, rx = w / 2 - m, ry = h / 2 - m;
  if (kind === 'triangle') return [[cx, m], [w - m, h - m], [m, h - m]];
  if (kind === 'losange') return [[cx, m], [w - m, cy], [cx, h - m], [m, cy]];
  if (kind === 'fleche') return [[0, .3], [.6, .3], [.6, 0], [1, .5], [.6, 1], [.6, .7], [0, .7]].map(([x, y]) => [m + (w - 2 * m) * x, m + (h - 2 * m) * y]);
  const n = Math.max(3, sides | 0), pts = [];
  if (kind === 'etoile') {
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? .45 : 1, a = -Math.PI / 2 + i * Math.PI / n; pts.push([cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]); }
    return pts;
  }
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return pts;
}
const SHAPE_KINDS = [['rect', 'Rectangle'], ['ellipse', 'Ellipse / cercle'], ['triangle', 'Triangle'], ['losange', 'Losange'], ['polygone', 'Polygone'], ['etoile', 'Étoile'], ['fleche', 'Flèche'], ['ligne', 'Ligne']];

/* ---------- Éléments & projet ---------- */
function newElement(p, type, x, y, parent = null) {
  const T = TYPES[type];
  return {
    id: uniqueId(p, { button: 'bouton', label: 'texte', text_box: 'zone_texte', text_entry_line: 'saisie', text_entry_box: 'saisie_multi', panel: 'panneau', window: 'fenetre', image: 'image', shape: 'forme', horizontal_slider: 'curseur', drop_down_menu: 'menu', selection_list: 'liste', progress_bar: 'barre', check_box: 'case' }[type]),
    type, parent, x: Math.round(x), y: Math.round(y), w: T.w, h: T.h,
    anchors: { h: 'left', v: 'top' }, cls: '',
    props: clone(T.props), style: { colours: {}, font: {}, misc: {}, images: {}, parts: {} },
    events: {}, enabled: true, visible: true, locked: false, hiddenInEditor: false,
  };
}

function demoProject() {
  const p = {
    version: 1, name: 'Mon jeu', resolution: { w: 960, h: 600 },
    game: { bg: '#2a3b2f', image: '' },
    globalCode: '# Variables de votre jeu (lues par les liaisons et le code des GUI)\njoueur_pv = 72\nscore = 1250\n',
    theme: PRESETS.ardoise.theme(), palette: ['#2bd9b9', '#1f9e89', '#e6edf3', '#2f3740', '#1e242b', '#ff6b5b', '#ffd166'],
    themeMode: 'embed', guis: [],
  };
  p.theme.classes['@menu'] = { colours: { normal_bg: '#2bd9b9', hovered_bg: '#5de8cf', active_bg: '#1f9e89', normal_text: '#0d1f1c', hovered_text: '#0d1f1c', active_text: '#ffffff', normal_border: '#2bd9b9' }, font: { size: '18', bold: '1' }, misc: {} };
  const mk = (g, type, id, x, y, w, h, extra = {}) => {
    const e = newElement(p, type, x, y, extra.parent || null);
    e.id = id; e.w = w; e.h = h; Object.assign(e.props, extra.props || {});
    if (extra.cls) e.cls = extra.cls; if (extra.anchors) e.anchors = extra.anchors;
    if (extra.events) e.events = extra.events; if (extra.style) Object.assign(e.style, extra.style);
    g.elements.push(e); return e;
  };
  const hud = { id: uid(), name: 'hud', visibility: { mode: 'always', key: 'K_h', key2: 'K_ESCAPE', delay: 3, duration: 0, condition: '', startVisible: true, escCloses: false, blocking: false }, code: { init: '', open: '', close: '', update: '' }, elements: [] };
  p.guis.push(hud);
  mk(hud, 'label', 'lbl_pv', 16, 14, 60, 24, { props: { text: 'PV' }, style: { colours: { normal_text: '#ffd166' }, font: { bold: '1' }, misc: { text_horiz_alignment: 'left' } } });
  mk(hud, 'progress_bar', 'barre_vie', 56, 14, 240, 24, { props: { value: 72, max: 100, bind: 'joueur_pv' }, style: { colours: { filled_bar: '#ff6b5b,#ffd166,0' } } });
  mk(hud, 'label', 'lbl_score', -16, 14, 220, 28, { anchors: { h: 'right', v: 'top' }, props: { text: 'Score : 1250', bind: 'f"Score : {score}"' }, style: { font: { size: '18', bold: '1' }, misc: { text_horiz_alignment: 'right' } } });
  const bp = mk(hud, 'button', 'btn_pause', 0, -16, 120, 38, { anchors: { h: 'center', v: 'bottom' }, props: { text: 'Pause', tooltip: 'Ouvre le menu (Échap)' }, events: { pressed: 'GUIS["menu_pause"].basculer()' } });
  bp.x = p.resolution.w / 2 - 60; bp.y = p.resolution.h - 16 - 38;
  p.guis[0].elements.find(e => e.id === 'lbl_score').x = p.resolution.w - 16 - 220;

  const pause = { id: uid(), name: 'menu_pause', visibility: { mode: 'toggle', key: 'K_ESCAPE', key2: 'K_q', delay: 3, duration: 0, condition: '', startVisible: false, escCloses: false, blocking: true }, code: { init: '', open: 'print("Jeu en pause")', close: 'print("Reprise")', update: '' }, elements: [] };
  p.guis.push(pause);
  const pan = mk(pause, 'panel', 'fond_menu', 320, 110, 320, 380, { anchors: { h: 'center', v: 'center' } });
  mk(pause, 'shape', 'deco_etoile', 136, 18, 48, 48, { parent: pan.id, props: { kind: 'etoile', fill: '#ffd166ff', fill2: '#ff9f43ff', sides: 5, strokeW: 0 } });
  mk(pause, 'label', 'titre_pause', 20, 72, 274, 40, { parent: pan.id, props: { text: 'Pause' }, style: { font: { size: '28', bold: '1' } } });
  mk(pause, 'button', 'btn_reprendre', 47, 136, 220, 48, { parent: pan.id, cls: '@menu', props: { text: 'Reprendre' }, events: { pressed: 'gui.cacher()' } });
  mk(pause, 'button', 'btn_options', 47, 196, 220, 48, { parent: pan.id, props: { text: 'Options' }, events: { pressed: 'GUIS["options"].afficher()' } });
  mk(pause, 'button', 'btn_quitter', 47, 256, 220, 48, { parent: pan.id, props: { text: 'Quitter' }, style: { colours: { hovered_bg: '#ff6b5b', hovered_border: '#ff6b5b' } }, events: { pressed: 'pygame.event.post(pygame.event.Event(pygame.QUIT))' } });
  mk(pause, 'label', 'aide_pause', 20, 320, 274, 24, { parent: pan.id, props: { text: 'Échap pour reprendre' }, style: { colours: { normal_text: '#8b98a5' }, font: { size: '12' } } });

  const opt = { id: uid(), name: 'options', visibility: { mode: 'manual', key: 'K_o', key2: 'K_ESCAPE', delay: 3, duration: 0, condition: '', startVisible: false, escCloses: true, blocking: true }, code: { init: '', open: '', close: '', update: '' }, elements: [] };
  p.guis.push(opt);
  const win = mk(opt, 'window', 'fenetre_options', 560, 150, 340, 300, { props: { title: 'Options', resizable: false, draggable: true, onTop: true, closeHidesGui: true } });
  mk(opt, 'label', 'lbl_volume', 16, 14, 120, 26, { parent: win.id, props: { text: 'Volume' }, style: { misc: { text_horiz_alignment: 'left' } } });
  mk(opt, 'horizontal_slider', 'curseur_volume', 16, 44, 300, 28, { parent: win.id, props: { value: 70, min: 0, max: 100, step: 5 }, events: { moved: 'ui.lbl_volume.set_text(f"Volume : {int(event.value)}")' } });
  mk(opt, 'label', 'lbl_diff', 16, 88, 120, 26, { parent: win.id, props: { text: 'Difficulté' }, style: { misc: { text_horiz_alignment: 'left' } } });
  mk(opt, 'drop_down_menu', 'menu_difficulte', 16, 118, 300, 34, { parent: win.id, props: { options: 'Facile\nNormal\nDifficile', selected: 'Normal' }, events: { dd_changed: 'print("Difficulté :", event.text)' } });
  mk(opt, 'check_box', 'case_plein_ecran', 16, 172, 22, 22, { parent: win.id, props: { text: 'Plein écran', checked: false }, events: { checked: 'pygame.display.toggle_fullscreen()', unchecked: 'pygame.display.toggle_fullscreen()' } });
  mk(opt, 'button', 'btn_fermer_options', 196, 206, 120, 38, { parent: win.id, cls: '@menu', props: { text: 'OK' }, events: { pressed: 'gui.cacher()' } });
  return p;
}
