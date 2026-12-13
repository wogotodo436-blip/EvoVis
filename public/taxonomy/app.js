'use strict';

// ===== Глобальный сбор ошибок (для самотеста ▶ фильма) =====
window.__selftestErrors = [];
window.addEventListener('error', e => { try { window.__selftestErrors.push(String(e.message) + ' @' + (e.lineno || '?')); } catch (_) {} });
window.addEventListener('unhandledrejection', e => { try { window.__selftestErrors.push('rejection: ' + String(e.reason)); } catch (_) {} });
// трассировка фильма (только в режиме самотеста, ASCII)
const FILM_TRACE = typeof location !== 'undefined' && location.hash === '#selftest-film';
function filmTrace(msg) { if (!FILM_TRACE) return; (window.__filmTrace = window.__filmTrace || []).push((Date.now() % 100000) + ' ' + msg); }

/* ============================================================
   ТАКСОНОМИЯ ЖИЗНИ — логика дерева (D3)
   Схема узла data.js: n, i, l, d, t, e (появление, млн лет),
   x (исчезновение), c (МСОП), s (число видов), o (открытие),
   tg (теги), k (дети), luca
   ============================================================ */

if (typeof d3 === 'undefined') throw new Error('d3.min.js не загружен');
if (typeof TREE_DATA === 'undefined') throw new Error('data.js не загружен');

// ===== Внутренние стили SVG (цвета тем — через CSS-переменные) =====
const SVG_CSS = `
  text { font-family: 'Segoe UI', 'Segoe UI Emoji', Arial, sans-serif; }
  .node text { font-size: 0.83em; fill: var(--nd-text); paint-order: stroke; stroke: var(--nd-tbg); stroke-width: 1.6px; stroke-linejoin: round; }
  .no-lat .node text .lat { display: none; }
  .no-lbl .node text { display: none; }
  .node.d0 text, .node.d1 text { font-size: 1.08em; }
  .node.d2 text, .node.d3 text { font-size: 0.92em; }
  .node text .lat { font-style: italic; fill: var(--nd-muted); font-size: 0.8em; }
  .node text.badge { font-size: 0.8em; font-weight: 600; fill: var(--nd-muted); }
  .node { transition: opacity .3s; }
  .node.dim2 { opacity: .12; }
  .link { fill: none; stroke-width: 1.4px; transition: stroke .15s, stroke-opacity .15s; }
  .link.hl:not(.branch) { stroke: var(--nd-hl) !important; stroke-opacity: 1 !important; stroke-width: 2.4px !important; }
  .link.branch { pointer-events: none; }
  .link.branch.hl { fill: var(--nd-hl) !important; fill-opacity: 1 !important; }
  .node circle { transition: stroke-width .12s; animation: circleIn .18s ease-out backwards; }
  .node circle.dot, .node circle.halo { transform-box: fill-box; transform-origin: center; transform: scale(var(--ns, 1)); }
  @keyframes circleIn { from { opacity: 0; } to { opacity: 1; } }
  .node.d0 circle, .node.d1 circle { stroke-width: 2.4px; }
  .node.glow circle { filter: drop-shadow(0 0 3px currentColor); }
  .node.luca circle.dot { animation: ndPulse 2.6s ease-in-out infinite, ndBreath 2.6s ease-in-out infinite; }
  @keyframes ndBreath { 0%, 100% { r: 12px; } 50% { r: 14px; } }
  .node.ext circle.dot { stroke-dasharray: 4 3; }
  .node.event circle.dot { stroke-dasharray: 3 3; stroke-width: 2px; }
  .node.event text { font-style: italic; fill: var(--nd-muted); }
  .link.pre { stroke-dasharray: 5 5; stroke-opacity: .8; }
  @keyframes ndPulse {
    0%, 100% { filter: drop-shadow(0 0 3px currentColor); }
    50% { filter: drop-shadow(0 0 12px currentColor); }
  }
  .node circle:hover { stroke-width: 3px; }
  .node.found circle { stroke: var(--nd-found) !important; stroke-width: 3px !important; filter: drop-shadow(0 0 6px currentColor); }
  .node.found text { fill: var(--nd-found) !important; }
  .node.selected circle { stroke: var(--nd-sel) !important; stroke-width: 3px !important; }
  .node.hovered circle { stroke-width: 3px !important; filter: drop-shadow(0 0 7px currentColor); }
  .node.hovered text .nm { font-weight: 700; }
  .node.tag-hit circle.dot { stroke-width: 3.5px; }
  .node.tag-hit text { font-weight: 700; }
`;

const THEME_SVG_VARS = {
  light: {
    '--nd-text': '#1c2733', '--nd-muted': '#5b6570', '--nd-link': '#9db1c4',
    '--nd-hl': '#0969da', '--nd-found': '#e5484d', '--nd-sel': '#0969da',
    '--nd-leaf': '#ffffff', '--nd-pre': '#7c3aed', '--nd-ext': '#7a828e',
    '--nd-tbg': 'rgba(244,247,251,.9)',
    '--nd-c0': '#0891b2', '--nd-c1': '#2563eb', '--nd-c2': '#16a34a',
    '--nd-c3': '#d97706', '--nd-c4': '#9333ea', '--nd-c5': '#dc2626'
  },
  dark: {
    '--nd-text': '#c9d1d9', '--nd-muted': '#8b949e', '--nd-link': '#31404f',
    '--nd-hl': '#58a6ff', '--nd-found': '#f85149', '--nd-sel': '#58a6ff',
    '--nd-leaf': '#0f1520', '--nd-pre': '#a78bfa', '--nd-ext': '#6e7681',
    '--nd-tbg': 'rgba(8,12,20,.9)',
    '--nd-c0': '#22d3ee', '--nd-c1': '#60a5fa', '--nd-c2': '#4ade80',
    '--nd-c3': '#fbbf24', '--nd-c4': '#c084fc', '--nd-c5': '#fb7185'
  }
};

// ===== Геохронология =====
const PERIODS = [
  [2.6, 'Четвертичный'], [23, 'Неоген'], [66, 'Палеоген'], [145, 'Мел'],
  [201, 'Юра'], [252, 'Триас'], [299, 'Пермь'], [359, 'Карбон'], [419, 'Девон'],
  [444, 'Силур'], [485, 'Ордовик'], [541, 'Кембрий'], [635, 'Эдиакарий'],
  [2500, 'Протерозой'], [4600, 'Архей']
];
function periodOf(e) {
  if (!e || e > 4600) return '';
  for (const [up, name] of PERIODS) if (e <= up) return name;
  return '';
}
const PERIOD_COLORS = {
  'Четвертичный': '#f2e880', 'Неоген': '#ffdf51', 'Палеоген': '#fd9a52', 'Мел': '#7fc64e',
  'Юра': '#34b2c9', 'Триас': '#812b92', 'Пермь': '#f04028', 'Карбон': '#67a599',
  'Девон': '#cb8c37', 'Силур': '#b3e1b8', 'Ордовик': '#009270', 'Кембрий': '#7fa056',
  'Эдиакарий': '#f33c5c', 'Протерозой': '#a14a8c', 'Архей': '#8c6d46'
};
// яркая палитра периодов для тёмной темы (пастель на чёрном читается плохо)
const PERIOD_COLORS_DARK = {
  'Четвертичный': '#fde047', 'Неоген': '#fbbf24', 'Палеоген': '#fb923c', 'Мел': '#4ade80',
  'Юра': '#22d3ee', 'Триас': '#c084fc', 'Пермь': '#f87171', 'Карбон': '#2dd4bf',
  'Девон': '#f59e0b', 'Силур': '#86efac', 'Ордовик': '#34d399', 'Кембрий': '#a3e635',
  'Эдиакарий': '#fb7185', 'Протерозой': '#e879f9', 'Архей': '#d4a373'
};
// цвет периода с учётом текущей темы
function periodColorHex(name) {
  return (state.theme === 'dark' ? PERIOD_COLORS_DARK[name] : PERIOD_COLORS[name]) || PERIOD_COLORS[name] || '#888';
}

// ===== Красная книга МСОП =====
const IUCN = {
  EX: { c: '#d73a4a', label: 'исчезнувший вид' },
  CR: { c: '#cf222e', label: 'на грани исчезновения' },
  EN: { c: '#e36209', label: 'в опасности' },
  VU: { c: '#b08800', label: 'уязвимый' },
  NT: { c: '#953800', label: 'близок к уязвимому' },
  LC: { c: '#1a7f37', label: 'под наименьшей угрозой' }
};

// ===== Теги-свойства =====
const TAGMETA = {
  'ядовитый':         { i: '☠️', label: 'Ядовитые',
    tip: 'Отобрать ядовитые таксоны: бледная поганка, мамба, каракурт, жаба-ага…' },
  'паразит':          { i: '🪱', label: 'Паразиты',
    tip: 'Отобрать паразитов: от малярийного плазмодия и бычьего цепня до таёжного клеща и клеща Варроа' },
  'съедобный':        { i: '🍽️', label: 'Съедобные',
    tip: 'Отобрать съедобные организмы: белый гриб, лисички, крабы, лосось, черника…' },
  'домашний':         { i: '🏠', label: 'Домашние',
    tip: 'Отобрать одомашненные человеком виды: пшеница, картофель, курица, кошка, тутовый шелкопряд…' },
  'модель в науке':   { i: '🔬', label: 'Модельные',
    tip: 'Отобрать модельные организмы науки: дрозофила, C. elegans, кишечная палочка, гидра…' },
  'живое ископаемое': { i: '⏳', label: 'Живые ископаемые',
    tip: 'Отобрать древние линии, дожившие до нас почти без изменений: латимерия, гаттерия, наутилус, гинкго…' },
  'болезнь':          { i: '🤒', label: 'Возбудители и болезни',
    tip: 'Отобрать узлы-болезни (сифилис, туберкулёз, фитофтороз…), сохранённые в дереве в паре с их возбудителями' },
  'продукт':          { i: '📦', label: 'Польза для человека',
    tip: 'Отобрать то, что человек берёт от организмов: пенициллин, торф, йогурт-культуры, опиум, губки…' },
  'экстремофил':      { i: '🌋', label: 'Экстремофилы',
    tip: 'Отобрать организмы экстремальных сред: кипящие гейзеры, соляные рассолы, радиация…' },
  'фотосинтез':       { i: '🌿', label: 'Фотосинтезирующие',
    tip: 'Отобрать организмы, создающие кислород: цианобактерии, водоросли, все растения…' },
  'симбионт':         { i: '🤝', label: 'Симбионты',
    tip: 'Отобрать организмы-партнёры: клубеньковые бактерии, микориза, лишайники, кишечная микробиота…' }
};
const tagLabel = t => (TAGMETA[t] ? TAGMETA[t].i + ' ' : '') + t;

const DEPTH_LABELS = ['Предыстория', 'LUCA', 'Домены', 'Царства', 'Типы / Отделы', 'Классы', 'Виды / листья'];
const RANKS = ['LUCA', 'Домен', 'Царство', 'Тип / Отдел', 'Класс', 'Отряд', 'Семейство', 'Род', 'Вид'];
// Сортировка веток: варианты с понятным описанием (для выпадающего списка)
const SORT_OPTIONS = [
  { id: 'author', icon: '🔀', short: 'Авторский',   desc: 'Исходная логика дерева — эволюционная последовательность, как задумано изначально' },
  { id: 'alpha',  icon: '🔤', short: 'А–Я',        desc: 'Русские названия по алфавиту (А → Я)' },
  { id: 'latin',  icon: '🔠', short: 'A–Z',        desc: 'Латинские научные названия по алфавиту (A → Z)' },
  { id: 'size',   icon: '🌿', short: 'По видам',   desc: 'Сначала ветви, где больше всего конечных таксонов (видов)' },
  { id: 'era',    icon: '🕐', short: 'По возрасту', desc: 'От древних к молодым — по дате появления на Земле' }
];
function sortOption(id) { return SORT_OPTIONS.find(s => s.id === id) || SORT_OPTIONS[0]; }
const FOSSIL_LABELS = { all: '🌍 Все', extant: '🌿 Только живые', extinct: '💀 Только вымершие' };
const BASE_FONT = 11;
let EXPAND_LIMIT = 3000;   // гвард больших раскрытий «＋ Развернуть поддерево» (раунд consult_opt_1011)
const LS_KEY = 'taxonomyTree.v4';

// ===== Состояние =====
const state = {
  theme: null, mode: 'tree', sortStyle: 'author', expanded: null,
  depth: 2, transform: null, fossil: 'all', tags: [], scheme: 'premium', custom: {}, density: 'full',
  legendOpen: false, pathExpanded: false, filterMode: 'or', timeMode: false,
  tip: false,             // карточка при наведении ВЫКЛЮЧЕНА по умолчанию (вкл — кнопкой 🪪)
  rulerCollapsed: false,  // шкала времени свёрнута (показана только полоска-заголовок)
  pinned: []              // узлы, «закреплённые» на шкале времени (ScrollLock)
};
let root = null, ALL = null, nodeByKey = null, lucaNode = null, lucaDepth = 0, TOTAL = 0, MAX_BIO = 9;
let query = '', matchList = [], selected = null, selectedKey = null, hovered = null;
let pointerNode = null;   // узел под курсором ПРЯМО СЕЙЧАС (для ScrollLock; hovered — «липкий» фокус джойстика)
let linkIndex = new Map();   // targetId → DOM-элемент связи (для быстрой подсветки ветви без полного обхода)
let saveTimer = null;

// ===== DOM =====
const canvasEl = document.getElementById('canvas');
const infoEl = document.getElementById('info');
const legendEl = document.getElementById('legend');
const tooltipEl = document.getElementById('tooltip');
const panelEl = document.getElementById('panel');
const searchEl = document.getElementById('search');
const depthEl = document.getElementById('depth');
const depthValEl = document.getElementById('depth-val');
const tagbarEl = document.getElementById('tagbar');
const btnExtinctEl = document.getElementById('btn-extinct');
let W = 0, H = 0;

// ===== SVG =====
const svg = d3.select(canvasEl).append('svg');
svg.append('style').text(SVG_CSS);
const g = svg.append('g');
const gLinks = g.append('g').attr('class', 'links-layer');   // связи — ВСЕГДА под узлами
const gNodes = g.append('g').attr('class', 'nodes-layer');    // узлы — ВСЕГДА над связями

// глянцевые градиенты «ягода» для премиум-схемы
(function buildGradients() {
  const defs = svg.append('defs');
  ['pre', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5'].forEach(id => {
    const rg = defs.append('radialGradient').attr('id', 'g-' + id)
      .attr('cx', '35%').attr('cy', '28%').attr('r', '75%');
    rg.append('stop').attr('offset', '0%').style('stop-color', '#ffffff').attr('stop-opacity', '.85');
    rg.append('stop').attr('offset', '45%').style('stop-color', `var(--nd-${id})`).attr('stop-opacity', '.92');
    rg.append('stop').attr('offset', '100%').style('stop-color', `var(--nd-${id})`);
  });
})();

function applyFontScale(k) {
  // подписи и узлы масштабируются строго вместе с деревом:
  // отдаляемся — уменьшаются, приближаемся — растут.
  // Пропорциональность гарантирует, что подписи никогда не шире шага
  // раскладки — наложений не возникает ни на одном масштабе
  g.style('font-size', BASE_FONT + 'px');
  svg.style('--ns', 1);
  g.classed('no-lat', k < 0.8);   // на отдалении прячем латынь — обзор чище
  g.classed('no-lbl', k < 0.28);  // при экстремальном отдалении прячем все подписи
}

const zoom = d3.zoom().scaleExtent([0.02, 4])
  // перетаскивание полотна — ЛЕВОЙ кнопкой; средняя — открытие описания узла,
  // колесо — зум, тач — как обычно. Сфера-джойстик СТАТИЧНА — с полотном не едет
  .filter(e => e.type === 'wheel' || e.type.startsWith('touch') || e.button === 0)
  .clickDistance(8)  // клик со смещением <8px — всё ещё клик, не пан («смазанные» нажатия засчитываются)
  .on('zoom', e => {
    g.attr('transform', e.transform); applyFontScale(e.transform.k);
    // LOD подписей: гистерезис 0.25/0.35 против дёрганья класса на границе
    // (консенсус раунда consult_opt_1011); исключения — чистым CSS (.found и др.)
    if (!state.labelsHidden && e.transform.k < 0.25) { state.labelsHidden = true; gNodes.classed('labels-hidden', true); }
    else if (state.labelsHidden && e.transform.k >= 0.35) { state.labelsHidden = false; gNodes.classed('labels-hidden', false); }
  })
  .on('end', () => { state.transform = d3.zoomTransform(svg.node()); scheduleSave(); });
svg.call(zoom).on('dblclick.zoom', null);
// средняя кнопка на канве: без автоскролла браузера (пан должен быть чистым)
canvasEl.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });

// ===== Средний клик по узлу = раскрыть/свернуть уровень =====
function midToggle(nd) {
  if (!nd || !nd.data.hasKids) return;
  let opened = false;
  if (nd.children) {
    // раскрыт → свернуть (память сохраняется)
    nd._children = nd.children; nd.children = null;
    state.expanded = state.expanded.filter(x => x !== nd.id);
  } else {
    // свёрнут → раскрыть на один уровень вперёд
    // ВАЖНО: сбрасываем память до текущей глубины —
    // если раньше было 3 уровня, теперь помним только 1
    opened = true;
    nd.children = nd._children; nd._children = null;
    if (!state.expanded.includes(nd.id)) state.expanded.push(nd.id);
    (nd.children || []).forEach(c => {
      (function cd(n) {
        // убрать из памяти (средний клик = новая глубина)
        state.expanded = state.expanded.filter(x => x !== n.id);
        // свернуть в DOM
        if (n.children) { n._children = n.children; n.children = null; }
        (n.children || n._children || []).forEach(cd);
      })(c);
    });
  }
  update(nd); scheduleSave(); // только раскрытие/свёртывание, без описания
  // при раскрытии фокус — на нижнюю ветку, при сворачивании — на сам узел
  if (opened) focusBottomChild(nd); else focusNode(nd);
}

const tree = d3.tree().nodeSize([40, 150]).separation((a, b) => a.parent === b.parent ? 1 : 1.25);

// ===== Данные =====
function normalize(d, parentPath) {
  const nodePath = parentPath == null ? '' : parentPath + '/' + d.n;
  const node = {
    name: d.n,
    icon: d.i || '',
    latin: d.l || '',
    desc: d.d || '',
    note: d.t || '',
    era: d.e || 0,
    ext: d.x || 0,          // время исчезновения (млн лет назад) — признак вымершего
    iucn: d.c || '',         // статус Красной книги МСОП
    species: d.s || '',      // оценка числа известных видов
    disc: d.o || '',         // кто и когда открыл/описал
    tags: d.tg || [],        // теги-свойства
    uid: d.uid || '',        // идентификатор пользовательской ветки
    luca: !!d.luca,
    children: (d.k || []).map(c => normalize(c, nodePath))
  };
  const customKids = state.custom[nodePath];
  if (customKids) {
    node.children.push(...customKids.map(c => {
      const k = normalize(c, nodePath);
      // пользовательские ветки не вырезаются компактной картой
      (function m(x) { x.keepAlways = true; (x.children || []).forEach(m); })(k);
      return k;
    }));
  }
  node.hasKids = node.children.length > 0;
  return node;
}

function collectAll(h) {
  const out = [];
  (function walk(n) { out.push(n); (n.children || n._children || []).forEach(walk); })(h);
  return out;
}

function countDescendants(d) {
  let n = 0;
  (function walk(x) { (x.children || x._children || []).forEach(c => { n++; walk(c); }); })(d);
  return n;
}

// число конечных таксонов (листьев = видов) в поддереве — то самое «всего»
function countLeaves(d) {
  let n = 0;
  (function walk(x) {
    (x.children || x._children || []).forEach(c => {
      if (c.children || c._children) walk(c); else n++;
    });
  })(d);
  return n;
}

function buildTree(keepPositions) {
  const positions = keepPositions && root ? new Map(collectAll(root).map(d => [d.id, { x: d.x, y: d.y }])) : null;
  const h = d3.hierarchy(normalize(TREE_DATA, null));
  if (state.sortStyle === 'alpha') h.sort((a, b) => a.data.name.localeCompare(b.data.name, 'ru'));
  else if (state.sortStyle === 'latin') h.sort((a, b) => (a.data.latin || '').localeCompare(b.data.latin || '', 'en'));
  else if (state.sortStyle === 'size') {
    h.count();
    h.sort((a, b) => (b.value - a.value) || a.data.name.localeCompare(b.data.name, 'ru'));
  }
  else if (state.sortStyle === 'era') h.sort((a, b) => ((b.data.era || 0) - (a.data.era || 0)) || a.data.name.localeCompare(b.data.name, 'ru'));
  h.id = '';
  lucaNode = null; lucaDepth = 0;
  h.each(d => {
    if (d.parent) d.id = d.parent.id + '/' + d.data.name;
    if (d.data.luca) { lucaNode = d; lucaDepth = d.depth; }
  });

  // === АВТО-ТЕГИ: фотосинтез, экстремофилы, симбионты ===
  (function autoTag() {
    const PHOTOSYNTH = ['Цианобактерии','Растения','Диатомовые водоросли','Бурые водоросли','Золотистые','Харовые','Красные водоросли','Хлорококковые','Улотриксовые'];
    const EXTREME_ANC = ['Термоацидофилы','Дейнококки','Термококки','Кренархеоты'];
    const SYMBIONTS = ['Ризобии','Арбускулярная микориза','Гломус','Кладония','Уснея','Леканора',
      'Кишечная палочка','Бифидобактерия бифидум','Прометейархеум','Эндомикориза'];

    (function walk(n, ancestors) {
      const names = [...ancestors, n.data.name];

      if (PHOTOSYNTH.some(p => names.includes(p))) {
        if (!n.data.tags.includes('фотосинтез')) n.data.tags.push('фотосинтез');
      }

      if (EXTREME_ANC.some(p => names.includes(p)) ||
          n.data.name.includes('Термус') || n.data.name.includes('Дейнококк') ||
          n.data.name.includes('Пиро') || n.data.name.includes('Гало')) {
        if (!n.data.tags.includes('экстремофил')) n.data.tags.push('экстремофил');
      }

      if (SYMBIONTS.includes(n.data.name)) {
        if (!n.data.tags.includes('симбионт')) n.data.tags.push('симбионт');
      }

      (n.children || n._children || []).forEach(c => walk(c, names));
    })(h, []);
  })();

  // === КОМПАКТНАЯ КАРТА: оставить только «скелет» — узлы с описанием и их предков ===
  // «начинку» (автогенерированные виды/штаммы/болезни без описания) вырезаем, данные не трогаем
  if (state.density === 'compact') {
    (function keep(n) {
      const kids = n.children || [];
      const kept = [];
      for (const c of kids) if (keep(c)) kept.push(c);
      if (n.data.desc || n.data.keepAlways || kept.length) {
        // пустой массив children недопустим: d3.tree() падает на [] — листам ставим null
        if (kept.length !== kids.length) { n.children = kept.length ? kept : null; n.data.hasKids = kept.length > 0; }
        return true;
      }
      return false;
    })(h);
  }

  if (!state.expanded) {
    state.expanded = [];
    h.each(d => { if (d.data.hasKids && d.depth < lucaDepth + 2) state.expanded.push(d.id); });
  }
  // Валидация сохранённых раскрытий: после смены топологии данных (расширение
  // до 10k узлов, переработка веток) старые ID умирают — слепое восстановление
  // рендерило бы мёртвые ветки (находка openserv/claude-haiku, раунд 11.10).
  // В КОМПАКТНОЙ карте id может отсутствовать из-за обрезки — память НЕ чистим:
  // вернёмся в полную карту, и все прежние раскрытия будут на месте.
  if (state.density !== 'compact') {
    const allIds = new Set();
    h.each(d => allIds.add(d.id));
    const before = state.expanded.length;
    state.expanded = state.expanded.filter(id => allIds.has(id));
    if (state.expanded.length !== before) scheduleSave();
  }
  const inSet = new Set(state.expanded);
  (function walk(n) {
    if (!n.data.hasKids) return;
    if (!inSet.has(n.id)) { n._children = n.children; n.children = null; }
    (n.children || n._children).forEach(walk);
  })(h);
  if (positions) h.each(d => { const p = positions.get(d.id); if (p) { d.x0 = p.x; d.y0 = p.y; } });
  return h;
}

function refreshGlobals() {
  ALL = collectAll(root);
  TOTAL = ALL.length;
  MAX_BIO = d3.max(ALL, d => d.depth - lucaDepth);
  nodeByKey = new Map(ALL.map(d => [d.id, d]));
  if (selectedKey) selected = nodeByKey.get(selectedKey) || null;
  if (!lucaNode) lucaNode = root;
}

// ===== Сохранение состояния =====
function saveState() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveState, 400); }
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY));
    if (s && typeof s === 'object') {
      // одноразовая миграция: карточка при наведении теперь ВЫКЛЮЧЕНА по умолчанию.
      // Дальше уважаем выбор пользователя (кнопка 🪪).
      if (!localStorage.getItem(LS_KEY + ':tipoff')) s.tip = false;
      Object.assign(state, s);
    }
  } catch (e) {}
  localStorage.setItem(LS_KEY + ':tipoff', '1');
}

// Транзиентное предупреждение (тост) — вместо confirm(), не блокирует страницу
let toastTimer = null;
function showWarn(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4500);
}

// ===== Тема =====
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  Object.entries(THEME_SVG_VARS[state.theme]).forEach(([k, v]) => svg.style(k, v));
  document.getElementById('btn-theme').textContent = state.theme === 'dark' ? '☀️' : '🌙';
  renderLegend();
  renderTimeRuler();                        // шкала времени — под новую палитру периодов
  if (state.timeMode && root) update(root); // узлы, раскрашенные по периодам, — перекрасить
}

// ===== Шкала времени (низ) + раскраска узлов по эпохе =====
function setTimeUI() {
  const b = document.getElementById('btn-time');
  if (b) b.classList.toggle('on', state.timeMode);
  const r = document.getElementById('timeruler');
  if (r) r.classList.toggle('hidden', !state.timeMode);
}
// позиция эпохи на шкале в [0..1]: докембрий сжат (30%), фанерозой растянут (70%).
// Фанерозой — по корню (sqrt): недавние эпохи (кайнозой, неоген) получают больше места,
// иначе они сжимаются в невидимую полоску и закреплённые пины туда не влезают.
function rulerU(e) {
  e = Math.min(Math.max(e || 0, 0), 4600);
  const PRECAMB = 541, SPLIT = 0.30;
  if (e >= PRECAMB) return (4600 - e) / (4600 - PRECAMB) * SPLIT;
  return SPLIT + (1 - Math.pow(e / PRECAMB, 0.5)) * (1 - SPLIT);
}
let rulerWin = [0, 1];   // видимое окно в u-координатах [uMin, uMax]

function renderTimeRuler() {
  const el = document.getElementById('timeruler');
  if (!el) return;
  if (!state.timeMode) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const svgSel = d3.select(el).select('svg');
  const collapsed = !!state.rulerCollapsed;
  const btn = document.getElementById('btn-ruler');
  if (btn) btn.textContent = collapsed ? '▸' : '▾';
  // свернуто: рисуем только полоску-заголовок, само тело шкалы скрыто
  if (collapsed) { d3.select(el).select('#tr-svg').classed('hidden', true); svgSel.selectAll('*').remove(); return; }
  d3.select(el).select('#tr-svg').classed('hidden', false);
  svgSel.selectAll('*').remove();
  // ширина = фактическая ширина видимой области SVG (без боковых 14px-отступов панели)
  const svgNode = svgSel.node();
  const width = (svgNode && svgNode.clientWidth) || (el.clientWidth || (window.innerWidth - 28));
  const barH = 16, padBottom = 16;
  const [u0, u1] = rulerWin;
  const x = e => (rulerU(e) - u0) / (u1 - u0) * width;

  // закреплённые узлы: позиции (подпись — по наведению, чтобы не захламлять шкалу)
  const pins = (state.pinned || [])
    .map(p => ({ p, px: x(p.e) }))
    .filter(o => o.px >= -80 && o.px <= width + 80);
  pins.sort((a, b) => a.px - b.px);
  const padTop = 26;

  const svg = svgSel.attr('width', width).attr('height', padTop + barH + padBottom);
  svg.append('defs').append('clipPath').attr('id', 'trclip')
    .append('rect').attr('width', width).attr('height', 600);
  const layer = svg.append('g').attr('clip-path', 'url(#trclip)');

  // периоды: клик по сегменту — развернуть его на всю шкалу
  const ranges = []; let lower = 0;
  for (const [up, name] of PERIODS) { ranges.push({ lower, upper: up, name }); lower = up; }
  for (let i = ranges.length - 1; i >= 0; i--) {
    const b = ranges[i];
    const x0 = Math.max(0, x(b.upper)), x1 = Math.min(width, x(b.lower));
    if (x1 - x0 < 0.5) continue;
    layer.append('rect')
      .attr('x', x0).attr('y', padTop).attr('width', x1 - x0).attr('height', barH)
      .attr('fill', periodColorHex(b.name)).attr('opacity', 0.72)
      .attr('stroke', '#0003')
      .style('cursor', 'pointer')
      .attr('title', b.name + ' — клик: развернуть')
      .on('click', function () {
        const w0 = rulerU(b.upper), w1 = rulerU(b.lower);
        if (w1 - w0 > 1e-6) { rulerWin = [w0, w1]; renderTimeRuler(); }
      });
    if (x1 - x0 >= 34) {
      layer.append('text')
        .attr('x', (x0 + x1) / 2).attr('y', padTop + barH / 2 + 4)
        .attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', '#fff')
        .style('pointer-events', 'none').style('font-weight', '600')
        .style('paint-order', 'stroke').style('stroke', 'rgba(0,0,0,.45)').style('stroke-width', 3)
        .text(b.name);
    }
  }

  // закреплённые узлы (интерактивные: hover-подсветка, клик — убрать)
  pins.forEach(o => {
    const p = o.p, px = o.px;
    const pcol = periodOf(p.e) ? periodColorHex(periodOf(p.e)) : 'var(--accent)';
    const g = layer.append('g').attr('class', 'tr-pin').style('cursor', 'pointer');
    // линия-указатель + точка; имя — по наведению (не захламляем шкалу)
    g.append('line').attr('x1', px).attr('x2', px).attr('y1', padTop - 6).attr('y2', padTop + barH)
      .attr('stroke', 'var(--accent)').attr('stroke-width', 1.6);
    g.append('circle').attr('cx', px).attr('cy', padTop - 6).attr('r', 3.5)
      .attr('fill', pcol).attr('stroke', '#0004');
    g.on('mouseover', function (ev) {
      d3.select(this).select('circle').attr('r', 5.6);
      d3.select(this).select('line').attr('stroke-width', 2.6);
      showRulerPinTip(ev, o);
    }).on('mousemove', function (ev) {
      moveRulerPinTip(ev);
    }).on('mouseout', function () {
      d3.select(this).select('circle').attr('r', 3.5);
      d3.select(this).select('line').attr('stroke-width', 1.6);
      hideTip();
    }).on('click', function () {
      state.pinned = (state.pinned || []).filter(q => q !== p);
      hideTip();
      renderTimeRuler(); saveState();
    });
  });

  // маркер выбранного узла
  if (selected && selected.data.era && selected.data.era > 0 && selected.data.era <= 4600) {
    const mx = x(selected.data.era);
    if (mx >= -70 && mx <= width + 70) {
      layer.append('line')
        .attr('x1', mx).attr('x2', mx).attr('y1', padTop - 2).attr('y2', padTop + barH + 2)
        .attr('stroke', 'var(--text)').attr('stroke-width', 1.6);
      const tx = Math.min(Math.max(mx, 30), width - 30);
      layer.append('text')
        .attr('x', tx).attr('y', padTop + barH + 12).attr('text-anchor', 'middle')
        .attr('font-size', 10).attr('fill', 'var(--text)').text('▲ ' + ageStr(selected.data.era));
    }
  }
}

function pinNode(d) {
  const e = d && d.data && d.data.era;
  if (!e || e <= 0 || e > 4600) {
    showToast('🧭 У этого узла нет даты появления — нечего разместить на шкале');
    return;
  }
  state.pinned = state.pinned || [];
  const idx = state.pinned.findIndex(p => (p.l || '') === (d.data.latin || '') && p.n === d.data.name);
  if (idx >= 0) {
    const removed = state.pinned[idx].n;
    state.pinned.splice(idx, 1);
    showToast('📍 Убрано со шкалы: ' + removed);
  } else {
    state.pinned.push({ n: d.data.name, l: d.data.latin || '', e, i: d.data.icon || '' });
    showToast('📍 На шкале: ' + d.data.name);
  }
}

// ===== Оформление узлов =====
const bioDepth = d => d.depth - lucaDepth;
const isPre = d => d.depth < lucaDepth;
// узел-«событие» (не таксон): лист без научного имени (болезни, продукты, катастрофы…)
const isEvent = d => !d.data.latin && !d.data.hasKids && !isPre(d) && !d.data.luca;
const periodColorOf = d => {
  const p = periodOf(d && d.data && d.data.era);
  return (p && periodColorHex(p)) || null;
};
const strokeOf = d => (state.timeMode && periodColorOf(d)) || colorOf(d);
const fillDot = d => (state.timeMode && periodColorOf(d)) ? periodColorOf(d) : fillOf(d);
const colorOf = d => d.data.ext ? 'var(--nd-ext)'
  : (isPre(d) ? 'var(--nd-pre)' : `var(--nd-c${Math.min(bioDepth(d), 5)})`);
const depthClass = d => isPre(d) ? 'd1' : 'd' + Math.min(bioDepth(d), 8);
const radiusOf = d => isPre(d) ? 8 : bioDepth(d) <= 0 ? 12 : bioDepth(d) === 1 ? 10 : bioDepth(d) <= 3 ? 7 : 5;
const rankName = d => isPre(d) ? 'Этап предыстории' : RANKS[Math.min(bioDepth(d), RANKS.length - 1)];
// подписи — под узлом, по центру
const labelX = () => 0;
const labelY = d => radiusOf(d) + 8;
const labelAnchor = () => 'middle';

// ===== Даты, периоды, статусы =====
function ageStr(e) {
  if (e >= 1000) return `${(e / 1000).toString().replace('.', ',')} млрд лет`;
  if (e < 0.01) return `${Math.max(1, Math.round(e * 1000000))} лет`;
  if (e < 1) return `${Math.max(1, Math.round(e * 1000))} тыс. лет`;
  return `${e} млн лет`;
}
function eraText(e) { return e ? `≈ ${ageStr(e)} назад` : ''; }
function lifeSpanText(d) {
  const e = d.data.era, x = d.data.ext;
  if (!e) return '';
  const p1 = periodOf(e), p2 = x ? periodOf(x) : '';
  const per = (p1 && p2 && p1 !== p2) ? ` (${p1} — ${p2})` : (p1 ? ` (${p1})` : '');
  return (x && x !== e) ? `${ageStr(e)} — ${ageStr(x)} назад${per}` : `${ageStr(e)} назад${per}`;
}
function iucnHTML(code) {
  const m = IUCN[code];
  return m ? `<span style="color:${m.c};font-weight:700">● ${code}</span> — ${m.label} (МСОП)` : '';
}

// ===== Фильтры (вымершие + теги) =====
function matchesFilters(d) {
  if (state.fossil === 'extant' && d.data.ext) return false;
  if (state.fossil === 'extinct' && !d.data.ext) return false;
  if (state.tags.length) return d.data.tags.some(t => state.tags.includes(t));
  return true;
}
function setFossilUI() { btnExtinctEl.textContent = FOSSIL_LABELS[state.fossil]; }

function buildTagBar() {
  const counts = new Map();
  ALL.forEach(d => d.data.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
  let html = '';
  // Сегментный тумблер: «Вместе» | «По одному»
  const modeTip = state.filterMode === 'or'
    ? 'Несколько фильтров одновременно — нажмите для переключения на «По одному»'
    : 'Только один фильтр за раз — нажмите для переключения на «Вместе»';
  html += `<button class="tag-mode" data-tip="${modeTip}"><span class="${state.filterMode === 'or' ? 'on' : 'off'}">🔗</span><span class="${state.filterMode === 'single' ? 'on' : 'off'}">1️⃣</span></button>`;
  Object.entries(TAGMETA).forEach(([tag, meta]) => {
    const n = counts.get(tag);
    if (!n) return;
    const on = state.tags.includes(tag);
    html += `<button class="tag-chip${on ? ' on' : ''}" data-tag="${tag}" data-tip="${meta.tip}. В дереве: ${n} узлов">${meta.i} ${meta.label}&nbsp;<i>${n}</i></button>`;
  });
  tagbarEl.innerHTML = html;
  tagbarEl.querySelectorAll('.tag-mode').forEach(b => b.addEventListener('click', () => {
    state.filterMode = state.filterMode === 'or' ? 'single' : 'or';
    if (state.filterMode === 'single' && state.tags.length > 1) state.tags = [state.tags[0]];
    buildTagBar(); update(root); saveState();
  }));
  tagbarEl.querySelectorAll('.tag-chip').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.tag;
    const activating = !state.tags.includes(t);

    // при активации ПЕРВОГО фильтра — запомнить дерево и зум
    if (activating && state.tags.length === 0) {
      state.preFilter = {
        expanded: [...state.expanded],
        transform: { x: 0, y: 0, k: 1, ...d3.zoomTransform(svg.node()) }
      };
    }

    if (state.filterMode === 'single') {
      // «По одному»: новый фильтр заменяет предыдущий
      state.tags = activating ? [t] : [];
    } else {
      // «Вместе»: несколько фильтров работают одновременно
      state.tags = activating ? [...state.tags, t] : state.tags.filter(x => x !== t);
    }

    if (activating) {
      // раскрыть все ветки, ведущие к узлам с этим тегом
      const hits = ALL.filter(d => d.data.tags.includes(t));
      for (const hit of hits) {
        let p = hit;
        while (p) {
          if (p._children) {
            p.children = p._children;
            p._children = null;
            if (!state.expanded.includes(p.id)) state.expanded.push(p.id);
          }
          p = p.parent;
        }
      }
      buildTagBar();
      update(root);
      // после перестроения — приблизиться к найденным узлам
      setTimeout(() => {
        const vis = root.descendants().filter(d =>
          d.data.tags.some(tag => state.tags.includes(tag))
        );
        if (vis.length) fitTo(vis, 200, 1);
      }, 400);
    } else {
      buildTagBar();
      update(root);

      // при снятии ПОСЛЕДНЕГО фильтра — вернуть дерево и зум как было
      if (state.tags.length === 0 && state.preFilter) {
        state.expanded = [...state.preFilter.expanded];
        root = buildTree(true);
        refreshGlobals();
        update(root);
        const tr = state.preFilter.transform;
        if (tr && tr.k) {
          svg.transition().duration(500).call(zoom.transform,
            d3.zoomIdentity.translate(tr.x, tr.y).scale(tr.k));
        }
        state.preFilter = null;
      }
    }
    saveState();
  }));
}

// ===== Рендер =====
// Видимые границы в локальных координатах дерева (инверсия текущего зума + запас).
// Culling: на 10k узлов рендерим только то, что в кадре — иначе SVG-дом раздувается.
function viewportLocalBounds(margin) {
  const t = d3.zoomTransform(svg.node());
  const tl = t.invert([-margin, -margin]);
  const br = t.invert([W + margin, H + margin]);
  return {
    x0: Math.min(tl[0], br[0]), x1: Math.max(tl[0], br[0]),
    y0: Math.min(tl[1], br[1]), y1: Math.max(tl[1], br[1])
  };
}

function update(source) {
  const treeData = tree(root);
  const allNodes = treeData.descendants();
  const allLinks = treeData.links();

  // === ВИРТУАЛИЗАЦИЯ (culling) ===
  // Подсчитываем по всем узлам дерева, но в DOM кладём только видимые.
  // Запас 500px сводит к нулю «выпрыгивание» узлов при панорамировании.
  let nodes = allNodes, links = allLinks;
  if (allNodes.length > 800) {
    const vb = viewportLocalBounds(500);
    nodes = allNodes.filter(d => d.y >= vb.x0 && d.y <= vb.x1 && d.x >= vb.y0 && d.x <= vb.y1);
    const vis = new Set(nodes.map(d => d.id));
    links = allLinks.filter(l => vis.has(l.target.id));
  }

  // Адаптивные переходы (раунд consult_opt_1011, консенсус 5/5):
  // гистерезис >1000/<700 против мерцания порога; в быстром режиме НЕ создаём
  // transition-объекты вовсе (duration(0) всё равно ставит таймеры — fastrouter);
  // DUR единый для enter/update/exit одного апдейта (eirouter — против телепортов)
  if (!state.fastMode && nodes.length > 1000) state.fastMode = true;
  else if (state.fastMode && nodes.length < 700) state.fastMode = false;
  const DUR = state.fastMode ? 0 : 120;
  const T = sel => DUR ? sel.transition().duration(DUR) : sel;

  infoEl.textContent = `${allNodes.length} / ${TOTAL} узлов`
    + (query && matchList.length ? ` · найдено: ${matchList.length}` : '')
    + (query && !matchList.length && state.density === 'compact' ? ' · 🔍 пусто — включи Полную карту, тут пусто же' : '');
  syncDepthUI(); // шкала «Уровень» — по фактическому состоянию дерева

  // связи
  const PREMIUM = state.scheme === 'premium';
  const linkOf = PREMIUM ? ribbon : diagonal;
  const link = gLinks.selectAll('.link').data(links, d => d.target.id);
  const linkEnter = link.enter().append('path')
    .attr('class', d => 'link' + (PREMIUM ? ' branch' : (isPre(d.target) ? ' pre' : '')))
    .attr('vector-effect', 'non-scaling-stroke')
    .style('stroke', d => PREMIUM ? 'none' : strokeOf(d.target))
    .style('fill', d => PREMIUM ? strokeOf(d.target) : 'none')
    .attr('stroke-opacity', PREMIUM ? null : 0.55)
    .attr('fill-opacity', PREMIUM ? 0.5 : null)
    .attr('d', d => {
      const o = { x: d.target.x0 ?? source.x0 ?? 0, y: d.target.y0 ?? source.y0 ?? 0 };
      return linkOf({ source: o, target: o });
    });
  const linkUpdate = linkEnter.merge(link)
    .style('stroke', d => PREMIUM ? 'none' : strokeOf(d.target))
    .style('fill', d => PREMIUM ? strokeOf(d.target) : 'none');
  T(linkUpdate).attr('d', linkOf);
  // индекс связей для мгновенной подсветки ветви (без полного обхода на каждый hover)
  linkIndex = new Map();
  linkEnter.merge(link).each(function (d) { linkIndex.set(d.target.id, this); });
  const linkExit = link.exit();
  T(linkExit)
    .attr('d', () => { const o = { x: source.x ?? 0, y: source.y ?? 0 }; return linkOf({ source: o, target: o }); })
    .remove();
  setTimeout(() => linkExit.remove(), 200);

  // узлы
  const node = gNodes.selectAll('.node').data(nodes, d => d.id);
  const nodeEnter = node.enter().append('g')
    .attr('class', d => 'node ' + depthClass(d)
      + (d.data.luca ? ' luca' : '')
      + (d.data.ext ? ' ext' : '')
      + ((isPre(d) || d.data.luca || bioDepth(d) <= 2) ? ' glow' : ''))
    .style('color', colorOf)
    .attr('transform', d => `translate(${d.y0 ?? source.y0 ?? 0},${d.x0 ?? source.x0 ?? 0})`)
    .attr('data-nid', d => d.id)
    .on('mousedown.node', e => {
      if (e.button === 1) {
        // средний клик по узлу — открыть/закрыть описание (карточку); пан на нём не нужен
        e.stopPropagation();
        e.preventDefault();
        const nd = d3.select(e.currentTarget).datum();
        if (selectedKey === nd.id && !panelEl.classList.contains('hidden')) clearSelection();
        else selectNode(nd);
      }
      // левую кнопку пропускаем: клик = раскрыть/свернуть, тащить = пан полотна
    })
    .on('click', onNodeClick)
    .on('dblclick', onNodeDblClick)
    .on('mouseover', showTip)
    .on('mousemove', moveTip)
    .on('mouseout', function () { pointerNode = null; hideTip(); });

  if (PREMIUM) {
    nodeEnter.filter(d => d.data.hasKids || isPre(d) || d.data.luca)
      .append('circle').attr('class', 'halo')
      .attr('r', d => radiusOf(d) + 4.5)
      .attr('fill', 'none')
      .style('stroke', colorOf)
      .attr('stroke-opacity', .3);
  }

  // невидимая «мишень»: клик у края узла (или чуть мимо) тоже засчитывается как нажатие
  nodeEnter.append('circle').attr('class', 'hit')
    .attr('r', d => radiusOf(d) + 6)
    .attr('fill', 'transparent')
    .attr('pointer-events', 'all');

  nodeEnter.append('circle').attr('class', 'dot')
    .attr('r', radiusOf)
    .attr('vector-effect', 'non-scaling-stroke')
    .style('fill', fillDot)
    .style('stroke', strokeOf);

  const label = nodeEnter.append('text').attr('dy', '0.35em');
  label.append('tspan').attr('class', 'nm').text(d => d.data.name);
  label.each(function (d) {
    if (d.data.latin) d3.select(this).append('tspan')
      .attr('class', 'lat').attr('x', 0).attr('dy', '0.9em').text(d.data.latin);
  });

  nodeEnter.append('text').attr('class', 'badge').attr('dy', '0.35em');

  const nodeUpdate = nodeEnter.merge(node);
  T(nodeUpdate).attr('transform', d => `translate(${d.y},${d.x})`);
  nodeUpdate.select('circle.dot')
    .attr('r', radiusOf)
    .style('fill', fillDot)
    .style('stroke', strokeOf);
  nodeUpdate.select('text')
    .attr('x', labelX).attr('y', labelY).attr('text-anchor', labelAnchor);
  nodeUpdate.selectAll('tspan.lat').attr('x', labelX);
  nodeUpdate.select('text.badge')
    .attr('x', d => radiusOf(d) + 8).attr('text-anchor', 'start')
    .text(d => d._children ? '+' + d._children.length + ' (' + countLeaves(d) + ')' : '');
  nodeUpdate
    .classed('found', d => !!query && matchesQuery(d, query))
    .classed('selected', d => d.id === selectedKey)
    .classed('dim2', d => !matchesFilters(d))
    .classed('event', isEvent)
    .classed('tag-hit', d => state.tags.length > 0 && d.data.tags.some(t => state.tags.includes(t)));

  const nodeExit = node.exit();
  T(nodeExit)
    .attr('transform', `translate(${source.y ?? 0},${source.x ?? 0})`)
    .remove();
  setTimeout(() => nodeExit.remove(), 200);

  allNodes.forEach(d => { d.x0 = d.x; d.y0 = d.y; });
}

function diagonal(d) {
  return `M${d.source.y},${d.source.x}C${(d.source.y + d.target.y) / 2},${d.source.x} ${(d.source.y + d.target.y) / 2},${d.target.x} ${d.target.y},${d.target.x}`;
}

// ===== Премиум-схема: ленты-ветви и глянцевые заливки =====
function fillOf(d) {
  const hasKids = d.children || d._children;
  if (isEvent(d)) return 'none';
  if (!hasKids) return 'var(--nd-leaf)';
  if (d.data.ext) return 'var(--nd-ext)';
  if (isPre(d)) return 'url(#g-pre)';
  return `url(#g-c${Math.min(bioDepth(d), 5)})`;
}

function ribbonWidth(d) {
  if (!d || !d.data) return 1.1;
  if (!d.data.hasKids) return 1.1;
  if (!d._rib) d._rib = countDescendants(d);
  return Math.min(18, 1.4 + Math.sqrt(d._rib) * 0.8);
}

function ribbon(d) {
  const s = d.source, t = d.target;
  const w1 = ribbonWidth(s), w2 = ribbonWidth(t);
  const c = (s.y + t.y) / 2;
  return `M${s.y},${s.x - w1}` +
    `C${c},${s.x - w1} ${c},${t.x - w2} ${t.y},${t.x - w2}` +
    `L${t.y},${t.x + w2}` +
    `C${c},${t.x + w2} ${c},${s.x + w1} ${s.y},${s.x + w1}Z`;
}

// ===== Клик, выделение, панель =====
let nodeClickTimer = null;
let dblClickGuard = 0;   // блокирует клики сразу после dblclick

// раскрыть/свернуть узел С ПАМЯТЬЮ (левая кнопка мыши и пробел)
function toggleExpand(d) {
  if (!d) return;
  if (!d.data.hasKids) {
    // Терминальный таксон (вид без потомков) — клик открывает карточку,
    // а через notifyHost запускает показ 3D-модели в родительском окне.
    selectNode(d);
    return;
  }
  if (d.children) {
    d._children = d.children; d.children = null; // свернуть — память сохраняется
    state.expanded = state.expanded.filter(x => x !== d.id);
  } else {
    d.children = d._children; d._children = null; // раскрыть — восстановить прежнюю глубину
    if (!state.expanded.includes(d.id)) state.expanded.push(d.id);
  }
  update(d);
  scheduleSave();
}

function onNodeClick(e, d) {
  e.stopPropagation();
  if (e.button !== 0) return;
  if (scrubClickGuard) return; // был жест «скраба» — клик после перетаскивания игнорируем
  if (Date.now() - dblClickGuard < 300) return;

  easterClicks(e, d);
  clearTimeout(nodeClickTimer);
  nodeClickTimer = setTimeout(() => toggleExpand(d), 150);
}

function onNodeDblClick(e, d) {
  e.stopPropagation();
  clearTimeout(nodeClickTimer);
  dblClickGuard = Date.now();   // блокируем последующие клики на 300мс
  zoomToNode(d);
}

// колесо над узлом: вниз = раскрыть всё поддерево, вверх = свернуть
function onNodeWheel(e, d) {
  e.stopPropagation();
  e.preventDefault();
  const opened = e.deltaY > 0;
  if (opened) {
    // вниз — раскрыть ВСЕ ветки ниже этого узла
    (function walk(n) {
      if (n._children) {
        n.children = n._children; n._children = null;
        if (!state.expanded.includes(n.id)) state.expanded.push(n.id);
      }
      (n.children || []).forEach(walk);
    })(d);
  } else {
    // вверх — свернуть всё поддерево (узел остаётся видимым)
    if (d.children) {
      d._children = d.children; d.children = null;
      state.expanded = state.expanded.filter(x => x !== d.id);
    }
    (d._children || []).forEach(function walk(n) {
      if (n.children) {
        n._children = n.children; n.children = null;
        state.expanded = state.expanded.filter(x => x !== n.id);
      }
      (n.children || n._children || []).forEach(walk);
    });
  }
  update(d);
  saveState();
  // при раскрытии фокус — на нижнюю ветку, при сворачивании — на узел
  if (opened) focusBottomChild(d); else focusNode(d);
}

let lastSelectedEl = null;
// Мост к родительскому окну (встраивание в evolution-web): сообщаем о выбранном таксоне.
function notifyHost(d) {
  try {
    if (!window.parent || window.parent === window) return;
    // d — узел d3-иерархии: его данные лежат в d.data (name/latin/icon/era из normalize).
    const x = d && d.data ? d.data : d;
    window.parent.postMessage({
      source: 'taxonomy',
      type: 'select',
      taxon: {
        id: String(d.id ?? ''),
        ru: x.name || '',
        latin: x.latin || '',
        emoji: x.icon || '',
        epoch: (typeof x.era === 'number') ? x.era : null
      }
    }, '*');
  } catch (err) {}
}
function selectNode(d, silent) {
  selected = d; selectedKey = d.id;
  scrubPadNd = d; // сфера в углу управляет выбранным узлом
  // silent: жест скраба — только подсветка узла, описание не открывается
  if (silent) panelEl.classList.add('hidden');
  else {
    renderPanel();
    notifyHost(d);
    // в реальном времени: выбрали узел — промт в открытом окне поиска обновляется сразу
    if (searchPanelEl && !searchPanelEl.classList.contains('hidden')) {
      lastSearchNode = d;
      document.getElementById('sp-query').value = autoSearchPrompt(d);
      updateDeepLinks();
    }
  }
  // переключаем класс только на двух элементах (без полного обхода — нет фризов при быстрых жестах)
  const el = document.querySelector('#canvas [data-nid="' + d.id + '"]');
  if (lastSelectedEl && lastSelectedEl !== el) lastSelectedEl.classList.remove('selected');
  if (el) el.classList.add('selected');
  lastSelectedEl = el;
}

function clearSelection() {
  selected = null; selectedKey = null;
  clearCompare();
  if (lastSelectedEl) { lastSelectedEl.classList.remove('selected'); lastSelectedEl = null; }
  panelEl.classList.add('hidden');
  renderTimeRuler();
  gNodes.selectAll('.node').classed('selected', false);
}

function setRow(id, text) {
  const el = document.getElementById(id);
  el.textContent = text || '';
  el.style.display = text ? '' : 'none';
}
function setRowHTML(id, html) {
  const el = document.getElementById(id);
  if (!html) { el.style.display = 'none'; return; }
  el.innerHTML = html;
  el.style.display = '';
}
function nameWithMarks(d) {
  return (d.data.ext ? '💀 ' : '') + (d.data.icon ? d.data.icon + ' ' : '') + d.data.name;
}

function renderPanel() {
  if (!selected) { panelEl.classList.add('hidden'); return; }
  const d = selected;
  setRow('p-name', nameWithMarks(d));
  setRow('p-latin', d.data.latin);
  document.getElementById('p-copy-latin').style.display = d.data.latin ? '' : 'none';
  setRow('p-rank', isEvent(d)
    ? '📜 Событие / процесс (не таксон)'
    : (isPre(d) ? '' : `Уровень ${bioDepth(d)} · `) + rankName(d) +
      (d.data.era ? ` · 🌋 ${periodOf(d.data.era)}` : ''));
  setRow('p-era', lifeSpanText(d));
  setRow('p-species', d.data.species ? `🔢 В природе известно видов: ${d.data.species}` : '');
  // Авто-описание если нет авторского
  let descText = d.data.desc;
  if (!descText) {
    const parentName = d.parent ? d.parent.data.name : '';
    const kidCount = (d.children || d._children || []).length;
    if (kidCount === 0) {
      descText = `Представитель группы «${parentName}». Конечный таксон.`;
    } else if (kidCount <= 3) {
      descText = `Группа из ${kidCount} ${kidCount === 1 ? 'ветви' : 'ветвей'} в составе «${parentName}». Объединяет ${countLeaves(d)} видов.`;
    } else {
      descText = `Крупная группа: ${kidCount} ветвей, ${countLeaves(d)} видов всего. Принадлежит «${parentName}».`;
    }
  }
  setRow('p-desc', descText);
  setRowHTML('p-iucn', iucnHTML(d.data.iucn));
  setRow('p-disc', d.data.disc ? `🔬 Открытие: ${d.data.disc}` : '');
  setRow('p-note', d.data.note ? `💡 ${d.data.note}` : '');
  setRow('p-tags', d.data.tags.length ? '🏷 ' + d.data.tags.map(tagLabel).join(' · ') : '');
  // Путь: кликабельный — разворачивает/сворачивает пролог
  const pathEl = document.getElementById('p-path');
  const bioPath = [];
  const proPath = [];
  for (let a = d.parent; a; a = a.parent) {
    if (a.depth < lucaDepth) proPath.unshift(a.data.name);
    else bioPath.unshift((a.data.icon ? a.data.icon + ' ' : '') + a.data.name);
  }
  let pathText;
  if (proPath.length) {
    if (state.pathExpanded) {
      pathText = '💥 ' + proPath.join(' → ') + ' → ' + bioPath.join(' → ') + '  ⯆';
    } else {
      pathText = '💥 … → ' + bioPath.join(' → ') + '  ⯈';
    }
  } else {
    pathText = bioPath.join(' → ') || 'Корень дерева';
  }
  pathEl.textContent = pathText;
  pathEl.title = 'Клик — ' + (state.pathExpanded ? 'свернуть пролог' : 'показать путь от Большого взрыва');
  pathEl.style.cursor = 'pointer';
  pathEl.onclick = () => { state.pathExpanded = !state.pathExpanded; renderPanel(); saveState(); };
  const direct = (d.children || d._children || []).length;
  document.getElementById('p-stats').textContent = direct
    ? `🌿 Ветвей: ${direct} · видов: ${countLeaves(d)}`
    : (isEvent(d) ? '📜 Событие / процесс' : '🌿 Конечный таксон (лист)');
  document.getElementById('p-expand').style.display = d._children ? '' : 'none';
  document.getElementById('p-collapse').style.display = d.children ? '' : 'none';
  const canDepth = !!(d._children || d.children);
  document.getElementById('p-expand-n').style.display = canDepth ? '' : 'none';
  // «− N ур.» — есть и у узлов с детьми (свернуть вглубь), и у листьев (свернуть вверх)
  document.getElementById('p-collapse-n').style.display = (canDepth || !d.data.hasKids) ? '' : 'none';
  document.getElementById('p-depth').style.display = (canDepth || !d.data.hasKids) ? '' : 'none';
  const box = document.getElementById('p-compare');
  if (!compareA) { box.classList.add('hidden'); box.innerHTML = ''; }
  else if (!box.dataset.done) { /* сравнение покажет промежуточное состояние — просто оставляем кнопку активной */ }
  document.getElementById('p-add').style.display = '';
  document.getElementById('p-rename').style.display = d.data.uid ? '' : 'none';
  document.getElementById('p-delete').style.display = d.data.uid ? '' : 'none';
  renderTimeRuler();
  panelEl.classList.remove('hidden');
}

// ===== Подсказка =====
let lastHoveredEl = null, prevChain = new Set();
function setGlow(d) {
  // подсветка ветви до корня: только изменённые связи (без полного обхода)
  const chain = new Set();
  for (let a = d; a; a = a.parent) chain.add(a.id);
  for (const id of prevChain) { if (!chain.has(id)) { const el = linkIndex.get(id); if (el) el.classList.remove('hl'); } }
  for (const id of chain) { if (!prevChain.has(id)) { const el = linkIndex.get(id); if (el) el.classList.add('hl'); } }
  prevChain = chain;
  // «липкая» подсветка узла: класс переключаем только на двух элементах
  const el = document.querySelector('#canvas [data-nid="' + d.id + '"]');
  if (lastHoveredEl && lastHoveredEl !== el) lastHoveredEl.classList.remove('hovered');
  if (el) el.classList.add('hovered');
  lastHoveredEl = el;
}
function focusNode(d) {
  // перевести «фокус» (подсвеченный узел) без открытия описания
  if (!d) return;
  hovered = d;
  scrubPadNd = d; // статичная сфера в углу управляет последним узлом в фокусе
  setGlow(d);
}
function focusBottomChild(d) {
  // при раскрытии узла фокус по умолчанию падает на НИЖНЮЮ ветку (последний ребёнок)
  const kids = (d && d.children) || [];
  focusNode(kids.length ? kids[kids.length - 1] : d);
}
function showTip(e, d) {
  if (scrub) return;        // во время жеста-джойстика не трогаем — нет фризов
  hovered = d;
  pointerNode = d;          // реальное наведение — для ScrollLock
  setCartFocus(d);          // наведение запоминает узел как активный
  setGlow(d);               // подсветка узла/ветви и «загорание» — всегда (это фокус и цель джойстика)
  if (!state.tip) return;   // карточка при наведении выключена — только подсветка
  setRow('tt-name', nameWithMarks(d));
  setRow('tt-latin', d.data.latin);
  setRow('tt-rank', isEvent(d) ? '📜 Событие / процесс (не таксон)' : (isPre(d) ? rankName(d) : `Уровень ${bioDepth(d)} · ${rankName(d)}`));
  setRow('tt-era', lifeSpanText(d));
  setRow('tt-desc', d.data.desc);
  setRow('tt-species', d.data.species ? `В природе известно видов: ${d.data.species}` : '');
  setRowHTML('tt-iucn', iucnHTML(d.data.iucn));
  const direct = (d.children || d._children || []).length;
  setRow('tt-counts', direct ? `Ветвей: ${direct} · видов: ${countLeaves(d)}` : (isEvent(d) ? 'Событие / процесс' : 'Конечный таксон'));
  setRow('tt-note', d.data.note);
  setRow('tt-disc', d.data.disc ? `Открытие: ${d.data.disc}` : '');
  setRow('tt-tags', d.data.tags.length ? '🏷 ' + d.data.tags.map(tagLabel).join(' · ') : '');
  tooltipEl.classList.add('visible');
  moveTip(e);
}

function moveTip(e) {
  if (scrub || !state.tip) return; // карточка выключена/идёт жест — не двигаем тултип
  const x = Math.min(e.clientX + 14, window.innerWidth - 300);
  const y = Math.max(10, Math.min(e.clientY - 28, window.innerHeight - 160));
  tooltipEl.style.left = x + 'px';
  tooltipEl.style.top = y + 'px';
}

function hideTip() {
  // прячем только карточку: подсветка узла и ветви ОСТАЁТСЯ «гореть»
  tooltipEl.classList.remove('visible');
}

// ===== Тултип пина на шкале времени: имя — по наведению =====
function showRulerPinTip(e, o) {
  if (scrub) return;
  const p = o.p;
  setRow('tt-name', (p.i ? p.i + ' ' : '') + p.n);
  setRow('tt-latin', p.l || '');
  setRow('tt-rank', '');
  setRow('tt-era', ageStr(p.e) + (periodOf(p.e) ? ' · ' + periodOf(p.e) : ''));
  setRow('tt-desc', '');
  setRow('tt-species', '');
  setRowHTML('tt-iucn', '');
  setRow('tt-counts', '');
  setRow('tt-note', '');
  setRow('tt-disc', '');
  setRow('tt-tags', '');
  tooltipEl.classList.add('visible');
  moveRulerPinTip(e);
}
function moveRulerPinTip(e) {
  const x = Math.min(e.clientX + 14, window.innerWidth - 260);
  const y = Math.max(10, e.clientY - 30);
  tooltipEl.style.left = x + 'px';
  tooltipEl.style.top = y + 'px';
}

// ===== Поиск =====
let searchTimer;
searchEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => doSearch(searchEl.value), 300);
});

function matchesQuery(d, q) {
  const s = d.data;
  return s.name.toLowerCase().includes(q) || s.latin.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q);
}

function doSearch(raw) {
  query = (raw || '').trim().toLowerCase();
  searchEasterEggs(query);

  if (state.mode === 'timeline') {
    if (!window.TL) return;
    const n = window.TL.search(query);
    if (query) {
      infoEl.textContent = typeof STEPS !== 'undefined'
        ? `найдено ступеней: ${n} из ${STEPS.length}` : `найдено: ${n}`;
      if (n) window.TL.first();
    } else {
      infoEl.textContent = typeof STEPS !== 'undefined' ? `${STEPS.length} ступеней эволюции` : '';
    }
    return;
  }

  if (!query) { matchList = []; update(root); return; }
  matchList = ALL.filter(d => matchesQuery(d, query));
  // Пока введено НЕ полностью — только подсветка видимых совпадений, ничего не разворачиваем.
  // Точное совпадение рус./лат. названия (род/вид/семейство) — раскрываем ТОЛЬКО эту ветвь.
  const exact = ALL.find(d =>
    d.data.name.toLowerCase() === query || d.data.latin.toLowerCase() === query);
  if (exact) {
    for (let p = exact; p; p = p.parent) {
      if (p._children && !p.children) {
        p.children = p._children; p._children = null;
        if (!state.expanded.includes(p.id)) state.expanded.push(p.id);
      }
    }
    update(root);
    selectNode(exact);
    if (exact.children || exact._children) zoomToNode(exact);
    else centerOn(exact);
  } else {
    update(root);
  }
  scheduleSave();
}

// ===== Масштаб =====
function fitTo(nodes, padH, maxK) {
  if (!nodes || !nodes.length) return;
  const [v0, v1] = d3.extent(nodes, d => d.x);
  const [h0, h1] = d3.extent(nodes, d => d.y);
  const vs = Math.max(v1 - v0, 40) + 100;
  const hs = Math.max(h1 - h0, 60) + padH;
  const k = Math.max(0.02, Math.min(Math.min((W * 0.94) / hs, (H * 0.94) / vs), maxK));
  svg.transition().duration(600).call(zoom.transform,
    d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(h0 + h1) / 2, -(v0 + v1) / 2));
}
function fitView() { fitTo(root.descendants(), 180, 4); }
function zoomToNode(d) { fitTo(d.descendants(), 180, 1); }
function centerOn(d) {
  const k = Math.max(d3.zoomTransform(svg.node()).k, 0.6);
  svg.transition().duration(600).call(zoom.transform,
    d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-d.y, -d.x));
}
function resetZoom() {
  svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity.translate(W * 0.06, H / 2).scale(1));
}

// ===== Слайдер уровня и кнопки =====
function setDepthUI(v) { depthEl.value = v; depthValEl.textContent = v; paintSlider(); }
// слайдер «Уровень» наверху отражает РЕАЛЬНУЮ глубину видимого дерева:
// открыли/закрыли узлы (жест-джойстик, клик, панель) — значение подтягивается само
function syncDepthUI() {
  if (!root) return;
  let mx = 0;
  (function walk(d) {
    const b = d.depth - lucaDepth; // биологический уровень (LUCA = 0, домены = 1…)
    if (b > mx) mx = b;
    (d.children || []).forEach(walk); // только ВИДИМЫЕ узлы
  })(root);
  const v = Math.max(1, Math.min(MAX_BIO, mx));
  state.depth = v;
  setDepthUI(v);
}
function paintSlider() {
  const min = +depthEl.min || 1, max = +depthEl.max || 1;
  const p = max > min ? ((+depthEl.value - min) / (max - min)) * 100 : 0;
  depthEl.style.background =
    `linear-gradient(90deg, var(--accent) ${p}%, color-mix(in srgb, var(--accent) 15%, transparent) ${p}%)`;
}

let depthApplyTimer = null;
depthEl.addEventListener('input', () => {
  state.depth = +depthEl.value;
  depthValEl.textContent = state.depth;
  paintSlider();
  // дерево перестраиваем один раз — когда перетаскивание приостановилось,
  // иначе каждый шаг тяги запускал бы своё перестроение и всё «кипело»
  clearTimeout(depthApplyTimer);
  depthApplyTimer = setTimeout(() => expandToLevel(state.depth), 160);
});
// отпускание ползунка — применяем сразу, не ждём таймер
depthEl.addEventListener('change', () => {
  clearTimeout(depthApplyTimer);
  expandToLevel(state.depth);
});

function expandToLevel(n) {
  state.expanded = [];
  (function walk(d) {
    if (!d.data.hasKids) return;
    if (d.depth < lucaDepth + n) {
      if (d._children) { d.children = d._children; d._children = null; }
      state.expanded.push(d.id);
    } else if (d.children) {
      d._children = d.children; d.children = null;
    }
    (d.children || d._children).forEach(walk);
  })(root);
  update(root);
  saveState();
}

document.getElementById('btn-expand').addEventListener('click', () => {
  state.expanded = [];
  (function walk(d) {
    if (!d.data.hasKids) return;
    if (d._children) { d.children = d._children; d._children = null; }
    state.expanded.push(d.id);
    d.children.forEach(walk);
  })(root);
  state.depth = MAX_BIO; setDepthUI(MAX_BIO);
  update(root);
  saveState();
});

document.getElementById('btn-collapse').addEventListener('click', () => {
  state.expanded = [];
  (function walk(d) {
    if (!d.data.hasKids) return;
    if (d.children) { d._children = d.children; d.children = null; }
    (d.children || d._children).forEach(walk);
  })(root);
  state.depth = 1; setDepthUI(1);
  update(root);
  saveState();
});

// ===== Плотность карты: компактный «скелет» ↔ полная карта =====
const btnDensityEl = document.getElementById('btn-density');
function setDensityUI() {
  const btn = document.getElementById('btn-density');
  if (!btn) return;
  const compact = state.density === 'compact';
  btn.textContent = compact ? '🦴 Компакт' : '🧬 Расширенный';
  btn.classList.toggle('on', compact);
  btn.dataset.tip = compact
    ? 'Режим «Компакт» включён: ' + TOTAL + ' опорных узлов. Клик — переключить на «Расширенный».'
    : 'Режим «Расширенный»: все ' + TOTAL + ' узлов. Клик — переключить на «Компакт».';
  btn.title = btn.dataset.tip;
}
if (btnDensityEl) btnDensityEl.addEventListener('click', () => {
  const toCompact = state.density !== 'compact';
  const prevTotal = TOTAL;
  state.density = toCompact ? 'compact' : 'full';
  root = buildTree(true);
  refreshGlobals();
  // раскрытия веток НЕ трогаем: и при входе в компакт, и при возврате в полную
  // дерево остаётся свёрнутым/развёрнутым ровно так, как было
  document.getElementById('btn-expand').dataset.tip = `Показать всё дерево целиком — все ${TOTAL} узлов`;
  depthEl.max = MAX_BIO;
  if (+depthEl.value > MAX_BIO) { state.depth = MAX_BIO; setDepthUI(MAX_BIO); }
  // выбранный узел мог быть вырезан — снять выделение
  if (selectedKey && !ALL.some(d => d.id === selectedKey)) clearSelection();
  update(root);
  setDensityUI();
  saveState();
  showWarn(toCompact
    ? '🦴 Режим «Компакт»: ' + TOTAL + ' узлов из ' + prevTotal
    : '🧬 Режим «Расширенный»: ' + TOTAL + ' узлов');
});

// ===== Сортировка веток: выпадающий список =====
function applySort(id) {
  if (SORT_OPTIONS.some(s => s.id === id)) state.sortStyle = id;
  setSortButton();
  root = buildTree(true);
  refreshGlobals();
  update(root);
  saveState();
}
function setSortButton() {
  const o = sortOption(state.sortStyle);
  const btn = document.getElementById('btn-sort');
  btn.textContent = o.icon + ' ' + o.short;
  btn.dataset.tip = 'Сортировка веток: ' + o.short + ' — ' + o.desc + '. Клик — выбрать вариант из списка.';
  btn.title = btn.dataset.tip;
  document.querySelectorAll('#sort-menu .sort-option').forEach(el =>
    el.classList.toggle('active', el.dataset.sort === o.id));
}
(function initSortMenu() {
  const btn = document.getElementById('btn-sort');
  const menu = document.getElementById('sort-menu');
  if (!btn || !menu) return;
  // наполняем список из SORT_OPTIONS (единственный источник правды)
  menu.innerHTML = SORT_OPTIONS.map(s =>
    `<button class="sort-option" data-sort="${s.id}">
       <span class="so-label">${s.icon} ${s.short}</span>
       <span class="so-desc">${s.desc}</span>
     </button>`).join('');
  menu.querySelectorAll('.sort-option').forEach(opt => opt.addEventListener('click', () => {
    applySort(opt.dataset.sort);
    menu.classList.add('hidden');
  }));
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const opening = menu.classList.contains('hidden');
    menu.classList.toggle('hidden');
    if (opening) {
      const r = btn.getBoundingClientRect();
      menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
      menu.style.top = (r.bottom + 6) + 'px';
    }
  });
  document.addEventListener('click', e => {
    if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== btn) menu.classList.add('hidden');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu.classList.add('hidden'); });
  setSortButton();
})();

btnExtinctEl.addEventListener('click', () => {
  const order = ['all', 'extant', 'extinct'];
  state.fossil = order[(order.indexOf(state.fossil) + 1) % order.length];
  setFossilUI();
  update(root);
  saveState();
});

document.getElementById('btn-fit').addEventListener('click', fitView);
document.getElementById('btn-reset').addEventListener('click', resetZoom);

document.getElementById('btn-theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
});

// Режим встраивания (?embed=1): компактнее и без тяжёлых режимов.
const EMBED = (function () {
  try { return new URLSearchParams(location.search).has('embed'); }
  catch (e) { return false; }
})();

// Экран выбора темы при запуске: выбираем тему → применяем и плавно скрываем
(function bindThemeSplash() {
  const splash = document.getElementById('theme-splash');
  if (!splash) return;
  const choose = t => {
    state.theme = t;
    applyTheme();
    saveState();
    splash.classList.add('hide');
    setTimeout(() => { splash.remove(); }, 400);
  };
  if (EMBED) { choose('dark'); return; }
  const bL = document.getElementById('ts-light');
  const bD = document.getElementById('ts-dark');
  if (bL) bL.addEventListener('click', () => choose('light'));
  if (bD) bD.addEventListener('click', () => choose('dark'));
})();

// В режиме встраивания прячем тяжёлые/сетевые режимы (фильм, чат, лента, прокси),
// а верхнюю панель (поиск + кнопки) по умолчанию сворачиваем: её открывает
// маленькая кнопка-переключатель в углу. Внутри панели остаётся переключатель
// темы (светлая/тёмная); тёмная — по умолчанию, в едином стиле с сайтом.
if (EMBED) {
  ['btn-film', 'btn-chat', 'btn-mode', 'btn-proxy'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const toolbar = document.getElementById('toolbar');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'embed-toolbar-toggle';
  toggle.title = 'Панель (поиск, тема)';
  toggle.textContent = '☰';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Показать/скрыть панель');
  toggle.style.cssText =
    'position:fixed;top:10px;right:14px;z-index:9999;width:34px;height:34px;' +
    'display:flex;align-items:center;justify-content:center;' +
    'border-radius:9px;border:1px solid rgba(255,255,255,0.16);' +
    'background:rgba(8,10,16,0.72);color:#e8e4dc;font-size:16px;line-height:1;' +
    'cursor:pointer;backdrop-filter:blur(8px);';
  toggle.addEventListener('click', () => {
    const hidden = toolbar.style.display === 'none';
    toolbar.style.display = hidden ? '' : 'none';
    toggle.textContent = hidden ? '×' : '☰';
    toggle.setAttribute('aria-expanded', String(hidden));
  });
  document.body.appendChild(toggle);

  if (toolbar) toolbar.style.display = 'none';  // свёрнута по умолчанию

  // Отдельная плавающая кнопка темы: тёмная по умолчанию, светлая — по клику.
  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.id = 'embed-theme-toggle';
  themeBtn.style.cssText =
    'position:fixed;top:10px;right:56px;z-index:9999;width:34px;height:34px;' +
    'display:flex;align-items:center;justify-content:center;' +
    'border-radius:9px;border:1px solid rgba(255,255,255,0.16);' +
    'background:rgba(8,10,16,0.72);color:#e8e4dc;font-size:16px;line-height:1;' +
    'cursor:pointer;backdrop-filter:blur(8px);';
  const renderThemeBtn = () => {
    themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    themeBtn.title = state.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
  };
  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    saveState();
    renderThemeBtn();
  });
  renderThemeBtn();
  document.body.appendChild(themeBtn);
}

document.getElementById('btn-time').addEventListener('click', () => {
  state.timeMode = !state.timeMode;
  setTimeUI();
  update(root);
  renderTimeRuler();
  saveState();
});

// кнопка сворачивания/разворачивания шкалы времени (в её заголовке)
document.getElementById('btn-ruler').addEventListener('click', () => {
  state.rulerCollapsed = !state.rulerCollapsed;
  renderTimeRuler();
  saveState();
});

document.getElementById('btn-ruler-fit').addEventListener('click', () => {
  rulerWin = [0, 1];
  renderTimeRuler();
});

// ===== Карточка при наведении (вкл/выкл) =====
function setTipUI() {
  const b = document.getElementById('btn-tip');
  if (b) b.classList.toggle('on', state.tip);
}
document.getElementById('btn-tip').addEventListener('click', () => {
  state.tip = !state.tip;
  setTipUI();
  if (!state.tip) hideTip(); // погасить открытую карточку сразу
  saveState();
});
setTipUI();

// зум шкалы колёсиком мыши (курсор над шкалой) + сброс двойным кликом
(function initRulerZoom() {
  const r = document.getElementById('timeruler');
  if (!r) return;
  r.addEventListener('wheel', e => {
    if (!state.timeMode) return;
    e.preventDefault();
    const width = r.clientWidth || window.innerWidth;
    const rect = r.getBoundingClientRect();
    const px = Math.min(Math.max(e.clientX - rect.left, 0), width);
    const [u0, u1] = rulerWin;
    const uCur = u0 + (px / width) * (u1 - u0);
    const factor = e.deltaY > 0 ? 1.3 : 1 / 1.3;   // вниз = отдалить, вверх = приблизить
    let span = Math.min(1, Math.max(0.0005, (u1 - u0) * factor));
    let n0 = uCur - (px / width) * span;
    let n1 = n0 + span;
    if (n0 < 0) { n1 += -n0; n0 = 0; }
    if (n1 > 1) { n0 -= (n1 - 1); n1 = 1; }
    if (n0 < 0) n0 = 0;
    if (n1 > n0) rulerWin = [n0, n1];
    renderTimeRuler();
  }, { passive: false });
  r.addEventListener('dblclick', () => { rulerWin = [0, 1]; renderTimeRuler(); });
})();

document.getElementById('btn-png').addEventListener('click', exportPNG);

// панель закрывается ТОЛЬКО кнопкой × — клик по дереву её не скрывает

document.getElementById('p-close').addEventListener('click', clearSelection);
document.getElementById('p-expand').addEventListener('click', () => {
  if (!selected) return;
  // Развернуть на ОДИН уровень вперёд: только прямые дети (не весь поддерев)
  if (selected._children) {
    selected.children = selected._children; selected._children = null;
    if (!state.expanded.includes(selected.id)) state.expanded.push(selected.id);
  }
  update(selected); renderPanel(); saveState();
});
document.getElementById('p-collapse').addEventListener('click', () => {
  if (!selected || !selected.children) return;
  selected._children = selected.children; selected.children = null;
  state.expanded = state.expanded.filter(x => x !== selected.id);
  update(selected); renderPanel(); saveState();
});

// ===== Развернуть/свернуть на N уровней =====
function pDepthValue() {
  const v = parseInt(document.getElementById('p-depth').value, 10);
  return Math.max(1, Math.min(24, isNaN(v) ? 1 : v));
}
// раскрыть поддерево на depth уровней вглубь (от selected)
function expandDepth(n, depth) {
  if (depth <= 0 || !n) return;
  if (n._children) { n.children = n._children; n._children = null; if (!state.expanded.includes(n.id)) state.expanded.push(n.id); }
  (n.children || []).forEach(c => expandDepth(c, depth - 1));
}
// свернуть поддерево до depth видимых уровней (глубже — скрыть)
function collapseDepth(n, depth) {
  if (!n) return;
  (n.children || []).forEach(c => {
    if (depth <= 1) {
      if (c.children) { c._children = c.children; c.children = null; state.expanded = state.expanded.filter(x => x !== c.id); }
    } else {
      collapseDepth(c, depth - 1);
    }
  });
}
// «назад вверх» на N уровней (для листа): возвращает предка, которого свернули (или null)
function collapseUp(leaf, levels) {
  let a = leaf;
  for (let i = 0; i < levels; i++) { if (a.parent) a = a.parent; }
  if (!a || !a.parent) return null;   // корень/LUCA не сворачиваем
  if (a.children) {
    a._children = a.children; a.children = null;
    state.expanded = state.expanded.filter(x => x !== a.id);
  }
  return a;
}
document.getElementById('p-expand-n').addEventListener('click', () => {
  if (!selected || !(selected._children || selected.children)) return;
  const depth = pDepthValue();
  if (countDescendants(selected) > EXPAND_LIMIT && depth > 2) {
    showWarn(`Раскрытие на ${depth} уровней может показать до ${countDescendants(selected)} узлов (лимит ${EXPAND_LIMIT}). Уменьшите глубину или раскрывайте точечно.`);
    return;
  }
  expandDepth(selected, depth);
  update(selected); renderPanel(); saveState();
});
document.getElementById('p-collapse-n').addEventListener('click', () => {
  if (!selected) return;
  // лист: «− N» = назад — свернуть вверх на N уровней (вернуться к предку)
  if (!selected.children && !selected._children) {
    const target = collapseUp(selected, pDepthValue());
    if (target) { selectNode(target); update(target); }
    else update(root);
    saveState();
    return;
  }
  collapseDepth(selected, pDepthValue());
  update(selected); renderPanel(); saveState();
});

// ===== Жест «скраба» глубины: зажать узел → тянуть вправо (раскрыть) / влево (свернуть) =====
const SCRUB_ACT = 26;    // стик коснулся стрелки — это уже активация (раньше было 42, слишком далеко)
const SCRUB_MAX = 8;     // максимум уровней раскрытия
const SCRUB_EPS = 6;     // меньше этого сдвига — обычный клик
const SCRUB_ROT_FULL = 2 * Math.PI;   // полный оборот = круговое действие (открыть/закрыть 3 узла)
const SCRUB_ROT_ENTER = 0.5;          // накопленный угол → жест считается «кругом» (стрелки отключаются)
const SCRUB_ROT_MOVE = 0.30;          // резкий поворот за один шаг → тоже «круг» (быстрое вращение)
// касание стика (r=8) и стрелки (r=10): центры стрелок — 44px от центра сферы.
// Стрелки проверяем по ФАКТИЧЕСКОМУ месту стика (он не уходит дальше обода 51px):
// если курсор чуть вышел за пунктир, но стик лежит на стрелке — жест считывается.
function stickTouchArrow(dx, dy, ax) {
  const R = 51, len = Math.hypot(dx, dy), k = len > R ? R / len : 1;
  const P = { right: [44, 0], left: [-44, 0], up: [0, -44], down: [0, 44] }[ax];
  return Math.hypot(dx * k - P[0], dy * k - P[1]) <= 18;
}
let scrub = null, scrubClickGuard = false;
let scrubVRepeat = null;      // таймер автоповтора вертикального переключения
const V_REPEAT_MS = 400;      // пауза между автопереключениями узлов (держа стик на ↑/↓)
function scrubVisibleLevels(n) {
  // сколько ВИДИМЫХ поколений под узлом (дети = 1); сам узел не считается
  let k = 0, level = n.children || [];
  while (level.length) { k++; level = level.flatMap(x => x.children || []); }
  return k;
}
// память = факт: expanded оставляем только у узлов, чьи дети сейчас видны.
// Иначе после сворачивания жестом state.expanded расходился с реальностью,
// и обычный клик «взрывал» ветку обратно на все уровни.
function scrubSync(n) {
  (function walk(x) {
    (x.children || x._children || []).forEach(c => {
      if (c.children) { if (!state.expanded.includes(c.id)) state.expanded.push(c.id); }
      else { state.expanded = state.expanded.filter(e => e !== c.id); }
      walk(c);
    });
  })(n);
}
// полная очистка памяти поддерева (сворачивание в 0 — дальше клик откроет 1 уровень, не «взрыв»)
function scrubPurge(n) {
  (function walk(x) {
    (x.children || x._children || []).forEach(c => { state.expanded = state.expanded.filter(e => e !== c.id); walk(c); });
  })(n);
}
// ближайший РАСКРЫТЫЙ узел, начиная с nd и вверх к корню (для жеста «назад»)
function closestOpen(nd) {
  let t = nd;
  while (t) { if (t.children && t.children.length) return t; t = t.parent; }
  return null;
}
// свернуть узел до target видимых уровней — БЕЗ лимита на раскрытие (для «назад»)
function collapseTo(t, target) {
  if (target === 0) {
    if (t.children) { t._children = t.children; t.children = null; }
    state.expanded = state.expanded.filter(x => x !== t.id);
    scrubPurge(t);
  } else {
    collapseDepth(t, target);
    scrubSync(t);
  }
}
function scrubApply(nd, target, s) {
  if (target > 2 && countDescendants(nd) > EXPAND_LIMIT) {
    if (!s.warned) { s.warned = true; showWarn(`Дальше нельзя: под этим узлом ${countDescendants(nd)} потомков (лимит ${EXPAND_LIMIT}). Раскрывайте точечно или через поиск.`); }
    target = 2; s.cap = Math.min(s.cap, 2);
  }
  if (target === 0) {
    // свернуть сам узел и вычистить память глубин — клик потом откроет 1 уровень
    if (nd.children) { nd._children = nd.children; nd.children = null; }
    state.expanded = state.expanded.filter(x => x !== nd.id);
    scrubPurge(nd);
  } else if (target < s.applied) {
    // НАЗАД: только подрезаем до target — ручные раскрытия внутри оставшихся уровней не трогаем
    collapseDepth(nd, target);
    scrubSync(nd);
  } else {
    // ВПЕРЁД: ровно target уровней (раскрыть до target, лишнее ниже — подрезать)
    expandDepth(nd, target);
    collapseDepth(nd, target);
    scrubSync(nd);
  }
  return target;
}
function scrubBadge(x, y, label, nd) {
  let b = document.getElementById('scrub-badge');
  if (!b) { b = document.createElement('div'); b.id = 'scrub-badge'; document.body.appendChild(b); }
  // предпросмотр того, что сделает ОТПУСКАНИЕ стика
  b.textContent = label || '↕ ' + (nd ? nd.data.name : '');
  b.style.left = (x + 16) + 'px';
  b.style.top = (y + 16) + 'px';
}

// ===== Сфера-джойстик: подсказка направлений жеста при зажатии =====
let scrubPadTimer = null;
function scrubPadEl() {
  let p = document.getElementById('scrub-pad');
  if (!p) {
    p = document.createElement('div'); p.id = 'scrub-pad'; p.className = 'tree-only';
    p.innerHTML =
      '<svg class="sp-ring" viewBox="0 0 100 100"><circle class="sp-ring-bg" cx="50" cy="50" r="44"/><circle class="sp-ring-fill" cx="50" cy="50" r="44"/></svg>' +
      '<div class="sp-arrow" id="sp-left">←</div>' +
      '<div class="sp-arrow" id="sp-right">→</div>' +
      '<div class="sp-arrow" id="sp-up">↑</div>' +
      '<div class="sp-arrow" id="sp-down">↓</div>' +
      '<div class="sp-stick"></div>' +
      '<div class="sp-num"></div>' +
      '<div class="sp-knob">🐘</div>';
    document.body.appendChild(p);
    // стрелки — настоящие кнопки: нажатие = действие; удержание ↑/↓ — автоповтор по кругу
    p.querySelectorAll('.sp-arrow').forEach(a => {
      a.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        const dir = a.id.replace('sp-', '');
        padArrow(dir);
        if (dir === 'up' || dir === 'down') {
          stopPadArrowRepeat();
          padArrowTimer = setInterval(() => padArrow(dir), V_REPEAT_MS);
        }
      });
    });
    // тело сферы: зажали и тянем — стик-жест, якорь = центр сферы (она статична).
    // Стрелки и вагончик обрабатывают нажатия сами — их не перехватываем
    p.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.pointerType !== 'mouse' || scrub) return;
      if (e.target.closest && (e.target.closest('.sp-arrow') || e.target.closest('.sp-knob'))) return;
      e.preventDefault();
      const nd = padNode(); if (!nd) return;
      const px = parseFloat(p.style.left), py = parseFloat(p.style.top);
      if (!isFinite(px) || !isFinite(py)) return;
      scrubStart(nd, px, py, true);
    });
    // вагончик на колее: хватаем его и тащим круговым движением — круговой жест.
    // Якорь = центр сферы, поэтому сфера остаётся на месте, вагончик бегает по колее
    const kb = p.querySelector('.sp-knob');
    kb.addEventListener('pointerdown', e => {
      if (e.button !== 0 || scrub) return;
      e.stopPropagation(); e.preventDefault();
      const nd = padNode(); if (!nd) return;
      const px = parseFloat(p.style.left), py = parseFloat(p.style.top);
      if (!isFinite(px) || !isFinite(py)) return;
      scrubStart(nd, px, py, true);   // якорь и позиция сферы = её центр
      if (!scrub) return;
      scrub.cartDrag = true;          // режим «тащим вагончик»: только круг
      scrub.circling = true;          // стрелки и переключения узлов отключены
      scrub.vArmed = false;
      scrub.prevAng = Math.atan2(e.clientY - py, e.clientX - px); // отсчёт от места хвата
    });
  }
  return p;
}

// ===== Стрелки джойстика как кнопки (нажимать можно, когда сфера открыта) =====
let scrubPadNd = null;   // узел, к которому привязана сфера
// вагончик запоминает АКТИВНЫЙ узел: закрыл ветку — повторное открытие вернётся ровно на него
let cartFocus = null;    // запомненный активный узел (переживает отпускание вагончика)
let cartPath = null;     // Set(id) предков cartFocus: корень → … → cartFocus
function setCartFocus(d) {
  cartFocus = d || null;
  cartPath = (d && d.ancestors) ? new Set(d.ancestors().map(a => a.id)) : null;
}
function towardFocus(kids) {
  // из детей выбираем того, что на пути к запомненному активному узлу; иначе — последний
  if (!kids || !kids.length) return null;
  if (cartPath) for (const c of kids) { if (cartPath.has(c.id)) return c; }
  return kids[kids.length - 1];
}
let padArrowTimer = null;
function stopPadArrowRepeat() { if (padArrowTimer) { clearInterval(padArrowTimer); padArrowTimer = null; } }
window.addEventListener('pointerup', stopPadArrowRepeat);
window.addEventListener('pointercancel', stopPadArrowRepeat);
function padNode() {
  // цель стрелок и вагончика: ФОКУС (подсвеченный узел) → привязанный → выбранный → корень.
  // Фокус важнее: навёл узел — круговой жест открывает именно его
  const tryNode = nd => (nd && document.querySelector('#canvas [data-nid="' + nd.id + '"]')) ? nd : null;
  return tryNode(hovered) || tryNode(scrubPadNd) || tryNode(selected) || tryNode(root);
}
function padArrow(dir) {
  const nd = padNode(); if (!nd) return;
  if (dir === 'right') {
    // → открыть 1 уровень
    const applied = scrubVisibleLevels(nd), cap = nd.data.hasKids ? SCRUB_MAX : 0;
    if (nd.data.hasKids && applied < Math.min(SCRUB_MAX, cap)) {
      const s = { applied, cap, warned: false };
      scrubApply(nd, applied + 1, s);
      update(nd); focusNode(nd); scheduleSave(); // фокус остаётся на узле
    }
  } else if (dir === 'left') {
    // ← «назад»: свернуть ближайший раскрытый узел на 1 уровень
    const t = closestOpen(nd);
    if (t) { collapseTo(t, scrubVisibleLevels(t) - 1); focusNode(t); update(t); scheduleSave(); }
  } else {
    // ↑/↓ — контроль соседу по кругу
    const t = siblingStep(nd, dir === 'up' ? -1 : 1);
    if (t && t !== nd) { scrubPadNd = t; selectNode(t, true); focusNode(t); }
  }
  scrubPadPulse('sp-' + dir);
}
function scrubStart(nd, x, y, fromNode) {
  if (!nd) return;
  tooltipEl.classList.remove('visible'); // гасим тултип — во время жеста он не нужен
  scrub = {
    nd, fromNode: !!fromNode,
    t0: performance.now(),   // момент зажатия
    // сфера СТАТИЧНА: всегда в правом верхнем углу, никакие жесты её не двигают
    padX: x, padY: y,
    sx: x, sy: y,         // точка зажатия (отсечка «это простое нажатие»)
    ax: x, ay: y,         // якорь тяги (неподвижен)
    applied: scrubVisibleLevels(nd),
    cap: nd.data.hasKids ? SCRUB_MAX : 0,
    vArmed: true,         // вертикаль (↑/↓) взведена — срабатывает сразу при касании стрелки
    rot: 0, prevAng: null, circling: false, stepIdx: 0, // круговой жест: четверть оборота (90°) = 1 узел линии
    stack: [],            // стек открытых этой тягой узлов — закрытие идёт в обратном порядке
    moved: false, warned: false, selected: false
  };
  scrubPadNd = nd; // привязка сферы к узлу — стрелки внутри джойстика жмутся и действуют на него
  scrubPadShow(); // сфера постоянна — просто гарантируем, что она на месте (угол)
}

function scrubPadCenter() {
  // центр сферы = точка зажатия (там, где начали жест); стик стартует строго в центре
  return scrub ? [scrub.padX, scrub.padY] : null;
}
// сфера СТАТИЧНА: всегда стоит в правом верхнем углу экрана — ПОД всеми верхними
// панелями (тулбар + панель тегов-фильтров), чтобы не попадать под них
function scrubPadPlace() {
  const p = document.getElementById('scrub-pad');
  if (!p) return;
  // статичный виджет: правый край, вертикальная середина экрана
  p.style.left = (window.innerWidth - 84) + 'px'; // центр сферы — 28px от правого края
  p.style.top = Math.round(window.innerHeight / 2) + 'px'; // центр сферы — ровно посередине по вертикали
  scrubPadKnobPlace(); // вагончик — на колее, где его оставили
}
// где стоит вагончик на колее (последний угол; старт — сверху)
let padKnobAng = -Math.PI / 2;
function scrubPadKnobPlace() {
  const p = document.getElementById('scrub-pad');
  const knob = p && p.querySelector('.sp-knob');
  if (!knob) return;
  // радиус колеи — 66 px: ЗА пределами пунктирной окружности сферы (56 px)
  knob.style.transform =
    'translate(' + (Math.cos(padKnobAng) * 66).toFixed(1) + 'px,' + (Math.sin(padKnobAng) * 66).toFixed(1) + 'px)';
}
function scrubPadShow() {
  // сфера постоянна: статичный виджет в правом верхнем углу, виден всегда
  clearTimeout(scrubPadTimer);
  scrubPadEl().classList.add('visible');
  scrubPadPlace();
}
function scrubPadPulse(id) {
  const a = document.getElementById(id);
  if (!a) return;
  a.classList.remove('pulse'); void a.offsetWidth; a.classList.add('pulse');
}
function scrubPadUpdate(dx, dy) {
  const p = document.getElementById('scrub-pad');
  if (!p || !p.classList.contains('visible') || !scrub) return;
  // стик — от ЯКОРЯ тяги: после активации сам возвращается в центр (пружина)
  const R = 51, len = Math.hypot(dx, dy), k = len > R ? R / len : 1;
  const stick = p.querySelector('.sp-stick');
  stick.style.transform =
    'translate(' + (dx * k).toFixed(1) + 'px,' + (dy * k).toFixed(1) + 'px)';
  // стрелка загорается ТОЛЬКО когда стик её коснулся; заранее — никакой подсветки
  const canRight = scrub.applied < Math.min(SCRUB_MAX, scrub.cap);
  const canLeft = !!closestOpen(scrub.nd);
  const set = (sel, on) => { const a = p.querySelector(sel); if (a) a.classList.toggle('on', !!on); };
  set('#sp-right', canRight && stickTouchArrow(dx, dy, 'right'));
  set('#sp-left', canLeft && stickTouchArrow(dx, dy, 'left'));
  set('#sp-up', stickTouchArrow(dx, dy, 'up'));
  set('#sp-down', stickTouchArrow(dx, dy, 'down'));
  // стик ПРЯМО КОСНУЛСЯ стрелки доступного направления — загорается зелёным
  const onArrow =
    (canRight && stickTouchArrow(dx, dy, 'right')) ||
    (canLeft && stickTouchArrow(dx, dy, 'left')) ||
    stickTouchArrow(dx, dy, 'up') ||
    stickTouchArrow(dx, dy, 'down'); // вертикаль: переключение узлов всегда доступно
  stick.classList.toggle('on', onArrow);
  p.classList.toggle('engaged', onArrow);
  // вагончик двигается ТОЛЬКО когда за него потянули (захват вагончика);
  // обычные жесты стиком и стрелками его не трогают — он стоит на месте
  const knob = p.querySelector('.sp-knob');
  if (knob && scrub.cartDrag && len > 0.001) {
    padKnobAng = Math.atan2(dy, dx);
    knob.classList.add('drag'); // в руках — без плавности, следует за рукой
    scrubPadKnobPlace();
    knob.classList.toggle('on', scrub.circling);
  }
}
// прогресс-кольцо кругового жеста: заполняется по мере вращения стика
function scrubRingUpdate() {
  const p = document.getElementById('scrub-pad');
  if (!p) return;
  const ring = p.querySelector('.sp-ring-fill');
  if (!ring) return;
  const C = 2 * Math.PI * 44;
  if (!scrub || !scrub.cartDrag) { // вагончик не водим — шкалы нет
    ring.style.transform = '';
    ring.style.strokeDasharray = '';
    ring.style.strokeDashoffset = C.toFixed(2);
    const num = p.querySelector('.sp-num');
    if (num) { num.classList.remove('on'); num.textContent = ''; }
    return;
  }
  const rot = scrub.rot;
  // ШКАЛА — след ПОЗАДИ вагончика: дуга постепенно появляется за ним по мере езды,
  // от начала текущего цикла до его угла (кончик шкалы упирается в вагончик)
  const trav = Math.abs(rot) % Math.PI;   // пройдено в текущем полуобороте (рад)
  const L = trav * 44;                    // длина следа на кольце
  const tDeg = padKnobAng * 180 / Math.PI;
  const travDeg = trav * 180 / Math.PI;
  // CW: начало следа — позади вагончика; CCW: след от вагончика по направлению дуги
  const beta = rot < 0 ? (tDeg + 90) : (tDeg + 90 - travDeg);
  ring.style.transform = 'rotate(' + beta.toFixed(1) + 'deg)';
  ring.style.strokeDasharray = L.toFixed(2) + ' ' + (C - L).toFixed(2);
  ring.style.strokeDashoffset = '0';
  ring.style.stroke = rot > 0 ? '#34c07a' : '#f07a54'; // CW зелёный (открыть), CCW оранжевый (закрыть)
  if (trav >= Math.PI - 0.001) ring.classList.add('sp-ring-burst');
  else ring.classList.remove('sp-ring-burst');
  // счётчик в центре: накапливается НЕПРЕРЫВНО по мере вращения (не сбрасывается на пол-обороте)
  const num = p.querySelector('.sp-num');
  if (num) {
    const on = !!(scrub && scrub.circling);
    num.classList.toggle('on', on);
    if (on) {
      const n = Math.abs(scrub.stepIdx || 0);
      num.textContent = (scrub.rot > 0 ? '＋' : '－') + n; // честный счёт: 0, пока ничего не открыто
      num.style.color = scrub.rot > 0 ? '#8ef5b2' : '#ffb38a';
    }
  }
}
// (сфера статична и постоянна — прятать её не нужно;
//  в режиме «Лента» её скрывает класс tree-only)
// сброс джойстика в «чистый» вид, но ОСТАВЛЯЕМ его открытым (после жеста)
function scrubPadReset() {
  const p = document.getElementById('scrub-pad');
  if (!p) return;
  const s = p.querySelector('.sp-stick'); if (s) s.style.transform = '';
  const n = p.querySelector('.sp-num'); if (n) { n.classList.remove('on'); n.textContent = ''; }
  const k = p.querySelector('.sp-knob'); if (k) { k.classList.remove('on'); k.classList.remove('drag'); }
  padKnobAng = -Math.PI / 2;      // отпустили вагончик — возвращается на место (наверх)
  scrubPadKnobPlace();
  const r = p.querySelector('.sp-ring-fill');
  if (r) { r.style.transform = ''; r.style.strokeDasharray = ''; r.style.strokeDashoffset = (2 * Math.PI * 44).toFixed(2); }
  p.querySelectorAll('.sp-arrow').forEach(a => a.classList.remove('on'));
  p.classList.remove('engaged');
  p.classList.add('visible');
}

// ближайший видимый узел строго выше/ниже базового (fallback, если курсор над пустым местом)
function nearestNodeVertical(base, up) {
  const baseEl = document.querySelector('#canvas [data-nid="' + base.id + '"]');
  if (!baseEl) return null;
  const br = baseEl.getBoundingClientRect();
  const bx = br.left + br.width / 2, by = br.top + br.height / 2;
  let best = null, bestScore = 1e9;
  document.querySelectorAll('#canvas .node').forEach(el => {
    const d = el.__data__;
    if (!d || d === base) return;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const dyv = y - by;
    if (up ? dyv >= -4 : dyv <= 4) return;
    const score = Math.abs(dyv) + 0.35 * Math.abs(x - bx);
    if (score < bestScore) { bestScore = score; best = d; }
  });
  return best;
}
// переключение контроля на другой узел: подсветка без описания.
// Сфера НЕ переезжает — где активировали, там и стоит до конца жеста
function scrubSwitch(t) {
  scrub.nd = t;
  scrubPadNd = t; // сфера привязана к этому узлу — стрелки-кнопки действуют на него
  selectNode(t, true);
  focusNode(t); // фокус (подсветка) переезжает на узел, который открыли/выбрали
  scrub.applied = scrubVisibleLevels(t);
  scrub.cap = t.data.hasKids ? SCRUB_MAX : 0;
  scrub.warned = false;
}
// шаг кругового жеста: четверть оборота вагончика (90°) = ОДИН узел вдоль линии фокуса.
// Открытие: спускаемся по линии (последние дети) до нижнего видимого узла и открываем
// ТОЛЬКО его детей — большие предки не трогаются, лимит раскрытий не срабатывает.
// Закрытие: в обратном порядке сворачиваем ровно то, что открыли этой тягой.
function scrubStep(dir) {
  const nd0 = scrub && scrub.nd;
  if (!nd0) return;
  if (dir > 0) {
    // спуск к ЗАПОМНЕННОМУ активному узлу (cartFocus): идём по видимым детям в его
    // сторону, иначе — по последним детям линии; до свёрнутого узла
    let t = nd0;
    while (t.children && t.children.length) {
      const nx = towardFocus(t.children);
      if (!nx || nx === t) break;
      t = nx;
    }
    if (!t._children) return false; // упёрлись в лист — ниже открывать нечего
    t.children = t._children; t._children = null;
    if (!state.expanded.includes(t.id)) state.expanded.push(t.id);
    scrub.stack.push(t);
    update(t); scheduleSave();
    // фокус остаётся на РАСКРЫТОМ узле — не прыгаем на нижнего ребёнка
    scrub.nd = t; scrubPadNd = t;
    scrub.applied = scrubVisibleLevels(t);
    scrub.cap = t.data.hasKids ? SCRUB_MAX : 0;
    if (!cartPath || !cartPath.has(t.id)) setCartFocus(t); // возвращаясь к узлу — не перезаписываем память
    focusNode(t);
    scrubPadPulse('sp-right');
  } else {
    // НАЗАД по ЛИНИИ: сворачиваем ОДИН узел — ближайший раскрытый ВВЕРХ от фокуса.
    // Свернули с сохранением памяти (_children) → повторное раскрытие (по часовой)
    // пойдёт по той же линии с того же места — вагончик «запоминает путь».
    let t = nd0;
    while (t && !(t.children && t.children.length)) t = t.parent; // ближайший раскрытый вверх
    if (!t || t.depth <= lucaDepth) return false; // ниже LUCA сворачивать нечего
    if (t.children) { t._children = t.children; t.children = null; } // память сохраняется
    state.expanded = state.expanded.filter(x => x !== t.id);
    scrub.nd = t; scrubPadNd = t;
    scrub.applied = scrubVisibleLevels(t);
    scrub.cap = t.data.hasKids ? SCRUB_MAX : 0;
    focusNode(t);
    update(t); scheduleSave();
    scrubPadPulse('sp-left');
  }
  return true;
}

// === АВТОПОВТОР вертикали: держишь стик на ↑/↓ — узлы переключаются по кругу с паузой ===
function vOnArrow() {
  if (!scrub || scrub.circling) return false;
  const dx = (scrub.lx || 0) - scrub.ax, dy = (scrub.ly || 0) - scrub.ay;
  // переключение узлов — только когда стик КОСНУЛСЯ стрелки ↑ или ↓
  return stickTouchArrow(dx, dy, 'up') || stickTouchArrow(dx, dy, 'down');
}
function vDir() { // -1 вверх, +1 вниз — по той стрелке, которой коснулись
  if (!scrub) return 1;
  const dy = (scrub.ly || 0) - scrub.ay;
  const dx = (scrub.lx || 0) - scrub.ax;
  if (stickTouchArrow(dx, dy, 'up')) return -1;
  return 1;
}
// следующий/предыдущий узел в столбце братьев, с переходом ПО КРУГУ у краёв столбца
function siblingStep(nd, dir) {
  const arr = nd.parent && nd.parent.children;
  if (!arr || !arr.length) return null;
  const i = arr.indexOf(nd);
  if (i < 0) return null;
  return arr[(i + dir + arr.length) % arr.length];
}
function scrubVSwitch() {
  const up = vDir() < 0;
  const target = siblingStep(scrub.nd, up ? -1 : 1); // у края переходит ПО КРУГУ на другой конец
  if (target && target !== scrub.nd) { scrubSwitch(target); scrubPadPulse(up ? 'sp-up' : 'sp-down'); }
}
function stopVRepeat() { if (scrubVRepeat) { clearInterval(scrubVRepeat); scrubVRepeat = null; } }
function startVRepeat() {
  if (scrubVRepeat) return;
  scrubVRepeat = setInterval(() => {
    if (!scrub) { stopVRepeat(); return; }
    if (vOnArrow()) scrubVSwitch();
    else { stopVRepeat(); scrub.vArmed = true; }
  }, V_REPEAT_MS);
}

window.addEventListener('pointermove', e => {
  if (!scrub) return;
  if (!scrub.moved) {
    const dx0 = e.clientX - scrub.sx, dy0 = e.clientY - scrub.sy;
    if (Math.abs(dx0) < SCRUB_EPS && Math.abs(dy0) < SCRUB_EPS) return;
    scrub.moved = true;
    scrubPadShow(true); // потянули — сфера появляется сразу
    if (!scrub.selected) { scrub.selected = true; selectNode(scrub.nd, true); }
  }
  // ===== тяга от НЕПОДВИЖНОГО якоря (точка зажатия) =====
  const dx = e.clientX - scrub.ax, dy = e.clientY - scrub.ay;
  const pull = Math.hypot(dx, dy);

  // === КРУГОВОЙ ЖЕСТ: работает ТОЛЬКО при передвижении вагончика ===
  // Обычная тяга стика (зажали узел/пустое и повели) круг НЕ запускает
  if (scrub.cartDrag && pull >= 15) {
    const ang = Math.atan2(dy, dx);
    if (scrub.prevAng != null) {
      let dAng = ang - scrub.prevAng;
      if (dAng > Math.PI) dAng -= 2 * Math.PI;
      else if (dAng < -Math.PI) dAng += 2 * Math.PI;
      scrub.rot += dAng;
      if (!scrub.circling && (Math.abs(scrub.rot) >= SCRUB_ROT_ENTER || Math.abs(dAng) >= SCRUB_ROT_MOVE))
        scrub.circling = true;
    }
    scrub.prevAng = ang;
  } else {
    scrub.prevAng = null; // вернулись к центру — сброс, чтобы не накапливать шум
  }

  // === НАПРАВЛЕНИЯ: ↑/↓ — автоповтор (держа стик на стрелке), →/← — на отпускании ===
  // В режиме круга стрелки отключены.
  scrub.lx = e.clientX; scrub.ly = e.clientY; // координаты для таймера автоповтора
  if (!scrub.circling) {
    if (vOnArrow()) {
      if (scrub.vArmed) { scrub.vArmed = false; scrubVSwitch(); } // первый — сразу
      startVRepeat();                                            // дальше — пауза и по кругу
    } else {
      stopVRepeat();
      if (pull <= 18) scrub.vArmed = true;
    }
  } else {
    stopVRepeat();
  }

  // === КРУГ ПО ШАГАМ: четверть оборота вагончика (90°) = ±1 узел линии ===
  // действия срабатывают НА ХОДУ; счётчик растёт ТОЛЬКО на реально открытые узлы —
  // упёрлись в лист (дальше нет продолжения) — счёт замирает
  if (scrub.circling && scrub.cartDrag) {
    const target = Math.trunc(scrub.rot / (Math.PI / 2));
    while (scrub.stepIdx < target && scrubStep(1)) scrub.stepIdx++;
    while (scrub.stepIdx > target && scrubStep(-1)) scrub.stepIdx--;
  }

  scrubPadUpdate(dx, dy);
  scrubRingUpdate();
  // бейдж: что произойдёт
  const len = pull;
  let label = null;
  if (scrub.circling) {
    const n = Math.abs(scrub.stepIdx || 0);
    label = (scrub.rot > 0 ? '↻ ＋' : '↺ －') + n + ' узл.'; // честный счёт, без минимума «1»
  } else {
    // подсказка действия — только при реальном касании стрелки стиком
    if (stickTouchArrow(dx, dy, 'up') || stickTouchArrow(dx, dy, 'down'))
      label = (dy < 0 ? '↑ ' : '↓ ') + 'переключить узел';
    else if (stickTouchArrow(dx, dy, 'right') && scrub.nd.data.hasKids
      && scrub.applied < Math.min(SCRUB_MAX, scrub.cap)) label = '＋1 ур. Открыть';
    else if (stickTouchArrow(dx, dy, 'left') && closestOpen(scrub.nd)) label = '－1 ур. Закрыть';
  }
  scrubBadge(e.clientX, e.clientY, label, scrub.nd);
});
function scrubEnd(e) {
  if (!scrub) return;
  stopVRepeat(); // остановить автоповтор вертикали
  if (scrub.moved) {
    scrubClickGuard = true; setTimeout(() => { scrubClickGuard = false; }, 80);
    // ===== действие — ТОЛЬКО при отпускании, по положению стика =====
    const x = e.clientX, y = e.clientY;
    if (typeof x === 'number') {
      const dx = x - scrub.ax, dy = y - scrub.ay;
      // открыть/закрыть — ТОЛЬКО если стик ПРЯМО КОСНУЛСЯ стрелки → или ← (не «рядом»)
      const tR = !scrub.circling && stickTouchArrow(dx, dy, 'right');
      const tL = !scrub.circling && stickTouchArrow(dx, dy, 'left');
      if (tR && scrub.nd.data.hasKids && scrub.applied < Math.min(SCRUB_MAX, scrub.cap)) {
        scrubApply(scrub.nd, scrub.applied + 1, scrub);
        update(scrub.nd);
        focusNode(scrub.nd); // фокус остаётся на узле, а не на нижнем ребёнке
        scheduleSave();
      } else if (tL) {
        // «назад»: сворачиваем ближайший раскрытый узел
        const t = closestOpen(scrub.nd);
        if (t) {
          collapseTo(t, scrubVisibleLevels(t) - 1);
          focusNode(t);
          update(t); scheduleSave();
        }
      }
    }
  }
  const b = document.getElementById('scrub-badge');
  if (b) b.remove();
  if (scrub.moved) scrubPadReset(); // жест закончен — сбрасываем вид сферы (она остаётся в углу)
  scrub = null;
}
window.addEventListener('pointerup', scrubEnd);
window.addEventListener('pointercancel', scrubEnd);

// ===== Джойстик — СТАТИЧНЫЙ виджет в правом верхнем углу =====
// Левая кнопка на полотне — как до джойстика: клик по узлу = карточка (жеста нет).
// Жест живёт только в самой сфере: стик (зажал тело сферы) и вагончик (круговой).
// Цель — последний наведённый/выбранный узел: padNode().

document.getElementById('p-zoom').addEventListener('click', () => { if (selected) zoomToNode(selected); });
document.getElementById('p-add').addEventListener('click', addChildToSelected);
document.getElementById('p-rename').addEventListener('click', renameSelected);
document.getElementById('p-delete').addEventListener('click', deleteSelected);

// ==== Копирование названий (рус. / лат.) в карточке ====
function copyText(text, btn) {
  if (!text) return;
  const done = () => { btn.textContent = '✓'; btn.classList.add('ok'); setTimeout(() => { btn.textContent = '⧉'; btn.classList.remove('ok'); }, 900); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text); done(); });
  } else { fallbackCopy(text); done(); }
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0;';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
}
document.getElementById('p-copy-name').addEventListener('click', function () {
  if (selected) copyText(selected.data.name, this);
});
document.getElementById('p-copy-latin').addEventListener('click', function () {
  if (selected) copyText(selected.data.latin, this);
});

// ===== Копировать прямую ссылку на узел =====
function nodeLink(d) {
  const base = location.origin + location.pathname;
  return base + '#node=' + encodeURIComponent(d.id);
}
document.getElementById('p-link').addEventListener('click', function () {
  if (!selected) return;
  const url = nodeLink(selected);
  const done = () => { this.textContent = '✓ Готово'; setTimeout(() => { this.textContent = '🔗 Ссылка'; }, 1100); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(url).then(done, () => { fallbackCopy(url); done(); });
  } else { fallbackCopy(url); done(); }
});

// ===== Сравнение двух узлов =====
let compareA = null;   // первый «заякоренный» узел (ids)
function cpIdOf(d) { return d.id; }
function ancestorsOf(d) {
  const a = []; for (let x = d; x; x = x.parent) a.push(x); return a;
}
function commonAncestor(a, b) {
  const set = new Set(ancestorsOf(a).map(x => x.id));
  for (const x of ancestorsOf(b)) if (set.has(x.id)) return x;
  return null;
}
function renderCompare(a, b) {
  const box = document.getElementById('p-compare');
  const anc = commonAncestor(a, b);
  if (!anc) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const eraA = a.data.era || 0, eraB = b.data.era || 0;
  const diverge = Math.abs(eraA - eraB);
  const ancName = (anc.data.icon ? anc.data.icon + ' ' : '') + anc.data.name;
  box.innerHTML =
    '<div class="cp-anc">⚖ ' + nameWithMarks(a) + ' ↔ ' + nameWithMarks(b) + '</div>' +
    '<div class="cp-rows">' +
      '<div class="cp-row"><span>Общий предок</span><b>' + ancName + '</b></div>' +
      '<div class="cp-row"><span>Разошлись, млн лет</span><b>' + (diverge ? '~' + diverge : '—') + '</b></div>' +
      '<div class="cp-row"><span>Таксоном. шагов</span><b>' + (a.depth - anc.depth) + ' / ' + (b.depth - anc.depth) + '</b></div>' +
    '</div>';
  box.classList.remove('hidden');
}
document.getElementById('p-compare-a').addEventListener('click', function () {
  if (!selected) return;
  if (!compareA) {
    compareA = selected;
    this.textContent = '⚖ Выбрать второй…';
    this.classList.add('on');
    showToast('⚖ Первый узел: ' + selected.data.name + '. Кликните второй узел.');
    return;
  }
  if (compareA.id === selected.id) { showToast('⚖ Это тот же узел — сброс.'); compareA = null; this.textContent = '⚖ Сравнить'; this.classList.remove('on'); document.getElementById('p-compare').classList.add('hidden'); renderPanel(); return; }
  renderCompare(compareA, selected);
  const first = compareA;
  compareA = null;
  this.textContent = '⚖ Сравнить';
  this.classList.remove('on');
  showToast('⚖ Сравнение «' + first.data.name + '» и «' + selected.data.name + '» — общий предок: ' + commonAncestor(first, selected).data.name);
});
function clearCompare() { compareA = null; const b = document.getElementById('p-compare-a'); if (b) { b.textContent = '⚖ Сравнить'; b.classList.remove('on'); } const box = document.getElementById('p-compare'); if (box) box.classList.add('hidden'); }

// ===== Экспорт PNG =====
function exportPNG() {
  const clone = svg.node().cloneNode(true);
  // LOD-класс не должен попадать в экспорт: подписи в PNG всегда видны
  clone.querySelectorAll('.labels-hidden').forEach(el => el.classList.remove('labels-hidden'));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', W);
  clone.setAttribute('height', H);

  const vars = THEME_SVG_VARS[state.theme];
  const isDark = state.theme === 'dark';

  // Единый resolver: var(--nd-X) → literal value
  const resolveVars = (str) => {
    if (!str || !str.includes('var(')) return str;
    return str.replace(/var\((--[^,)]+)(?:,\s*([^)]+))?\)/g, (m, name, fb) => {
      const key = name.trim();
      if (vars[key]) return vars[key];
      if (fb) return fb.trim();
      return '';
    });
  };

  // 1) <style> — разрешаем все var()
  const styleEl = clone.querySelector('style');
  if (styleEl) {
    styleEl.textContent = resolveVars(styleEl.textContent)
      // убираем filter: drop-shadow — не работает в standalone SVG
      .replace(/filter:\s*drop-shadow\([^)]*\)/g, 'filter:none')
      // убираем animation — не нужен в статичной картинке
      .replace(/animation:[^;}]+;?/g, '')
      .replace(/@keyframes[^{]+\{[^}]*\{[^}]*\}[^}]*\}/g, '')
      .replace(/@keyframes[^{]+\{[^}]*\}/g, '')
      // убираем transition
      .replace(/transition:[^;}]+;?/g, '')
      // убираем vector-effect
      .replace(/vector-effect:[^;}]+;?/g, '');
  }

  // 2) Все элементы — разрешаем var() в inline style
  const allEls = clone.querySelectorAll('*');
  for (const el of allEls) {
    const st = el.getAttribute('style');
    if (st && st.includes('var(')) {
      el.setAttribute('style', resolveVars(st)
        .replace(/filter:\s*drop-shadow\([^)]*\)/g, '')
        .replace(/animation:[^;}]+;?/g, '')
        .replace(/transition:[^;}]+;?/g, ''));
    }
    // gradient stops: stop-color через style
    if (el.tagName === 'stop') {
      const ss = el.getAttribute('style');
      if (ss && ss.includes('var(')) {
        el.setAttribute('style', resolveVars(ss));
      }
      // также через attribute stop-color (если задан)
      const sc = el.getAttribute('stop-color');
      if (sc && sc.includes('var(')) {
        el.setAttribute('stop-color', resolveVars(sc));
      }
    }
    // убираем vector-effect — не масштабируется в standalone SVG
    if (el.hasAttribute('vector-effect')) el.removeAttribute('vector-effect');
  }

  // 3) Градиенты в <defs>: url(#g-c0) — сами градиенты уже пофикшены в шаге 2,
  //    но имя ссылки url(#g-cX) — это id, не var, работает нативно

  // 4) Фон SVG — прямоугольник с градиентом темы
  const bgNS = 'http://www.w3.org/2000/svg';
  const bgDefs = document.createElementNS(bgNS, 'defs');
  const bgGrad = document.createElementNS(bgNS, 'linearGradient');
  bgGrad.setAttribute('id', 'png-bg');
  bgGrad.setAttribute('x1', '0%'); bgGrad.setAttribute('y1', '0%');
  bgGrad.setAttribute('x2', '0%'); bgGrad.setAttribute('y2', '100%');
  const s1 = document.createElementNS(bgNS, 'stop');
  s1.setAttribute('offset', '0%'); s1.setAttribute('stop-color', isDark ? '#080c16' : '#f4f7fb');
  const s2 = document.createElementNS(bgNS, 'stop');
  s2.setAttribute('offset', '100%'); s2.setAttribute('stop-color', isDark ? '#0d1117' : '#e7edf6');
  bgGrad.appendChild(s1); bgGrad.appendChild(s2);
  bgDefs.appendChild(bgGrad);
  clone.insertBefore(bgDefs, clone.firstChild);
  const bgRect = document.createElementNS(bgNS, 'rect');
  bgRect.setAttribute('width', W); bgRect.setAttribute('height', H);
  bgRect.setAttribute('x', 0); bgRect.setAttribute('y', 0);
  bgRect.setAttribute('fill', 'url(#png-bg)');
  clone.insertBefore(bgRect, clone.childNodes[1] || null);

  // 5) Сериализация и рендер
  const dataStr = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  img.onload = () => {
    const MAX = 16384;
    const scale = Math.max(2, Math.min(10, Math.floor(MAX / Math.max(W, H))));
    const c = document.createElement('canvas');
    c.width = W * scale; c.height = H * scale;
    const ctx = c.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const grad = ctx.createLinearGradient(0, 0, W * 0.3, H);
    if (isDark) {
      grad.addColorStop(0, '#080c16'); grad.addColorStop(0.5, '#0b0f1a'); grad.addColorStop(1, '#0d1117');
    } else {
      grad.addColorStop(0, '#f4f7fb'); grad.addColorStop(0.5, '#eef2f8'); grad.addColorStop(1, '#e7edf6');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    const blobs = isDark
      ? [[.18,.12,'rgba(255,94,158,.06)'],[.82,.16,'rgba(64,192,255,.08)'],[.68,.88,'rgba(168,110,255,.06)'],[.12,.82,'rgba(255,200,64,.05)']]
      : [[.18,.12,'rgba(255,94,158,.10)'],[.82,.16,'rgba(64,192,255,.12)'],[.68,.88,'rgba(168,110,255,.10)'],[.12,.82,'rgba(255,200,64,.08)']];
    for (const [x, y, col] of blobs) {
      const rg = ctx.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * 0.45);
      rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(img, 0, 0, W, H);
    const a = document.createElement('a');
    a.download = `taxonomy-${isDark ? 'dark' : 'light'}-${W * scale}px.png`;
    a.href = c.toDataURL('image/png');
    a.click();
  };
  img.onerror = () => alert('Не удалось подготовить изображение');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dataStr);
}

// ===== Легенда =====
function renderLegend() {
  const legendEl = document.getElementById('legend');
  const colors = THEME_SVG_VARS[state.theme];
  let html = '' +
    '<h3><span class="h3-icon">🎨</span>Уровни</h3><div class="leg-colors">' +
    DEPTH_LABELS.map((label, i) =>
      `<div><span class="leg-dot" style="background:${i === 0 ? colors['--nd-pre'] : colors['--nd-c' + (i - 1)]};color:${i === 0 ? colors['--nd-pre'] : colors['--nd-c' + (i - 1)]}"></span>${label}</div>`
    ).join('') +
    `<div><span class="leg-dot" style="background:${colors['--nd-ext']};color:${colors['--nd-ext']}"></span>Вымершие 💀</div>` +
    '</div>';
  html += '<h3><span class="h3-icon">⏳</span>Периоды</h3><div class="leg-colors">' +
    PERIODS.map(([, name]) =>
      `<div><span class="leg-dot" style="background:${periodColorHex(name)};color:${periodColorHex(name)}"></span>${name}</div>`
    ).join('') + '</div>';
  if (root && lucaNode) {
    html += '<h3><span class="h3-icon">🧬</span>Состав домена</h3>';
    const domains = lucaNode.children || lucaNode._children || [];
    domains.forEach(dom => {
      html += `<div class="leg-domain"><span>${dom.data.icon} ${dom.data.name}</span><b>${countDescendants(dom)}</b></div>`;
      (dom.children || dom._children || []).forEach(grp => {
        html += `<div class="leg-group"><span>${grp.data.name}</span><span>${countDescendants(grp)}</span></div>`;
      });
    });
  }
  legendEl.innerHTML = html;
  // обновить вид кнопки-переключателя
  const btn = document.getElementById('legend-toggle');
  const isOpen = !legendEl.classList.contains('hidden');
  btn.textContent = isOpen ? '✕' : '📊';
  btn.title = isOpen ? 'Скрыть легенду' : 'Показать легенду: цвета уровней, геологические периоды, состав доменов жизни';
}

// ===== Переключение режимов: дерево / лента =====
function setMode(m) {
  state.mode = m;
  document.body.classList.toggle('mode-timeline', m === 'timeline');
  document.body.classList.toggle('mode-tree', m === 'tree');
  document.getElementById('btn-mode').textContent = m === 'timeline' ? '🌳 Дерево таксонов' : '🎞 Лента эволюции';
  hideTip();
  if (m === 'timeline') {
    if (window.TL) window.TL.init();
    if (query) doSearch(searchEl.value);
    else infoEl.textContent = typeof STEPS !== 'undefined' ? `${STEPS.length} ступеней эволюции` : '';
  } else {
    resize();
    update(root);
  }
  saveState();
}
document.getElementById('btn-mode').addEventListener('click', () =>
  setMode(state.mode === 'timeline' ? 'tree' : 'timeline'));

// ===== Размеры окна =====
function resize() {
  W = canvasEl.clientWidth;
  H = canvasEl.clientHeight;
  svg.attr('width', W).attr('height', H);
}
window.addEventListener('resize', () => {
  if (state.mode !== 'timeline') { resize(); update(root); renderTimeRuler(); }
});

// ===== ОФОРМЛЕНИЕ СХЕМЫ: премиум / классика =====
function setSchemeUI() {
  const btn = document.getElementById('btn-scheme');
  btn.textContent = state.scheme === 'premium' ? '🪵 Классика' : '🎨 Премиум';
}
function setScheme(s) {
  state.scheme = s;
  document.body.classList.toggle('scheme-premium', s === 'premium');
  gLinks.selectAll('.link').remove();
  gNodes.selectAll('.node').remove();
  setSchemeUI();
  update(root);
  saveState();
}
document.getElementById('btn-scheme').addEventListener('click', () =>
  setScheme(state.scheme === 'premium' ? 'classic' : 'premium'));

// ===== Подсказки при наведении (data-tip) =====
const tipTool = document.createElement('div');
tipTool.id = 'btip';
document.body.appendChild(tipTool);
document.addEventListener('mouseover', e => {
  const t = e.target.closest ? e.target.closest('[data-tip]') : null;
  if (!t) return;
  tipTool.textContent = t.dataset.tip;
  tipTool.classList.add('visible');
  const r = t.getBoundingClientRect();
  let x = r.left + r.width / 2 - tipTool.offsetWidth / 2;
  x = Math.max(8, Math.min(x, window.innerWidth - tipTool.offsetWidth - 8));
  tipTool.style.left = x + 'px';
  tipTool.style.top = (r.bottom + 9) + 'px';
});
document.addEventListener('mouseout', e => {
  const from = e.target.closest ? e.target.closest('[data-tip]') : null;
  const to = (e.relatedTarget && e.relatedTarget.closest) ? e.relatedTarget.closest('[data-tip]') : null;
  if (from && from !== to) tipTool.classList.remove('visible');
});

// ===== ПОЛЬЗОВАТЕЛЬСКИЕ ВЕТКИ =====
let uidCounter = 0;
function newUid() { return 'c' + Date.now().toString(36) + (uidCounter++); }

function findCustomRaw(uid) {
  for (const list of Object.values(state.custom)) {
    const hit = (function walk(arr) {
      for (const n of arr) {
        if (n.uid === uid) return n;
        if (n.k) { const deep = walk(n.k); if (deep) return deep; }
      }
      return null;
    })(list);
    if (hit) return hit;
  }
  return null;
}

function removeCustomRaw(uid) {
  for (const [key, list] of Object.entries(state.custom)) {
    const removed = (function walk(arr) {
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].uid === uid) return arr.splice(i, 1);
        if (arr[i].k) { const deep = walk(arr[i].k); if (deep) return deep; }
      }
      return null;
    })(list);
    if (removed) {
      if (!list.length) delete state.custom[key];   // не оставлять пустых ключей
      return true;
    }
  }
  return false;
}

function rebuildAfterEdit(focusId) {
  root = buildTree(true);
  refreshGlobals();
  if (focusId && nodeByKey.has(focusId)) {
    const n = nodeByKey.get(focusId);
    for (let p = n; p; p = p.parent) {
      if (p._children) { p.children = p._children; p._children = null; }
      if (p.data.hasKids && !state.expanded.includes(p.id)) state.expanded.push(p.id);
    }
    selected = n; selectedKey = focusId;
  }
  update(root);
  renderPanel();
  saveState();
}

async function addChildToSelected() {
  if (!selected) return;
  const name = await askText('Новая ветка внутри «' + selected.data.name + '»', 'Моя ветка');
  if (!name) return;
  const trimmed = name.slice(0, 60);
  const siblings = selected.children || selected._children || [];
  let final = trimmed, n = 2;
  while (siblings.some(s => s.data.name === final)) final = trimmed + ' ' + (n++);
  const raw = { n: final, i: '⭐', t: 'добавлено вами', k: [], uid: newUid() };
  if (selected.data.uid) {
    const parentRaw = findCustomRaw(selected.data.uid);
    if (parentRaw) { parentRaw.k = parentRaw.k || []; parentRaw.k.push(raw); }
  } else {
    if (!state.custom[selected.id]) state.custom[selected.id] = [];
    state.custom[selected.id].push(raw);
  }
  rebuildAfterEdit(selected.id + '/' + final);
  showToast('🌱 Ветка «' + final + '» добавлена — стройте дальше!');
}

async function renameSelected() {
  if (!selected || !selected.data.uid) return;
  const name = await askText('Новое название «' + selected.data.name + '»', selected.data.name);
  if (!name || name === selected.data.name) return;
  const raw = findCustomRaw(selected.data.uid);
  if (!raw) return;
  raw.n = name.slice(0, 60);
  const parent = selected.parent;
  const oldId = selected.id;
  state.expanded = state.expanded.filter(x => x !== oldId && !x.startsWith(oldId + '/'));
  rebuildAfterEdit(parent ? parent.id + '/' + raw.n : raw.n);
  showToast('✏ Название обновлено');
}

function deleteSelected() {
  if (!selected || !selected.data.uid) return;
  if (!removeCustomRaw(selected.data.uid)) return;
  const oldId = selected.id;
  state.expanded = state.expanded.filter(x => x !== oldId && !x.startsWith(oldId + '/'));
  selected = null; selectedKey = null;
  panelEl.classList.add('hidden');
  root = buildTree(true);
  refreshGlobals();
  update(root);
  saveState();
  showToast('🗑 Ветка удалена');
}

// модальное окно ввода названия
const askEl = document.createElement('div');
askEl.id = 'ask';
askEl.innerHTML = `
  <div class="ask-box">
    <div class="ask-title" id="ask-title"></div>
    <input id="ask-input" type="text" maxlength="60" autocomplete="off">
    <div class="ask-actions">
      <button class="btn" id="ask-ok">ОК</button>
      <button class="btn" id="ask-cancel">Отмена</button>
    </div>
  </div>`;
document.body.appendChild(askEl);

function askText(title, initial, opts) {
  return new Promise(resolve => {
    const input = document.getElementById('ask-input');
    document.getElementById('ask-title').textContent = title;
    input.value = initial || '';
    input.maxLength = (opts && opts.maxlength) ? opts.maxlength : 60;
    askEl.classList.add('visible');
    setTimeout(() => { input.focus(); input.select(); }, 0);
    const done = val => {
      askEl.classList.remove('visible');
      document.removeEventListener('keydown', onKey, true);
      resolve(val);
    };
    const onKey = e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); done(input.value.trim() || null); }
      if (e.key === 'Escape') { e.preventDefault(); done(null); }
    };
    document.addEventListener('keydown', onKey, true);
    document.getElementById('ask-ok').onclick = () => done(input.value.trim() || null);
    document.getElementById('ask-cancel').onclick = () => done(null);
    askEl.onclick = e => { if (e.target === askEl) done(null); };
  });
}

// ===== АТМОСФЕРА И ПАСХАЛКИ =====
const toastEl = document.createElement('div');
toastEl.id = 'toast';
document.body.appendChild(toastEl);

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('visible');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('visible'), 4500);
}

function burstConfetti(x, y, pool) {
  pool = pool || ['✨', '🧬', '🦠', '🌱', '⭐'];
  for (let i = 0; i < 24; i++) {
    const s = document.createElement('span');
    s.className = 'confetti';
    s.textContent = pool[i % pool.length];
    const ang = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 170;
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
    s.style.setProperty('--dy', (Math.sin(ang) * dist - 90).toFixed(0) + 'px');
    s.style.setProperty('--rot', (Math.random() * 660 - 330).toFixed(0) + 'deg');
    s.style.fontSize = (13 + Math.random() * 15).toFixed(0) + 'px';
    document.body.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
}

function dropConfetti(x) {
  const s = document.createElement('span');
  s.className = 'confetti fall';
  s.textContent = ['🎉', '🎊', '✨', '🧬', '🦠', '🌟'][Math.floor(Math.random() * 6)];
  s.style.left = x + 'px';
  s.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px');
  s.style.animationDuration = (1.7 + Math.random() * 1.5).toFixed(1) + 's';
  document.body.appendChild(s);
  s.addEventListener('animationend', () => s.remove());
}

function confettiRain(ms) {
  const end = Date.now() + ms;
  (function drop() {
    if (Date.now() > end) return;
    dropConfetti(Math.random() * window.innerWidth);
    setTimeout(drop, 180);
  })();
}

function ufoFly() {
  const u = document.createElement('div');
  u.className = 'ufo';
  u.textContent = '🛸';
  document.body.appendChild(u);
  u.addEventListener('animationend', () => u.remove());
}

// пасхалки в поиске
function searchEasterEggs(q) {
  if (!q) return;
  if (q === '42' || q === 'смысл жизни') showToast('🧮 42 — Ответ на Главный Вопрос Жизни, Вселенной и Всего Такого. Дуглас Адамс одобряет');
  if (q.includes('дарвин') || q.includes('darwin')) showToast('🦅 «Ничто в биологии не имеет смысла иначе как в свете эволюции» — Ф. Добжанский');
  if (q === 'уфо' || q === 'нло' || q === 'ufo') { ufoFly(); showToast('🛸 Внеземной таксон не найден, но гипотеза панспермии жива'); }
  if (q.includes('мамонт')) showToast('🦣 Осталось собрать геном из вечной мерзлоты — и мамонт потопает снова');
  if (q.includes('шестое')) showToast('💀 Пять вымираний случились сами. Шестое — единственное, которое можно отменить');
}

// пасхалки на кликах
const seenToasts = {};
function easterClicks(e, d) {
  if (d.data.luca) {
    const now = Date.now();
    easterClicks.t = (easterClicks.t || []).filter(x => now - x < 2500);
    easterClicks.t.push(now);
    if (!seenToasts.luca) { seenToasts.luca = 1; showToast('🦠 LUCA — общий предок всего живого, включая того, кто это читает'); }
    if (easterClicks.t.length >= 5) {
      easterClicks.t = [];
      burstConfetti(e.clientX, e.clientY, ['🦠', '✨', '🧬', '⭐', '🌍', '🔥']);
      showToast('💥 3,8 млрд лет непрерывной жизни — семейный рекорд планеты!');
    }
  }
  if (/sapiens/i.test(d.data.latin) && !seenToasts.sapiens) {
    seenToasts.sapiens = 1;
    showToast('👋 Привет, дальний родственник! Это дерево — твоя семья');
  }
}

// заголовок: клик меняет эмодзи проекта
const TITLE_EMOJI = ['🧬', '🦠', '🌳', '🐙', '🦖', '🐋', '🍄', '👤'];
let titleIdx = 0;
document.querySelector('#toolbar h1').addEventListener('click', () => {
  titleIdx = (titleIdx + 1) % TITLE_EMOJI.length;
  document.querySelector('#toolbar h1').textContent = TITLE_EMOJI[titleIdx] + ' Таксономия жизни';
});

// ===== ПАСХАЛКА: узел выбран + клавиша ↑ = Эволюционный скачок =====
let leapCooldown = 0;
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' && selected && document.activeElement !== searchEl) {
    e.preventDefault();
    if (Date.now() - leapCooldown < 5000) return;
    leapCooldown = Date.now();
    showToast('🚀 Эволюционный скачок! Древо устремилось в будущее');
    burstConfetti(window.innerWidth / 2, window.innerHeight / 2,
      ['🚀', '⬆️', '✨', '🧬', '🌟', '🦠', '🌈']);
    document.body.classList.add('leap');
    setTimeout(() => document.body.classList.remove('leap'), 3200);
  }
});

// ScrollLock — закрепить узел под курсором (или выбранный) на шкале времени
document.addEventListener('keydown', e => {
  if (e.code !== 'ScrollLock' && e.key !== 'ScrollLock') return;
  if (document.activeElement === searchEl) return;
  const target = pointerNode || selected;
  if (!target) { showToast('🧭 Наведите курсор на узел, затем ScrollLock'); return; }
  e.preventDefault();
  if (!state.timeMode) { state.timeMode = true; setTimeUI(); update(root); }
  pinNode(target);
  renderTimeRuler();
  saveState();
});

// Пробел — раскрыть/свернуть узел под курсором (или выбранный)
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.key !== ' ' && e.key !== 'Spacebar') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const el = document.activeElement;
  const tag = el && el.tagName;
  if ((tag && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(tag)) || (el && el.isContentEditable)) return;
  e.preventDefault();
  const d = pointerNode || selected;
  if (!d) { showToast('Пробел — открыть/закрыть узел: наведите курсор на узел'); return; }
  toggleExpand(d);
  focusNode(d);
});

// конами-код -> вечеринка древа
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiSeq = [];
document.addEventListener('keydown', e => {
  konamiSeq.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  konamiSeq = konamiSeq.slice(-10);
  if (KONAMI.every((k, i) => konamiSeq[i] === k)) {
    konamiSeq = [];
    const party = document.body.classList.toggle('party');
    if (party) {
      showToast('🎉 Конами-код принят: ВЕЧЕРИНКА ДРЕВА ЖИЗНИ!');
      confettiRain(2600);
    } else {
      showToast('🧬 Вечеринка окончена. Эволюция продолжается');
    }
  }
});

// живые частицы фона + падающая звезда
(function initParticles() {
  const holder = document.createElement('div');
  holder.id = 'particles';
  document.body.prepend(holder);
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    s.className = 'p-dot';
    s.style.setProperty('--h', Math.floor(Math.random() * 360));
    s.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
    s.style.setProperty('--size', (3 + Math.random() * 5).toFixed(1) + 'px');
    s.style.setProperty('--d', (16 + Math.random() * 24).toFixed(0) + 's');
    s.style.setProperty('--delay', (-Math.random() * 36).toFixed(1) + 's');
    holder.appendChild(s);
  }
  const shoot = document.createElement('span');
  shoot.className = 'p-shoot';
  holder.appendChild(shoot);
})();

// ===== Поиск в интернете (Вики keyless + tavily/firecrawl/tinyfish с CORS *) =====
const searchPanelEl = document.getElementById('search-panel');
const stripHtml = s => { const d = document.createElement('div'); d.innerHTML = s; return d.textContent; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const SEARCH_KEYS = {
  tavily: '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',
  firecrawl: 'fc-751f3b954c064e8880bf4772a6432d25',
  tinyfish: 'sk-tinyfish-uxVUOaMJRv08AOnzmROd5m02RCTf41KW'
};
let lastSearchNode = null;
let searchEngine = 'wikipedia';
async function wikipediaSearch(q) {
  const url = 'https://ru.wikipedia.org/w/api.php?action=query&list=search&srlimit=8&format=json&origin=*&srsearch=' + encodeURIComponent(q);
  const r = await fetch(url);
  const j = await r.json();
  return (j.query && j.query.search) || [];
}
function autoSearchPrompt(d) {
  return d.data.name + ' — описание, среда обитания, интересные факты на русском языке';
}
function currentQuery(d) {
  const inp = document.getElementById('sp-query');
  return (inp && inp.value.trim()) || autoSearchPrompt(d);
}
const PROXY_ENGINES = ['parallel', 'exa', 'liner', 'youcom'];
async function collectResults(engine, q, name, latin) {
  if (engine === 'wikipedia') {
    const [r1, r2] = await Promise.all([latin ? wikipediaSearch(latin) : Promise.resolve([]), wikipediaSearch(name)]);
    const seen = new Map();
    for (const it of [...r1, ...r2]) if (!seen.has(it.title)) seen.set(it.title, it);
    return [...seen.values()].slice(0, 6).map(it => ({ title: it.title, url: 'https://ru.wikipedia.org/wiki/' + encodeURIComponent(it.title), snippet: stripHtml(it.snippet || '') }));
  }
  if (engine === 'tavily') {
    const j = await (await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + SEARCH_KEYS.tavily }, body: JSON.stringify({ query: q, max_results: 6 }) })).json();
    return (j.results || []).map(x => ({ title: x.title || x.url, url: x.url, snippet: x.content || '' }));
  }
  if (engine === 'firecrawl') {
    const j = await (await fetch('https://api.firecrawl.dev/v1/search', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + SEARCH_KEYS.firecrawl }, body: JSON.stringify({ query: q, limit: 6 }) })).json();
    return (j.data || []).map(x => ({ title: x.title || x.url, url: x.url, snippet: x.description || '' }));
  }
  if (engine === 'tinyfish') {
    const j = await (await fetch('https://api.search.tinyfish.ai?query=' + encodeURIComponent(q), { headers: { 'X-API-Key': SEARCH_KEYS.tinyfish } })).json();
    return (j.results || []).map(x => ({ title: x.title || x.url, url: x.url, snippet: x.snippet || '' }));
  }
  if (PROXY_ENGINES.includes(engine)) {
    const j = await (await fetch('http://localhost:8931/api/search?engine=' + engine + '&q=' + encodeURIComponent(q))).json();
    if (j.error) throw new Error(j.error);
    return (j.results || []).map(x => ({ title: x.title, url: x.url, snippet: x.snippet || '' }));
  }
  return [];
}
async function runSearch(d) {
  const res = document.getElementById('sp-results');
  const name = d.data.name, latin = d.data.latin || '';
  const q = currentQuery(d);
  res.innerHTML = '<div class="sp-loading">Поиск…</div>';
  let items;
  try {
    items = await collectResults(searchEngine, q, name, latin);
  } catch (e) {
    const hint = PROXY_ENGINES.includes(searchEngine)
      ? '<br><br>Этот движок идёт через локальный прокси. Запустите его: <code>node search_proxy.js</code>'
      : '';
    res.innerHTML = '<div class="sp-empty">Ошибка: ' + esc(String(e)) + hint + '</div>';
    return;
  }
  if (!items.length) { res.innerHTML = '<div class="sp-empty">Ничего не найдено в этом движке.</div>'; return; }
  res.innerHTML = items.map(it =>
    '<a class="sp-item" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<div class="sp-title">' + esc(it.title) + '</div>' +
      '<div class="sp-snippet">' + esc(it.snippet || '') + '</div>' +
    '</a>').join('');
}

// ===== Мини-статья: все 8 движков → LLM (провайдер/модель из llm_providers.json через прокси) =====
const AGG_ENGINES = ['wikipedia', 'tavily', 'firecrawl', 'tinyfish', 'parallel', 'exa', 'liner', 'youcom'];
const DEFAULT_SYSTEM = 'Ты — научный редактор таксономической энциклопедии. Пишешь строго по-русски, точно по источникам, без выдумок.';
function systemPrompt() {
  const el = document.getElementById('sp-system');
  return (el && el.value.trim()) ? el.value.trim() : DEFAULT_SYSTEM;
}
const DEFAULT_USER_TEMPLATE = 'Составь мини-статью 110–160 слов СТРОГО на русском языке: описание таксона, классификация (отряд/семейство), среда обитания, один интересный факт. Используй ТОЛЬКО источники, относящиеся к этому таксону; нерелевантные (SEO-мусор, реклама, страницы не о нём) полностью игнорируй и не упоминай. Пиши в стиле Неолурк (неолурка) — ироничная энциклопедическая манера с живыми оборотами. Последней строкой напиши «Источники: N, N, …» — номера 2–4 РЕЛЕВАНТНЫХ источников из списка ниже (только номера через запятую, без URL). Ничего сверх этого не пиши.';
function userTemplate() {
  const el = document.getElementById('sp-user');
  return (el && el.value.trim()) ? el.value.trim() : DEFAULT_USER_TEMPLATE;
}
let LLM_LIST = [];   // { id, models: [] } — приходит с прокси: GET /api/llm-providers
// Минимальный фолбэк для выбора, если прокси ещё не запущен (или запущен старый — без /api/llm-providers)
const LLM_FALLBACK = [
  { id: "wandb", models: ["moonshotai/Kimi-K2.7-Code", "zai-org/GLM-5.3-Flash", "deepseek-ai/DeepSeek-V4.1-Flash", "MiniMaxAI/MiniMax-M3", "zai-org/GLM-5.2", "moonshotai/Kimi-K2.6", "meta-llama/Llama-3.3-70B-Instruct", "google/gemma-4-26B-A4B-it", "google/gemma-4-31B-it", "ibm-granite/granite-4.2-8b", "meta-llama/Llama-3.1-8B-Instruct", "openai/gpt-oss-120b", "Qwen/Qwen3.6-35B-A3B", "deepseek-ai/DeepSeek-V3.1", "openai/gpt-oss-20b", "Qwen/Qwen3.8-27B", "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B", "deepseek-ai/DeepSeek-V4-Pro-0813", "deepseek-ai/DeepSeek-V4-Flash-0731", "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B"] },
  { id: "upstage", models: ["solar-pro4", "solar-pro4-260806", "solar-pro3", "solar-pro3-260323", "solar-pro2", "solar-pro2-251215", "solar-mini4", "solar-mini4-260922", "solar-jev", "solar-decide", "solar-decide-flash", "solar-mini", "solar-mini-250422", "syn-pro", "syn-pro-251021"] },
  { id: "impossibl", models: ["openai/gpt-6-sol", "openai/gpt-6-luna", "openai/gpt-5.6-luna", "openai/gpt-5.6-terra", "openai/gpt-5.4", "openai/gpt-5.4-mini", "openai/gpt-5.4-nano", "openai/gpt-5.3-codex", "openai/gpt-5.1", "openai/gpt-5.2", "openai/gpt-5.2-codex", "openai/gpt-5.1-codex", "openai/gpt-5.1-codex-mini", "openai/chat-latest", "openai/gpt-5", "openai/gpt-5-codex", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-4.1", "openai/gpt-4.1-mini", "openai/gpt-4.1-nano", "openai/gpt-4o", "openai/gpt-4o-mini", "openai/gpt-4-turbo", "openai/gpt-3.5-turbo", "openai/o3", "openai/o3-mini", "openai/o4-mini", "openai/o1", "openai/gpt-oss-120b", "openai/gpt-oss-20b", "anthropic/claude-sonnet-5-5", "anthropic/claude-sonnet-5", "anthropic/claude-sonnet-4-6", "anthropic/claude-haiku-4-5", "anthropic/claude-opus-4-5", "anthropic/claude-sonnet-4-5", "google/gemini-3.8-flash", "google/gemini-3.7-flash", "google/gemini-robotics-er-2-preview", "google/gemini-3.6-flash", "google/gemini-3.5-flash", "google/gemini-3.5-flash-lite", "google/gemini-3.1-pro-preview", "google/gemini-3.1-flash-lite", "google/gemini-2.5-pro", "google/gemini-2.5-flash", "google/gemini-2.5-flash-lite", "xai/grok-4.7", "xai/grok-4.6", "xai/grok-4.5", "xai/grok-4.3", "xai/grok-4.20-0309-reasoning", "xai/grok-4.20-0309-non-reasoning", "xai/grok-4.20-multi-agent-0309", "xai/grok-build-0.1", "meta/llama-3.3-70b", "meta/muse-glimmer-30b", "mistral/mistral-large-3", "microsoft/phi-4", "deepseek/deepseek-v4-flash-0731", "deepseek/deepseek-v4-pro-0813", "deepseek/deepseek-v4.1-flash", "deepseek/deepseek-v4-flash", "deepseek/deepseek-v4-pro", "deepseek/deepseek-v3-2", "deepseek/deepseek-v3-2-speciale", "zai/glm-5.3", "zai/glm-5.3-flash", "zai/glm-5.3-flashx", "zai/glm-5.2", "zai/glm-5.1", "zai/glm-5", "zai/glm-5-turbo", "zai/glm-4.7", "zai/glm-4.6", "zai/glm-4.5", "zai/glm-4.5-air", "qwen/qwen3.7-max", "qwen/qwen3.7-plus", "qwen/qwen3.6-flash", "qwen/qwen3.8-max", "qwen/qwen3.8-27b", "qwen/qwen3.8-2.4t-a95b", "xiaomi/mimo-v2.5", "minimaxai/minimax-m3", "tencent/hy3", "thinkingmachines/inkling", "thinkingmachines/inkling-256k", "meta/muse-spark-1.3", "meta/muse-spark-1.3-contributor", "qwen/qwen3.8-flash", "qwen/qwen3.7-flash", "thinkingmachines/inkling-small", "thinkingmachines/inkling-small-256k", "nvidia/nemotron-3-ultra-550b-a55b", "moonshotai/kimi-k2.7-code", "meituan/longcat-2.0", "xiaomi/mimo-v2.5-pro", "anthropic/claude-fable-5", "anthropic/claude-fable-5-1", "anthropic/claude-haiku-5-5", "anthropic/claude-opus-4-6", "anthropic/claude-opus-4-7", "anthropic/claude-opus-4-8", "anthropic/claude-opus-5", "anthropic/claude-opus-5-5", "convaiinnovations/laya", "convaiinnovations/laya-multilingual", "elevenlabs/scribe-v2", "elevenlabs/scribe-v2-medical", "fireworks/ember-1", "google/gemini-3-pro-image", "google/gemini-3.1-flash-image", "google/gemini-3.1-flash-lite-image", "google/gemini-3.1-flash-tts-preview", "google/gemini-3.8-flash-tts", "google/gemini-4-argon", "google/gemini-embedding-2", "google/gemini-nano-banana-2.1", "google/gemma-4-31b", "meta/muse-wonder", "mistral/mistral-large-4", "moonshotai/kimi-k3", "nvidia/nemotron-3.5-lightning", "openai/gpt-5-pro", "openai/gpt-5.4-pro", "openai/gpt-5.5", "openai/gpt-5.5-pro", "openai/gpt-5.6-sol", "openai/gpt-6-astra", "openai/gpt-6-luna-decisions", "openai/gpt-6.1-sol", "openai/gpt-image-2", "openai/gpt-image-2.5-flare", "openai/gpt-image-2.5-sunburst", "openai/gpt-transcribe", "openai/text-embedding-3-large", "openai/text-embedding-3-small", "openai/whisper-large-v3", "openai/whisper-large-v3-turbo", "qwen/qwen3-embedding-8b", "qwen/qwen3-reranker-8b", "qwen/qwen3.6-27b", "stepfun/step-3.7-flash", "stepfun/step-5-preview", "supersoniclabs/julia-1", "tencent/hy4-preview", "typesafe-ai/jev", "typesafe-ai/jev-1.13.0", "typesafe-ai/jev-1.14.0", "typesafe-ai/jev-latest", "xai/grok-stt-1.0", "xai/grok-voice-tts-1.0", "xiaomi/mimo-v2.6-flash", "xiaomi/mimo-v2.6-pro", "zai/glm-5.3-fast"] },
  { id: "coralbricks", models: ["glm-5.3-fp4", "glm-5.3-flash-fp4", "deepseek-v4.1-flash-fast-fp4"] },
  { id: "inception", models: ["mercury-2", "mercury-2.5"] },
  { id: "baseten", models: ["openai/gpt-oss-120b", "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B", "zai-org/GLM-5.2", "deepseek-ai/DeepSeek-V4-Flash-0731", "zai-org/GLM-5.2-Fast", "moonshotai/Kimi-K3", "deepseek-ai/DeepSeek-V4-Pro-0813", "zai-org/GLM-5.3-Flash", "zai-org/GLM-5.3", "zai-org/GLM-5.3-Fast", "deepseek-ai/DeepSeek-V4.1-Flash"] },
  { id: "abliteration", models: ["abliterated-model", "abliterated-model-large", "abliterated-model-large-v2"] },
  { id: "abliteration2", models: ["abliterated-model", "abliterated-model-large", "abliterated-model-large-v2"] },
  { id: "cohere", models: ["command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024", "command-r7b-12-2024"] },
  { id: "gonka", models: ["minimax-m2.7", "deepseek-v4-flash-0731"] },
  { id: "openserv", models: ["claude-haiku-4.5", "claude-sonnet-5", "gemini-2.5-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"] },
  { id: "spacebunny", models: ["stealth/space-bunny-alpha"] },
  { id: "zylo", models: ["deepseek-v4", "nemotron-3.5-lightning", "nemotron-3-omni", "muse-glimmer-30b", "laguna-xs-2.1", "gemma-4", "nemotron-3-nano-30b-a3b", "deepseek-v4-pro", "gpt-oss", "mistral-small-4", "nemotron-3-ultra", "gpt-oss-20b", "qwen-3.5", "step-3.7", "diffusiongemma", "kimi-k3", "qwen3-next-80b", "glm-5.3", "glm-5.3-flash"] },
  { id: "odirouter", models: ["free-qwen3.5-flash", "free-qwen3.5-plus", "free-gemini-2.5-flash", "free-gemini-2.5-pro", "free-gemini-3.1-flash-lite", "free-gemini-3-flash-preview", "free-minimax-m2.5", "free-minimax-m2.7", "free-claude-haiku-4.5", "free-gpt-5.4-mini", "free-vclaude-haiku-4.5", "grok-4.5", "deepseek-v4-pro", "glm-5.3-flash", "glm-5", "glm-5.2", "glm-5.3", "glm-5.1", "kimi-k3", "kimi-k2.5", "kimi-k2.6"] },
  { id: "xkiro", models: ["inclusionai/ling-3.0-flash-sante:free", "qwen/qwen3.7-flash:free", "dots-studio/dots-3-note-preview:free", "qwen/qwen3.6-27b:free", "qwen/qwen3.5-plus:free", "minimax/minimax-m2.7:free", "qwen/qwen3.5-omni-plus:free", "minimax/minimax-m2.1:free", "minimax/minimax-m2.7-highspeed:free", "minimax/minimax-m2.5:free", "qwen/qwen3-vl-plus:free", "qwen/qwen3-omni-flash:free", "minimax/minimax-m3:free", "minimax/minimax-m2.5-highspeed:free", "minimax/minimax-m2.1-highspeed:free", "minimax/minimax-m2:free", "qwen/qwen3.7-max:free", "qwen/qwen3.6-plus:free", "qwen/qwen3-max:free", "qwen/qwen3.8-omni-flash:free", "qwen/qwen3.8-max:free", "qwen/qwen3.7-plus:free", "qwen/qwen3.5-omni-flash:free", "qwen/qwen3.6-max-preview:free", "qwen/qwen3.6-35b-a3b:free", "qwen/qwen3.5-flash:free", "qwen/qwen3.5-397b-a17b:free", "qwen/qwen-plus-2025-07-28:free", "qwen/qwen3-coder-plus:free", "cohere/command-r7b-12-2024", "cohere/aya-expanse-32b", "sensenova/sensenova-6.7-flash-lite", "cohere/command-a", "cohere/aya-vision-32b", "mistralai/mistral-small-2603", "mistralai/ministral-3b", "sensenova/sensenova-6.8-flash-lite", "cohere/command-r-plus-08-2024", "cohere/north-small-translate", "mistralai/mistral-medium-3.5", "mistralai/devstral-medium", "mistralai/mistral-large-2512", "mistralai/codestral-2508", "mistralai/ministral-14b", "mistralai/ministral-8b", "cohere/north-mini-code", "cohere/tiny-aya-earth", "cohere/tiny-aya-water", "cohere/command-r-08-2024", "cohere/command-a-plus", "cohere/command-a-reasoning", "cohere/command-a-vision", "cohere/command-a-translate", "cohere/tiny-aya-global", "cohere/tiny-aya-fire"] },
  { id: "fastrouter", models: ["fastrouter/auto", "anthropic/claude-fable-5.1", "openai/gpt-6-luna", "anthropic/claude-opus-5.5", "anthropic/claude-sonnet-5", "anthropic/claude-haiku-4.5", "google/gemini-3.8-flash", "x-ai/grok-4.7", "openai/gpt-5.3-codex", "deepseek/deepseek-v4.1-flash", "anthropic/claude-fable-5", "openai/gpt-6-sol", "openai/gpt-6-astra", "anthropic/claude-opus-5", "anthropic/claude-opus-4.8", "anthropic/claude-opus-4.7", "anthropic/claude-sonnet-4.6", "anthropic/claude-4.5-sonnet", "google/gemini-3.7-flash", "google/gemini-3.6-flash", "google/gemini-3.5-flash-lite", "x-ai/grok-4.6", "x-ai/grok-4.5", "moonshotai/kimi-k2.7-code", "moonshotai/kimi-k2.6", "moonshotai/kimi-k2.5", "deepseek/deepseek-v4-flash", "deepseek/deepseek-v4-pro", "deepseek/deepseek-v3.2", "Qwen/Qwen2.5-72B-Instruct", "Qwen/Qwen3-14B", "Qwen/Qwen3-30B-A3B", "anthropic/claude-opus-4.5", "anthropic/claude-opus-4.6", "deepseek/deepseek-v3.1", "google/gemini-2.5-flash", "google/gemini-2.5-pro", "google/gemini-3-flash-preview", "google/gemini-3.1-pro-preview", "google/gemini-3.5-flash", "google/gemma-4-26b-a4b-it", "google/gemma-4-31b-it", "google/gemma4-26b:free", "meta-llama/llama-3.1-8b-instant", "meta-llama/llama-4-scout-17b-16e-instruct", "meta/muse-spark-1.1", "meta/muse-spark-1.2", "minimax/minimax-m2.5", "minimax/minimax-m2.5-highspeed", "minimax/minimax-m2.7", "minimax/minimax-m2.7-highspeed", "minimax/minimax-m3", "mistralai/Mistral-Nemo-Instruct-2407", "mistralai/Mistral-Small-24B-Instruct-2501", "nvidia/nemotron-3-nano-30b:free", "nvidia/nemotron-3-super:free", "openai/gpt-3.5-turbo", "openai/gpt-3.5-turbo-0125", "openai/gpt-3.5-turbo-1106", "openai/gpt-3.5-turbo-16k", "openai/gpt-4", "openai/gpt-4-turbo", "openai/gpt-4.1", "openai/gpt-4.1-mini", "openai/gpt-4.1-nano", "openai/gpt-4o", "openai/gpt-4o-2024-05-13", "openai/gpt-4o-2024-08-06", "openai/gpt-4o-2024-11-20", "openai/gpt-4o-mini", "openai/gpt-4o-mini-2024-07-18", "openai/gpt-5", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-5.1", "openai/gpt-5.2", "openai/gpt-5.4", "openai/gpt-5.4-mini", "openai/gpt-5.4-nano", "openai/gpt-5.5", "openai/gpt-5.6-luna", "openai/gpt-5.6-sol", "openai/gpt-5.6-terra", "openai/gpt-oss-120b", "openai/gpt-oss-120b:free", "openai/gpt-oss-20b", "openai/gpt-oss-20b:free", "openai/o1", "openai/o3", "openai/o3-mini", "openai/o3-mini-high", "openai/o4-mini", "openai/o4-mini-high", "perplexity/sonar", "perplexity/sonar-deep-research", "perplexity/sonar-pro", "perplexity/sonar-reasoning-pro", "qwen/qwen3-32b", "qwen/qwen3.8-27b", "qwen/qwen3.8-max", "sarvam/sarvam-105b", "sarvam/sarvam-105b:free", "x-ai/grok-3-beta", "x-ai/grok-3-mini-beta", "x-ai/grok-4.20-beta", "x-ai/grok-4.3", "x-ai/grok-build-0.1", "z-ai/glm-4.6", "z-ai/glm-4.7", "z-ai/glm-5", "z-ai/glm-5.1", "z-ai/glm-5.2", "z-ai/glm-5.3", "z-ai/glm-5.3-flash", "z-ai/glm-5.3-flashx"] },
  { id: "eirouter", models: ["claude-fable-5-1", "claude-fable-5", "claude-opus-5-5", "claude-opus-5", "claude-opus-4-8", "claude-opus-4-7", "claude-opus-4-6", "claude-sonnet-5-5", "claude-sonnet-5", "claude-sonnet-4-6", "claude-sonnet-4-5-20250929", "claude-haiku-4-5-20251001"] },
  { id: "apodex", models: ["apodex-1.1-mini", "apodex-1.1"] },
  { id: "tokenharbor", models: ["deepseek-v4-flash:free", "deepseek-v4.1-flash:free", "qwen3.8-flash:free", "mimo-v2.6-flash:free", "mimo-v2.5:free"] },
  { id: "auriko", models: ["glm-4.7-flash", "glm-4.5-flash", "gemma-4-26b-a4b-it", "gpt-6-luna", "gpt-5-nano-2025-08-07", "gpt-5.6-luna", "gpt-5.4-nano-2026-03-17", "deepseek-v4-flash", "deepseek-v4.1-flash", "qwen-3.8-flash", "glm-5.3-flash", "gpt-oss-120b", "minimax-m3", "kimi-k2.6", "grok-4.3", "kimi-k3", "claude-haiku-4-5-20251001", "claude-sonnet-5", "claude-opus-5-5", "claude-fable-5-1", "gemini-2.5-flash-lite", "gemini-3.8-flash"] },
  { id: "mixroute", models: ["gpt-4.1-nano", "gpt-4.1-mini", "gpt-4.1", "deepseek-v4-flash", "gemini-2.5-flash", "gemini-3.5-flash-lite"] },
  { id: "bynara", models: ["space-bunny-alpha-bynara", "agnes-3-flash", "agnes-2.5-flash"] },
  { id: "google", models: ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-pro", "gemini-3.1-pro-preview", "gemini-flash-lite-latest"] },
  { id: "corvex", models: ["zai-org/GLM-5.3", "deepseek-ai/DeepSeek-V4-Flash-0731"] }
];

function llmSel() {
  const provEl = document.getElementById('sp-llm-provider');
  const modelEl = document.getElementById('sp-llm-model');
  const rEl = document.getElementById('sp-llm-reasoning');
  const prov = (provEl && provEl.value) ? provEl.value : 'bynara';
  const model = (modelEl && modelEl.value) ? modelEl.value : '';
  const reasoning = (rEl && rEl.value) ? rEl.value : '';
  return { prov, model, reasoning };
}

function updateLlmNote() {
  const note = document.getElementById('sp-llm-note');
  if (note) note.textContent = llmSel().model || '';
}

function saveLlmChoice() {
  const s = llmSel();
  localStorage.setItem('taxonomy.llmProvider', s.prov);
  if (s.model) localStorage.setItem('taxonomy.llmModel', s.model);
  localStorage.setItem('taxonomy.llmReasoning', s.reasoning || '');
  updateLlmNote();
}

function fillLlmProviderSelect(providers) {
  const provEl = document.getElementById('sp-llm-provider');
  const modelEl = document.getElementById('sp-llm-model');
  if (!provEl || !modelEl) return;
  const savedProv = localStorage.getItem('taxonomy.llmProvider');
  const savedModel = localStorage.getItem('taxonomy.llmModel');
  provEl.innerHTML = providers.map(p => '<option value="' + p.id + '">' + p.id + '</option>').join('');
  if (savedProv && providers.some(p => p.id === savedProv)) provEl.value = savedProv;
  const fillModels = () => {
    const p = providers.find(x => x.id === provEl.value);
    const models = (p && p.models) || [];
    modelEl.innerHTML = models.map(m => '<option value="' + m + '">' + m + '</option>').join('');
    if (savedModel && models.indexOf(savedModel) >= 0) modelEl.value = savedModel;
    updateLlmNote();
    updateReasoningSelect();
  };
  fillModels();
  provEl.onchange = () => { fillModels(); saveLlmChoice(); };
  modelEl.onchange = () => { saveLlmChoice(); updateReasoningSelect(); };
  updateLlmNote();
}

async function loadLlmProviders() {
  try {
    const r = await fetch('http://localhost:8931/api/llm-providers');
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    if (j.providers && j.providers.length) { LLM_LIST = j.providers; fillLlmProviderSelect(j.providers); return; }
  } catch (e) { /* прокси недоступен/устарел — фолбэк ниже */ }
  LLM_LIST = LLM_FALLBACK;
  fillLlmProviderSelect(LLM_FALLBACK);
}

async function refreshModels() {
  const provEl = document.getElementById('sp-llm-provider');
  const prov = (provEl && provEl.value) ? provEl.value : '';
  if (!prov) { showToast('Сначала выберите провайдера'); return; }
  const note = document.getElementById('sp-llm-note');
  if (note) note.textContent = 'обновляю…';
  try {
    const r = await fetch('http://localhost:8931/api/models?provider=' + encodeURIComponent(prov));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    const models = j.models || [];
    if (!models.length) throw new Error('пустой список моделей');
    const src = (LLM_LIST && LLM_LIST.length) ? LLM_LIST : LLM_FALLBACK;
    const p = src.find(x => x.id === prov);
    if (p) p.models = models;
    const modelEl = document.getElementById('sp-llm-model');
    if (modelEl) {
      const saved = modelEl.value;
      modelEl.innerHTML = models.map(m => '<option value="' + m + '">' + m + '</option>').join('');
      if (saved && models.indexOf(saved) >= 0) modelEl.value = saved;
    }
    updateLlmNote();
    updateReasoningSelect();
    showToast('⟳ Моделей у ' + prov + ': ' + models.length);
  } catch (e) {
    updateLlmNote();
    const msg = /404|405/.test(String(e))
      ? 'Прокси устарел (нет /api/models) — перезапустите его: Ctrl+C в окне прокси, затем node search_proxy.js'
      : 'Не удалось обновить модели (' + prov + '): ' + e.message;
    showToast(msg);
  }
}

// Показать/скрыть селектор reasoning по метаданным models.dev для выбранной модели.
// models.dev отдаёт два типа: "effort" (уровни low/medium/...) и "toggle" (вкл/выкл).
// Если модели нет в каталоге — показываем стандартные уровни каталога (catalogLevels).
let llmReasoningKind = '';   // 'effort' | 'toggle' | ''
async function updateReasoningSelect() {
  const rEl = document.getElementById('sp-llm-reasoning');
  if (!rEl) return;
  const s = llmSel();
  if (!s.prov || !s.model) { rEl.style.display = 'none'; llmReasoningKind = ''; return; }
  try {
    const r = await fetch('http://localhost:8931/api/model-meta?provider=' + encodeURIComponent(s.prov) + '&model=' + encodeURIComponent(s.model));
    const j = await r.json();
    const m = j.meta;
    let labels, kind;
    if (m && m.reasoning) {
      const eff = (m.reasoning_options || []).find(o => o.type === 'effort');
      if (eff && eff.values && eff.values.length) { kind = 'effort'; labels = eff.values; }
      else { kind = 'toggle'; labels = ['on']; }
    } else if (!m) {
      // модели нет в каталоге — даём стандартные уровни из каталога models.dev
      kind = 'effort';
      labels = (j.catalogLevels && j.catalogLevels.length) ? j.catalogLevels : ['low', 'medium', 'high'];
    } else {
      // каталог явно говорит: у модели нет reasoning — селектор не показываем
      rEl.style.display = 'none'; llmReasoningKind = ''; return;
    }
    const saved = localStorage.getItem('taxonomy.llmReasoning');
    rEl.innerHTML = ['', ...labels].map(v => '<option value="' + v + '">' + (v === '' ? 'без reasoning' : (v === 'on' ? 'reasoning вкл' : v)) + '</option>').join('');
    if (saved && labels.indexOf(saved) >= 0) rEl.value = saved;
    rEl.style.display = 'inline-block';
    rEl.onchange = saveLlmChoice;
  } catch (e) {
    rEl.style.display = 'none';
    llmReasoningKind = '';
  }
}
function spLoading(html) { document.getElementById('sp-results').innerHTML = '<div class="sp-loading">' + html + '</div>'; }
function mdLite(t) {
  return esc(t).split(/\n{2,}/).map(p => {
    let s = p.split('\n').map(x => x.trim()).filter(Boolean).join('<br>');
    s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return '<p>' + s + '</p>';
  }).join('');
}
async function aggregateSearch(d, engines) {
  const res = document.getElementById('sp-results');
  const name = d.data.name, latin = d.data.latin || '';
  const q = currentQuery(d);
  const list = (engines && engines.length) ? engines : AGG_ENGINES;
  spLoading('🤖 Собираю ответы ' + list.length + ' движков…');
  const settled = await Promise.allSettled(list.map(e => collectResults(e, q, name, latin)));
  const collected = [];
  let ok = 0;
  settled.forEach((s, i) => {
    if (s.status === 'fulfilled' && s.value && s.value.length) { ok++; collected.push({ engine: list[i], items: s.value.slice(0, 4) }); }
  });
  if (!ok) {
    res.innerHTML = '<div class="sp-empty">Ни один движок не ответил. Прямые (Вики/tavily/firecrawl/tinyfish) должны работать всегда; parallel/exa/liner/you.com и «🤖 Сводка» требуют прокси — запустите: <code>node search_proxy.js</code></div>';
    return;
  }
  spLoading('✍ ' + llmSel().prov + ' · ' + llmSel().model + ' пишет мини-статью — отвечало ' + ok + '/8…');
  // пронумерованный список уникальных источников — LLM отберёт релевантные
  const seen = new Map();
  const uniq = collected.flatMap(c => c.items.map(it => ({ it, eng: c.engine })))
    .filter(x => { if (seen.has(x.it.url)) return false; seen.set(x.it.url, 1); return true; })
    .slice(0, 24);
  const lines = uniq.map((x, i) =>
    '[' + (i + 1) + '] (' + x.eng + ') ' + x.it.title + ' | ' + x.it.url +
    (x.it.snippet ? '\n    ' + x.it.snippet.replace(/\s+/g, ' ').slice(0, 180) : ''));
  const prompt = 'Таксон: ' + name + (latin ? ' (' + latin + ')' : '') + '\n' +
    userTemplate() + '\n\nИсточники:\n' + lines.join('\n');
  try {
    const sel = llmSel();
    const reqBody = {
      provider: sel.prov,
      model: sel.model,
      messages: [
        { role: 'system', content: systemPrompt() },
        { role: 'user', content: prompt }
      ]
    };
    if (sel.reasoning) {
      if (llmReasoningKind === 'toggle') reqBody.reasoning = true;
      else reqBody.reasoning_effort = sel.reasoning;
    }
    const j = await (await fetch('http://localhost:8931/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqBody)
    })).json();
    if (j.error) throw new Error(j.error);
    const text = j && j.text;
    if (!text) throw new Error('пустой ответ LLM');
    // статья — без служебной строки «Источники:»
    const body = text.replace(/Источники\s*[:：][^\n]*/gi, '').trim();
    // источники, отобранные LLM-ом: номера, затем URL (если модель вписала их)
    let cited = [];
    const m = text.match(/Источники\s*[:：]([^\n]+)/i);
    if (m) {
      const nums = [...new Set((m[1].match(/\d+/g) || []).map(n => parseInt(n, 10)))];
      cited = nums.map(n => uniq[n - 1]).filter(Boolean);
      if (!cited.length) {
        const urls = (m[1].match(/https?:\/\/\S+/g) || []).map(u => u.replace(/[).,;]+$/, ''));
        cited = uniq.filter(x => urls.some(u => x.it.url.startsWith(u) || u.startsWith(x.it.url)));
      }
    }
    // фолбэк: без внятной строки источников — только совпадения по ключевым словам таксона
    if (!cited.length) {
      const nm = name.toLowerCase(), lat = (latin || '').toLowerCase();
      const kw = nm.split(/[\s—-]+/).filter(w => w.length > 3);
      cited = uniq.filter(x => {
        const t = (x.it.title + ' ' + (x.it.snippet || '')).toLowerCase();
        return t.includes(nm) || (lat && t.includes(lat)) || kw.some(w => t.includes(w));
      }).slice(0, 4);
    } else {
      cited = cited.slice(0, 6);
    }
    res.innerHTML =
      '<div class="sp-article">' + mdLite(body) + '</div>' +
      '<div class="sp-sources-title">Источники · ответило ' + ok + '/8 движков · ' + esc(sel.prov) + (j.model ? ' · ' + esc(j.model) : '') + '</div>' +
      cited.map(({ it, eng }) =>
        '<a class="sp-item" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="sp-title">' + esc(it.title) + ' <span class="sp-eng-tag">' + esc(eng) + '</span></div>' +
          '<div class="sp-snippet">' + esc((it.snippet || '').slice(0, 160)) + '</div>' +
        '</a>').join('');
  } catch (e) {
    res.innerHTML = '<div class="sp-empty">Ошибка мини-статьи: ' + esc(String(e)) + '<br><br>Проверьте прокси: <code>node search_proxy.js</code> (порт 8931)</div>';
  }
}
function openSearch(d) {
  if (!d) return;
  lastSearchNode = d;
  searchPanelEl.classList.remove('hidden');
  restorePanelStyle(); // вернуть сохранённый размер/позицию окна
  loadLlmProviders(); // подтянуть провайдеров свежим списком (если прокси появился позже)
  setLlmVisible(searchEngine === 'aggregate');  // LLM-панель (провайдер/модели/reasoning) — только на «Сводке»
  setWriteVisible(searchEngine === 'aggregate'); // «Написать» — только на «Сводке»
  setSearchVisible(searchEngine !== 'aggregate'); // «Найти» — для одиночных движков
  document.getElementById('sp-title').textContent = 'Поиск: ' + d.data.name;
  document.getElementById('sp-query').value = autoSearchPrompt(d);
  updateDeepLinks();
  document.getElementById('sp-results').innerHTML = '<div class="sp-empty">Введите запрос, выберите движок и нажмите <b>🔍 Найти</b>.</div>';
}
function updateDeepLinks() {
  if (!lastSearchNode) return;
  const q = document.getElementById('sp-query').value.trim() || autoSearchPrompt(lastSearchNode);
  const name = (lastSearchNode && lastSearchNode.data.name) || q;
  const latin = (lastSearchNode && lastSearchNode.data.latin) || '';
  document.getElementById('sp-google').href = 'https://www.google.com/search?q=' + encodeURIComponent(q);
  document.getElementById('sp-perplexity').href = 'https://www.perplexity.ai/search?q=' + encodeURIComponent('Подробно расскажи про ' + name + (latin ? ' (' + latin + ')' : '') + ': ' + q);
}

// ===== Встроенный чат (Celeris-1, OpenAI-совместимый, CORS *) =====
const CELERIS_URL = 'https://inference.celeris.ai/celeris-1/v1/chat/completions';
const CELERIS_DEFAULT_KEY = 'ck_jLydgO8Z5dbmjxyUAUKB3yDh3FlClNEsTkqPsJUcikM';
const chatPanelEl = document.getElementById('chat-panel');
const chatSystem = { role: 'system', content: 'Ты — научный ассистент по биологии и таксономии. Отвечай на русском, по делу, 2–4 предложения.' };
let chatHistory = [];
let chatBusy = false;
function chatKey() { return localStorage.getItem('taxonomy.celerisKey') || CELERIS_DEFAULT_KEY; }
function addChatMsg(role, text) {
  const box = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}
async function sendChatMessage() {
  if (chatBusy) return;
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addChatMsg('user', text);
  let ctx = '';
  if (selected) ctx = 'Выбранный таксон: ' + selected.data.name + (selected.data.latin ? ' (' + selected.data.latin + ')' : '') + '. ';
  chatBusy = true;
  const typing = addChatMsg('assistant', '…');
  typing.classList.add('typing');
  try {
    const r = await fetch(CELERIS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + chatKey() },
      body: JSON.stringify({ model: 'celeris-1', messages: [chatSystem, ...chatHistory.slice(-10), { role: 'user', content: ctx + text }], max_tokens: 600, temperature: 0, seed: 7 })
    });
    const data = await r.json();
    typing.remove();
    const reply = (data.choices && data.choices[0].message.content) || ('Ошибка: ' + esc(JSON.stringify(data)).slice(0, 220));
    chatHistory.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
    if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
    addChatMsg('assistant', reply);
  } catch (e) {
    typing.remove();
    addChatMsg('assistant', 'Сетевая ошибка: ' + esc(String(e)));
  }
  chatBusy = false;
}
document.getElementById('btn-chat').addEventListener('click', () => {
  chatPanelEl.classList.toggle('hidden');
  if (!chatPanelEl.classList.contains('hidden')) setTimeout(() => document.getElementById('chat-input').focus(), 60);
});
document.getElementById('cp-close').addEventListener('click', () => chatPanelEl.classList.add('hidden'));
document.getElementById('chat-send').addEventListener('click', sendChatMessage);
document.getElementById('chat-input').addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage(); });
document.getElementById('chat-key').addEventListener('change', function () {
  if (this.value.trim()) localStorage.setItem('taxonomy.celerisKey', this.value.trim());
  else localStorage.removeItem('taxonomy.celerisKey');
});
document.getElementById('p-search').addEventListener('click', () => { if (selected) openSearch(selected); });
document.getElementById('sp-close').addEventListener('click', () => searchPanelEl.classList.add('hidden'));
// Кнопка «Написать» в режиме «Сводка»: LLM стартует ТОЛЬКО по команде, а не сразу при выборе движка
function setWriteVisible(on) {
  const w = document.getElementById('sp-write');
  if (w) w.style.display = on ? '' : 'none';
}
function setLlmVisible(on) {
  const el = document.getElementById('sp-llm-row');
  if (el) el.classList.toggle('visible', on);
}
function setSearchVisible(on) {
  const el = document.getElementById('sp-search');
  if (el) el.style.display = on ? '' : 'none';
}
function aggReady() {
  setWriteVisible(true);
  setLlmVisible(true);
  const res = document.getElementById('sp-results');
  res.innerHTML = '<div class="sp-empty">🤖 Режим «Сводка»: отредактируйте запрос выше — по нему соберутся ответы ' + AGG_ENGINES.length + ' движков. Затем нажмите <b>✍ Написать</b>, чтобы LLM написал мини-статью.</div>';
}

document.getElementById('sp-query').addEventListener('input', updateDeepLinks);
document.getElementById('sp-query').addEventListener('keydown', e => {
  if (e.key === 'Enter' && lastSearchNode) { e.preventDefault(); searchNow(); }
});
document.getElementById('sp-write').addEventListener('click', () => {
  if (!lastSearchNode) return;
  if (searchEngine === 'aggregate') aggregateSearch(lastSearchNode);
  else aggregateSearch(lastSearchNode, [searchEngine]);
});

function searchNow() {
  if (!lastSearchNode) return;
  if (searchEngine === 'aggregate') aggregateSearch(lastSearchNode);
  else runSearch(lastSearchNode);
}
document.getElementById('sp-search').addEventListener('click', searchNow);

// Смена токена провайдера прямо из окна (сохраняется в llm_providers.json на сервере)
document.getElementById('sp-key').addEventListener('click', async () => {
  const prov = llmSel().prov;
  if (!prov) { showToast('Сначала выберите провайдера'); return; }
  let masked = '(неизвестно)';
  try {
    const r = await fetch('http://localhost:8931/api/key-info?provider=' + encodeURIComponent(prov));
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    masked = j.masked || '(нет)';
  } catch (e) { /* прокси недоступен */ }
  const key = await askText('🔑 Новый токен для «' + prov + '» — сейчас: ' + masked, '', { maxlength: 300 });
  if (!key) return;
  try {
    const r = await fetch('http://localhost:8931/api/set-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: prov, key })
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    // сразу проверим ключ живым запросом списка моделей
    try {
      const v = await fetch('http://localhost:8931/api/models?provider=' + encodeURIComponent(prov));
      const vj = await v.json();
      if (!v.error && vj.models && vj.models.length) showToast('🔑 Токен сохранён и работает: моделей ' + vj.models.length);
      else showToast('🔑 Токен сохранён, но проверка не прошла');
    } catch (e2) {
      showToast('🔑 Токен сохранён (проверка недоступна)');
    }
  } catch (e) {
    showToast('Не удалось сохранить токен: ' + e.message);
  }
});
document.getElementById('sp-models-refresh').addEventListener('click', refreshModels);

// Системный промт: редактируемое поле (скрыто по умолчанию), кнопка-тумблер + сохранение
(function initSystemPrompt() {
  const el = document.getElementById('sp-system');
  const btn = document.getElementById('sp-system-toggle');
  if (!el || !btn) return;
  el.value = localStorage.getItem('taxonomy.llmSystemPrompt') || DEFAULT_SYSTEM;
  btn.addEventListener('click', () => {
    const willShow = el.style.display === 'none';
    el.style.display = willShow ? '' : 'none';
    btn.textContent = '⚙ Системный промт ' + (willShow ? '▾' : '▸');
  });
  el.addEventListener('input', () => localStorage.setItem('taxonomy.llmSystemPrompt', el.value));
})();

// Шаблон пользовательского промта (мини-статьи): редактируемый и сворачиваемый
(function initUserPrompt() {
  const el = document.getElementById('sp-user');
  const btn = document.getElementById('sp-user-toggle');
  if (!el || !btn) return;
  el.value = localStorage.getItem('taxonomy.llmUserTemplate') || DEFAULT_USER_TEMPLATE;
  btn.addEventListener('click', () => {
    const willShow = el.style.display === 'none';
    el.style.display = willShow ? '' : 'none';
    btn.textContent = '📝 Промт статьи ' + (willShow ? '▾' : '▸');
  });
  el.addEventListener('input', () => localStorage.setItem('taxonomy.llmUserTemplate', el.value));
})();
document.querySelectorAll('#sp-engines .sp-engine').forEach(b => {
  b.addEventListener('click', () => {
    const eng = b.dataset.eng;
    searchEngine = eng;
    document.querySelectorAll('#sp-engines .sp-engine').forEach(x => x.classList.toggle('active', x === b));
    setWriteVisible(eng === 'aggregate');
    setLlmVisible(eng === 'aggregate');
    setSearchVisible(eng !== 'aggregate');
    const res = document.getElementById('sp-results');
    if (res && res.querySelector('.sp-empty')) {
      res.innerHTML = eng === 'aggregate'
        ? '<div class="sp-empty">🤖 Режим «Сводка»: отредактируйте запрос и нажмите <b>✍ Написать</b>.</div>'
        : '<div class="sp-empty">Введите запрос и нажмите <b>🔍 Найти</b>.</div>';
    }
  });
});
loadLlmProviders();

// ===== Кнопка прокси поисковиков (🔌) — статус + ручной запуск =====
// Нижняя граница «шапки» (тулбар + панель тегов) — для плавающих окон, чтобы шапка их не перекрывала
function headerBottom() {
  const tb = document.getElementById('toolbar');
  const tag = document.getElementById('tagbar');
  let bottom = 0;
  if (tb) bottom = Math.max(bottom, tb.getBoundingClientRect().bottom);
  if (tag && tag.offsetHeight) bottom = Math.max(bottom, tag.getBoundingClientRect().bottom);
  return Math.max(64, Math.round(bottom + 8));
}

(function initProxyButton() {
  const btn = document.getElementById('btn-proxy');
  const pop = document.getElementById('proxy-pop');
  const st = document.getElementById('pp-status');
  const bat = document.getElementById('pp-bat');
  const stop = document.getElementById('pp-stop');
  const cmd = 'cd /d "C:\\Users\\User\\Desktop\\taxonomy" && node search_proxy.js';
  async function check() {
    let up = false, engines = [];
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 3500);
      const r = await fetch('http://localhost:8931/health', { signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json();
      up = r.ok && !!j.ok;
      engines = j.engines || [];
    } catch (e) { /* прокси не отвечает */ }
    btn.classList.toggle('up', up);
    btn.classList.toggle('down', !up);
    const tip = up ? 'Прокси поисковиков: работает ✅ (порт 8931)' : 'Прокси поисковиков: не запущен ❌ — кликните для запуска';
    btn.dataset.tip = tip; btn.title = tip;
    if (up) {
      st.innerHTML = '✅ Работает · движки: ' + (engines.join(', ') || '—') + ' · мини-статьи: 24 LLM-провайдера';
      bat.style.display = 'none';
      stop.style.display = '';
    } else {
      st.innerHTML = '❌ Не запущен — без него не работают parallel, exa, liner, you.com и «🤖 Сводка».<br>Прямые движки (Вики, tavily, firecrawl, tinyfish) и чат работают всегда.';
      bat.style.display = '';
      stop.style.display = 'none';
    }
    return up;
  }
  btn.addEventListener('click', () => {
    pop.classList.toggle('hidden');
    if (!pop.classList.contains('hidden')) pop.style.top = headerBottom() + 'px';
    check();
  });
  document.getElementById('pp-close').addEventListener('click', () => pop.classList.add('hidden'));
  document.getElementById('pp-refresh').addEventListener('click', check);
  document.getElementById('pp-stop').addEventListener('click', async () => {
    try { await fetch('http://localhost:8931/api/stop', { method: 'POST' }); showToast('⏹ Прокси остановлен'); }
    catch (e) { showToast('⏹ Прокси не запущен'); }
    setTimeout(check, 400);
  });
  document.getElementById('pp-copy').addEventListener('click', function () {
    copyText(cmd, this);
    showToast('Команда скопирована — вставьте её в PowerShell (Win+X → «Терминал»).');
  });
  check();
  setInterval(check, 15000); // статус обновится сам, как только прокси запустят
})();

// ===== Перетаскивание окна поиска (за шапку) =====
// Запоминание размера/позиции окна поиска (localStorage)
const SP_STYLE_KEY = 'taxonomy.spPanelStyle';
function savePanelStyle() {
  const p = document.getElementById('search-panel');
  if (!p) return;
  const st = {};
  ['left','top','transform','width','height','maxWidth','maxHeight'].forEach(k => {
    const v = p.style[k];
    if (v) st[k] = v;
  });
  try { localStorage.setItem(SP_STYLE_KEY, JSON.stringify(st)); } catch (e) {}
}
function clearPanelStyle() {
  try { localStorage.removeItem(SP_STYLE_KEY); } catch (e) {}
}
function restorePanelStyle() {
  try {
    const st = JSON.parse(localStorage.getItem(SP_STYLE_KEY) || 'null');
    if (!st || !Object.keys(st).length) return;
    const p = document.getElementById('search-panel');
    if (st.left) { const x = parseFloat(st.left); if (isFinite(x)) st.left = Math.max(8, Math.min(x, window.innerWidth - 120)) + 'px'; }
    if (st.top) { const y = parseFloat(st.top); if (isFinite(y)) st.top = Math.max(8, Math.min(y, window.innerHeight - 80)) + 'px'; }
    Object.keys(st).forEach(k => { p.style[k] = st[k]; });
  } catch (e) {}
}

(function initSearchDrag() {
  const panel = document.getElementById('search-panel');
  const handle = document.querySelector('#search-panel .sp-head');
  if (!panel || !handle) return;
  let drag = null;
  const stop = () => { drag = null; handle.style.cursor = 'grab'; savePanelStyle(); };
  handle.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;          // не тащить с кнопки-закрытия
    drag = { sx: e.clientX, sy: e.clientY, r: panel.getBoundingClientRect() };
    handle.style.cursor = 'grabbing';
    panel.style.left = drag.r.left + 'px';           // снять центрирование и зафиксировать позицию
    panel.style.top = drag.r.top + 'px';
    panel.style.transform = 'none';
    if (handle.setPointerCapture) { try { handle.setPointerCapture(e.pointerId); } catch (_) {} }
    e.preventDefault();
  });
  handle.addEventListener('pointermove', e => {
    if (!drag) return;
    panel.style.left = (drag.r.left + (e.clientX - drag.sx)) + 'px';
    panel.style.top = (drag.r.top + (e.clientY - drag.sy)) + 'px';
  });
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);
})();

// Растягивание окна поиска за нижний-правый уголок
(function initSearchResize() {
  const panel = document.getElementById('search-panel');
  const handle = document.getElementById('sp-resize');
  if (!panel || !handle) return;
  let rz = null;
  const stop = () => { rz = null; savePanelStyle(); };
  handle.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    const r = panel.getBoundingClientRect();
    rz = { sx: e.clientX, sy: e.clientY, w: r.width, h: r.height };
    // снять центрирование и ограничения — растягиваем свободно
    panel.style.left = r.left + 'px';
    panel.style.top = r.top + 'px';
    panel.style.transform = 'none';
    panel.style.width = r.width + 'px';
    panel.style.height = r.height + 'px';
    panel.style.maxWidth = 'none';
    panel.style.maxHeight = 'none';
    if (handle.setPointerCapture) { try { handle.setPointerCapture(e.pointerId); } catch (_) {} }
  });
  handle.addEventListener('pointermove', e => {
    if (!rz) return;
    const w = Math.max(380, rz.w + (e.clientX - rz.sx));
    const h = Math.max(340, rz.h + (e.clientY - rz.sy));
    panel.style.width = w + 'px';
    panel.style.height = h + 'px';
  });
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);
})();

// Кнопки размера окна поиска (S/M/L) в шапке
(function initSearchSize() {
  const setSize = (w, h) => {
    const p = document.getElementById('search-panel');
    const r = p.getBoundingClientRect();
    p.style.left = r.left + 'px';
    p.style.top = r.top + 'px';
    p.style.transform = 'none';
    p.style.width = w;
    p.style.height = h;
    p.style.maxWidth = 'none';
    p.style.maxHeight = 'none';
  };
  const reset = () => {
    const p = document.getElementById('search-panel');
    p.style.left = ''; p.style.top = ''; p.style.transform = '';
    p.style.width = ''; p.style.height = ''; p.style.maxWidth = ''; p.style.maxHeight = '';
  };
  const s = document.getElementById('sp-size-s');
  const m = document.getElementById('sp-size-m');
  const l = document.getElementById('sp-size-l');
  if (s) s.addEventListener('click', () => { setSize('480px', '62vh'); savePanelStyle(); });
  if (m) m.addEventListener('click', () => { reset(); clearPanelStyle(); });
  if (l) l.addEventListener('click', () => { setSize('94vw', '92vh'); savePanelStyle(); });
})();

// ===== Старт =====
loadState();
// светлая тема по умолчанию; выбор тумблера ☀️/🌙 сохраняется
if (!state.theme) state.theme = 'light';
root = buildTree(false);
refreshGlobals();
// тултип «Развернуть всё» всегда актуален (число узлов растёт с данными)
document.getElementById('btn-expand').dataset.tip = `Показать всё дерево целиком — все ${TOTAL} узлов`;
depthEl.max = MAX_BIO;
if (!state.depth || state.depth < 1) state.depth = 2;
setDepthUI(Math.min(state.depth, MAX_BIO));
// статичная сфера-джойстик: правый верхний угол, видна сразу после загрузки
scrubPadShow();
window.addEventListener('resize', () => { if (!scrub) scrubPadPlace(); });
// Прямая ссылка #node=<id>: после загрузки — раскрыть путь к узлу и подлететь к нему
(function openHashedNode() {
  const m = location.hash.match(/^#node=(.+)$/);
  if (!m) return;
  try {
    const id = decodeURIComponent(m[1]);
    const nd = nodeByKey.get(id);
    if (!nd) { showToast('🔗 Узел не найден: ' + id); return; }
    for (let a = nd.parent; a; a = a.parent) {
      if (a._children) { a.children = a._children; a._children = null; if (!state.expanded.includes(a.id)) state.expanded.push(a.id); }
    }
    update(root);
    setTimeout(() => { selectNode(nd); zoomToNode(nd); }, 120);
  } catch (e) { showToast('🔗 Некорректная ссылка'); }
})();
// высота верхних панелей (тулбар/теги) может меняться — сфера всегда ниже них
if (window.ResizeObserver) {
  const padRO = new ResizeObserver(() => { if (!scrub) scrubPadPlace(); });
  const tbEl = document.getElementById('toolbar'), tagEl = document.getElementById('tagbar');
  if (tbEl) padRO.observe(tbEl);
  if (tagEl) padRO.observe(tagEl);
}
setSortButton();
setFossilUI();
setDensityUI();
document.body.classList.toggle('scheme-premium', state.scheme === 'premium');
setSchemeUI();
buildTagBar();
// легенда: скрыта по умолчанию, кнопка 📊 работает в обе стороны
if (state.legendOpen) { const lg = document.getElementById('legend'); lg.classList.remove('hidden'); lg.style.top = headerBottom() + 'px'; }
document.getElementById('legend-toggle').addEventListener('click', () => {
  const legend = document.getElementById('legend');
  const nowHidden = legend.classList.toggle('hidden');
  state.legendOpen = !nowHidden;
  if (!nowHidden) { legend.style.top = headerBottom() + 'px'; renderLegend(); }
  else {
    const btn = document.getElementById('legend-toggle');
    btn.textContent = '📊';
    btn.title = 'Показать легенду: цвета уровней, периоды, состав';
  }
  saveState();
});
applyTheme();
resize();
applyFontScale(1);
update(root);
setTimeUI();
renderTimeRuler();

if (state.mode === 'timeline') {
  setMode('timeline');
} else if (state.transform) {
  const t = state.transform;
  svg.call(zoom.transform, d3.zoomIdentity.translate(t.x, t.y).scale(t.k));
} else {
  setTimeout(fitView, 80);
}

// ===== КИНОФИЛЬМ ЭВОЛЮЦИИ (кнопка 🎬 Фильм) =====
// 70 кадров постепенных превращений: от первых бактерий до Homo sapiens.
// Каждый шаг показывает, ЧТО изменилось (голова и хвост, челюсти, лапы, огонь…).
// Кадры рисует ИИ (openai/gpt-image-2 через прокси /api/image, порт 8931),
// кэш — IndexedDB: генерация одноразовая, дальше фильм мгновенный.
const FILM_STAGES = [
  { cap: '🌋 ~4,54 млрд лет назад — Молодая Земля собралась из газопылевого диска вокруг молодого Солнца: гравитация слипала пыль в комья, удары разогрели планету, а когда она остыла, поднялись океаны и бескислородная атмосфера — арена для будущей жизни.', en: 'the Hadean Earth, a young molten planet with oceans forming and a lifeless oxygen-free atmosphere' },
  { cap: '💥 ~4,51 млрд лет назад — В молодую Землю врезался мир размером с Марс: выплеснутая кора собралась на орбите в Луну, а планета расплавилась в океан магмы, — чтобы получить спутник, удерживающий её наклон.', en: 'giant impact of a Mars-sized body Theia colliding with the molten young Earth, debris forming the Moon, a glowing magma ocean, Hadean, dramatic paleo illustration' },
  { cap: '🌧️ ~4,45 млрд лет назад — Поверхность остыла, вулканические газы сгустились во вторичную атмосферу, и на первую кору пролились дожди, наполнив океаны, — чтобы запустить вечный круговорот.', en: 'the young cooling Earth, first rains from a volcanic secondary atmosphere, oceans condensing on a dark crust, stormy Hadean sky, paleo illustration' },
  { cap: '🧪 ~4,4 млрд лет назад — В бескислородном океане и атмосфере из метана, аммиака и воды под разрядами молний и ультрафиолетом синтезировались аминокислоты и нуклеотиды — сырьё, из которого соберутся все биомолекулы.', en: 'chemical evolution, simple molecules assembling into amino acids in the primordial soup, molecular paleo illustration' },
  { cap: '💎 ~4,4 млрд лет назад — Кристаллизовался древнейший известный минерал — цирконий из Джек-Хиллс: его кислородные изотопы выдают, что уже были гранитная кора и жидкая вода, — чтобы оставить первую улику о юной планете.', en: 'a microscopic Jack Hills zircon crystal, the oldest known mineral, granitic crust and liquid water implied by oxygen isotopes, Hadean, paleo illustration' },
  { cap: '💧 ~4,3 млрд лет назад — Кислородные изотопы цирконов доказывают: с корой уже контактировала жидкая вода, у планеты появилась гидросфера, — чтобы сделать её обитаемой.', en: 'liquid water pooling over early Earth crust, a nascent hydrosphere, oxygen isotope evidence in zircons, Hadean landscape, paleo illustration' },
  { cap: '⚗️ ~4,2 млрд лет назад — Миллионы лет молнии били в атмосферу из метана и аммиака, и в этом электрическом бульоне рождались аминокислоты — кирпичики, из которых позже соберутся белки и ферменты.', en: 'amino acids born from lightning in a reducing atmosphere, prebiotic chemistry, paleo illustration' },
  { cap: '☄️ ~4,1 млрд лет назад — Внутренние планеты попали под Позднюю тяжёлую бомбардировку — шквал астероидов, изрывший Луну и Землю кратерами, — чтобы после неё поверхность затихла и стала годиться для жизни.', en: 'the Late Heavy Bombardment, a barrage of asteroids scarring the Moon and young Earth, glowing impact basins, cataclysmic Hadean sky, paleo illustration' },
  { cap: '🧫 ~4,1 млрд лет назад — В цирконе того времени нашли графит с «лёгким» углеродом биогенного вида — возможно, жизнь уже существовала, — чтобы допустить, что биосфера старше всех горных пород.', en: 'graphite inclusions trapped inside a 4.1-billion-year-old zircon crystal, a tentative isotopic biosignature of early life, Hadean, microscopic paleo illustration' },
  { cap: '🪨 ~4,03 млрд лет назад — Сложились древнейшие сохранившиеся породы — гнейсы Акаста в Канаде, — чтобы открыть каменную летопись, по которой мы читаем историю Земли.', en: 'the Acasta Gneiss, the oldest known rock formation on Earth, weathered metamorphic banding in the Canadian shield, early Archean, paleo illustration' },
  { cap: '🧬 ~4 млрд лет назад — из формальдегида получались сахара́, а из синильной кислоты — азотистые основания; добавился фосфат — и вышли нуклеотиды, будущие буквы генетического кода.', en: 'nucleotides assembling from ribose, phosphate and nitrogenous bases, prebiotic chemistry, paleo illustration' },
  { cap: '⚡ ~4 млрд лет назад — Нуклеотиды соединились в длинные цепочки РНК, способные копировать собственную последовательность, — так возникла наследственность, чтобы опыт передавался потомкам.', en: 'RNA world, self-replicating RNA molecules in a warm pond, the origin of life, molecular paleo illustration' },
  { cap: '🧲 ~4 млрд лет назад — А некоторые цепочки РНК сами ускоряли химические реакции — рибозимы, первые катализаторы ещё до белков, чтобы реакции жизни шли достаточно быстро.', en: 'ribozymes, self-catalyzing RNA enzymes, molecular paleo illustration' },
  { cap: '🔬 ~4 млрд лет назад — Из этого общего котла вышел Лука — последний общий предок всех ныне живущих, чтобы дальше жизнь разошлась тремя ветвями.', en: 'LUCA, the last universal common ancestor, a humble single microbe at a hydrothermal vent, paleo illustration' },
  { cap: '🌊 ~4,0 млрд лет назад — Заработал полный круговорот: пресные осадки принялись выветривать поднявшуюся кору, — чтобы готовить ниши, где вскоре затеплится жизнь.', en: 'the onset of the hydrological cycle, fresh rain and rivers eroding the first continents, early Archean water cycle, paleo illustration' },
  { cap: '🫧 ~3,8 млрд лет назад — РНК заключила себя в плёнку из липидов: их гидрофобные «хвосты» прячутся от воды, складываясь в двустороннюю мембрану, — так отделилась первая протоклетка, чтобы химия шла внутри, а не рассеивалась.', en: 'first protocells with lipid membranes enclosing a primitive metabolism, molecular paleo illustration' },
  { cap: '⚙️ ~3,8 млрд лет назад — На смену РНК-катализаторам пришли белки: аминокислотные цепочки сворачиваются в клубок и как ферменты ускоряют реакции в тысячи раз — для точного обмена веществ.', en: 'the first enzymes, protein catalysts speeding up life reactions, molecular paleo illustration' },
  { cap: '🧬 ~3,8 млрд лет назад — Хранение наследства перешло к ДНК — двойной спирали, которую легче чинить и копировать, — чтобы информация не портилась от поколения к поколению.', en: 'a DNA double helix emerging as the master code of life, with proteins as workers, molecular paleo illustration' },
  { cap: '🔵 ~3,8 млрд лет назад — От Луки отделились бактерии — безъядерные клетки, заселившие океаны, чтобы не потерять ни одной ниши.', en: 'ancient simple bacteria, first life on early Earth, microscopic single cells and stromatolite domes in shallow water' },
  { cap: '🧬 ~3,7 млрд лет назад — В породах Исуа (Гренландия) сохранился биогенный графит — древнейший химический след жизни, — чтобы подтвердить: микробы уже активно крутили углерод.', en: 'the Isua Greenstone Belt, biogenic graphite in ancient Greenland rocks, the oldest chemical traces of life, early Archean, paleo illustration' },
  { cap: '🏔️ ~3,6 млрд лет назад — Коры Каапвааль и Пилбара срослись в первый суперконтинент Ваальбару, — чтобы собрать разрозненные земные щиты в единую сушу.', en: 'the hypothesized supercontinent Vaalbara, the Kaapvaal and Pilbara cratons joined as Earths first continent, barren Archean landmass, paleo illustration' },
  { cap: '🔋 ~3,5 млрд лет назад — Клетки научились окислять пищу и запасать энергию в АТФ — первое дыхание, чтобы работы хватало на рост и размножение.', en: 'early cellular respiration extracting energy from food molecules, molecular paleo illustration' },
  { cap: '🌐 ~3,5 млрд лет назад — Гены стали перетекать между клетками, и обмен готовыми находками ускорил эволюцию — чтобы выживать, делясь решениями.', en: 'horizontal gene transfer, microbes trading genes, microscopic paleo illustration' },
  { cap: '🦠 ~3,5 млрд лет назад — Размножались они делением пополам: ДНК удваивается, клетка распадается, — чтобы число копий росло без полового партнёра.', en: 'a dividing bacterium splitting into two daughter cells, the origin of reproduction, microscopic paleo illustration' },
  { cap: '🟣 ~3,5 млрд лет назад — от Луки отошла вторая ветвь — археи, с иной оболочкой и метаболизмом, чтобы освоить места, где бактериям неуютно.', en: 'archaea extremophiles thriving in a boiling volcanic hot spring, steam and colorful minerals, microscopic view' },
  { cap: '🌫 ~3,5 млрд лет назад — Другие археи стали питаться водородом и углекислым газом, выделяя метан, — метаногены, чтобы выживать в бескислородных глубинах.', en: 'methanogen archaea releasing methane bubbles in an anaerobic world, microscopic paleo illustration' },
  { cap: '♨️ ~3,5 млрд лет назад — И те и другие освоили жар: у термофилов белки уложены так, что не разворачиваются в кипятке, — чтобы жить в вулканических источниках.', en: 'thermophile bacteria thriving around a deep sea hydrothermal vent in superheated water, paleo illustration' },
  { cap: '💜 ~3,5 млрд лет назад — Ещё до кислорода пурпурные и зелёные бактерии ловили свет, окисляя сероводород и железо, — фотосинтез без кислорода, чтобы получать энергию из солнца.', en: 'anoxygenic photosynthesis, purple and green bacteria harvesting light with hydrogen sulfide and iron, no oxygen released' },
  { cap: '🪨 ~3,48 млрд лет назад — Микробные сообщества построили в Пилбаре древнейшие строматолиты — слоистые купола, — чтобы оставить первый прямой след жизни на камне.', en: 'the oldest stromatolites of the Dresser Formation Pilbara, layered microbial domes in a shallow Archean sea, the earliest direct fossil evidence of life, paleo illustration' },
  { cap: '🧂 ~3,0 млрд лет назад — Часть архей выкачивала соль наружу и приспособилась к рассолам — так возникли галофилы розовых озёр, чтобы жить там, где вода почти соль.', en: 'halophilic archaea thriving in pink salt evaporation ponds, paleo illustration' },
  { cap: '🧲 ~3,0 млрд лет назад — Часть микробов отрастила кристаллы магнетита и держала курс по магнитному полю Земли — чтобы находить нужный слой воды.', en: 'magnetotactic bacteria aligning to the Earth magnetic field, microscopic paleo illustration' },
  { cap: '🟢 ~3 млрд лет назад — А цианобактерии сдвоили две фотосистемы и расщепили воду, выделяя кислород, — чтобы черпать энергию из неисчерпаемого сырья.', en: 'cyanobacteria colonies releasing oxygen bubbles, green-blue microbial mats in sunlit shallow water, microscopic view' },
  { cap: '🪨 ~3,0 млрд лет назад — Поколения цианобактерий наслаивали слизь и песок, цементируя строматолиты, — каменные купола, где сообщество защищено от сноса.', en: 'layered stromatolite domes built by cyanobacteria in a shallow sunlit sea, paleo illustration' },
  { cap: '🟢 ~2,95 млрд лет назад — По марганцевым изотопам угадывается первый свободный кислород — фотосинтез заработал за полмиллиарда лет до Великого окисления, — чтобы исподволь менять химию планеты.', en: 'the first oxygenic photosynthesis, cyanobacteria-like microbes releasing oxygen into a shallow Archean sea, manganese isotope evidence, paleo illustration' },
  { cap: '🟥 ~2,7 млрд лет назад — Кислород микробов окислял растворённое в океане железо, и на дне легли полосчатые железные руды, — чтобы навеки записать приход фотосинтеза в слои камня.', en: 'banded iron formations, alternating layers of iron oxide and silica settling on an ancient seafloor, oxygen rusting iron in Archean oceans, paleo illustration' },
  { cap: '🌍 ~2,7 млрд лет назад — Из разрозненных архейских ядер собрался суперконтинент Кенорленд, — чтобы объединить древнейшие кратоны в одну огромную сушу.', en: 'the Neoarchean supercontinent Kenorland, ancient cratons assembling into a vast barren landmass under a hazy sky, paleo illustration' },
  { cap: '🧵 ~2,6 млрд лет назад — Цианобактерии перестали жить поодиночке и выстроились в нити и маты — ранняя многоклеточность, — чтобы плодиться успешнее и готовить кислородный переворот.', en: 'filamentous multicellular cyanobacteria forming mats in a shallow Archean sea, the dawn of multicellularity in cyanobacteria, microscopic paleo illustration' },
  { cap: '🌏 ~2,55 млрд лет назад — В океанах пошли первые зоны субдукции: плиты начали нырять друг под друга, — чтобы запустить мотор настоящей тектоники плит, строящей и рушащей континенты.', en: 'the earliest evidence of plate tectonics, a subduction zone beneath a Neoarchean ocean, diving oceanic plates and rising volcanic arcs, paleo illustration' },
  { cap: '🏁 ~2,5 млрд лет назад — Кончился Архей и начался Протерозой: континенты устоялись, а цианобактерии вышли на пик численности, — чтобы вот-вот перевернуть химию планеты.', en: 'the Archean-Proterozoic boundary, stabilized continents and flourishing cyanobacteria across ancient seas, a world on the threshold of oxygen, paleo illustration' },
  { cap: '🫧 ~2,5 млрд лет назад — Океанские оазисы цианобактерий пускали первые кислородные «вдохи» — короткие всплески O₂ в ещё бескислородном мире, — чтобы предвосхитить Великое кислородное событие.', en: 'transient oxygen whiffs from cyanobacterial oases in a still anoxic Archean ocean, first local pulses of free oxygen, microscopic paleo illustration' },
  { cap: '🫧 ~2,45 млрд лет назад — Кислород перестал целиком уходить в породу и начал накапливаться в воздухе — старт Великого кислородного события, — чтобы впервые оставить свободный O₂ над планетой.', en: 'free oxygen beginning to accumulate in the atmosphere, the onset of the Great Oxidation Event, early Paleoproterozoic sky over a shallow sea, paleo illustration' },
  { cap: '☠️ ~2,4 млрд лет назад — Накопившийся кислород окислял всё вокруг и травил анаэробов — великое кислородное событие расчистило место для новых форм жизни.', en: 'the great oxidation event, ancient Earth with rusty iron-stained oceans and a hazy sky, oxygen poisoning the old anaerobic world' },
  { cap: '🛡️ ~2,33 млрд лет назад — Из поднявшегося кислорода собрался озоновый слой — щит, гасящий ультрафиолет, — чтобы суша стала пригодна для жизни вне воды.', en: 'the formation of the ozone layer shielding early Earth from ultraviolet radiation, a protective band high in the Paleoproterozoic sky, paleo illustration' },
  { cap: '🔴 ~2,31 млрд лет назад — На суше легли первые красноцветы — песчаники, поржавевшие от свободного кислорода, — чтобы записать дыхание новой атмосферы прямо в камень.', en: 'the oldest terrestrial red beds, rust-coloured sandstone formed under a newly oxygenated atmosphere, Paleoproterozoic desert, paleo illustration' },
  { cap: '❄️ ~2,3 млрд лет назад — Рост кислорода разрушил метановый парник, и планета впервые оледенела — гуронская «Земля-снежок», — чтобы пережить первый ледяной катаклизм.', en: 'the Huronian glaciation, the first snowball Earth, an ice-covered planet under a cold sun, oxygen destroying the methane greenhouse, Paleoproterozoic, paleo illustration' },
  { cap: '🌀 ~2,1 млрд лет назад — Через сотни миллионов лет в морях возникли первые скопления многих клеток — франсвильская биота, чтобы клетки делили труд, а не жили поодиночке.', en: 'the Francevillian biota, possible early multicellular organisms around two billion years ago, paleo illustration' },
  { cap: '🧫 ~2 млрд лет назад — Одна архея проглотила бактерию и не переварила её — хищник и жертва стали симбионтами, и бактерия превратилась в митохондрию, чтобы дать клетке в разы больше энергии.', en: 'a larger cell engulfing a smaller bacterium, endosymbiosis, the origin of mitochondria, microscopic view' },
  { cap: '🟩 ~1,8 млрд лет назад — Из этого союза вышел первый эукариот — клетка с настоящим ядром, скелетом и органеллами, чтобы разделить химию по отсекам.', en: 'eukaryotic cell with a nucleus and mitochondria, complex glowing microscopic world' },
  { cap: '☘️ ~1,5 млрд лет назад — Позже эукариотная клетка проглотила цианобактерию — та стала хлоропластом, чтобы кормить хозяина сахаром из света: так начались водоросли.', en: 'the origin of chloroplasts, a eukaryote engulfing a cyanobacterium, giving rise to algae and plants' },
  { cap: '🫧 ~1,5 млрд лет назад — Смешивать гены было кому: амёбы и жгутиконосцы — первые охотники — поплыли и поползли, чтобы активно искать пищу.', en: 'amoebas and flagellates swimming and hunting, single-celled protists, microscopic view' },
  { cap: '🌿 ~1,5 млрд лет назад — Одноклеточные зелёные водоросли освоили хлоропласты и превратили океан в фабрику органики, чтобы кормить всех выше.', en: 'green algae filaments underwater, sunlight rays through clear ancient water' },
  { cap: '🌊 ~1,5 млрд лет назад — Их клетки после деления перестали расходиться и сложились в нити и пластинки — первые многоклеточные водоросли, чтобы быть крупнее и заметнее.', en: 'the first multicellular algae, filaments and blades in the ancient sea, paleo illustration' },
  { cap: '🔄 ~1,2 млрд лет назад — Возникло половое размножение: сливаются две клетки и перемешивают гены, — чтобы потомки различались и отбор имел выбор.', en: 'two tiny eukaryotic cells fusing in conjugation, exchanging genetic material under a microscope, the origin of sexual reproduction' },
  { cap: '🦠 ~1,0 млрд лет назад — Среди эукариот заструились инфузории — охотники на ресничках, чтобы активно двигаться и заглатывать добычу.', en: 'a ciliate moving by rows of cilia and engulfing prey, single-celled predator, microscopic paleo illustration' },
  { cap: '🩸 ~1,0 млрд лет назад — Некоторые одноклеточные свернули в паразитизм: апикомплексы проникают внутрь чужих клеток, чтобы жить за чужой счёт.', en: 'apicomplexan protists, single-celled parasites living inside host cells, microscopic paleo illustration' },
  { cap: '🐚 ~1,0 млрд лет назад — Амёбы клеят домики-раковинки из песчинок — арцеллы, чтобы укрыться от вредных условий.', en: 'testate amoebas with tiny mineral shells, microscopic paleo illustration' },
  { cap: '🟢 ~1,0 млрд лет назад — У эвглены в клетке горел рубиновый глазок — светочувствительный белок, чтобы вести жгутик к солнцу.', en: 'a euglena with a red light-sensitive eyespot driving its flagellum toward light, single-celled, microscopic paleo illustration' },
  { cap: '🍄 ~1,0 млрд лет назад — Особняком встали грибы: они всасывают растворённую органику и по родству ближе к животным — чтобы утилизировать мёртвое.', en: 'the first fungi, heterotrophs closer to animals than plants, early microscopic spores, paleo illustration' },
  { cap: '🪸 ~800 млн лет назад — Позже клетки научились держаться вместе и делить обязанности — появились колонии, чтобы не погибать поодиночке.', en: 'colonial flagellates forming hollow spheres, the origin of multicellular life, microscopic view' },
  { cap: '🎯 ~800 млн лет назад — Хоанофлагелляты — одноклеточные с воротничком из микроворсинок — ближайшие родичи животных, чтобы ловить бактерии из потока воды.', en: 'choanoflagellates, single-celled organisms closest to animals with a collar of microvilli, microscopic paleo illustration' },
  { cap: '❄️ ~720 млн лет назад — Снижение парниковых газов заморозило планету целиком — «Земля-снежок», чтобы жизнь съёжилась и уцелела в глубинах.', en: 'snowball Earth, the whole planet covered in ice seen from space, blue-white frozen world' },
  { cap: '🫧 ~700 млн лет назад — Первые животные развивались из бластулы — полого шара клеток, что получается делением яйца, — чтобы строить многослойные тела.', en: 'a blastula, a hollow ball of cells in early embryology, microscopic paleo illustration' },
  { cap: '🧽 ~640 млн лет назад — Из колоний воротничковых клеток вышли губки — первые животные, гонящие воду через себя, чтобы отфильтровывать пищу.', en: 'ancient sea sponges attached to rocks in a deep early ocean, the very first animals, water flowing through their bodies' },
  { cap: '🧫 ~640 млн лет назад — Хоаноциты губок бьют жгутиками и фильтруют воду — первый разделённый между клетками труд.', en: 'choanocyte cells with collar structures beating water inside a sponge, microscopic paleo illustration' },
  { cap: '🪶 ~635 млн лет назад — Когда вулканы вернули углекислоту и тепло, на дне распустились мягкотелые эдиакарцы, чтобы попробовать крупные размеры.', en: 'ediacaran soft-bodied creatures on the ancient seafloor, dickinsonia and charnia fronds' },
  { cap: '🪟 ~600 млн лет назад — Трихоплакс сохранил простейший план — плоская тарелочка из нескольких слоёв, — чтобы жить на поверхности камней.', en: 'trichoplax, a flat multicellular early animal gliding over rock, microscopic paleo illustration' },
  { cap: '🪼 ~580 млн лет назад — У стрекающих — медуз и кораллов — появились нервные клетки и жалящие капсулы, чтобы чувствовать и ловить добычу.', en: 'early jellyfish and soft cnidarians drifting in the ediacaran sea, first nerve nets and stinging cells, translucent' },
  { cap: '🌿 ~565 млн лет назад — Рангеоморфы ветвились фракталами и всасывали пищу всей поверхностью — чтобы расти без рта и конечностей.', en: 'rangeomorphs, fractal branching ediacaran organisms on the deep seafloor, paleo illustration' },
  { cap: '👣 ~560 млн лет назад — Первые существа с мышцами поползли по дну, оставив борозды, — чтобы перемещаться за пищей.', en: 'the earliest animal trail fossils on the ancient seafloor, ediacaran, paleo illustration' },
  { cap: '👁 ~550 млн лет назад — У плоских червей скопились пигментные клетки — глазные пятна, чтобы отличать свет от тени и искать укрытие.', en: 'a simple flatworm with primitive light-sensitive eyespots on its head, first crude sense of sight, dark early ocean floor, microscopic paleo illustration' },
  { cap: '🕳 ~545 млн лет назад — Пятно вдавилось в чашу, и клетки научились определять направление света — чтобы ориентироваться, откуда он идёт.', en: 'a pigment-cup eye, a shallow cup of pigment cells detecting light direction, simple early animal, paleo illustration' },
  { cap: '🐚 ~541 млн лет назад — Развитие глаз и панцирей запустило гонку хищник-жертва — кембрийский взрыв, чтобы всё живое спешно вооружилось.', en: 'cambrian explosion, shallow sea teeming with strange early animals, anomalocaris and trilobites, underwater' },
  { cap: '🐚 ~540 млн лет назад — Форамениферы осаждали кальцит и строили ажурные раковинки — защиту и опору в планктоне.', en: 'foraminifera with intricate calcite shells drifting as plankton, microscopic paleo illustration' },
  { cap: '🐚 ~540 млн лет назад — Мелкие животные принялись выделять минеральные скелеты — первые раковины, чтобы защищаться от новых хищников.', en: 'small shelly fauna, tiny early shelled animals of the early cambrian, paleo illustration' },
  { cap: '🪱 ~540 млн лет назад — Плоские черви обрели двустороннюю симметрию: перед, зад, спина, брюхо, — чтобы двигаться направленно.', en: 'flatworms gliding over the seafloor, simple bilateral body plan, underwater, microscopic view' },
  { cap: '🧠 ~540 млн лет назад — Спереди у них нервные клетки сгустились в узел — первый мозг, чтобы координировать движение вперёд.', en: 'a flatworm with a concentrated nerve knot forming at its head, the first primitive brain, underwater, microscopic paleo illustration' },
  { cap: '🧠 ~540 млн лет назад — Тот мозг был прост: парные стволы с ганглиями — «лестница», чтобы левой и правой сторонами управляла общая сеть.', en: 'a flatworm with paired nerve cords and ganglia forming a ladder-like nervous system, paleo illustration' },
  { cap: '🐚 ~540 млн лет назад — Моллюски спрятали мягкое тело в раковину, выделяемую мантией, — чтобы защититься и не пересыхать.', en: 'ancient shelled mollusks crawling on the paleozoic seafloor, underwater' },
  { cap: '🦪 ~530 млн лет назад — Брахиоподы — двустворчатые фильтраторы — устилали дно, чтобы процеживать взвесь.', en: 'brachiopods, two-valved shell animals filtering water on the paleozoic seafloor, paleo illustration' },
  { cap: '🪱 ~530 млн лет назад — Ланцетник сохранил этот план на всю жизнь — хорда и нервная трубка, чтобы копаться в песке.', en: 'lancelets, small translucent fish-like chordates buried upright in sea sand, living blueprint of the backbone body plan' },
  { cap: '🧱 ~525 млн лет назад — Археоциаты осаждали известь и возвели первые рифы — чтобы строить из камня.', en: 'archaeocyaths, the first reef-building animals, cambrian, paleo illustration' },
  { cap: '👁 ~521 млн лет назад — Трилобиты собрали фасеточный глаз из сотен линз, чтобы впервые увидеть цельную картинку и охотиться.', en: 'a trilobite with large faceted compound eyes made of many tiny lenses, cambrian sea, detailed fossil-style paleo illustration' },
  { cap: '🦗 ~521 млн лет назад — Членистоногие оделись в хитин и шарнирные ноги — броня и механика, чтобы двигаться быстро и быть неуязвимыми.', en: 'trilobites and sea scorpions hunting in paleozoic shallow water, jointed legs and armor' },
  { cap: '⭐ ~520 млн лет назад — Радиолярии выткали из кремнезёма стеклянные скелеты — лёгкую броню с иглами против хищников.', en: 'radiolarians with delicate silica skeletons, microscopic paleo illustration' },
  { cap: '🔍 ~520 млн лет назад — А хрусталик сфокусировал свет — чтобы изображение стало по-настоящему чётким.', en: 'the first lens, a transparent crystalline lens focusing light into a sharp image, early eye evolution, paleo illustration' },
  { cap: '🪱 ~520 млн лет назад — Кольчатые черви разделили тело на сегменты — чтобы менять форму и закапываться волной.', en: 'segmented marine polychaete worms burrowing in ancient seafloor sediment, underwater' },
  { cap: '🕳 ~520 млн лет назад — У них же открылся сквозной кишечник — конвейер от рта до ануса, чтобы переваривать без остановок.', en: 'a complete through-gut from mouth to anus, a one-way digestive conveyor, worm, paleo illustration' },
  { cap: '❤️ ~520 млн лет назад — Сокращающиеся сосуды погнали кровь по телу — прообраз сердца, чтобы разносить питание.', en: 'a segmented worm with a primitive closed circulatory system and early pulsating heart vessels, underwater, scientific paleo illustration' },
  { cap: '🩸 ~520 млн лет назад — Кровеносная сеть разошлась на артерии, вены и капилляры, замкнувшись в круг, — чтобы кровь возвращалась к сердцу.', en: 'arteries veins and capillaries, a closed network carrying blood, early vertebrate, paleo illustration' },
  { cap: '🧠 ~520 млн лет назад — В каждый сегмент встало по нервному узлу — распределённый мозг, чтобы сегменты работали слаженно.', en: 'segmental nerve ganglia along a worm body, a distributed nervous system, paleo illustration' },
  { cap: '🩸 ~520 млн лет назад — В крови появился гемоглобин — белок с железом, чтобы связывать и переносить кислород.', en: 'hemoglobin, the iron protein that binds and carries oxygen in blood, molecular paleo illustration' },
  { cap: '⭐ ~520 млн лет назад — Иглокожие выработали пятилучевую симметрию и известковый скелет — чтобы сидеть и медленно ползать по дну.', en: 'early echinoderms, sea stars and sea urchins on the paleozoic seafloor, paleo illustration' },
  { cap: '🫧 ~520 млн лет назад — У первых хордовых в глотке прорезались жаберные щели — чтобы фильтровать воду, а позже дышать.', en: 'an early chordate with visible gill slits filtering water for oxygen, ancient sea, drifting translucent creature, paleo illustration' },
  { cap: '🐟 ~518 млн лет назад — Хайкоуихтис — древнейшее хордовое с намёком на позвоночник, чтобы плавать собраннее.', en: 'haikouichthys, an early cambrian chordate with a notochord, paleo illustration' },
  { cap: '🦐 ~508 млн лет назад — Аномалокарис хватал добычу клешнями и стал первым суперхищником — чтобы держать всю фауну в страхе.', en: 'anomalocaris, a large swimming cambrian apex predator with grasping claws and round mouth, underwater paleo illustration' },
  { cap: '👁 ~508 млн лет назад — Опабиния — эксперимент кембрия: пять глаз и хобот с клешнёй, чтобы искать пищу в иле.', en: 'opabinia, a strange cambrian animal with five eyes and a grasping proboscis, paleo illustration' },
  { cap: '🪶 ~508 млн лет назад — Уиваксия отрастила чешую и шипы — чтобы отбиваться от хищников.', en: 'wiwaxia, a spiny slug-like cambrian animal with scale armor, paleo illustration' },
  { cap: '🐟 ~505 млн лет назад — Метасприггина обзавелась упругим стержнем-хордой — чтобы тело держало форму при плавании.', en: 'metaspriggina, an early fish-like chordate with a notochord in the cambrian sea, paleo illustration' },
  { cap: '🪡 ~505 млн лет назад — Пикайя плавала, изгибая хорду, — чтобы двигаться волной, как будущие рыбы.', en: 'pikaia, a small swimming chordate with a notochord, cambrian sea, underwater' },
  { cap: '🦀 ~500 млн лет назад — Трилобиты сворачивались в шар — чтобы прятать мягкое брюшко за панцирем.', en: 'trilobites rolling into a ball for defense against predators, paleo illustration' },
  { cap: '🫀 ~500 млн лет назад — Нервная система разделилась на управляющую и автоматическую — вегетативный отдел, чтобы сердце и дыхание работали сами по себе.', en: 'the autonomic nervous system, an autopilot for heart breathing and digestion, early vertebrate, paleo illustration' },
  { cap: '🦋 ~500 млн лет назад — Щитовидная железа стала выделять гормоны — чтобы задавать темп роста и обмена.', en: 'a thyroid gland releasing hormones that set growth and metabolism, early vertebrate, paleo illustration' },
  { cap: '🍬 ~500 млн лет назад — Поджелудочная взяла на себя сахар крови и ферменты — чтобы держать топливо в балансе.', en: 'a pancreas, an organ regulating blood sugar and secreting digestive enzymes, early vertebrate, paleo illustration' },
  { cap: '🧠 ~500 млн лет назад — Мозг разделился на передний, средний и задний отделы — чтобы зрение, движение и инстинкты работали порознь.', en: 'a three-part brain of an early vertebrate, forebrain midbrain and hindbrain, paleo illustration' },
  { cap: '🫘 ~500 млн лет назад — Первая почка — пронефрос — стала фильтровать жидкости, чтобы очищать кровь.', en: 'pronephros, the first simple kidney filtering body fluids, early chordate, paleo illustration' },
  { cap: '🧭 ~500 млн лет назад — Во внутреннем ухе закрутились полукружные каналы — гироскоп, чтобы держать равновесие в воде.', en: 'semicircular canals, the balance organs of the inner ear, early vertebrate, paleo illustration' },
  { cap: '🧬 ~500 млн лет назад — Из выроста кишки развернулась печень — чтобы запасать питание и обезвреживать яды.', en: 'a liver, the first large organ processing and storing nutrients, early vertebrate, paleo illustration' },
  { cap: '🌼 ~485 млн лет назад — Палеозойские моря расцвели кораллами и морскими лилиями — чтобы строить рифы и кормить сообщества.', en: 'paleozoic sea with coral reefs and crinoid sea lilies swaying' },
  { cap: '🪸 ~485 млн лет назад — Кораллы возвели настоящие рифы — богатейшие экосистемы, чтобы дать дом тысячам видов.', en: 'the first true coral reefs, ordovician sea, paleo illustration' },
  { cap: '🐟 ~480 млн лет назад — Из хордовых вышли позвоночные — бесчелюстные рыбы в костяной броне, чтобы защищаться от хищников.', en: 'jawless armored ostracoderm fish swimming in a silurian sea' },
  { cap: '🛡 ~480 млн лет назад — У них заработал адаптивный иммунитет — память о врагах, чтобы побеждать повторную заразу.', en: 'adaptive immunity, immune cells that remember pathogens, early vertebrate, paleo illustration' },
  { cap: '🦷 ~480 млн лет назад — У конодонтов появились зубы — минеральные элементы, чтобы перетирать добычу.', en: 'conodonts, tiny ancient jawless creatures with rows of microscopic tooth-like elements, ordovician sea, paleo illustration' },
  { cap: '🦷 ~480 млн лет назад — Зубы покрыла эмаль — чтобы не стачиваться и кусать всю жизнь.', en: 'tooth enamel, the hardest biological tissue covering teeth, early fish, paleo illustration' },
  { cap: '🟢 ~470 млн лет назад — Харовые водоросли остались в пресной воде и стали ближайшими предками наземных растений — чтобы позже заселить сушу.', en: 'charophyte algae, the aquatic ancestors of land plants, microscopic paleo illustration' },
  { cap: '🦑 ~470 млн лет назад — Наутилоиды закачивали газ в камеры раковины — чтобы плавать и менять глубину.', en: 'giant nautiloids with straight and coiled shells swimming in the ordovician sea, paleo illustration' },
  { cap: '📸 ~470 млн лет назад — У наутилуса глаз-обскура: отверстие без линзы проецирует картинку, — чтобы видеть без хрусталика.', en: 'a nautilus with a pinhole-camera eye, a small opening projecting a sharp image without a lens, paleo illustration' },
  { cap: '🦴 ~470 млн лет назад — Вокруг хорды окостеневают дуги-аркуалии — первые зачатки, чтобы опереть тело на жёсткий стержень.', en: 'arcualia, small cartilaginous arches forming around the notochord, early jawless fish, paleo illustration' },
  { cap: '🦴 ~470 млн лет назад — Дуги сомкнулись в позвонки, обняв спинной мозг, — чтобы беречь нервную магистраль.', en: 'an early jawless fish with a primitive bony vertebra column replacing the notochord, silurian sea, paleo illustration' },
  { cap: '🦴 ~470 млн лет назад — Сверху позвонки выгнули нервные дуги — надёжную защиту спинного мозга.', en: 'complete vertebrae with neural arches protecting the spinal cord, early fish, paleo illustration' },
  { cap: '🌱 ~470 млн лет назад — Мхи и папоротники выбрались на сушу, цепляясь и проводя воду, — чтобы завладеть землёй.', en: 'first land plants, mosses and primitive ferns colonizing barren devonian land' },
  { cap: '🦂 ~430 млн лет назад — Эвриптериды — морские скорпионы — стали главными хищниками лагун, чтобы держать вершину цепи.', en: 'eurypterids, giant sea scorpions hunting in a silurian lagoon, paleo illustration' },
  { cap: '🐛 ~430 млн лет назад — Членистоногие вышли на сушу: панцирь защищал от высыхания, — чтобы занять берег.', en: 'the first land arthropods, millipedes and scorpions on silurian soil, paleo illustration' },
  { cap: '🦈 ~430 млн лет назад — Передние жаберные дуги сомкнулись в челюсти — чтобы хватать и рвать пищу.', en: 'placoderm fish with jaws and prehistoric sharks hunting in a devonian ocean' },
  { cap: '🦴 ~430 млн лет назад — Те же дуги, что дышали, стали челюстями — двойное назначение одной конструкции.', en: 'jaws evolving from the first gill arches, an early fish, paleo illustration' },
  { cap: '🪴 ~430 млн лет назад — Куксония проложила в стебле проводящие ткани — чтобы гнать воду вверх.', en: 'cooksonia, a first vascular plant with water-conducting stems, devonian, paleo illustration' },
  { cap: '🐠 ~420 млн лет назад — Хрящ сменился костью — лёгкий и прочный скелет, чтобы нести тело на суше.', en: 'schools of ancient bony fish in a devonian coral sea, underwater' },
  { cap: '🪨 ~420 млн лет назад — Отолиты — камешки в ухе — ощущают ускорение, чтобы чувствовать верх и низ.', en: 'otoliths, tiny calcium stones in the inner ear sensing gravity and acceleration, early fish, paleo illustration' },
  { cap: '🌊 ~420 млн лет назад — Вдоль тела выстроилась боковая линия — датчик колебаний, чтобы чуять добычу и врага.', en: 'a lateral line of sensory cells along a fish body detecting water vibrations, paleo illustration' },
  { cap: '🍽 ~420 млн лет назад — Часть кишки расширилась в кислый желудок — чтобы начинать переваривание раньше.', en: 'a stomach, an acidic sac where food is digested early, early fish, paleo illustration' },
  { cap: '🌀 ~420 млн лет назад — В кишечнике закрутился спиральный клапан — чтобы всасывать больше без удлинения тела.', en: 'a spiral valve intestine increasing absorption surface, early fish, paleo illustration' },
  { cap: '⚡ ~420 млн лет назад — Миелин обернул нервы и ускорил сигналы вдесятеро — чтобы рефлексы стали молниеносными.', en: 'myelin sheath wrapping nerves to speed up signals, early vertebrate, paleo illustration' },
  { cap: '🦴 ~420 млн лет назад — Внутри костей заработал красный мозг — фабрика клеток крови.', en: 'bone marrow, the interior of bones producing blood cells, early vertebrate, paleo illustration' },
  { cap: '👃 ~420 млн лет назад — Передний мозг разросся ради обоняния — чтобы вести охоту по запаху.', en: 'an early fish with an enlarged olfactory forebrain for smell, paleo illustration' },
  { cap: '🫀 ~420 млн лет назад — Сердце рыб стало двухкамерным — чтобы гнать кровь одним кругом.', en: 'a two-chambered fish heart with a single circulatory loop, paleo illustration' },
  { cap: '🦈 ~420 млн лет назад — Акулы сохранили хрящевой скелет и ряды зубов — чтобы кусать без устали.', en: 'early cartilaginous sharks swimming in the devonian sea, paleo illustration' },
  { cap: '🫧 ~410 млн лет назад — Вырост кишки наполнился газом — плавательный пузырь, чтобы держаться на нужной глубине, а позже — лёгкие.', en: 'a swim bladder, a gas-filled sac controlling buoyancy, precursor of lungs, paleo illustration' },
  { cap: '🐟 ~410 млн лет назад — Парные плавники дали манёвр — чтобы поворачивать и тормозить.', en: 'an early fish with paired pectoral and pelvic fins, precise swimming, devonian sea, paleo illustration' },
  { cap: '🛡 ~410 млн лет назад — Кожу укрыла чешуя из дентина и эмали — чтобы не ранить тело о камни.', en: 'an ancient fish covered in overlapping scales of dentine and enamel, devonian sea, detailed paleo illustration' },
  { cap: '🐟 ~410 млн лет назад — Целакант — кистепёрая, дожившая до нас, — чтобы напомнить о рыбах-предках.', en: 'a coelacanth, a lobe-finned fish deep in the ocean, paleo illustration' },
  { cap: '🐟 ~400 млн лет назад — Лучепёрые рыбы разошлись по всем водам — чтобы занять каждую нишу.', en: 'a school of early ray-finned fish in a devonian sea, paleo illustration' },
  { cap: '🫁 ~400 млн лет назад — В пересыхающих прудах двоякодышащие всплыли за воздухом — чтобы пережить засуху.', en: 'a lungfish breaching the surface of a drying devonian pond to breathe air, fleshy lobed fins' },
  { cap: '🫁 ~400 млн лет назад — Из плавательного пузыря развились лёгкие — чтобы дышать атмосферным воздухом.', en: 'early lungs, air-breathing sacs derived from the foregut, lobe-finned fish, paleo illustration' },
  { cap: '🍄 ~400 млн лет назад — Грибы разлагали павшую древесину — чтобы возвращать питание в почву.', en: 'early fungi breaking down the first land organic matter, paleo illustration' },
  { cap: '🫁 ~385 млн лет назад — Кистепёрые поползли по дну на мясистых плавниках — чтобы перебираться между мелеющими водоёмами.', en: 'lobe-finned coelacanth-like fish with fleshy fins breathing air at the water surface, devonian swamp' },
  { cap: '🦴 ~385 млн лет назад — В их плавнике уже заложены кости плеча и пальцев — чтобы однажды опереться на сушу.', en: 'the skeleton of a lobed fin with arm bones foreshadowing a limb, lobe-finned fish, paleo illustration' },
  { cap: '💞 ~385 млн лет назад — Внутреннее оплодотворение отвязало размножение от воды — чтобы зародыш не погибал на суше.', en: 'internal fertilization freeing reproduction from water, lobe-finned fish, paleo illustration' },
  { cap: '🐟 ~385 млн лет назад — Эустеноптерон нёс в плавнике руку в зародыше — те же кости, что у нас.', en: 'eusthenopteron, a lobe-finned fish whose fin bones foreshadow tetrapod limbs, devonian, paleo illustration' },
  { cap: '🌳 ~383 млн лет назад — Археоптерис обзавёлся древесиной и стал деревом — чтобы тянуться к свету.', en: 'archaeopteris, the first true tree with a woody trunk and leaves, devonian forest, paleo illustration' },
  { cap: '🦴 ~380 млн лет назад — Дунлеостей — бронированная плакодерма — кусал лезвиями челюстей, чтобы резать панцирную добычу.', en: 'dunkleosteus, a giant armored placoderm fish with blade-like jaws, devonian sea, paleo illustration' },
  { cap: '🐟 ~380 млн лет назад — Пандерихтис всё ближе полз к мелководью — чтобы быть на грани двух сред.', en: 'panderichthys, a flat-headed lobe-finned fish in shallow devonian water, paleo illustration' },
  { cap: '🦎 ~375 млн лет назад — Тиктаалик отжимался на запястьях — чтобы держать голову над водой.', en: 'tiktaalik, a fish with wrist-like fins propping itself in shallow water, evolutionary transition from fish to tetrapod' },
  { cap: '✋ ~375 млн лет назад — Из костей плавника собралось гибкое запястье — чтобы опираться на грунт.', en: 'a wrist of flexible small bones allowing a fin to prop on the ground, tiktaalik, paleo illustration' },
  { cap: '🐾 ~365 млн лет назад — Акантостега вышла на восьми пальцах — чтобы передвигаться по мелководью.', en: 'acanthostega, an early tetrapod with eight-toed limbs in shallow water, devonian, a transitional fish with legs' },
  { cap: '🖐 ~365 млн лет назад — Закрепилась пятипалая кисть — чтобы хватать, держать и копать на суше.', en: 'a five-fingered hand, the standard limb of land vertebrates, early tetrapod, paleo illustration' },
  { cap: '🦎 ~365 млн лет назад — Ихтиостега выползла на берег — чтобы задышать воздухом.', en: 'ichthyostega, an early four-legged tetrapod crawling out of the water onto a muddy shore, giant ferns' },
  { cap: '🌰 ~360 млн лет назад — Семя завернуло зародыш с запасом пищи — чтобы пережидать невзгоды и расселяться.', en: 'early seed-bearing plants, the origin of the seed, devonian, paleo illustration' },
  { cap: '🌈 ~360 млн лет назад — В воздухе глаз обрёл роговицу и радужку — чтобы преломлять и дозировать свет.', en: 'a tetrapod eye with a transparent cornea and iris, an adjustable pupil regulating light, paleo illustration' },
  { cap: '🦴 ~360 млн лет назад — Шейные позвонки отделили голову — чтобы осматриваться, не поворачиваясь всем телом.', en: 'the first neck with cervical vertebrae, an early tetrapod moving its head, paleo illustration' },
  { cap: '🐸 ~340 млн лет назад — Амфибии вышли на сушу, но икру метали в воду — чтобы личинки развивались в привычной среде.', en: 'early amphibians in a carboniferous swamp, salamander-like creatures, giant dragonflies overhead' },
  { cap: '🫀 ~340 млн лет назад — Сердце амфибий стало трёхкамерным — чтобы развести лёгочный и телесный круги.', en: 'a vintage diagram of an amphibian three-chambered heart with two circulatory loops, carboniferous swamp, scientific paleo illustration' },
  { cap: '🪘 ~340 млн лет назад — Барабанная перепонка превращала звук в колебания — чтобы слышать в воздухе.', en: 'an eardrum, a thin membrane turning sound waves into vibration, early amphibian, paleo illustration' },
  { cap: '🐛 ~325 млн лет назад — Крылья из выростов тела подняли насекомых — чтобы первыми освоить полёт.', en: 'giant carboniferous insects, meganeura dragonflies and cockroaches in giant fern forest' },
  { cap: '🌲 ~320 млн лет назад — Голосеменные размножались шишками и семенами — чтобы не зависеть от воды.', en: 'gymnosperms, early conifers and cycads covering the land, paleo illustration' },
  { cap: '🪵 ~320 млн лет назад — Каменноугольные леса похоронили углерод — чтобы стать будущим углём.', en: 'giant carboniferous forest, enormous club mosses and horsetails, humid swampy landscape' },
  { cap: '🥚 ~312 млн лет назад — Амниотическое яйцо со скорлупой защитило зародыша — чтобы откладывать потомство на суше.', en: 'early reptile guarding a shelled amniotic egg on dry permian land' },
  { cap: '🦎 ~312 млн лет назад — Гилому́с — первая рептилия — побежала по лесу, чтобы заселить сушу без воды.', en: 'hylonomus, one of the earliest reptiles on the carboniferous forest floor, paleo illustration' },
  { cap: '🌿 ~310 млн лет назад — Амниоты разделились на завропсид и синапсид — чтобы пойти двумя путями.', en: 'two small amniote lineages diverging on dry carboniferous ground, one reptile-like and one mammal-like, evolutionary split' },
  { cap: '🐍 ~310 млн лет назад — Кератиновые чешуи заперли влагу — чтобы кожа рептилий не пересыхала.', en: 'keratin scales covering reptile skin to prevent water loss, paleo illustration' },
  { cap: '🍃 ~300 млн лет назад — Кордаиты — рослые семенные деревья — чтобы леса поднялись.', en: 'cordaites, tall extinct seed trees of the paleozoic forests, paleo illustration' },
  { cap: '🦎 ~300 млн лет назад — Эриопс — панцирная амфибия — правила болотами.', en: 'eryops, a large armored amphibian in a carboniferous swamp, paleo illustration' },
  { cap: '🫘 ~300 млн лет назад — Метанефрос — почка, экономящая воду, — чтобы выживать вдали от водоёмов.', en: 'metanephros, the advanced kidney of land vertebrates conserving water, paleo illustration' },
  { cap: '🌬 ~300 млн лет назад — Трахея и бронхи провели воздух вглубь — чтобы лёгкие дышали во всю глубину.', en: 'trachea and bronchi, reinforced airways branching into lungs, early amniote, paleo illustration' },
  { cap: '🌧 ~300 млн лет назад — Пересыхание болот открыло равнины — чтобы жизнь осваивала открытые пространства.', en: 'drying swamp with dead giant lycophyte trees, collapsing carboniferous rainforest, drier open landscape' },
  { cap: '⛵ ~295 млн лет назад — Диметродон — синапсид с парусом — шагал по равнинам.', en: 'dimetrodon with its iconic sail fin basking on a permian floodplain, early synapsid of the mammal lineage' },
  { cap: '🌡 ~295 млн лет назад — Парус из сосудов грелся на солнце — чтобы раньше всех прогреваться и охотиться.', en: 'dimetrodon turning its tall sail fin toward the low morning sun to warm up, thermoregulation behavior, permian landscape' },
  { cap: '🐟 ~280 млн лет назад — Мезозавры вернулись в воду, гребя лапами, — чтобы занять водную нишу.', en: 'mesosaurs, early reptiles that returned to the water, permian, paleo illustration' },
  { cap: '🦴 ~275 млн лет назад — Терапсиды подвели ноги под корпус — чтобы бегать на прямых конечностях.', en: 'permian therapsids, mammal-like reptiles with upright legs and mixed teeth, diverse warm-blooded proto-mammals' },
  { cap: '🦷 ~275 млн лет назад — Резцы, клыки и коренные разделили работу — чтобы резать, рвать и перетирать.', en: 'differentiated teeth, incisors canines and molars with separate jobs, therapsid, paleo illustration' },
  { cap: '🐅 ~265 млн лет назад — Горгонопсы — саблезубые терапсиды — правили пермью.', en: 'gorgonops, a saber-toothed therapsid predator stalking prey on a permian plain, mammal-line carnivore with a strong upright stance' },
  { cap: '🌋 ~252 млн лет назад — Сибирские траппы излили базальт и засыпали небо — чтобы запустить великое вымирание.', en: 'siberian traps, massive volcanic eruptions flooding the landscape, permian extinction, paleo illustration' },
  { cap: '☄️ ~252 млн лет назад — Великое пермское вымирание стёрло почти всё живое — чтобы расчистить сцену для новых форм.', en: 'the great permian extinction, devastated volcanic landscape, acid rain, dying giant creatures, darkest time of life on Earth' },
  { cap: '🦛 ~250 млн лет назад — Листрозавры пережили катастрофу и расплодились — чтобы заполнить опустевший мир.', en: 'lystrosaurus herds, tusked dicynodont herbivores grazing on an early triassic plain after the great extinction, recovering world' },
  { cap: '🦋 ~250 млн лет назад — Моли и жуки заполонили сушу — чтобы занять все ниши.', en: 'early moths and beetles diversifying, triassic, paleo illustration' },
  { cap: '🕳 ~250 млн лет назад — Тринаксодон копал норы и выкармливал детёнышей — чтобы беречь потомство.', en: 'thrinaxodon, a small cynodont peeking from its burrow with pups, triassic, parental care' },
  { cap: '🐬 ~250 млн лет назад — Ихтиозавры вернулись в океан — чтобы не конкурировать на суше.', en: 'ichthyosaurs, dolphin-like marine reptiles swimming in the jurassic sea, paleo illustration' },
  { cap: '🦎 ~245 млн лет назад — От выживших потянулись архозавры — предки динозавров и птиц.', en: 'early archosaurs in the triassic, ancestors of dinosaurs crocodiles and birds, paleo illustration' },
  { cap: '🐊 ~245 млн лет назад — Эупаркерия — маленький архозавроморф у истоков ветви.', en: 'euparkeria, a small triassic archosauriform, ancestor of dinosaurs, paleo illustration' },
  { cap: '🐊 ~245 млн лет назад — Эритрозух — архозавр-гигант — охотился в триасе.', en: 'erythrosuchus, a giant triassic archosaur predator, paleo illustration' },
  { cap: '🦷 ~245 млн лет назад — Циногнаты уже носили шерсть и тёплую кровь — чтобы пережить холодные ночи.', en: 'a small cynodont therapsid with whiskers and a hint of fur in a triassic burrow, closer to mammals than to reptiles' },
  { cap: '🐿 ~240 млн лет назад — Пробайногнатус обрёл почти звериный череп и жевательные мышцы — чтобы пережёвывать.', en: 'probainognathus, a tiny advanced cynodont with a more mammalian skull and strong chewing muscles, triassic, in undergrowth' },
  { cap: '🐭 ~235 млн лет назад — Хиникво́дон — быстрый цинодонт с жевательными зубами.', en: 'chiniquodon, an agile cynodont with chewing teeth hunting in the triassic, paleo illustration' },
  { cap: '🦖 ~230 млн лет назад — Герреразавр — один из первых динозавров-хищников.', en: 'herrerasaurus, one of the first true dinosaurs hunting in the triassic, paleo illustration' },
  { cap: '🦖 ~230 млн лет назад — Настал век динозавров — и предки ушли в тень, чтобы переждать эру гигантов.', en: 'majestic dinosaurs in a lush jurassic valley, giant sauropod' },
  { cap: '🦎 ~228 млн лет назад — Птерозавры заполнили небо — чтобы царить над сушей.', en: 'pterosaurs flying over the mesozoic sea, winged reptiles, paleo illustration' },
  { cap: '🐭 ~225 млн лет назад — Так оформились млекопитающие — тёплые и волосатые, чтобы жить в холоде ночи.', en: 'first tiny mammals in the late triassic, a shrew-like furry creature hiding among ferns, small dinosaurs in the background' },
  { cap: '🦛 ~220 млн лет назад — Плацериас — гигантский дицинодонт — пасся у воды.', en: 'placerias, a huge tusked dicynodont grazing in the triassic, paleo illustration' },
  { cap: '🌙 ~220 млн лет назад — В ночи цинодонты отрастили слух и нюх — чтобы охотиться, когда динозавры спят.', en: 'tiny nocturnal cynodont hunting insects under moonlight, large sensitive ears and whiskers, night scene' },
  { cap: '🦕 ~214 млн лет назад — Платеозавр — динозавр-вегетарианец — тянулся за листвой.', en: 'plateosaurus, an early herbivorous dinosaur, triassic, paleo illustration' },
  { cap: '🦦 ~205 млн лет назад — Морганукодон — переходная форма на пути к млекопитающим.', en: 'morganucodon, a small furry shrew-like protomammal hunting insects at night in the late triassic, famous transitional form between cynodonts and mammals' },
  { cap: '🏐 ~200 млн лет назад — Вольвокс собрал тысячи жгутиковых клеток в полый шар, где одни гребут, а другие размножаются, — первый опыт разделения труда.', en: 'a volvox colony, a sphere of flagellated cells, the dawn of multicellular bodies, microscopic paleo illustration' },
  { cap: '🐡 ~200 млн лет назад — Скаты сплющились и легли на дно — чтобы прятаться в песке.', en: 'early rays and skates gliding over the devonian seafloor, paleo illustration' },
  { cap: '🐿 ~200 млн лет назад — Олигокиф перешёл на растительную диету — чтобы разнообразить меню.', en: 'oligokyphus, a herbivorous cynodont with grinding teeth, triassic, paleo illustration' },
  { cap: '👂 ~200 млн лет назад — Две кости челюсти переехали в ухо — чтобы слышать тоньше.', en: 'a small triassic mammal-like creature with remarkably large sensitive ears listening in the night, its former jaw bones now hearing' },
  { cap: '🐚 ~200 млн лет назад — Улитка уха разложила звук по частотам — чтобы различать шорохи.', en: 'a cochlea, a spiral inner-ear organ sorting sound frequencies, early mammal, paleo illustration' },
  { cap: '🦴 ~200 млн лет назад — Челюсть работала на двойном шарнире — чтобы метод проб и ошибок не сломал прикус.', en: 'close-up profile of a small protomammal head in moonlight, its jaw with a double hinge, both the old and the new jaw joints working' },
  { cap: '🍼 ~200 млн лет назад — Молочные железы накормили детёнышей — чтобы выживаемость росла.', en: 'an early protomammal mother nursing her young in a hidden triassic burrow, warm dim tender scene' },
  { cap: '👂 ~200 млн лет назад — Ушная раковина поймала направление звука — чтобы находить добычу в темноте.', en: 'an external ear pinna funneling and localizing sound, early mammal, paleo illustration' },
  { cap: '💇 ~200 млн лет назад — Волосяные фолликулы утеплили тело — чтобы не мёрзнуть.', en: 'hair follicles, tiny organs producing insulating hair, early mammal, paleo illustration' },
  { cap: '🔴 ~200 млн лет назад — Эритроциты выбросили ядро — чтобы нести больше кислорода мышцам и мозгу.', en: 'red blood cells without nuclei carrying more hemoglobin, early mammal, paleo illustration' },
  { cap: '🫀 ~200 млн лет назад — Сердце разделилось на четыре камеры — чтобы кислородная кровь не смешивалась с венозной.', en: 'a four-chambered heart fully separating oxygenated and deoxygenated blood, mammals and birds, paleo illustration' },
  { cap: '🧥 ~200 млн лет назад — Густой мех сделал ночь временем зверей.', en: 'a tiny furry mammal with a full coat of insulating hair, triassic night, paleo illustration' },
  { cap: '🩸 ~200 млн лет назад — Тёплая кровь сохранила активность в мороз.', en: 'a small warm-blooded mammal staying active in the cold night, triassic, paleo illustration' },
  { cap: '👃 ~200 млн лет назад — Вибриссы читали мир в темноте — чтобы обходить препятствия.', en: 'a small mammal with sensitive whiskers sensing the dark, triassic, paleo illustration' },
  { cap: '🧠 ~200 млн лет назад — Кора больших полушарий добавила разум и память — чтобы учиться.', en: 'a tiny early mammal with an enlarged cerebral cortex highlighted in the skull, late triassic night, conceptual paleo illustration' },
  { cap: '🫁 ~200 млн лет назад — Диафрагма углубила дыхание — чтобы питать тёплое тело кислородом.', en: 'a small mammal-like creature breathing deeply with a muscular diaphragm, cross-section showing lungs and diaphragm, paleo illustration' },
  { cap: '🦕 ~200 млн лет назад — Плезиозавры скользили на длинных шеях.', en: 'plesiosaurs, long-necked marine reptiles gliding underwater, jurassic, paleo illustration' },
  { cap: '🐁 ~195 млн лет назад — Синоконодон — зверь, чьи зубы растут раз в жизни.', en: 'sinoconodon, a small furry mammaliaform in late triassic undergrowth, teeth that grow only once, the last step before true mammals' },
  { cap: '🐭 ~195 млн лет назад — Хадрокодиум — два грамма со слухом — чтобы слышать насекомых.', en: 'hadrocodium, a tiny two-gram early mammal with large sensitive ears, smallest of the mammal ancestors, night forest scene' },
  { cap: '🟤 ~165 млн лет назад — Диатомеи заключили себя в кремнезёмные створки, чтобы выживать в поверхности воды и кормить океан.', en: 'diatoms, single-celled algae in glassy silica shells, microscopic paleo illustration' },
  { cap: '🦫 ~164 млн лет назад — Касторокауда — «юрский бобёр» — нырнула за рыбой.', en: 'castorocauda, a beaver-like jurassic mammal with dense fur swimming underwater and catching fish' },
  { cap: '🦇 ~164 млн лет назад — Волатикотерий планировал между деревьями — чтобы спасаться от хищников.', en: 'volaticotherium, a small gliding mesozoic mammal with a furry flying membrane gliding between trees at night' },
  { cap: '🥚 ~160 млн лет назад — Однопроходные сохранили откладывание яиц — древний способ.', en: 'an early monotreme, an egg-laying mammal like a prehistoric platypus, mesozoic, paleo illustration' },
  { cap: '🦷 ~160 млн лет назад — Мультитуберкуляты грызли бугорчатыми зубами.', en: 'multituberculates, rodent-like jurassic mammals with complex teeth, paleo illustration' },
  { cap: '🐭 ~160 млн лет назад — Докодонт — крепкий прикус.', en: 'docodon, a small mesozoic mammal with strong chewing teeth, jurassic, paleo illustration' },
  { cap: '🐿 ~160 млн лет назад — Юрамайя — одна из первых плацентарных — взобралась на ветви.', en: 'juramaia, one of the earliest eutherian placental mammals climbing in the jurassic, paleo illustration' },
  { cap: '🐦 ~150 млн лет назад — Археоптерикс — динозавр, что отрастил перья и стал птицей.', en: 'archaeopteryx gliding between ancient conifers, feathered dinosaur' },
  { cap: '🪶 ~150 млн лет назад — Перья выросли из кератина — чтобы греть, а потом и летать.', en: 'feathers growing from keratin filaments, insulating then enabling flight, paleo illustration' },
  { cap: '🎈 ~150 млн лет назад — Воздушные мешки дали сквозное дыхание — чтобы лёгкие работали без перерыва.', en: 'bird air sacs making breathing continuous on inhale and exhale, paleo illustration' },
  { cap: '🧠 ~150 млн лет назад — Полёт потребовал мозжечка — чтобы точно двигаться в трёх измерениях.', en: 'a bird brain with a large cerebellum for flight coordination, paleo illustration' },
  { cap: '🌸 ~130 млн лет назад — На суше раскрылись цветы — чтобы привлекать опылителей.', en: 'the first flowering plants, an early angiosperm blossom in the cretaceous, paleo illustration' },
  { cap: '🐗 ~125 млн лет назад — Репеномам охотился на детёнышей динозавров — чтобы взрослеть.', en: 'repenomamus, a badger-sized mesozoic mammal feeding on a small dinosaur hatchling in a cretaceous forest' },
  { cap: '🐿 ~125 млн лет назад — Эомаия, ранняя плацентарная, дала начало приматам и китам.', en: 'eomaia, a tiny early eutherian mammal climbing a shrub branch in a cretaceous morning, delicate paws' },
  { cap: '🤰 ~125 млн лет назад — Плацента связала мать и зародыш — чтобы кормить внутри тела.', en: 'a placenta connecting mother and embryo for nutrition and oxygen, early eutherian mammal, paleo illustration' },
  { cap: '🍄 ~100 млн лет назад — Слизевики — амёбы, что в голод сливаются в одну сеть, — чтобы вместе доползти до еды.', en: 'a slime mold, amoebas merging into one crawling multicellular body, microscopic paleo illustration' },
  { cap: '💦 ~100 млн лет назад — Потовые железы охлаждали тело — чтобы бегать долго, не перегреваясь.', en: 'a small mammal with sweat glands cooling its body, paleo illustration' },
  { cap: '🐝 ~100 млн лет назад — Насекомые и цветы заключили союз — чтобы опыление стало взаимовыгодным.', en: 'an early bee visiting the first flowers, coevolution of plants and pollinators, cretaceous, paleo illustration' },
  { cap: '🎒 ~100 млн лет назад — Сумчатые достроили сумку — чтобы донашивать детёнышей.', en: 'a marsupial pouch sheltering a developing joey, paleo illustration' },
  { cap: '☄️ ~66 млн лет назад — Астероидный удар оборвал динозавров — чтобы открыть дорогу млекопитающим.', en: 'asteroid impact ending the age of dinosaurs, glowing ejecta and fiery sky' },
  { cap: '🐾 ~66 млн лет назад — Млекопитающие вышли из тени — чтобы заполнить опустевшую Землю.', en: 'early cenozoic mammals diversifying in a lush green forest after the dinosaur extinction, many varied new species' },
  { cap: '🐘 ~60 млн лет назад — От хоботных вырастут слоны — чтобы нести бивни.', en: 'an early proboscidean, a small ancestor of elephants, cenozoic, paleo illustration' },
  { cap: '🐺 ~60 млн лет назад — Креодонты — первые хищники кайнозоя.', en: 'creodonts, early carnivorous mammals hunting in the cenozoic, paleo illustration' },
  { cap: '🦅 ~55 млн лет назад — Диатрима — гигантская нелетающая птица-хищник.', en: 'diatryma, a giant flightless bird in the paleogene forest, paleo illustration' },
  { cap: '🐒 ~55 млн лет назад — Приматы развили цепкие пальцы и объёмное зрение — чтобы лазать и хватать.', en: 'early primates grasping branches in a lush tropical rainforest canopy' },
  { cap: '🎯 ~55 млн лет назад — Глаза повернулись вперёд — чтобы точно рассчитать прыжок.', en: 'stereoscopic vision, forward-facing eyes with depth perception, early primate, paleo illustration' },
  { cap: '🦇 ~52 млн лет назад — Летучие мыши освоили эхолокацию — чтобы охотиться во тьме.', en: 'early bats flying at dusk, echolocating mammals, cenozoic, paleo illustration' },
  { cap: '🐎 ~52 млн лет назад — Эогиппус — предок лошадей — пасся в лесах.', en: 'eohippus, a small early horse ancestor in the eocene forest, paleo illustration' },
  { cap: '🐒 ~50 млн лет назад — Адапис — ранний примат — поднялся в кроны.', en: 'adapis, an early lemur-like primate in the eocene forest canopy, paleo illustration' },
  { cap: '🐬 ~50 млн лет назад — Киты вернулись в море, срастив лапы в ласты.', en: 'early whale ancestors returning to the sea, ambulocetus walking and swimming in shallow water' },
  { cap: '🐺 ~40 млн лет назад — Псовые — предки собак — шли по следу.', en: 'early canids, ancestors of wolves dogs and foxes, cenozoic, paleo illustration' },
  { cap: '🦍 ~25 млн лет назад — От приматов отделились человекообразные — наша ветвь.', en: 'great apes in an african forest, knuckle-walking hominids' },
  { cap: '👍 ~25 млн лет назад — Противопоставленный палец дал захват — чтобы держать ветку и предмет.', en: 'an opposable thumb for grasping branches and objects, an early ape, paleo illustration' },
  { cap: '🌳 ~23 млн лет назад — Проконсул — ранняя бесхвостая обезьяна.', en: 'proconsul, an early tailless ape in the miocene forest, paleo illustration' },
  { cap: '🌴 ~12 млн лет назад — Дриопитек качался в кронах.', en: 'dryopithecus, a miocene ape swinging in the forest, paleo illustration' },
  { cap: '🦧 ~12 млн лет назад — Сивапитек — родич орангутанов — остался в Азии.', en: 'sivapithecus, an ancient relative of orangutans in asian forests, miocene, paleo illustration' },
  { cap: '🦍 ~8 млн лет назад — Одна ветвь дала горилл — и ушла.', en: 'the evolutionary split between the gorilla and human lineages, miocene africa, paleo illustration' },
  { cap: '🐵 ~7 млн лет назад — Другая разделилась: шимпанзе — в лес, мы — к саванне.', en: 'the split between the chimpanzee and human lineages, late miocene, paleo illustration' },
  { cap: '🌍 ~4,4 млн лет назад — Ардипитек — ранний прямоходящий гоминин.', en: 'ardipithecus, an early hominin walking between forest and savanna, paleo illustration' },
  { cap: '🚶 ~4 млн лет назад — Австралопитеки встали на ноги — чтобы видеть дальше в траве.', en: 'australopithecines walking upright across the african savanna, lucy' },
  { cap: '🦴 ~2,7 млн лет назад — Парантроп отрастил челюсти для грубой пищи.', en: 'paranthropus, a robust hominin with huge chewing muscles and teeth, paleo illustration' },
  { cap: '🪨 ~2,6 млн лет назад — Олдувайские рубила стали первым ремеслом.', en: 'olduwan stone tools, early hominins chipping flakes from cobbles, paleo illustration' },
  { cap: '🔧 ~2,6 млн лет назад — Каменные орудия открыли технологии.', en: 'early homo making stone tools at a rocky outcrop, oldowan tools' },
  { cap: '🦣 ~2,5 млн лет назад — Мегатерий — исполинский ленивец — объедал деревья.', en: 'megatherium, a giant ground sloth of the ice age, paleo illustration' },
  { cap: '🐅 ~2,5 млн лет назад — Смилодон — саблезубая кошка — охотился в ледниковье.', en: 'smilodon, a saber-toothed cat of the ice age, paleo illustration' },
  { cap: '🥩 ~2,4 млн лет назад — Homo habilis оббил первые орудия — чтобы резать и рубить.', en: 'homo habilis, an early tool-making hominin at a lakeshore, paleo illustration' },
  { cap: '🍖 ~2 млн лет назад — Мясо прибавило калорий мозгу — чтобы он рос.', en: 'early hominins scavenging and hunting for meat, paleo illustration' },
  { cap: '🤏 ~2 млн лет назад — Точный захват дал пальцам мастерство.', en: 'precision grip, fingertips against thumb handling tools, early human, paleo illustration' },
  { cap: '🚶 ~1,9 млн лет назад — Homo ergaster первым покинул Африку — чтобы идти за добычей.', en: 'homo ergaster, a tall early human walking across the savanna, paleo illustration' },
  { cap: '🔥 ~1,5 млн лет назад — Огонь согрел и родил язык у костра.', en: 'homo erectus tending a campfire at dusk, group gathered around the flames' },
  { cap: '🧊 ~600 тыс. лет назад — Homo heidelbergensis — общий предок неандертальцев и нас.', en: 'homo heidelbergensis, a large early human hunting with spears, pleistocene, paleo illustration' },
  { cap: '🦣 ~400 тыс. лет назад — Мамонт топтал ледяные степи.', en: 'a woolly mammoth in the ice age steppe, paleo illustration' },
  { cap: '🧬 ~400 тыс. лет назад — Денисовцы — кузены из Азии.', en: 'denisovans, an extinct human cousin in a cave, pleistocene, paleo illustration' },
  { cap: '❄️ ~400 тыс. лет назад — Неандертальцы шили мех и берегли мёртвых — чтобы пережить льды.', en: 'neanderthals in an ice age cave, fur clothing, spears, cold steppe outside' },
  { cap: '🦴 ~300 тыс. лет назад — Homo naledi хоронил своих — чтобы чтить мёртвых.', en: 'homo naledi, a small hominin with a mix of traits, pleistocene cave, paleo illustration' },
  { cap: '👤 ~300 тыс. лет назад — И появился Homo sapiens — чтобы воображать и сотрудничать.', en: 'homo sapiens by a campfire at night under a starry sky, cave paintings on the rock wall' },
  { cap: '🗣 ~200 тыс. лет назад — Речь передала знания — чтобы учить потомков.', en: 'early humans communicating by speech around a fire, the origin of language, paleo illustration' },
  { cap: '🧵 ~170 тыс. лет назад — Иглы сшили одежду — чтобы не мёрзнуть.', en: 'ice age humans sewing fur clothing with bone needles, paleo illustration' },
  { cap: '🌏 ~100 тыс. лет назад — На Флоресе гоминины уменьшились до «хоббитов».', en: 'homo floresiensis, a tiny island hominin in a pleistocene jungle, paleo illustration' },
  { cap: '🎨 ~70 тыс. лет назад — Он расписал пещеры — чтобы запечатлеть мир.', en: 'early humans painting animals on a cave wall by torchlight, paleo illustration' },
  { cap: '🌾 ~12 тыс. лет назад — Земледелие приручило злаки — чтобы запасать еду.', en: 'the first farmers planting wheat in the fertile crescent, neolithic, paleo illustration' },
  { cap: '🏺 ~10 тыс. лет назад — Керамика и скот — чтобы хранить и выращивать.', en: 'early humans firing clay pottery and domesticating animals, neolithic, paleo illustration' },
  { cap: '⚒ ~6 тыс. лет назад — Металлургия выплавила бронзу — чтобы делать орудия прочнее.', en: 'early metalworkers smelting bronze, the bronze age, paleo illustration' },
  { cap: '🏛 ~6 тыс. лет назад — Так выросли города и законы — цивилизация, чтобы жить вместе.', en: 'an ancient city with temples and markets, the dawn of civilization, paleo illustration' },
  { cap: '🛞 ~5,5 тыс. лет назад — Колесо сдвинуло транспорт — чтобы возить больше.', en: 'the invention of the wheel, an early cart and potters wheel, paleo illustration' },
  { cap: '✍️ ~5,4 тыс. лет назад — Письменность сохранила мысль — чтобы накапливать знания.', en: 'the first writing, cuneiform tablets and hieroglyphs, ancient, paleo illustration' },
  { cap: '🔭 ~2,5 тыс. лет назад — И наука открыла законы природы — чтобы понимать и управлять миром.', en: 'early scientists observing nature with instruments, the birth of science, paleo illustration' },
];

// стабильные id (en-промты) прежнего 70-кадрового состава — для миграции старых паков,
// где кадры лежат по позиции, а en ещё не сохранён в манифесте
const FILM_LEGACY_EN = [
  'ancient simple bacteria, first life on early Earth, microscopic single cells and stromatolite domes in shallow water',
  'cyanobacteria colonies releasing oxygen bubbles, green-blue microbial mats in sunlit shallow water, microscopic view',
  'the great oxidation event, ancient Earth with rusty iron-stained oceans and a hazy sky, oxygen poisoning the old anaerobic world',
  'archaea extremophiles thriving in a boiling volcanic hot spring, steam and colorful minerals, microscopic view',
  'a larger cell engulfing a smaller bacterium, endosymbiosis, the origin of mitochondria, microscopic view',
  'eukaryotic cell with a nucleus and mitochondria, complex glowing microscopic world',
  'two tiny eukaryotic cells fusing in conjugation, exchanging genetic material under a microscope, the origin of sexual reproduction',
  'amoebas and flagellates swimming and hunting, single-celled protists, microscopic view',
  'green algae filaments underwater, sunlight rays through clear ancient water',
  'colonial flagellates forming hollow spheres, the origin of multicellular life, microscopic view',
  'ancient sea sponges attached to rocks in a deep early ocean, the very first animals, water flowing through their bodies',
  'snowball Earth, the whole planet covered in ice seen from space, blue-white frozen world',
  'ediacaran soft-bodied creatures on the ancient seafloor, dickinsonia and charnia fronds',
  'early jellyfish and soft cnidarians drifting in the ediacaran sea, first nerve nets and stinging cells, translucent',
  'cambrian explosion, shallow sea teeming with strange early animals, anomalocaris and trilobites, underwater',
  'flatworms gliding over the seafloor, simple bilateral body plan, underwater, microscopic view',
  'segmented marine polychaete worms burrowing in ancient seafloor sediment, underwater',
  'ancient shelled mollusks crawling on the paleozoic seafloor, underwater',
  'trilobites and sea scorpions hunting in paleozoic shallow water, jointed legs and armor',
  'paleozoic sea with coral reefs and crinoid sea lilies swaying',
  'pikaia, a small swimming chordate with a notochord, cambrian sea, underwater',
  'lancelets, small translucent fish-like chordates buried upright in sea sand, living blueprint of the backbone body plan',
  'jawless armored ostracoderm fish swimming in a silurian sea',
  'placoderm fish with jaws and prehistoric sharks hunting in a devonian ocean',
  'schools of ancient bony fish in a devonian coral sea, underwater',
  'a lungfish breaching the surface of a drying devonian pond to breathe air, fleshy lobed fins',
  'lobe-finned coelacanth-like fish with fleshy fins breathing air at the water surface, devonian swamp',
  'first land plants, mosses and primitive ferns colonizing barren devonian land',
  'tiktaalik, a fish with wrist-like fins propping itself in shallow water, evolutionary transition from fish to tetrapod',
  'acanthostega, an early tetrapod with eight-toed limbs in shallow water, devonian, a transitional fish with legs',
  'ichthyostega, an early four-legged tetrapod crawling out of the water onto a muddy shore, giant ferns',
  'early amphibians in a carboniferous swamp, salamander-like creatures, giant dragonflies overhead',
  'giant carboniferous insects, meganeura dragonflies and cockroaches in giant fern forest',
  'giant carboniferous forest, enormous club mosses and horsetails, humid swampy landscape',
  'early reptile guarding a shelled amniotic egg on dry permian land',
  'two small amniote lineages diverging on dry carboniferous ground, one reptile-like and one mammal-like, evolutionary split',
  'drying swamp with dead giant lycophyte trees, collapsing carboniferous rainforest, drier open landscape',
  'dimetrodon with its iconic sail fin basking on a permian floodplain, early synapsid of the mammal lineage',
  'dimetrodon turning its tall sail fin toward the low morning sun to warm up, thermoregulation behavior, permian landscape',
  'permian therapsids, mammal-like reptiles with upright legs and mixed teeth, diverse warm-blooded proto-mammals',
  'gorgonops, a saber-toothed therapsid predator stalking prey on a permian plain, mammal-line carnivore with a strong upright stance',
  'the great permian extinction, devastated volcanic landscape, acid rain, dying giant creatures, darkest time of life on Earth',
  'lystrosaurus herds, tusked dicynodont herbivores grazing on an early triassic plain after the great extinction, recovering world',
  'a small cynodont therapsid with whiskers and a hint of fur in a triassic burrow, closer to mammals than to reptiles',
  'probainognathus, a tiny advanced cynodont with a more mammalian skull and strong chewing muscles, triassic, in undergrowth',
  'thrinaxodon, a small cynodont peeking from its burrow with pups, triassic, parental care',
  'tiny nocturnal cynodont hunting insects under moonlight, large sensitive ears and whiskers, night scene',
  'a small triassic mammal-like creature with remarkably large sensitive ears listening in the night, its former jaw bones now hearing',
  'close-up profile of a small protomammal head in moonlight, its jaw with a double hinge, both the old and the new jaw joints working',
  'an early protomammal mother nursing her young in a hidden triassic burrow, warm dim tender scene',
  'sinoconodon, a small furry mammaliaform in late triassic undergrowth, teeth that grow only once, the last step before true mammals',
  'morganucodon, a small furry shrew-like protomammal hunting insects at night in the late triassic, famous transitional form between cynodonts and mammals',
  'first tiny mammals in the late triassic, a shrew-like furry creature hiding among ferns, small dinosaurs in the background',
  'majestic dinosaurs in a lush jurassic valley, giant sauropod',
  'hadrocodium, a tiny two-gram early mammal with large sensitive ears, smallest of the mammal ancestors, night forest scene',
  'castorocauda, a beaver-like jurassic mammal with dense fur swimming underwater and catching fish',
  'volaticotherium, a small gliding mesozoic mammal with a furry flying membrane gliding between trees at night',
  'repenomamus, a badger-sized mesozoic mammal feeding on a small dinosaur hatchling in a cretaceous forest',
  'eomaia, a tiny early eutherian mammal climbing a shrub branch in a cretaceous morning, delicate paws',
  'archaeopteryx gliding between ancient conifers, feathered dinosaur',
  'asteroid impact ending the age of dinosaurs, glowing ejecta and fiery sky',
  'early cenozoic mammals diversifying in a lush green forest after the dinosaur extinction, many varied new species',
  'early whale ancestors returning to the sea, ambulocetus walking and swimming in shallow water',
  'early primates grasping branches in a lush tropical rainforest canopy',
  'great apes in an african forest, knuckle-walking hominids',
  'australopithecines walking upright across the african savanna, lucy',
  'early homo making stone tools at a rocky outcrop, oldowan tools',
  'homo erectus tending a campfire at dusk, group gathered around the flames',
  'neanderthals in an ice age cave, fur clothing, spears, cold steppe outside',
  'homo sapiens by a campfire at night under a starry sky, cave paintings on the rock wall'
];

// «Неолурк»-стиль описаний (вторая версия подписей, та же картинка)
const FILM_LURK_CAPS = [
  'Каменюка, слепившаяся из космического мусора и остывшая до состояния «можно жить, если очень постараться».',
  'Планету размером с Марс вреза́ли в Землю — так завелась Луна. Космическое ДТП с хорошей страховкой.',
  'Вулканы надышали небо, полил дождь — и Земля завела океаны. Климат-контроль, версия 0.1.',
  'В луже из метана и аммиака молнии нахимичили кирпичики жизни — методом «авось что-нибудь получится».',
  'Циркон из Джек-Хиллс — древнейший камень на планете. Хранится лучше, чем ваши детские фотографии.',
  'Воде на поверхности — 4,3 млрд лет. Океан устроился раньше, чем вы успели бы выговорить «гидросфера».',
  'Аминокислоты — те самые кубики, из которых потом соберут вообще всё, включая вас.',
  'Астероиды лупили по всем планетам: Луна до сих пор в кратерах, как лицо каскадёра после смены.',
  'Углерод в цирконе шепчет: «жизнь была». Если уже тогда — значит, мы все живём в кредит вечности.',
  'Гнейсы Акаста — первый камень, доживший до нашего времени. Древний, но в отличной форме.',
  'Из сахара, кислоты и фосфата собрались нуклеотиды — буквы алфавита, которому суждено стать ДНК.',
  'РНК научилась копировать саму себя — и от этого раздулась до «я умная молекула».',
  'А чтобы реакции шли не вечно, РНК придумала ускорять их сама — так появились рибозимы.',
  'Лука — последний общий предок: по сути, всем живым привет от одного очень древнего деда.',
  'Дождь пошёл по кругу — водопровод природы запустили раньше, чем появился сантехник.',
  'Липиды сложились в пузырёк и сказали: «Это теперь мой дом». Родилась первая клетка.',
  'Белки свернулись в клубки и разогнали всю химию — ферменты в деле.',
  'ДНК пришла на смену РНК: информационная безопасность превыше всего, знаете ли.',
  'Бактерии отделились и заселили всё, что плохо лежит.',
  'Графит из Исуа — древнейшая химическая подпись жизни. Гостевая книга на 3,7 млрд лет.',
  'Первые континенты собрались в Ваальбару — древнейший суперконтинент. Недвижимость планетарного масштаба.',
  'Клетки научились сжигать еду ради энергии — спортзал эволюционного уровня.',
  'Гены начали ходить по рукам: обменялся с соседом — и уже гений.',
  'Делению клетки научилась ещё раньше, чем делу.',
  'Археи — вторые из этой движухи, но живут там, где нормальные не сунутся.',
  'Метаногены портят воздух метаном уже миллиарды лет.',
  'Термофилы варятся в кипятке и в ус не дуют — белки закалённые.',
  'Аноксигенный фотосинтез — фотосинтез без кислорода, потому что кислород тогда ещё не завезли.',
  'Первые строматолиты — микробные хатки на 3,48 млрд лет. Ипотека до сих пор не закрыта.',
  'Галофилы живут в рассоле, потому что обычная вода — это слабо.',
  'Магнитные бактерии — первые, кто купил себе компас.',
  'Цианобактерии разложили воду и случайно выпустили кислород. Ой.',
  'Строматолиты — каменные башни из цианобактерий, которым было скучно поодиночке.',
  'Кто-то научился плеваться кислородом раньше «официального» выдоха. Микроб-первопроходец.',
  'Железо в океане ржавело от микробного кислорода — так копилось сырьё для будущих небоскрёбов.',
  'Континенты сбились в Кенорленд — предок всех «Пангей». Оптовая сборка суши.',
  'Цианобактерии взялись за руки в нити — первопроходцы многоклеточности, готовят кислородную бомбу.',
  'Плиты научились подныривать друг под друга — завёлся тектонический лифт. Без него ни гор, ни нас.',
  'Архей сдал пост Протерозою. Цианобактерии в тренде, кислород — в чёрном списке зелёных.',
  'Кислород давал первые «вдохи» — как чих перед глобальной кислородной эпидемией.',
  'Кислород наконец остался в атмосфере — как подросток, который перестал впитывать всё без разбора.',
  'Кислород пришёл и выпилил почти всех, кто им не дышал. Классика.',
  'Озон встал на защиту от ультрафиолета — солнцезащитный крем планетарного масштаба.',
  'Песок поржавел от кислорода — и заодно оставил геологам улику на 2,31 млрд лет.',
  'Кислород разломал парник — и планета ушла в минус. Первый снежок, но не последний.',
  'Франсвильская биота — возможно, первые многоклеточные. А может, и нет. Наука гадает.',
  'Архея сожрала бактерию, но не до конца — та стала митохондрией и теперь пашет на хозяина.',
  'Эукариоты — клетки, которые завели себе ядро и органеллы, как цивилизованные люди.',
  'Эукариота проглотила ещё и цианобактерию — получила хлоропласт и бесплатный обед из света.',
  'Амёбы и жгутиконосцы — первые охотники: поплыли, поползли, догнали.',
  'Зелёные водоросли запустили фабрику органики и кормят всех даром.',
  'Водоросли перестали расходиться после деления — так появились многоклеточные.',
  'Половое размножение завезло разнообразие: теперь каждый второй — не клон.',
  'Инфузории — одноклеточные, которые гребут ресничками и жрут всё подряд.',
  'Апикомплексы — паразиты, которые решили: зачем работать, если можно жить внутри.',
  'Арцеллы клеят себе домики из песка — хобби у амёб.',
  'Эвглена с рубиновым глазком — уже подглядывает за светом.',
  'Грибы — те ещё гетеротрофы, которые ближе к зверям, чем к цветочкам.',
  'Клетки сбились в колонии, потому что вместе — сила.',
  'Хоанофлагелляты — ближайшие родичи животных, но всё ещё одинокие.',
  'Планету заморозило целиком — «Земля-снежок», всем лежать и мёрзнуть.',
  'Бластула — полый шар клеток, первый шаг к настоящему организму.',
  'Губки — животные, которые решили просто сидеть и фильтровать воду.',
  'Хоаноциты губок дружно машут жгутиками — коллектив мечты.',
  'Льды отступили, и на дне вылезли эдиакарцы — мягкие, странные и крупные.',
  'Трихоплакс — живой образец минимализма: плоская тарелочка и всё.',
  'Стрекающие обзавелись нервами и жалящими клетками — больно и по делу.',
  'Рангеоморфы ветвились как могли и жрали всей поверхностью.',
  'Первые существа с мышцами поползли и оставили следы в иле.',
  'У плоских червей появились глазные пятна — примитив, но свет от тьмы отличить можно.',
  'Пятно вдавилось в чашу — теперь хоть понятно, с какой стороны свет.',
  'Кембрийский взрыв: все одновременно обзавелись глазами, панцирями и агрессией.',
  'Фораминиферы отрастили кальцитовые домики — недвижимость в планктоне.',
  'Всякая мелочь обзавелась раковинами — панцирь решает.',
  'Плоские черви обрели двусторонность: перед, зад, спина, брюхо.',
  'У червей спереди нервные клетки сбились в кучу — первый мозг, ура.',
  'Нервная система червей — «лестница» из стволов и узлов. И это работало.',
  'Моллюски спрятались в раковину — интроверты океана.',
  'Брахиоподы — двустворчатые фильтраторы, которых теперь почти не осталось.',
  'Ланцетник — живой черновик позвоночных, зарывшийся в песок.',
  'Археоциаты строили первые рифы из извести — застройщики дна.',
  'Трилобиты собрали фасеточный глаз из сотни линз и впервые увидели мир.',
  'Членистоногие: хитин, членики, ножки. Самый успешный дизайн среди беспозвоночных.',
  'Радиолярии выточили стеклянные скелеты — красиво, но хрупко.',
  'Хрусталик сфокусировал картинку — теперь не размытые пятна, а нормально.',
  'Кольчатые черви расчленили себя на сегменты — модульная сборка.',
  'Сквозной кишечник: зашло с одной стороны — вышло с другой. Конвейер.',
  'Сосуды застучали — прообраз сердца. Насос, а не орган чувств.',
  'Артерии, вены, капилляры — кровь наконец пошла по кругу.',
  'В каждый сегмент — по нервному узлу. Распределённый интеллект уровня червя.',
  'Гемоглобин — белок, таскающий кислород. Простой, как всё гениальное.',
  'Иглокожие придумали пятилучевую симметрию — не как у всех.',
  'Жаберные щели прорезались в глотке — сначала фильтр, потом жабры.',
  'Хайкоуихтис — древнейшее хордовое, почти рыба, но ещё нет.',
  'Аномалокарис — первый суперхищник, терроризировавший кембрийских соседей.',
  'Опабиния — пять глаз и хобот: кембрий, конечно, странный был.',
  'Уиваксия отрастила шипы и стала похожа на бронированного слизня.',
  'Метасприггина завела хорду — стержень, с которого начнётся позвоночник.',
  'Пикайя плавала, изгибая хорду — будущий позвоночник в зачатке.',
  'Трилобиты сворачивались в шар — древняя стратегия «не трогай меня».',
  'Вегетативная нервная система — автопилот тела, работает без участия мозга.',
  'Щитовидка задала темп метаболизму — маленькая железа, большие последствия.',
  'Поджелудочная взялась за сахар — что может пойти не так.',
  'Мозг разделился на три отдела — специализация началась.',
  'Пронефрос — первая почка, фильтр для полостной жижи.',
  'Полукружные каналы — встроенный гироскоп, чтобы не шатало.',
  'Печень — химическая лаборатория и склад, всё в одном.',
  'Кораллы и морские лилии расцвели — на дне стало красиво.',
  'Коралловые рифы — подводные мегаполисы, где жить хорошо.',
  'Бесчелюстные рыбы в костяной броне — первые позвоночные, но кусаться не умеют.',
  'Адаптивный иммунитет — клетки, которые запоминают врага в лицо.',
  'Конодонты обзавелись первыми зубами — маленькие, но уже больно.',
  'Эмаль покрыла зубы — теперь они переживут почти всё.',
  'Харовые водоросли — пресноводные предки растений, которые ещё не вышли из воды.',
  'Наутилоиды — моллюски с реактивным хвостом, дрейфующие по ордовику.',
  'У наутилуса глаз работает как камера-обскура — без линзы, но картинка есть.',
  'Аркуалии — первые камушки вокруг хорды, зародыш позвонков.',
  'Позвонки сомкнулись в кольца и взяли спинной мозг в осаду (в хорошем смысле).',
  'Нервные дуги прикрыли спинной мозг — броня для магистрали.',
  'Мхи и папоротники заняли сушу — пионеры без хлорки.',
  'Эвриптериды — морские скорпионы, хищники силура. Лучше не встречаться.',
  'Членистоногие вылезли на сушу — панцирь от пересыхания спасает.',
  'Челюсти собрались из жаберных дуг — теперь можно кусать.',
  'Жаберные дуги переработались в челюсти — апгрейд «дыхание → укус».',
  'Куксония проложила в стебле водопровод.',
  'Костные рыбы заменили хрящ на кость — скелет стал лёгким и прочным.',
  'Отолиты — камешки в ухе, чтобы знать, где верх.',
  'Боковая линия рыбы чувствует колебания воды — встроенный радар.',
  'Желудок — кислый мешок для первичного разбора еды.',
  'Спиральный клапан удлинил кишечник — всасывай больше.',
  'Миелин ускорил нервы — рефлексы стали молниеносными.',
  'Костный мозг взялся штамповать клетки крови — конвейер запущен.',
  'Передний мозг разросся ради обоняния — чем пахнет ужин?',
  'Сердце рыб — два отдела и один круг: просто и работает.',
  'Акулы — хрящевые машины для убийства, почти без изменений за эоны.',
  'Плавательный пузырь держал рыбу на плаву, а потом решил стать лёгкими.',
  'Парные плавники — четыре лопасти, из которых вырастут руки и ноги.',
  'Чешуя из дентина и эмали — рыбья броня от царапин.',
  'Целакант — кистепёрая, которая пережила всех и не изменилась.',
  'Лучепёрые рыбы захватили все воды — расширение прошло успешно.',
  'Двоякодышащие всплыли за воздухом — засуха им больше не страшна.',
  'Из плавательного пузыря выросли лёгкие — переход на воздух.',
  'Грибы перерабатывали мёртвое дерево — коммунальная служба леса.',
  'Кистепёрые поползли по дну на лопастях — на пути к суше.',
  'Кости плавника — те же кости, что станут нашей рукой. Прикиньте.',
  'Внутреннее оплодотворение — размножение офлайн, без воды.',
  'Эустеноптерон уже носил в плавнике плечо и запястье.',
  'Археоптерис вымахал в настоящее дерево — лес начался.',
  'Дунлеостей — плакодерма-гигант, кусает лезвиями костяных челюстей.',
  'Пандерихтис льнул к мелководью — курорт у берега.',
  'Тиктаалик отжимался на мелководье — рыба на пороге суши.',
  'Запястье собралось из костей плавника — рыба отрастила руку.',
  'Акантостега выползла на восьми пальцах — неуклюже, но уже на суше.',
  'Пятипалая кисть стала стандартом лапы для всех наземных.',
  'Ихтиостега выбралась на берег и задышала — суша покорена.',
  'Семя упаковало зародыш с едой — растение в походном наборе.',
  'На суше глаз обзавёлся роговицей и радужкой — оптика по-взрослому.',
  'Шея появилась — можно крутить головой, как приличному организму.',
  'Амфибии вышли на сушу, но икру метали по старинке — в воду.',
  'Трёхкамерное сердце — два круга кровообращения, апгрейд для суши.',
  'Барабанная перепонка поймала звук — воздух начали слышать.',
  'Крылья подняли насекомых — первые покорители неба.',
  'Голосеменные размножались шишками — без цветов и понтов.',
  'Каменноугольные леса запасли уголь на будущее.',
  'Амниотическое яйцо со скорлупой — размножение пошло всухую.',
  'Гилому́с — первая рептилия, побежала по суше.',
  'Амниоты раскололись на рептилий и звероящеров — два пути, одна тусовка.',
  'Кератиновые чешуи заперли влагу — кожа рептилий стала гидроизоляцией.',
  'Кордаиты — палеозойские деревья, ныне покойные.',
  'Эриопс — панцирная амфибия, хозяйка болот.',
  'Метанефрос — почка, которая экономит воду. Суша того требует.',
  'Трахея и бронхи провели воздух вглубь — дыхание стало серьёзным.',
  'Болота пересохли — равнины открылись, выживай как хочешь.',
  'Диметродон с парусом — первый шаг к тёплой крови.',
  'Парус грелся на солнце — солнечная батарея пермского периода.',
  'Мезозавры вернулись в воду — рептилии, скучавшие по океану.',
  'Терапсиды поджали ноги под корпус — побежали по-млекопитающему.',
  'Резцы, клыки и коренные — зубы поделили обязанности.',
  'Горгонопсы — саблезубые терапсиды, гора перми.',
  'Сибирские траппы извергли базальт — и начался ад.',
  'Пермское вымирание выпилило почти всех — генеральная уборка планеты.',
  'Листрозавры пережили апокалипсис и расплодились как кролики.',
  'Моли и жуки расползлись по суше — вся в мелких.',
  'Тринаксодон копал норы и нянчил детёнышей.',
  'Ихтиозавры — рептилии, потянуло обратно в море.',
  'Архозавры поднялись после катастрофы — предки динозавров и птиц.',
  'Эупаркерия — мелкий архозавроморф у истоков большой династии.',
  'Эритрозух — архозавр с головой-чемоданом, охотник триаса.',
  'Циногнаты отрастили шерсть и усы — почти млекопитающие.',
  'Пробайногнатус — череп уже почти звериный.',
  'Хиникво́дон — быстрый цинодонт с жевательными зубами.',
  'Герреразавр — один из первых динозавров, уже зубастый.',
  'Динозавры пришли и заняли всё — мы в тень, тихо-тихо.',
  'Птерозавры — летающие ящеры, хозяева мезозойского неба.',
  'Млекопитающие оформились: тёплые, пушистые, мелкие.',
  'Плацериас — дицинодонт-гигант, мирный травоядный гигант.',
  'Ночью цинодонты развили слух и нюх — динозавры спят, мы охотимся.',
  'Платеозавр вставал на задние лапы — вегетарианец с выпендрёжем.',
  'Морганукодон — переходная форма, нам всё ещё стыдно, что чуть не потерялись.',
  'Вольвокс — шар из тысяч клеток, где одни гребут, а другие тусят.',
  'Скаты сплющились и закопались в песок — идеальная маскировка.',
  'Олигокиф перешёл на вегетарианство — диета триаса.',
  'Кости челюсти переехали в ухо — так появился тонкий слух.',
  'Улитка уха разобрала звук по частотам — аудиофилы завелись.',
  'Челюсть работала на двойном шарнире — техподдержка эволюции.',
  'Молоко накормило детёнышей — и выживаемость взлетела.',
  'Ушная раковина поймала направление звука — слышно, откуда летит еда.',
  'Волосяные фолликулы утеплили — мех решает.',
  'Эритроциты выбросили ядро ради лишнего кислорода.',
  'Четырёхкамерное сердце — кровь больше не смешивается, всё по-науке.',
  'Густой мех сделал ночь нашей.',
  'Тёплая кровь — плюс к выживанию в мороз.',
  'Вибриссы прощупали темноту — усы на службе.',
  'Кора больших полушарий — тут завёлся разум.',
  'Диафрагма — дышите глубже.',
  'Плезиозавры — длинные шеи, странные ребята.',
  'Синоконодон — зубы растут один раз, без права на исправление.',
  'Хадрокодиум — два грамма дерзости со слухом.',
  'Диатомеи живут в стеклянных коробках и кормят океан.',
  'Касторокауда — юрский «бобёр», ныряла за рыбой.',
  'Волатикотерий планировал меж деревьями — предок летающих.',
  'Однопроходные откладывают яйца — млекопитающие с доисторическим пасхальным набором.',
  'Мультитуберкуляты — юрские «грызуны».',
  'Докодонт — зверёк с крепким прикусом.',
  'Юрамайя — ранняя плацентарная на ветвях.',
  'Археоптерикс — динозавр, которому надоело ходить.',
  'Перья выросли из кератина: сперва грели, потом полетели.',
  'Воздушные мешки — птица дышит насквозь, без пауз.',
  'Мозжечок отточил полёт — координация на высоте.',
  'Цветы распустились — природа стала красивой и хитрой.',
  'Репеномам ел динозаврятину — дерзкий барсук.',
  'Эомаия — мама всех плацентарных, включая нас.',
  'Плацента связала мать и плод — внутриутробное общежитие.',
  'Слизевики — амёбы, которые в голодный год объединяются в одного ползучего монстра.',
  'Пот охладил — можно бежать марафон, не сварившись.',
  'Насекомые и цветы заключили союз — опыление, короче.',
  'Сумчатые донашивают детей в сумке — портативный инкубатор.',
  'Астероид прилетел — и динозавров как не бывало.',
  'Млекопитающие вышли из подполья и захватили мир.',
  'От хоботных вырастут слоны — сначала мелкие, потом гиганты.',
  'Креодонты — первые хищники кайнозоя.',
  'Диатрима — гигантская нелетающая птица, страшная и громкая.',
  'Приматы развили хват и объёмное зрение.',
  'Глаза вперёд — стереоскопическая точность прыжка.',
  'Летучие мыши освоили эхолокацию — видят ушами.',
  'Эогиппус — лошадь размером с собак, как мило.',
  'Адапис — примат, полезший в кроны.',
  'Киты вернулись в океан — скучали по воде, получается.',
  'Псовые — предки собак, волков и лис.',
  'Человекообразные отделились — здравствуй, наша ветка.',
  'Большой палец напротив — теперь можно хватать.',
  'Проконсул — ранняя бесхвостая обезьяна, почти начальник.',
  'Дриопитек качался в кронах — беззаботное миоценовое время.',
  'Сивапитек — родич орангутанов, остался в Азии.',
  'Гориллы ушли своей дорогой — цивилизованно разошлись.',
  'Шимпанзе отправились в лес, а мы — ловить приключения в саванне.',
  'Ардипитек — уже прямоходящий, но ещё не совсем человек.',
  'Австралопитеки встали на две ноги — мир увидели сверху.',
  'Парантроп накачал челюсти — жуй, а не думай.',
  'Олдувайские рубила — ремесло началось.',
  'Каменные орудия — технология пошла вверх.',
  'Мегатерий — ленивец размером с дом, объедал лес.',
  'Смилодон — саблезубая кошка с клыками-кинжалами.',
  'Homo habilis оббил камень — «умелый», как никак.',
  'Мясо подкормило мозг — тот и вырос.',
  'Точный захват дал руке ювелирку.',
  'Homo ergaster собрал вещи и вышел из Африки.',
  'Огонь согрел и поджарил — а ещё у костра родился трёп.',
  'Homo heidelbergensis — папа неандертальцев и наш.',
  'Мамонт — шерстяной титан ледниковых степей.',
  'Денисовцы — загадочные кузены из Азии, почти невидимы.',
  'Неандертальцы шили мех и пережили льды — крепкие ребята.',
  'Homo naledi хоронил своих — уважение к мёртвым.',
  'Homo sapiens — воображение, язык и кооперация. Понеслась.',
  'Речь стала передавать знания — бессмертие не в генах, а в словах.',
  'Иглы сшили одежду — мода и выживание в одном.',
  'На Флоресе гоминины уменьшились — «хоббиты», блин.',
  'Пещерная живопись — первые лайки за тысячи лет до интернета.',
  'Земледелие приручило злаки — человечество осело.',
  'Керамика и скот — быт наладился.',
  'Металлургия выплавила бронзу, потом железо — инструменты заострились.',
  'Города, законы, торговля — цивилизация, вот это всё.',
  'Колесо сдвинуло повозки — логистика первого уровня.',
  'Письменность сохранила мысль — теперь можно не помнить, а записать.',
  'Наука — метод пробовать и смотреть, что выйдет. Работает.',
];

// ===== ПОДРОБНАЯ ШКАЛА — малые события для любознательных (отдельный режим, не входит в основную ленту) =====
const FILM_MINOR = [
  { cap: '🌕 ~4,47 млрд лет назад — Луна закрепилась на орбите и начала медленно отдаляться, поднимая исполинские приливы, — чтобы тормозить вращение Земли.',
    en: 'the newly formed Moon low over a young Earth, huge primordial tides, Hadean, paleo illustration',
    lurk: 'Луна висела низко и тянула океан приливами — тормоз для планеты.' },
  { cap: '🔷 ~3,2 млрд лет назад — На юге Африки отложилась Барбертонская толща — древнейшие хорошо сохранившиеся осадки со следами микробов, — чтобы беречь геологическую летопись почти от начала мира.',
    en: 'the Barberton Greenstone Belt, ancient well-preserved sedimentary rocks with microbial traces, Paleoarchean, paleo illustration',
    lurk: 'Барбертонская толща — архив на 3,2 млрд лет. Лучше любого дневника.' },
  { cap: '❄️ ~2,9 млрд лет назад — Понгольское оледенение сковало лёд в средних широтах — древнейшее известное оледенение, — чтобы показать, что холода бывали и без кислорода.',
    en: 'the Pongola glaciation, the oldest known ice age, glaciers at mid-latitudes on an Archean Earth, paleo illustration',
    lurk: 'Первые ледники полезли в широты — зима пришла задолго до зимы.' },
  { cap: '🌀 ~1,85 млрд лет назад — В породах появилась грипания — спиральный организм размером с карандаш, — чтобы считаться древнейшей вероятной эукариотной водорослью.',
    en: 'Grypania spiralis, an early spiral single-celled eukaryote in a Paleoproterozoic sea, paleo illustration',
    lurk: 'Грипания — первая спирулька эволюции. Эукариоты уже в деле.' },
  { cap: '🔬 ~1,6 млрд лет назад — Строматолиты Ганфлинт сохранили древнейшую уверенную микрофлору — десятки видов прокариот, — чтобы впервые увидеть докембрийскую жизнь в мелочах.',
    en: 'the Gunflint chert microbiota, a rich assemblage of Precambrian microfossils preserved in stromatolites, paleo illustration',
    lurk: 'Ганфлинт показал микробное разнообразие — целый зоопарк в камне.' },
  { cap: '🩷 ~1,2 млрд лет назад — Красная водоросль Bangiomorpha освоила половое размножение — древнейший организм с известным полом, — чтобы разнообразить потомство.',
    en: 'Bangiomorpha pubescens, the oldest known sexually reproducing red alga in a Mesoproterozoic sea, paleo illustration',
    lurk: 'Бангиоморфа завела половое размножение — генетическая лотерея запущена.' },
  { cap: '🧩 ~1,2 млрд лет назад — Начала собираться Родиния — суперконтинент, стянувший почти всю сушу, — чтобы через полмиллиарда лет рассыпаться вновь.',
    en: 'the supercontinent Rodinia assembling from scattered continents, a Mesoproterozoic landmass, paleo illustration',
    lurk: 'Родиния собрала всю сушу в один массив — мегаконтинент, определённо.' },
  { cap: '💔 ~800 млн лет назад — Родиния затрещала и распалась на куски, — чтобы перекроить карту планеты и открыть новые океаны.',
    en: 'the breakup of Rodinia, a supercontinent rifting apart and opening new oceans, Neoproterozoic, paleo illustration',
    lurk: 'Родиния разъехалась по швам — континенты отправились в свободное плавание.' },
  { cap: '🥶 ~717 млн лет назад — Стуртианское оледенение заморозило почти всю планету — первая из двух «Земель-снежков», — чтобы испытать жизнь льдом до экватора.',
    en: 'the Sturtian glaciation, a snowball Earth with ice sheets reaching the equator, Neoproterozoic, paleo illustration',
    lurk: 'Стуртиан превратил планету в снежок — жизнь сжалась в лужах у вулканов.' },
  { cap: '🧊 ~635 млн лет назад — Мариноанское оледенение повторило заморозку — льды до экватора, — чтобы после таяния жизнь рванула вперёд.',
    en: 'the Marinoan glaciation, the second snowball Earth, global ice cover, Neoproterozoic, paleo illustration',
    lurk: 'Мариноан — второй снежок. После оттепели началась эдиакарская движуха.' },
  { cap: '🐌 ~555 млн лет назад — Кимберелла поползла по дну, оставляя следы, — чтобы стать древнейшим известным ползающим животным.',
    en: 'Kimberella, an early bilaterian creeping across the Ediacaran seafloor leaving trails, paleo illustration',
    lurk: 'Кимберелла поползла — первая, кто догадался сдвинуться с места.' },
  { cap: '🏺 ~548 млн лет назад — Клоудина отрастила минеральный скелет-трубочку, — чтобы положить начало панцирям и раковинам.',
    en: 'Cloudina, one of the first animals with a mineralized tube skeleton, Ediacaran reef, paleo illustration',
    lurk: 'Клоудина — первая в скелете. Мода на панцири пошла с неё.' },
  { cap: '🦐 ~518 млн лет назад — Чэнцзянская фауна замуровала кембрийское разнообразие с глазами, мозгами и органами, — чтобы дать почти живых ископаемых.',
    en: 'the Chengjiang biota, exquisitely preserved Cambrian animals with eyes and soft parts, paleo illustration',
    lurk: 'Чэнцзян — кембрий в деталях: не скелеты, а целые твари с мозгами.' },
  { cap: '🗿 ~505 млн лет назад — Берджесс-Шейл явил миру странных кембрийских тварей, — чтобы стать самым знаменитым окном в древний океан.',
    en: 'the Burgess Shale, bizarre soft-bodied Cambrian animals buried in mud, paleo illustration',
    lurk: 'Берджесс-Шейл — витрина кембрийских чудиков. Наука до сих пор чешет затылок.' },
  { cap: '🌱 ~470 млн лет назад — Растения оставили первые споры с прочной оболочкой, — чтобы нащупать путь из воды на сушу.',
    en: 'the first land plant spores, cryptospores from early terrestrial vegetation, Ordovician, paleo illustration',
    lurk: 'Споры с оболочкой — растения начали паковать чемоданы на сушу.' },
  { cap: '💀 ~445 млн лет назад — Ордовикско-силурийское вымирание сгубило большинство морских видов — второе из великих вымираний, — чтобы встряхнуть экосистемы океана.',
    en: 'the Ordovician-Silurian extinction, seas losing most of their species, a cold Ordovician ocean, paleo illustration',
    lurk: 'Ордовик закончился массовым вымиранием — море устроило большую чистку.' },
  { cap: '🏞️ ~410 млн лет назад — Райни-черт в Шотландии сохранил древнейшую наземную экосистему — мхи, членистоногие и грибы, — чтобы показать первую сушу в деталях.',
    en: 'the Rhynie chert, the oldest preserved terrestrial ecosystem with early plants and arthropods, Devonian, paleo illustration',
    lurk: 'Райни-черт — фотка первой суши: мхи, клещи и грибы в HD-кремне.' },
  { cap: '🐕 ~15 тыс. лет назад — Человек приручил волка — так появилась собака, первое домашнее животное, — чтобы делить очаг и охоту.',
    en: 'the domestication of the dog, an early human and a friendly wolf by a fire, the first domesticated animal, paleo illustration',
    lurk: 'Волк подсел к костру и стал собакой — лучший кадровый ход человечества.' },
];
let filmStages = FILM_STAGES;
let filmLurks = FILM_LURK_CAPS;
let filmDetailed = false;
let filmGenQuiet = false;   // «тихая» генерация (смена шкалы): без автозапуска фильма и без автосохранения пака

function filmAnchorOf(cap) {
  const m = (cap || '').match(/^\S+\s+~(.+?)\s+лет\s+назад\s*—/s);
  if (!m) return 0;
  const tok = m[1];
  const um = tok.match(/(млрд|млн|тыс)/);
  const unit = um ? um[1] : 'млн';
  const U = { 'млрд': 1e9, 'млн': 1e6, 'тыс': 1e3 };
  return parseFloat(tok.replace(/(млрд|млн|тыс)/, '').replace(/[.\s]/g, '').trim().replace(/,/g, '.')) * U[unit];
}

function filmRebuild(detailed) {
  if (filmPlaying) filmPause();
  filmDetailed = detailed;
  filmGenQuiet = true;   // смена шкалы никогда не запускает фильм и не создаёт пак сама
  // перенос готовых картинок по промту (en) — ничего не читаем и не генерируем заново
  const have = {};
  for (const f of filmFrames) if (f.src) have[f.en] = f.src;
  const prevEn = filmFrames[filmIdx] ? filmFrames[filmIdx].en : null;
  if (detailed) {
    const merged = FILM_STAGES.map((s, i) => ({ cap: s.cap, en: s.en, lurk: FILM_LURK_CAPS[i] || '' }))
      .concat(FILM_MINOR.map(m => ({ cap: m.cap, en: m.en, lurk: m.lurk || '' })));
    merged.sort((a, b) => (filmAnchorOf(b.cap) - filmAnchorOf(a.cap)));
    filmStages = merged.map(m => ({ cap: m.cap, en: m.en }));
    filmLurks = merged.map(m => m.lurk);
  } else {
    filmStages = FILM_STAGES;
    filmLurks = FILM_LURK_CAPS;
  }
  filmFrames = filmStages.map(s => ({ cap: s.cap, en: s.en, src: have[s.en] || null }));
  // остаёмся на текущем кадре, если он есть в новой шкале
  const ni = prevEn ? filmFrames.findIndex(f => f.en === prevEn) : -1;
  filmIdx = ni >= 0 ? ni : 0;
  filmGenDone = false;
  filmGenEpoch++;
  const s = document.getElementById('film-scrub-input');
  if (s) s.max = filmFrames.length;
  filmScrubUI();
  const btn = document.getElementById('film-more');
  if (btn) btn.textContent = detailed ? '🔬 Подробно ✓' : '🔬 Подробнее';
  filmUpdateStatus(detailed ? '🔬 Подробная шкала: ' + filmFrames.length + ' кадров' : '🎬 Основная шкала: ' + filmFrames.length + ' кадров');
  if (filmImgA.getAttribute('src')) filmCapEl.textContent = (filmIdx + 1) + ' / ' + filmFrames.length + ' · ' + filmCapText(filmIdx);
  filmLoadFromDb().then(() => { filmUpdateStatus(''); filmEnsureGenerate(true); });
}
document.getElementById('film-more').addEventListener('click', () => filmRebuild(!filmDetailed));


let filmLurkMode = false;
function filmCapText(i) {
  if (i < 0 || i >= filmStages.length) return '';
  if (filmLurkMode && filmLurks[i]) {
    const em = (filmStages[i].cap.match(/^(\S+)/) || [''])[0];
    return em + ' ' + filmLurks[i];
  }
  return filmStages[i].cap;
}

// единый стиль всех кадров (суффикс промта) — можно менять в кинозале (🎨 Стиль)
const FILM_STYLE_DEFAULT = ', hand-drawn pencil and ink sketch on aged notebook paper, vintage naturalist field journal illustration, warm sepia tones, fine line art, no text, no watermark';
let FILM_STYLE = (typeof localStorage !== 'undefined' && localStorage.getItem('filmStyle')) || FILM_STYLE_DEFAULT;
// быстрая модель изображений (замер: flash-lite ~4.7с против gpt-image-2 ~17.6с)
const FILM_MODEL = 'google/gemini-3.1-flash-lite-image';

const filmScreenEl = document.getElementById('film-screen');
const filmImgA = document.getElementById('film-a');
const filmImgB = document.getElementById('film-b');
const filmCapEl = document.getElementById('film-cap');
const filmProgEl = document.getElementById('film-prog');
const filmStatusEl = document.getElementById('film-status');
const filmLeafEl = document.getElementById('film-leaf');
// рантайм-кадры: src = null → ещё не сгенерирован (играются ближайшие готовые)
let filmFrames = filmStages.map(s => ({ cap: s.cap, en: s.en, src: null }));
let filmIdx = 0, filmTimer = null, filmPlaying = false,
    filmBusy = false, filmGenDone = false, filmFlipping = false,
    filmGenEpoch = 0, filmViewingPack = false, filmCurrentPack = null, filmPacks = [], filmStopGen = false;

const filmReadyCount = () => filmFrames.reduce((n, f) => n + (f.src ? 1 : 0), 0);
const filmSleep = ms => new Promise(r => setTimeout(r, ms));

// видимая диагностика: если картинка пака не грузится в браузере — говорим об этом в статусе
[filmImgA, filmImgB].forEach(im => {
  if (!im) return;
  im.addEventListener('error', () => {
    const u = (im.src || '').replace('http://localhost:8931', '');
    filmStatusEl.textContent = '⚠️ Картинка не загрузилась: ' + u;
    console.error('[film] img error:', im.src);
  });
});

function filmStopTimer() { if (filmTimer) { clearInterval(filmTimer); filmTimer = null; } }

// закрытие кинозала НЕ останавливает фоновую генерацию — кадры копятся для следующего раза
function filmClose() {
  filmStopTimer();
  filmPlaying = false;
  filmStopVoice();
  filmFlipping = false;   // закрытие посреди листания больше не вешает флаг навсегда
  try { filmLeafEl.getAnimations().forEach(a => a.cancel()); } catch (e) {}
  filmLeafEl.style.transform = '';
  filmScreenEl.classList.remove('show');
}

// ===== кэш кадров в IndexedDB: сгенерировано один раз — живёт всегда =====
// Ключ кадра — хэш его ПРОМТА: правка подписи кэш не трогает, смена промта честно пересоздаёт кадр.
function filmHash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
const FILM_DB = 'taxonomy-film', FILM_STORE = 'frames', FILM_DB_VER = 'v6';
// ключ кадра = модель + промт + СТИЛЬ (смена стиля → автоматически новый кэш)
const filmStageKey = i => FILM_DB_VER + ':' + FILM_MODEL + ':' + filmHash(filmStages[i].en) + ':' + filmHash(FILM_STYLE);
// старый ключ (без стиля) — для разовой миграции уже сгенерированных кадров
const filmStageKeyOld = i => FILM_DB_VER + ':' + FILM_MODEL + ':' + filmHash(filmStages[i].en);
function filmDB() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(FILM_DB, 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore(FILM_STORE); };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
async function filmDBGet(key) {
  try {
    const db = await filmDB();
    return await new Promise((res, rej) => {
      const rq = db.transaction(FILM_STORE, 'readonly').objectStore(FILM_STORE).get(key);
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => rej(rq.error);
    });
  } catch (e) { return null; }
}
async function filmDBPut(key, val) {
  try {
    const db = await filmDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(FILM_STORE, 'readwrite');
      tx.objectStore(FILM_STORE).put(val, key);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { /* приватный режим — кэш не критичен */ }
}
async function filmDBDel(key) {
  try {
    const db = await filmDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(FILM_STORE, 'readwrite');
      tx.objectStore(FILM_STORE).delete(key);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { /* неважно */ }
}

// один кадр через локальный прокси (ключи живут на сервере)
async function filmGenImage(prompt) {
  const r = await fetch('http://localhost:8931/api/image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'impossibl', model: FILM_MODEL, prompt }),
    signal: AbortSignal.timeout(130000)
  });
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(j.error);
  if (!j.image) throw new Error('нет изображения в ответе');
  return j.image;
}

// пилюля статуса: «кадров готово: X / N» или текущее сообщение генерации
function filmUpdateStatus(msg) {
  if (FILM_TRACE) filmTrace('STATUS -> "' + (msg !== undefined ? String(msg).slice(0, 40) : '(auto)') + '"');
  if (msg) { filmStatusEl.textContent = msg; return; }
  const ready = filmReadyCount(), total = filmFrames.length;
  filmStatusEl.textContent = ready >= total ? '' : '🎬 кадров готово: ' + ready + ' / ' + total;
}

// ближайший готовый кадр от индекса i в направлении dir; -1 если готовых нет
function filmNextReady(i, dir) {
  const N = filmFrames.length;
  let j = ((i % N) + N) % N;
  for (let s = 0; s < N; s++) {
    if (filmFrames[j].src) return j;
    j = (j + dir + N) % N;
  }
  return -1;
}

// 3D-перелистывание страницы (Web Animations API)
function filmFlipAnim(dir) {
  const from = dir === 1 ? 'rotateY(0deg)' : 'rotateY(-180deg)';
  const to   = dir === 1 ? 'rotateY(-180deg)' : 'rotateY(0deg)';
  return filmLeafEl.animate([{ transform: from }, { transform: to }],
    { duration: 1050, easing: 'cubic-bezier(.45,.05,.55,.95)' }).finished;
}

async function filmShow(i, dir) {
  dir = dir || 1;
  const j = filmNextReady(i, dir);
  filmTrace('show(' + i + ',' + dir + '): nextReady=' + j + ', flipping=' + filmFlipping);
  if (j < 0 || filmFlipping) return false;
  const cur = filmFrames[filmIdx], nxt = filmFrames[j];
  const first = !filmImgA.getAttribute('src');
  if (!first && j === filmIdx) {           // единственный готовый кадр — не листать на себя
    filmCapEl.textContent = (j + 1) + ' / ' + filmFrames.length + ' · ' + filmCapText(j);
    filmScrubUI();
    return true;
  }
  filmFlipping = true;
  try {
    if (first) {
      filmImgA.src = nxt.src;             // первая страница просто ложится на стол
    } else if (dir === 1) {
      filmImgB.src = nxt.src;             // под листом — следующая зарисовка
      await Promise.race([filmFlipAnim(1), filmSleep(2000)]);   // лист уходит влево (со страховкой от зависания)
      filmImgA.src = nxt.src;             // лист снова на 0° — уже с новым кадром
    } else {
      filmImgB.src = cur.src;             // под листом — текущая (лист вернётся и закроет её)
      filmImgA.src = nxt.src;             // на листе — предыдущая (войдёт со второй половины)
      filmLeafEl.style.transform = 'rotateY(-180deg)';  // мгновенно: виден оборот листа
      void filmLeafEl.offsetWidth;
      await Promise.race([filmFlipAnim(-1), filmSleep(2000)]);  // лист возвращается на место
      filmLeafEl.style.transform = '';
    }
  } finally { filmFlipping = false; }
  filmIdx = j;
  filmCapEl.textContent = (j + 1) + ' / ' + filmFrames.length + ' · ' + filmCapText(j);
  filmScrubUI();
  return true;
}

// оценочное время прочтения реплики вслух (мс) — для слайд-шоу без озвучки и как страховка
function filmReadMs(text) {
  const n = (text || '').replace(/\s+/g, ' ').trim().length;
  if (!n) return 4000;
  return Math.min(30000, Math.max(4000, Math.round(n * 80) + 400));
}

// следующий кадр (вызывается по концу реплики или по таймеру)
function filmAdvanceFrame() {
  if (!filmPlaying) return;
  filmShow(filmIdx + 1, 1).then(ok => { if (ok && filmPlaying) filmSegmentStart(); }).catch(() => {});
}

// поставить таймер перелистывания через delay мс
function filmAdvanceAfter(delay) {
  filmStopTimer();
  if (!filmPlaying) return;
  filmTimer = setTimeout(filmAdvanceFrame, delay);
}

// планирует перелистывание: при озвучке — по её реальному концу, иначе по оценке чтения
function filmScheduleAdvance() {
  const cap = filmCapText(filmIdx);
  const txt = filmNarration(cap);
  if (filmVoiceOn && txt) {
    // переход задаёт конец звука (onended); таймер — лишь страховка от полного зависания
    filmAdvanceAfter(180000);
  } else {
    filmAdvanceAfter(filmReadMs(txt));
  }
}

// озвучить текущий кадр и (если идёт автопроигрывание) спланировать переход.
// Вызывается после каждого показа кадра и при возобновлении после паузы.
function filmSegmentStart() {
  filmTrace('segmentStart: playing=' + filmPlaying);
  const cap = filmCapText(filmIdx);
  const txt = filmNarration(cap);
  if (!filmPlaying) {
    if (filmVoiceOn && txt) { filmStopVoice(); filmSpeech(txt); }   // ручное листание — просто озвучить
    return;
  }
  if (filmVoiceOn && txt) {
    filmStopVoice();
    filmSpeech(txt,
      () => { if (filmPlaying) filmAdvanceFrame(); },            // дочитали → следующий кадр
      () => { filmAdvanceAfter(filmReadMs(txt)); }               // звук не заиграл → ждём по оценке чтения
    );
  }
  filmScheduleAdvance();                                          // + страховка от зависания
}

function filmPlayStart() {
  if (filmPlaying) return;
  filmPlaying = true;
  document.getElementById('film-play').textContent = '⏸';
  filmSegmentStart();   // перезапускает озвучку текущего кадра и планирует переход
}

function filmPause() {
  filmTrace('pause');
  filmStopTimer();
  filmPlaying = false;
  filmStopVoice();
  document.getElementById('film-play').textContent = '▶';
}

// надёжный запуск с 1-го кадра: сначала дождаться конца текущего перелистывания
// (клик по ▶ во время анимации листа раньше глотал запуск и фильм «не включался»)
async function filmPlayFromStart() {
  filmTrace('playFromStart: enter, flipping=' + filmFlipping);
  const epoch = filmGenEpoch;
  for (let t = 0; t < 100 && filmFlipping; t++) await filmSleep(20);   // ≤2 с ожидания
  if (filmFlipping) {                        // листание застряло — принудительно отпускаем
    filmFlipping = false;
    try { filmLeafEl.getAnimations().forEach(a => a.cancel()); } catch (e) {}
    filmLeafEl.style.transform = '';
  }
  filmStopTimer();
  const j = filmNextReady(0, 1);
  filmTrace('playFromStart: nextReady=' + j);
  if (j < 0) {
    console.warn('[film] playFromStart: нет готовых кадров');
    filmUpdateStatus('⚠️ В этом паке нет готовых кадров');
    return;
  }
  // предзагрузка первого кадра — чтобы страница мгновенно показала картинку
  try {
    await new Promise(res => { const im = new Image(); im.onload = res; im.onerror = res; im.src = filmFrames[j].src; });
  } catch (e) {}
  filmTrace('playFromStart: preloaded, epoch=' + epoch + ' (cur=' + filmGenEpoch + ')');
  if (epoch !== filmGenEpoch) return;        // за это время пак сменили — не стартуем старый
  const ok = await filmShow(0, 1).catch(e => { console.error('[film] show error:', e); return false; });
  filmTrace('playFromStart: show ok=' + ok + ', ready=' + filmReadyCount() + ', idx=' + filmIdx);
  console.log('[film] playFromStart ok=', ok, 'ready=', filmReadyCount(), 'idx=', filmIdx);
  if (ok) filmPlayStart();
  else showToast('⚠️ Фильм не запустился (нет готовых кадров или лист застрял)');
}

// фоновая генерация недостающих кадров по порядку сюжета
async function filmEnsureGenerate(quiet) {
  filmGenQuiet = !!quiet;
  filmTrace('ensureGenerate: enter, busy=' + filmBusy + ' done=' + filmGenDone + ' viewing=' + filmViewingPack);
  if (filmBusy || filmGenDone || filmViewingPack) return;
  filmBusy = true;
  filmStopGen = false;
  const epoch = filmGenEpoch;
  let fresh = false;
  const total = filmFrames.length;
  for (let i = 0; i < total; i++) {
    if (filmGenEpoch !== epoch) { filmBusy = false; if (!filmViewingPack && !filmStopGen) setTimeout(() => filmEnsureGenerate(filmGenQuiet), 40); return; }
    if (filmFrames[i].src) continue;
    filmUpdateStatus('🎬 ' + filmReadyCount() + '/' + total + ' · генерирую кадр ' + (i + 1) + ': ' + filmFrames[i].cap + '…');
    try {
      filmFrames[i].src = await filmGenImage(filmStages[i].en + FILM_STYLE);
    } catch (e) {
      if (e instanceof TypeError) {          // прокси недоступен — наружу с подсказкой
        filmUpdateStatus('');
        filmProgEl.innerHTML = 'Прокси не отвечает — кадры не сгенерировать.<br>Запустите: <code>node search_proxy.js</code> (порт 8931) или кнопка 🔌 в тулбаре';
        filmBusy = false;
        return;
      }
      try {                                  // другой сбой — одна повторная попытка
        await filmSleep(2500);
        filmFrames[i].src = await filmGenImage(filmStages[i].en + FILM_STYLE);
      } catch (e2) {
        if (e2 instanceof TypeError) {
          filmUpdateStatus('');
          filmProgEl.innerHTML = 'Прокси перестал отвечать — генерация остановлена.<br>Запустите: <code>node search_proxy.js</code> (порт 8931)';
          filmBusy = false;
          return;
        }
        console.warn('film frame ' + i + ' пропущен:', e2);   // фильм играется без кадра
      }
    }
    if (filmFrames[i].src) { fresh = true; filmDBPut(filmStageKey(i), filmFrames[i].src); }
    filmUpdateStatus();
    // прогресс-показ: кино открыто, но ещё не играет → стартуем на первом готовом
    if (!filmGenQuiet && filmScreenEl.classList.contains('show') && !filmPlaying && filmReadyCount() > 0) {
      filmProgEl.textContent = '';
      filmPlayFromStart().catch(() => {});
    }
  }
  filmGenDone = true;
  filmBusy = false;
  filmUpdateStatus('');
  if (fresh && !filmGenQuiet) filmSavePack();   // полный пак сгенерирован → сохраняем в новую папку (не для тихой смены шкалы)
}

document.getElementById('btn-film').addEventListener('click', async () => {
  filmScreenEl.classList.add('show');
  filmProgEl.textContent = '';
  await filmRefreshPacks();
  // пак НЕ открывается автоматически — только по ▶ в меню 📂 (заказ 22.10)
  if (filmPacks.length) {
    if (!filmPlaying && !filmTimer) filmCapEl.textContent = '🎬 Выберите генерацию в меню 📂 и нажмите ▶';
    return;
  }
  // сохранённых генераций нет — работаем с «текущим» (режим генерации без изменений)
  if (filmReadyCount() === 0) filmCapEl.textContent = '🎬 Кадры генерируются…';
  filmEnsureGenerate();
  filmEnsureVoice();
  if (!filmPlaying) filmShow(filmIdx, 1).then(ok => { if (ok) filmPlayStart(); }).catch(() => {});
});
document.getElementById('film-close').addEventListener('click', filmClose);
document.getElementById('film-prev').addEventListener('click', () => { filmPause(); filmShow(filmIdx - 1, -1).then(ok => { if (ok) filmSegmentStart(); }).catch(() => {}); });
document.getElementById('film-next').addEventListener('click', () => { filmPause(); filmShow(filmIdx + 1, 1).then(ok => { if (ok) filmSegmentStart(); }).catch(() => {}); });
document.getElementById('film-play').addEventListener('click', () => { if (filmPlaying) filmPause(); else filmPlayStart(); });
document.getElementById('film-copy').addEventListener('click', function () {
  const txt = filmNarration(filmCapText(filmIdx));
  if (!txt) { showToast('⚠️ Нет текста для копирования'); return; }
  const btn = this;
  const done = () => { btn.textContent = '✓'; showToast('📋 Текст кадра скопирован'); setTimeout(() => { btn.textContent = '📋'; }, 1000); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, () => { fallbackCopy(txt); done(); });
  else { fallbackCopy(txt); done(); }
});
document.getElementById('film-again').addEventListener('click', () => {
  if (filmBusy) return;
  filmPause();
  filmFrames.forEach(f => { f.src = null; });
  filmGenDone = false; filmIdx = 0;
  filmImgA.removeAttribute('src'); filmImgB.removeAttribute('src');
  filmLeafEl.style.transform = '';
  filmCapEl.textContent = '🎬 Перегенерация кадров…';
  for (let i = 0; i < filmFrames.length; i++) filmDBDel(filmStageKey(i));
  filmEnsureGenerate();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (filmScreenEl.classList.contains('show')) { e.preventDefault(); filmClose(); }
});

// чиним старые кадры с неверным MIME (JPEG/WebP, обёрнутые как PNG)
function filmFixMime(d) {
  if (typeof d !== 'string') return d;
  const pre = 'data:image/png;base64,';
  if (d.startsWith(pre)) {
    const b = d.slice(pre.length);
    if (b.startsWith('/9j/')) return 'data:image/jpeg;base64,' + b;
    if (b.startsWith('UklGR')) return 'data:image/webp;base64,' + b;
  }
  return d;
}

// загрузить кадры из IndexedDB (мигрируя старые ключи и чиня MIME)
async function filmLoadFromDb() {
  filmTrace('loadFromDb: enter');
  for (let i = 0; i < filmFrames.length; i++) {
    if (filmFrames[i].src) continue;   // картинка уже есть (перенесена при смене шкалы) — не трогаем
    let src = await filmDBGet(filmStageKey(i));
    if (!src) src = await filmDBGet(filmStageKeyOld(i));   // старый ключ без стиля
    if (filmViewingPack) { filmTrace('loadFromDb: aborted at i=' + i + ' (viewing pack)'); return; }  // пак открыт — не затираем его кадры
    if (src) { src = filmFixMime(src); filmFrames[i].src = src; filmDBPut(filmStageKey(i), src); }
    else filmFrames[i].src = null;
    if (i % 10 === 0) filmTrace('loadFromDb: i=' + i + ' src=' + (filmFrames[i].src ? 'yes' : 'null'));
  }
  filmTrace('loadFromDb: DONE');
}

// ===== старт: только кэш и список генераций — БЕЗ авто-генерации =====
(async () => {
  filmTrace('startup IIFE: begin');
  await filmLoadFromDb();
  if (!filmViewingPack) filmUpdateStatus('');   // если пак уже открыт — не затираем его статус
  filmRefreshPacks();
  filmTrace('startup IIFE: end');
})();

// ===== ОЗВУЧКА ФИЛЬМА (TTS через прокси /api/tts) =====
const FILM_VOICE_MODEL = 'google/gemini-3.1-flash-tts-preview';
const FILM_VOICE_ID = 'Aoede';   // женский голос Gemini. женские: Aoede, Kore, Zephyr; мужские: Charon, Fenrir, Puck
const FILM_VOICE_LANG = 'ru';
const FILM_VOICE_FORMAT = 'wav';   // Gemini: mp3 нет, только wav/pcm
let filmVoiceOn = true, filmVoiceBusy = false, filmVoiceDone = false;
let filmAudio = null, filmVoiceToken = 0, filmVoicePaused = false;

// убрать эмодзи в начале подписи — остаётся чистая реплика для чтения
const filmNarration = cap => cap.replace(/^\S+\s+/, '').trim();
const filmAudioKey = text => 'tts:' + FILM_DB_VER + ':' + FILM_VOICE_MODEL + ':' + FILM_VOICE_ID + ':' + filmHash(text);
// имя файла озвучки на диске (модель + язык + голос + текст → стабильный хеш)
const filmAudioDiskFile = text => filmHash(FILM_VOICE_MODEL + '|' + FILM_VOICE_LANG + '|' + FILM_VOICE_ID + '|' + text);

function filmB64FromBuf(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

// попытка забрать озвучку с диска (переживает очистку браузера)
async function filmAudioLoadDisk(text) {
  try {
    const r = await fetch('http://localhost:8931/file/frames/_narrations/' + filmAudioDiskFile(text) + '.wav');
    if (!r.ok) return null;
    return filmB64FromBuf(await r.arrayBuffer());
  } catch (e) { return null; }
}

// сохранить озвучку на диск (фоново, не блокирует воспроизведение)
async function filmAudioSaveDisk(text, b64) {
  try {
    await fetch('http://localhost:8931/api/save-audio', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: filmAudioDiskFile(text), ext: FILM_VOICE_FORMAT, audio: b64 })
    });
  } catch (e) { console.warn('save-audio:', e); }
}

// base64 аудио реплики: IndexedDB → диск → синтез (и запись в оба кэша). Обе записи ожидаются,
// чтобы озвучка была гарантированно сохранена в проект и не перегенерировалась после перезагрузки.
// Ключи, по которым прямо сейчас идёт синтез, — чтобы фоновая прегенерация и он-деманд
// не генерили одну и ту же реплику дважды (двойной расход и лишняя задержка).
const filmAudioInflight = new Set();
async function filmAudioGet(text) {
  const key = filmAudioKey(text);
  let b64 = await filmDBGet(key);
  if (b64) return b64;
  b64 = await filmAudioLoadDisk(text);
  if (b64) { await filmDBPut(key, b64); return b64; }
  if (filmAudioInflight.has(key)) {
    // эта реплика уже синтезируется параллельным воркером — дождёмся и заберём из кэша
    while (filmAudioInflight.has(key)) await filmSleep(120);
    b64 = await filmDBGet(key);
    if (b64) return b64;
    b64 = await filmAudioLoadDisk(text);
    if (b64) { await filmDBPut(key, b64); return b64; }
    // так и не появилась — генерим сами
  }
  filmAudioInflight.add(key);
  try {
    b64 = await filmTts(text);
    await filmDBPut(key, b64);
    await filmAudioSaveDisk(text, b64);
    return b64;
  } finally {
    filmAudioInflight.delete(key);
  }
}

function filmStopVoice() {
  filmVoiceToken++;   // признать все незавершённые запросы озвучки устаревшими
  filmVoicePaused = false;
  filmVoicePauseUI();
  if (filmAudio) { try { filmAudio.pause(); } catch (e) {} filmAudio = null; }
}

// иконка кнопки паузы озвучки
function filmVoicePauseUI() {
  const b = document.getElementById('film-voice-pause');
  if (b) b.textContent = filmVoicePaused ? '⏸' : '🎙️';
}

// пауза озвучки с текущего места (слайд при этом держится — переход ждёт конца рёплики)
function filmPauseVoice() {
  if (!filmAudio || filmVoicePaused) return;
  try { filmAudio.pause(); } catch (e) {}
  filmVoicePaused = true;
  filmVoicePauseUI();
  filmStopTimer();   // убрать страховочный таймер перелистывания
}

// продолжить озвучку с того же места
function filmResumeVoice() {
  if (!filmVoicePaused) return;
  filmVoicePaused = false;
  filmVoicePauseUI();
  if (filmAudio) {
    try { filmAudio.play().catch(() => {}); } catch (e) {}
    if (filmPlaying) filmScheduleAdvance();   // страховка (звук мог застрять у самого конца)
  } else if (filmPlaying) {
    filmSegmentStart();                        // звука уже не было — начать озвучку кадра
  }
}

document.getElementById('film-voice-pause').addEventListener('click', () => {
  if (filmVoicePaused) filmResumeVoice(); else filmPauseVoice();
});

// повторить озвучку текущего кадра с начала
document.getElementById('film-voice-replay').addEventListener('click', () => { filmSegmentStart(); });

// ===== ПРАВАЯ ПАНЕЛЬ: MERMAID-СХЕМА И ЛЕНТА ЭВОЛЮЦИИ =====
(function initFilmMap() {
  const mapEl = document.getElementById('film-map');
  const vMer = document.getElementById('map-view-mermaid');
  const vLong = document.getElementById('map-view-long');
  if (!mapEl || !vMer || !vLong) return;

  // реальное дерево эволюции: ветвления, а не линейный список блоков
  function filmMermaidText() {
    return [
      'flowchart TB',
      'root["🔬 LUCA — общий предок всего живого"]',
      'root --> bacteria["🔵 Бактерии"]',
      'root --> archaea["🟣 Археи"]',
      'root --> euk["🟩 Эукариоты (митохондрии)"]',
      'bacteria --> cyano["🟢 Цианобактерии"]',
      'cyano --> ox["☠️ Кислородная революция"]',
      'archaea --> archx["♨️ Экстремофилы: термофилы · галофилы · метаногены"]',
      'euk --> protists["🦠 Протисты (одноклеточные)"]',
      'protists --> plants["🌿 Растения"]',
      'protists --> animals["🧽 Животные"]',
      'plants --> landplants["🌱 Наземные растения"]',
      'landplants --> seeds["🌰 Семенные"]',
      'seeds --> gymno["🌲 Голосеменные"]',
      'gymno --> flowers["🌸 Цветковые"]',
      'animals --> cnidaria["🪼 Стрекающие (нервы, жалкие клетки)"]',
      'animals --> bilateria["🪱 Двусторонне-симметричные"]',
      'bilateria --> prostomia["🦗 Первичноротые: черви · моллюски · членистоногие"]',
      'bilateria --> deutero["⭐ Вторичноротые"]',
      'deutero --> chordate["🪡 Хордовые"]',
      'chordate --> vert["🐟 Позвоночные"]',
      'vert --> jawedfish["🦈 Челюстные рыбы"]',
      'jawedfish --> bonyfish["🐠 Костные рыбы"]',
      'bonyfish --> lobe["🫁 Кистепёрые рыбы"]',
      'lobe --> tetrapod["🦎 Тетраподы (четвероногие)"]',
      'tetrapod --> amniote["🥚 Амниоты"]',
      'amniote --> diapsid["🦖 Диапсиды: динозавры · птицы · рептилии"]',
      'amniote --> synapsid["🦴 Синапсиды (звероящеры)"]',
      'diapsid --> dinos["🦖 Динозавры"]',
      'diapsid --> birds["🐦 Птицы"]',
      'synapsid --> therapsid["🫀 Терапсиды"]',
      'therapsid --> cynodont["🐭 Цинодонты"]',
      'cynodont --> mammal["🐭 Млекопитающие"]',
      'mammal --> monotreme["🥚 Однопроходные"]',
      'mammal --> marsupial["🎒 Сумчатые"]',
      'mammal --> placental["🤰 Плацентарные"]',
      'placental --> primate["🐒 Приматы"]',
      'placental --> whales["🐬 Киты"]',
      'placental --> bats["🦇 Летучие мыши"]',
      'primate --> ape["🦍 Человекообразные"]',
      'ape --> hominin["🚶 Гоминины"]',
      'hominin --> homo["🧠 Род Homo"]',
      'homo --> sapiens["👤 Homo sapiens"]'
    ].join('\n');
  }

  async function filmRenderMermaid() {
    if (vMer.dataset.ready) return;
    vMer.textContent = '⏳ Строю схему (' + filmStages.length + ' кадров)…';
    try {
      if (!window.mermaid) throw new Error('mermaid.min.js не загружен');
      if (!window.mermaid._filmInit) { mermaid.initialize({ startOnLoad: false, theme: 'dark', flowchart: { curve: 'linear', useMaxWidth: false } }); window.mermaid._filmInit = true; }
      const res = await mermaid.render('film-evo-map', filmMermaidText());
      vMer.innerHTML = res.svg || String(res);
      vMer.dataset.ready = '1';
      filmSetupZoom(vMer);
    } catch (e) {
      vMer.textContent = '⚠️ Mermaid: ' + (e && e.message ? e.message : e);
    }
  }

  function filmRenderLong() {
    if (vLong.dataset.ready) return;
    let h = '';
    for (let i = 0; i < filmStages.length; i++) {
      h += '<div class="lc-item" data-idx="' + i + '" title="Перейти к кадру ' + (i + 1) + '">'
        + '<span class="lc-n">' + (i + 1) + '</span><span class="lc-txt">' + filmCapText(i) + '</span></div>';
    }
    vLong.innerHTML = h;
    vLong.dataset.ready = '1';
    vLong.querySelectorAll('.lc-item').forEach(item => {
      item.addEventListener('click', () => filmGoTo(parseInt(item.dataset.idx, 10) + 1));
    });
  }

  function setTab(which) {
    const tm = document.getElementById('map-tab-mermaid'), tl = document.getElementById('map-tab-long');
    tm.classList.toggle('on', which === 'm');
    tl.classList.toggle('on', which === 'l');
    vMer.classList.toggle('hidden', which !== 'm');
    vLong.classList.toggle('hidden', which !== 'l');
    if (which === 'm') filmRenderMermaid(); else filmRenderLong();
  }

  // зум колесиком (колесо = масштаб, перетаскивание = сдвиг): масштабируем SVG по ширине
  function filmSetupZoom(el) {
    const svg = el.querySelector('svg');
    if (!svg || el.dataset.zoomReady) return;
    const baseW = el.clientWidth || 400;
    svg.style.maxWidth = 'none';
    svg.style.width = baseW + 'px';
    svg.style.height = 'auto';
    let zoom = 1;
    el.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const ns = Math.min(6, Math.max(0.2, zoom * factor));
      if (ns === zoom) return;
      const anchorX = (px + el.scrollLeft) / zoom;
      const anchorY = (py + el.scrollTop) / zoom;
      zoom = ns;
      svg.style.width = (baseW * zoom) + 'px';
      requestAnimationFrame(() => {
        el.scrollLeft = anchorX * zoom - px;
        el.scrollTop = anchorY * zoom - py;
      });
    }, { passive: false });
    el.dataset.zoomReady = '1';
  }

  document.getElementById('map-toggle').addEventListener('click', () => {
    mapEl.classList.toggle('hidden');
    if (!mapEl.classList.contains('hidden')) setTab(vMer.dataset.ready ? 'm' : (vLong.dataset.ready ? 'l' : 'm'));
  });
  document.getElementById('map-close').addEventListener('click', () => mapEl.classList.add('hidden'));
  document.getElementById('map-tab-mermaid').addEventListener('click', () => setTab('m'));
  document.getElementById('map-tab-long').addEventListener('click', () => setTab('l'));

  // --- перемещение содержимого мышкой (grab-pan) ---
  function enablePan(el) {
    let down = false, sx = 0, sy = 0, sl = 0, st = 0, moved = false;
    el.style.cursor = 'grab';
    el.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      down = true; moved = false;
      sx = e.clientX; sy = e.clientY; sl = el.scrollLeft; st = el.scrollTop;
      el.style.cursor = 'grabbing';
    });
    window.addEventListener('mousemove', e => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      el.scrollLeft = sl - dx; el.scrollTop = st - dy;
    });
    window.addEventListener('mouseup', () => { down = false; el.style.cursor = 'grab'; });
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }
  enablePan(vMer);
  enablePan(vLong);

  // --- изменение ширины панели перетаскиванием левой грани ---
  const rz = document.getElementById('map-resize');
  if (rz) {
    rz.addEventListener('mousedown', e => {
      e.preventDefault();
      const startX = e.clientX, startW = mapEl.getBoundingClientRect().width;
      const mv = ev => {
        const w = Math.max(220, Math.min(Math.round(window.innerWidth * 0.92), startW + (startX - ev.clientX)));
        mapEl.style.width = w + 'px';
      };
      const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
      window.addEventListener('mousemove', mv);
      window.addEventListener('mouseup', up);
    });
  }

  // переключатель стиля описаний «Неолурк» (🐸)
  const lurkBtn = document.getElementById('film-lurk');
  if (lurkBtn) {
    lurkBtn.textContent = filmLurkMode ? '📜' : '🐸';
    lurkBtn.addEventListener('click', () => {
      filmLurkMode = !filmLurkMode;
      lurkBtn.textContent = filmLurkMode ? '📜' : '🐸';
      // обновить подпись на экране сразу (не ждать перелистывания)
      if (filmFrames[filmIdx]) {
        filmCapEl.textContent = (filmIdx + 1) + ' / ' + filmFrames.length + ' · ' + filmCapText(filmIdx);
      }
      // перерисовать ленту (если открыта) и перечитать текущий кадр
      vLong.dataset.ready = '';
      if (!vLong.classList.contains('hidden')) filmRenderLong();
      if (filmPlaying || filmImgA.getAttribute('src')) filmSegmentStart();
      showToast(filmLurkMode ? '🐸 Неолурк-стиль включён' : '📜 Обычный стиль');
    });
  }
})();

// ===== ПОЛЗУНОК ВЫБОРА КАДРА =====
function filmScrubUI() {
  const s = document.getElementById('film-scrub-input');
  const l = document.getElementById('film-scrub-label');
  if (s && !s._dragging) s.value = filmIdx + 1;   // не дёргаем ползунок, пока пользователь его тянет
  if (l) l.textContent = (filmIdx + 1) + ' / ' + filmFrames.length;
}

// перейти к кадру n (1-основание); если кадр не готов — к ближайшему готовому
async function filmGoTo(n) {
  const N = filmFrames.length;
  const want = Math.max(0, Math.min(N - 1, Math.round(n) - 1));
  for (let t = 0; t < 80 && filmFlipping; t++) await filmSleep(20);   // дождаться конца перелистывания (≤1.6 с)
  if (filmFlipping) {                       // листание «застряло» — принудительно отпускаем
    filmFlipping = false;
    try { filmLeafEl.getAnimations().forEach(a => a.cancel()); } catch (e) {}
    filmLeafEl.style.transform = '';
  }
  let j = want;
  if (!filmFrames[j].src) {
    j = filmNextReady(want, 1);
    if (j < 0) j = filmNextReady(want, -1);
    if (j < 0) return;
  }
  if (j === filmIdx) { filmSegmentStart(); return; }   // тот же кадр — просто перечитать
  const dir = j > filmIdx ? 1 : -1;
  filmShow(j, dir).then(ok => { if (ok) filmSegmentStart(); }).catch(() => {});
}

(function initFilmScrub() {
  const s = document.getElementById('film-scrub-input');
  const l = document.getElementById('film-scrub-label');
  if (!s) return;
  s.max = filmFrames.length;
  s.value = 1;
  s.addEventListener('input', () => { s._dragging = true; if (l) l.textContent = s.value + ' / ' + filmFrames.length; });
  s.addEventListener('change', () => { s._dragging = false; filmGoTo(parseInt(s.value, 10)); });
  if (l) l.textContent = '1 / ' + filmFrames.length;
})();

// одна реплика → base64 mp3 (без кэша)
async function filmTts(text) {
  const r = await fetch('http://localhost:8931/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model: FILM_VOICE_MODEL, voice: FILM_VOICE_ID, language: FILM_VOICE_LANG, response_format: FILM_VOICE_FORMAT })
  });
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(j.error);
  if (!j.audio) throw new Error('нет аудио в ответе');
  return j.audio;
}

// проиграть реплику: кэш IndexedDB → запрос → Audio. onDone вызывается ровно один раз
// (когда реплика дочитана, либо при сбое загрузки/воспроизведения).
// Токен filmVoiceToken гарантирует: играет ТОЛЬКО последняя заказанная реплика,
// устаревшие (сменили слайд быстрее, чем загрузился звук) молча отбрасываются.
async function filmSpeech(text, onEnded, onFail) {
  const myToken = ++filmVoiceToken;
  let fin = false;
  const end = () => { if (fin || myToken !== filmVoiceToken) return; fin = true; if (onEnded) onEnded(); };
  const fail = () => { if (fin || myToken !== filmVoiceToken) return; fin = true; if (onFail) onFail(); };
  try {
    const b64 = await filmAudioGet(text);
    if (myToken !== filmVoiceToken) return;   // за это время включили другую реплику
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
    const a = new Audio(url);
    filmAudio = a;
    a.onended = () => { if (filmAudio === a) filmAudio = null; URL.revokeObjectURL(url); end(); };
    a.onerror = () => { if (filmAudio === a) filmAudio = null; URL.revokeObjectURL(url); fail(); };
    a.play().catch(fail);
  } catch (e) { console.warn('tts:', e); fail(); }
}

// фоновая прегенерация ВСЕХ реплик в кэш — ПАРАЛЛЕЛЬНО (несколько воркеров),
// чтобы кэш озвучки наполнялся в разы быстрее просмотра и не было пауз при перелистывании.
async function filmEnsureVoice() {
  if (filmVoiceBusy || filmVoiceDone || !filmVoiceOn) return;
  filmVoiceBusy = true;
  const jobs = [];
  for (let i = 0; i < filmStages.length; i++) {
    const txt = filmNarration(filmCapText(i));
    if (txt) jobs.push(txt);
  }
  const CONC = 3;   // параллельных синтезов (умеренно, чтобы не упереться в rate-limit провайдера)
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const txt = jobs[next++];
      try { await filmAudioGet(txt); } catch (e) { console.warn('tts pregen:', e); }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONC, jobs.length) }, worker));
  filmVoiceBusy = false;
  filmVoiceDone = true;
}

document.getElementById('film-mute').addEventListener('click', () => {
  filmVoiceOn = !filmVoiceOn;
  if (!filmVoiceOn) filmStopVoice();
  document.getElementById('film-mute').textContent = filmVoiceOn ? '🔊' : '🔇';
  if (filmVoiceOn) filmEnsureVoice();
});

// ===== СОХРАНЕНИЕ ПАКА КАДРОВ НА ДИСК (прокси /api/save-frames) =====
let filmSaveBusy = false;
async function filmSavePack() {
  if (filmSaveBusy) return;
  const frames = [];
  for (let i = 0; i < filmFrames.length; i++) {
    if (filmFrames[i].src) frames.push({ n: (i + 1) + '. ' + filmFrames[i].cap, num: i + 1, en: filmFrames[i].en, d: filmFrames[i].src });
  }
  if (!frames.length) { showToast('💾 Пока нет готовых кадров для сохранения'); return; }
  filmSaveBusy = true;
  try {
    const r = await fetch('http://localhost:8931/api/save-frames', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ frames })
    });
    const j = await r.json().catch(() => ({}));
    if (j.error) throw new Error(j.error);
    showToast('💾 Кадры сохранены: ' + j.folder + ' (' + j.saved + ' файлов)');
    filmRefreshPacks();
  } catch (e) {
    showToast('💾 Сохранить не удалось: ' + String(e.message || e) + ' (прокси запущен?)');
  } finally { filmSaveBusy = false; }
}
document.getElementById('film-save').addEventListener('click', filmSavePack);

// ===== БОКОВОЕ МЕНЮ ГЕНЕРАЦИЙ (паки) =====
document.getElementById('lib-toggle').addEventListener('click', () => {
  const lib = document.getElementById('film-lib');
  lib.classList.toggle('hidden');
  if (!lib.classList.contains('hidden')) filmRefreshPacks();
});
document.getElementById('lib-close').addEventListener('click', () => document.getElementById('film-lib').classList.add('hidden'));
document.getElementById('lib-current').addEventListener('click', () => {
  filmViewingPack = false; filmCurrentPack = null;
  filmGenEpoch++;
  filmPause();
  filmLoadFromDb().then(() => {
    filmUpdateStatus('');
    if (filmReadyCount() > 0) filmPlayFromStart().catch(() => {});
    else filmCapEl.textContent = '🎬 Кадры генерируются…';
    filmEnsureGenerate();
    filmRefreshPacks();
  });
});

async function filmRefreshPacks() {
  try {
    const r = await fetch('http://localhost:8931/api/list-packs');
    const j = await r.json().catch(() => ({}));
    filmPacks = Array.isArray(j.packs) ? j.packs : [];
  } catch (e) { filmPacks = []; }
  const cur = document.getElementById('lib-current');
  if (cur) cur.classList.toggle('on', !filmViewingPack);
  const listEl = document.getElementById('lib-list');
  if (!listEl) return;
  let html = '';
  filmPacks.forEach((p, idx) => {
    const on = filmViewingPack && filmCurrentPack === p.folder;
    html += '<div class="lib-item' + (on ? ' on' : '') + '" data-folder="' + p.folder + '">'
      + '<button class="lib-play" data-act="play" title="Смотреть фильм">▶</button>'
      + '<button class="lib-open" title="Открыть в кинозале">#' + (idx + 1) + ' · ' + p.count + '<span class="lib-of">/' + filmStages.length + '</span></button>'
      + '<div class="lib-actions">'
      + '<button class="lib-a" data-act="fill" title="Дополнить до полного набора (старый пак пересоберётся)">➕</button>'
      + '<button class="lib-a" data-act="style" title="Сменить стиль и перегенерировать">🎨</button>'
      + '<button class="lib-a" data-act="del" title="Удалить пак">🗑</button>'
      + '</div></div>';
  });
  if (!html) html = '<div class="lib-empty">Сохранённых генераций пока нет.<br>Кликните 💾 в кинозале, чтобы сохранить текущий пак.</div>';
  listEl.innerHTML = html;
  listEl.querySelectorAll('.lib-item').forEach(item => {
    const folder = item.dataset.folder;
    const pack = filmPacks.find(q => q.folder === folder);
    item.querySelector('.lib-play').addEventListener('click', () => {
      try {
        if (!pack) { showToast('⚠️ Пак не найден в списке'); return; }
        filmLoadPack(pack);
      } catch (e) {
        console.error('[film] ▶ click error:', e);
        showToast('⚠️ Ошибка запуска: ' + (e && e.message ? e.message : e));
      }
    });
    item.querySelector('.lib-open').addEventListener('click', () => {
      if (pack) filmLoadPack(pack);
    });
    item.querySelector('[data-act="fill"]').addEventListener('click', () => filmFillPack(folder));
    item.querySelector('[data-act="style"]').addEventListener('click', () => filmStylePack(folder));
    item.querySelector('[data-act="del"]').addEventListener('click', () => filmDeletePack(folder));
  });
}

function filmLoadPack(pack) {
  filmTrace('loadPack: ' + (pack && pack.folder) + ', files=' + (pack && pack.files ? pack.files.length : 'NO'));
  filmViewingPack = true; filmCurrentPack = pack.folder;
  filmGenEpoch++;                          // остановить фоновую генерацию, чтобы не перезаписывала
  filmPause();
  filmTrace('loadPack: A (after pause)');
  for (let i = 0; i < filmFrames.length; i++) filmFrames[i].src = null;
  const files = pack.files || [];
  const ens = Array.isArray(pack.ens) ? pack.ens : null;
  const enIdx = {};
  filmFrames.forEach((f, i) => { if (f.en) enIdx[f.en] = i; });
  files.forEach((fname, fi) => {
    let en = ens ? ens[fi] : null;          // у старых кадров en в манифесте нет — отсылка по позиции
    if (!en && FILM_LEGACY_EN) en = FILM_LEGACY_EN[fi];
    const idx = (en && enIdx[en] !== undefined) ? enIdx[en] : -1;
    if (idx >= 0) filmFrames[idx].src = 'http://localhost:8931/file/frames/' + pack.folder + '/' + encodeURIComponent(fname);
  });
  filmTrace('loadPack: B (after files, ready=' + filmReadyCount() + ')');
  filmIdx = 0;
  filmImgA.removeAttribute('src'); filmImgB.removeAttribute('src');
  filmLeafEl.style.transform = '';
  filmCapEl.textContent = '';
  filmTrace('loadPack: C (before status)');
  filmUpdateStatus('📦 Пак «' + pack.folder + '» · ' + pack.count + ' кадров');
  filmTrace('loadPack: D (after status)');
  filmRefreshPacks();
  filmEnsureVoice();   // старт фоновой догенерации озвучки — чтобы при перелистывании звук уже был готов
  filmTrace('loadPack: E (before playFromStart, ready=' + filmReadyCount() + ')');
  if (filmReadyCount() > 0) filmPlayFromStart().catch(() => {});
  filmTrace('loadPack: F (done)');
}

// догенерация недостающих кадров выбранного пака (до полного набора)
let filmFillBusy = false;
async function filmFillPack(folder) {
  if (filmFillBusy) return;
  filmFillBusy = true;
  filmStopGen = false;
  try {
    const pack = filmPacks.find(p => p.folder === folder);
    if (!pack) throw new Error('пак не найден');
    // какие кадры уже есть — по стабильному id (en); старый пак — по позиции
    const files = pack.files || [];
    const ens = Array.isArray(pack.ens) ? pack.ens : null;
    const have = new Set();
    files.forEach((f, fi) => {
      let en = ens ? ens[fi] : null;
      if (!en && FILM_LEGACY_EN) en = FILM_LEGACY_EN[fi];
      if (en) have.add(en);
    });
    let maxNum = 0;
    files.forEach(f => { const n = parseInt(f, 10); if (!isNaN(n) && n > maxNum) maxNum = n; });
    const missing = [];
    for (let i = 0; i < filmStages.length; i++) {
      if (filmStages[i].en && !have.has(filmStages[i].en)) missing.push(i);
    }
    if (!missing.length) { showToast('➕ Пак уже полный: ' + filmStages.length + ' кадров'); return; }
    const batch = [];
    for (let k = 0; k < missing.length; k++) {
      if (filmStopGen) break;
      const i = missing[k];
      filmUpdateStatus('➕ Догенерация: кадр ' + (i + 1) + '/' + filmStages.length + ' (шаг ' + (k + 1) + '/' + missing.length + ') · ' + filmStages[i].cap + '…');
      try {
        const src = await filmGenImage(filmStages[i].en + FILM_STYLE);
        batch.push({ n: (i + 1) + '. ' + filmStages[i].cap, num: maxNum + k + 1, en: filmStages[i].en, d: src });
      } catch (e) { if (e instanceof TypeError) throw e; console.warn('fill', i, e); }
    }
    if (filmStopGen) { showToast('🛑 Догенерация остановлена'); return; }
    if (!batch.length) throw new Error('ни одного кадра не сгенерировано (прокси?)');
    const r = await fetch('http://localhost:8931/api/save-frames', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder, frames: batch })
    });
    const j = await r.json().catch(() => ({}));
    if (j.error) throw new Error(j.error);
    showToast('➕ Догенерация: +' + j.saved + ' кадров → пак «' + folder + '»');
    filmRefreshPacks();
  } catch (e) {
    showToast('➕ Догенерация не удалась: ' + String(e.message || e));
  } finally { filmFillBusy = false; filmUpdateStatus(''); }
}

// удалить пак
async function filmDeletePack(folder) {
  if (!confirm('Удалить пак «' + folder + '»?')) return;
  try {
    const r = await fetch('http://localhost:8931/api/delete-pack', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder })
    });
    const j = await r.json().catch(() => ({}));
    if (j.error) throw new Error(j.error);
    showToast('🗑 Пак удалён: ' + folder);
    if (filmCurrentPack === folder) { filmViewingPack = false; filmCurrentPack = null; }
    filmRefreshPacks();
  } catch (e) { showToast('🗑 Удалить не удалось: ' + String(e.message || e)); }
}

// ===== РЕДАКТОР СТИЛЯ ПРОМТА =====
let filmStyleTarget = null;   // null = текущий пак; иначе имя папки
document.getElementById('film-style-btn').addEventListener('click', () => {
  filmStyleTarget = null;
  document.getElementById('film-style-title').textContent = '🎨 Стиль кадров (текущий)';
  document.getElementById('film-style-input').value = FILM_STYLE;
  document.getElementById('film-style').classList.toggle('hidden');
});
function filmStylePack(folder) {
  filmStyleTarget = folder;
  document.getElementById('film-style-title').textContent = '🎨 Стиль пака «' + folder + '»';
  document.getElementById('film-style-input').value = FILM_STYLE;
  document.getElementById('film-style').classList.remove('hidden');
}
document.getElementById('film-style-close').addEventListener('click', () => document.getElementById('film-style').classList.add('hidden'));
document.getElementById('film-style-apply').addEventListener('click', async () => {
  const style = document.getElementById('film-style-input').value.trim();
  if (!style) { showToast('✏️ Стиль пуст — введите текст'); return; }
  if (filmStyleTarget) {
    document.getElementById('film-style').classList.add('hidden');
    showToast('🎨 Перегенерирую пак «' + filmStyleTarget + '» в новом стиле…');
    await filmRegenPack(filmStyleTarget, style);
    return;
  }
  FILM_STYLE = style;
  try { localStorage.setItem('filmStyle', style); } catch (e) {}
  filmGenEpoch++;
  filmViewingPack = false; filmCurrentPack = null;
  filmPause();
  filmFrames.forEach(f => { f.src = null; });
  filmGenDone = false; filmIdx = 0;
  filmImgA.removeAttribute('src'); filmImgB.removeAttribute('src');
  filmLeafEl.style.transform = '';
  filmCapEl.textContent = '🎬 Перегенерирую с новым стилем…';
  for (let i = 0; i < filmFrames.length; i++) { filmDBDel(filmStageKey(i)); filmDBDel(filmStageKeyOld(i)); }
  document.getElementById('film-style').classList.add('hidden');
  showToast('🎨 Стиль обновлён — перегенерирую кадры');
  filmEnsureGenerate();
});

// перегенерация пака с новым стилем (кадр за кадром в ту же папку)
async function filmRegenPack(folder, style) {
  filmStopGen = false;
  for (let i = 0; i < filmStages.length; i++) {
    if (filmStopGen) break;
    filmUpdateStatus('🎨 ' + (i + 1) + '/' + filmStages.length + ' · ' + filmStages[i].cap);
    try {
      const src = await filmGenImage(filmStages[i].en + style);
      const r = await fetch('http://localhost:8931/api/save-frames', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder, frames: [{ n: (i + 1) + '. ' + filmStages[i].cap, num: i + 1, en: filmStages[i].en, d: src }] })
      });
      const j = await r.json().catch(() => ({}));
      if (j.error) throw new Error(j.error);
    } catch (e) {
      if (e instanceof TypeError) { filmUpdateStatus(''); showToast('🎨 Прокси не отвечает — остановлено'); return; }
      console.warn('regen pack', i, e);
    }
  }
  if (filmStopGen) { filmUpdateStatus(''); showToast('🛑 Перегенерация остановлена'); filmRefreshPacks(); return; }
  filmUpdateStatus('');
  showToast('🎨 Пак «' + folder + '» перегенерирован (' + filmStages.length + ' кадров)');
  filmRefreshPacks();
}

// ===== ОСТАНОВИТЬ ГЕНЕРАЦИЮ =====
function filmStopGeneration() {
  filmStopGen = true;
  filmGenEpoch++;          // прервать цикл filmEnsureGenerate (без авто-перезапуска)
  filmUpdateStatus('');
  filmProgEl.textContent = '';
  showToast('🛑 Генерация остановлена');
}
document.getElementById('film-stop').addEventListener('click', filmStopGeneration);

// ===== САМОТЕСТ ▶ (headless): запускается только при #selftest-film в адресе =====
if (location.hash === '#selftest-film') (async () => {
  const log = [];
  const say = m => { log.push(m); const o = document.getElementById('selftest-out'); if (o) o.textContent = log.join('\n'); };
  const pre = document.createElement('pre');
  pre.id = 'selftest-out';
  pre.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;background:#000;color:#0f0;font-size:12px;white-space:pre-wrap;max-width:90vw;max-height:92vh;overflow:auto;padding:8px;border-radius:6px;margin:0';
  document.body.appendChild(pre);
  say('selftest: start');
  try {
    const snap = tag => '   [' + tag + '] status="' + document.getElementById('film-status').textContent.slice(0, 30) + '" imgA=' + (filmImgA.getAttribute('src') ? 'SET' : 'empty') +
      ' play=' + filmPlaying + ' timer=' + !!filmTimer + ' idx=' + filmIdx + ' ready=' + filmReadyCount() + ' viewPack=' + filmViewingPack;
    document.getElementById('btn-film').click();
    await filmSleep(2000);
    say('1) after btn-film: packs=' + filmPacks.length + ' first=' + (filmPacks[0] ? filmPacks[0].folder : '-'));
    say(snap('btn-film'));
    const lib = document.getElementById('film-lib');
    if (lib.classList.contains('hidden')) { document.getElementById('lib-toggle').click(); await filmSleep(1000); }
    const btn = document.querySelector('.lib-play');
    say('2) lib open, items=' + document.querySelectorAll('.lib-item').length + ', playBtn=' + !!btn);
    if (!btn) { say('FAIL: no play button'); dumpTrace(); return; }
    btn.click();
    await filmSleep(3000);
    say('3) after PLAY click:');
    say(snap('play+3s'));
    await filmSleep(6000);
    say('4) after +6s:');
    say(snap('play+9s'));
    say('5) imgA.naturalW=' + filmImgA.naturalWidth + ', imgB.naturalW=' + filmImgB.naturalWidth);
    // пауза → плей: должно возобновиться (сегмент перезапускается)
    const segBefore = (window.__filmTrace || []).filter(l => l.indexOf('segmentStart') >= 0).length;
    document.getElementById('film-play').click();   // пауза
    await filmSleep(500);
    document.getElementById('film-play').click();   // плей
    await filmSleep(500);
    const segAfter = (window.__filmTrace || []).filter(l => l.indexOf('segmentStart') >= 0).length;
    say('6) pause/resume: play=' + filmPlaying + ' timer=' + !!filmTimer + ' segmentStart calls +' + (segAfter - segBefore));
    say('7) page errors: ' + (window.__selftestErrors.length ? window.__selftestErrors.join(' ;; ') : 'none'));
    const resultLine = filmPlaying && filmImgA.getAttribute('src') ? 'RESULT: FILM IS PLAYING' : 'RESULT: FILM NOT PLAYING';
    say(resultLine);
    // перемотка к кадру 5 (на паузе, чтобы без гонки перелистывания)
    document.getElementById('film-play').click();   // пауза
    await filmSleep(300);
    await filmGoTo(5);
    await filmSleep(2400);
    const sb = document.getElementById('film-scrub-input');
    const sl = document.getElementById('film-scrub-label');
    say('8) scrub jump: idx=' + filmIdx + ' scrub.value=' + (sb ? sb.value : '?') + ' label=' + (sl ? sl.textContent : '?'));

    // правая панель: mermaid-схема + лента
    document.getElementById('map-toggle').click();
    await filmSleep(6000);
    const mmSvg = document.querySelector('#map-view-mermaid svg');
    say('9) map open=' + !document.getElementById('film-map').classList.contains('hidden') + ' mermaidSvg=' + !!mmSvg + (mmSvg ? (' nodes~' + mmSvg.querySelectorAll('.node').length) : ''));
    document.getElementById('map-tab-long').click();
    await filmSleep(800);
    say('10) longchart items=' + document.querySelectorAll('#map-view-long .lc-item').length);
    dumpTrace();
  } catch (e) {
    say('SELFTEST ERROR: ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e)));
    dumpTrace();
  }
  function dumpTrace() {
    say('--- FILM TRACE ---');
    say((window.__filmTrace || []).join('\n'));
  }
})();
