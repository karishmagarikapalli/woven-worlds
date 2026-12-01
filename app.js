import { textiles, sources } from './data/textiles.js';
import { filterTextiles, patternFor, toggleComparison, validateContent } from './core.js';

const $ = selector => document.querySelector(selector);
const sourceMap = new Map(sources.map((source, index) => [source.id, { ...source, number: index + 1 }]));
const contentErrors = validateContent(textiles, sources);
if (contentErrors.length || !textiles.length) {
  $('#load-error').hidden = false;
  console.error('Atlas content validation failed:', contentErrors);
  throw new Error('The atlas content did not pass validation.');
}

const familyLabels = { plant: 'Plant fibre', animal: 'Animal fibre', bark: 'Barkcloth', mixed: 'Varied / blended fibres' };
const media = matchMedia('(prefers-reduced-motion: reduce)');
let paused = media.matches;
let timer = null;
let comparison = [];
let current = textiles[0];
let stage = 0;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function announce(message) { $('#announcement').textContent = message; }

function citations(ids) {
  const list = node('span', 'citation-list');
  for (const id of [...new Set(ids)]) {
    const source = sourceMap.get(id);
    const link = node('a', 'citation-link', `[${String(source.number).padStart(2, '0')}]`);
    link.href = `#source-${id}`;
    link.setAttribute('aria-label', `Source ${source.number}: ${source.title}`);
    link.title = `${source.organization}: ${source.title}`;
    list.append(link);
  }
  return list;
}

function sourcedText(container, text, ids) {
  container.replaceChildren(node('p', '', text), citations(ids));
}

function swatch(element, textile) {
  element.className = `texture pattern-${patternFor(textile)} ${element.dataset.base || ''}`.trim();
  element.style.setProperty('--cloth', textile.colors[0]);
  element.style.setProperty('--thread', textile.colors[1]);
}

function renderSources() {
  const fragment = document.createDocumentFragment();
  sources.forEach((source, index) => {
    const item = node('li');
    item.id = `source-${source.id}`;
    item.tabIndex = -1;
    const header = node('div', 'source-header');
    const body = node('div');
    const title = node('h3');
    const link = node('a', '', `${source.title} ↗`);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    title.append(link);
    body.append(title, node('p', 'source-meta', `${source.organization} / ${source.kind} / checked ${source.checked}`),
      node('p', '', source.note));
    header.append(node('span', 'source-number', String(index + 1).padStart(2, '0')), body);
    item.append(header);
    fragment.append(item);
  });
  $('#source-list').replaceChildren(fragment);
}

function renderAtlas() {
  const visible = filterTextiles(textiles, { query: $('#search').value, region: $('#region').value, family: $('#family').value });
  const cards = document.createDocumentFragment();
  const pins = document.createDocumentFragment();
  visible.forEach(textile => {
    const index = textiles.indexOf(textile) + 1;
    const card = node('article', 'textile-card');
    const open = node('button', 'card-open');
    open.type = 'button';
    open.dataset.open = textile.id;
    open.setAttribute('aria-label', `Read the ${textile.name} field note`);
    if (textile.id === current.id) open.setAttribute('aria-current', 'true');
    const picture = node('div');
    picture.dataset.base = 'card-swatch';
    picture.setAttribute('aria-hidden', 'true');
    swatch(picture, textile);
    picture.append(node('span', 'swatch-index', String(index).padStart(2, '0')));
    const copy = node('div', 'card-copy');
    copy.append(node('span', 'card-place', textile.place), node('h3', '', textile.name),
      node('p', '', textile.subtitle), node('span', 'card-arrow', '↗'));
    open.append(picture, copy);
    const label = node('label', 'compare-choice');
    const check = node('input');
    check.type = 'checkbox';
    check.dataset.compare = textile.id;
    check.checked = comparison.includes(textile.id);
    check.setAttribute('aria-label', `Compare ${textile.name}`);
    label.append(check, document.createTextNode('Add to comparison'));
    card.append(open, label);
    cards.append(card);
    const pin = node('button', 'map-pin', String(index).padStart(2, '0'));
    pin.type = 'button';
    pin.dataset.open = textile.id;
    pin.dataset.label = textile.name;
    pin.style.left = `${textile.coordinates.x / 10}%`;
    pin.style.top = `${textile.coordinates.y / 5}%`;
    pin.setAttribute('aria-label', `${textile.name}: ${textile.place}. Open field note.`);
    if (textile.id === current.id) pin.setAttribute('aria-current', 'true');
    pins.append(pin);
  });
  $('#textile-grid').replaceChildren(cards);
  $('#map-pins').replaceChildren(pins);
  $('#results').textContent = `${visible.length} of ${textiles.length} field notes ${visible.length === 1 ? 'is' : 'are'} waiting for you`;
  $('#empty').hidden = visible.length > 0;
}

function stopProcess() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  $('#play-process').textContent = 'Play the process ▷';
  $('#play-process').setAttribute('aria-pressed', 'false');
}

function selectStage(index, shouldAnnounce = true) {
  stage = index;
  const entry = current.process[stage];
  $('#step-number').textContent = `STAGE ${String(stage + 1).padStart(2, '0')} / 04`;
  $('#step-title').textContent = entry.title;
  sourcedText($('#step-content'), entry.text, entry.sourceIds);
  $('#previous-step').disabled = stage === 0;
  $('#next-step').disabled = stage === current.process.length - 1;
  $('#process-thread').style.left = `${stage / (current.process.length - 1) * 100}%`;
  $('#process-tile').style.transform = `rotate(${-6 + stage * 4}deg)`;
  document.querySelectorAll('.stage-button').forEach((button, index) => {
    if (index === stage) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (shouldAnnounce) announce(`Stage ${stage + 1}: ${entry.title}.`);
}

function renderProfile(textile, moveFocus = false) {
  stopProcess();
  current = textile;
  $('#profile-place').textContent = `${textile.region} / ${textile.place}`;
  $('#profile-title').textContent = textile.name;
  $('#profile-subtitle').textContent = textile.subtitle;
  $('#profile-summary').textContent = textile.summary;
  $('#profile-number').textContent = String(textiles.indexOf(textile) + 1).padStart(2, '0');
  $('#profile-swatch').dataset.base = 'profile-swatch';
  $('#process-tile').dataset.base = 'process-tile';
  swatch($('#profile-swatch'), textile);
  swatch($('#process-tile'), textile);
  $('#profile-meta').replaceChildren(
    node('span', 'meta-chip', familyLabels[textile.family]),
    node('span', 'meta-chip', textile.structure),
    node('span', 'meta-chip', `${textile.sourceIds.length} cited references`),
  );
  for (const id of ['history', 'fact', 'evolution', 'identification', 'recognition']) {
    sourcedText($(`#${id}`), textile[id].text, textile[id].sourceIds);
  }
  const steps = textile.process.map((entry, index) => {
    const button = node('button', 'stage-button');
    button.type = 'button';
    button.dataset.stage = String(index);
    button.append(node('span', '', String(index + 1).padStart(2, '0')), document.createTextNode(entry.title));
    return button;
  });
  $('#process-steps').replaceChildren(...steps);
  selectStage(0, false);
  $('#environment').replaceChildren(
    node('h4', '', 'A documented relationship'), node('p', '', textile.environment.adaptation),
    node('h4', '', 'The part to keep in perspective'), node('p', '', textile.environment.tradeoff),
    citations(textile.environment.sourceIds),
  );
  $('#timeline').replaceChildren(...textile.timeline.map(entry => {
    const item = node('li');
    item.append(node('h4', '', entry.label), node('p', '', entry.text), citations(entry.sourceIds));
    return item;
  }));
  $('#uses').replaceChildren(...textile.uses.map(use => {
    const item = node('li');
    item.append(node('strong', '', use.label), document.createTextNode(use.reason), citations(use.sourceIds));
    return item;
  }));
  $('#profile-citations').replaceChildren(document.createTextNode('THE REFERENCES BEHIND THIS NOTE'), citations(textile.sourceIds));
  document.querySelectorAll('[data-open]').forEach(button => {
    if (button.dataset.open === textile.id) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  if (moveFocus) {
    const url = new URL(location.href);
    url.searchParams.set('textile', textile.id);
    url.hash = 'field-notes';
    history.replaceState(null, '', url);
    $('#profile-title').focus({ preventScroll: true });
    $('#field-notes').scrollIntoView({ behavior: paused ? 'instant' : 'smooth' });
    announce(`Opened ${textile.name}. Making stages, environmental context and citations follow.`);
  }
}

function syncComparison() {
  $('#compare-count').textContent = `${comparison.length}/2`;
  document.querySelectorAll('[data-compare]').forEach(check => { check.checked = comparison.includes(check.dataset.compare); });
  $('#clear-comparison').disabled = comparison.length === 0;
  const slots = comparison.map(id => {
    const textile = textiles.find(entry => entry.id === id);
    const card = node('article', 'compare-card');
    const picture = node('div');
    picture.setAttribute('aria-hidden', 'true');
    swatch(picture, textile);
    const list = node('dl');
    const rows = [
      ['Place', textile.place, textile.sourceIds],
      ['Material & making', `${familyLabels[textile.family]}. ${textile.structure}`, textile.sourceIds],
      ['Environmental context', textile.environment.adaptation, textile.environment.sourceIds],
      ['Limits & tradeoffs', textile.environment.tradeoff, textile.environment.sourceIds],
      ['A modern possibility', `${textile.uses[0].label}. ${textile.uses[0].reason}`, textile.uses[0].sourceIds],
    ];
    for (const [label, text, ids] of rows) {
      const description = node('dd', '', text);
      description.append(citations(ids));
      list.append(node('dt', '', label), description);
    }
    const remove = node('button', 'text-button remove-button', `Remove ${textile.name} ×`);
    remove.type = 'button';
    remove.dataset.remove = id;
    card.append(picture, node('h3', '', textile.name), list, remove);
    return card;
  });
  while (slots.length < 2) {
    const slot = node('div', 'comparison-slot');
    slot.append(node('span', '', '+'), node('p', '', `Your ${slots.length ? 'second' : 'first'} thread goes here.`));
    const link = node('a', 'text-button', 'Choose from the atlas ↑');
    link.href = '#atlas';
    slot.append(link);
    slots.push(slot);
  }
  $('#comparison').replaceChildren(...slots);
}

function updateComparison(id) {
  const result = toggleComparison(comparison, id, textiles.map(textile => textile.id));
  comparison = result.ids;
  syncComparison();
  $('#comparison-feedback').textContent = result.message;
}

function updateMotion() {
  if (media.matches) paused = true;
  document.documentElement.dataset.motion = paused ? 'paused' : 'running';
  $('#motion').setAttribute('aria-pressed', String(paused));
  $('#motion').textContent = media.matches ? 'Reduced motion ✓' : paused ? 'Resume motion ▷' : 'Pause motion Ⅱ';
  $('#motion').disabled = media.matches;
  $('#play-process').disabled = paused;
  $('#play-process').title = paused ? 'Automatic playback is paused. Use the four stage buttons instead.' : 'Show all four stages once.';
  if (paused) stopProcess();
}

for (const region of [...new Set(textiles.map(textile => textile.region))].sort()) {
  const option = node('option', '', region);
  option.value = region;
  $('#region').append(option);
}
$('#search').addEventListener('input', renderAtlas);
$('#region').addEventListener('change', renderAtlas);
$('#family').addEventListener('change', renderAtlas);
$('#clear-filters').addEventListener('click', () => {
  $('#search').value = '';
  $('#region').value = 'all';
  $('#family').value = 'all';
  renderAtlas();
  $('#search').focus();
});
for (const selector of ['#textile-grid', '#map-pins']) {
  $(selector).addEventListener('click', event => {
    const button = event.target.closest('[data-open]');
    if (button) renderProfile(textiles.find(textile => textile.id === button.dataset.open), true);
  });
}
$('#textile-grid').addEventListener('change', event => {
  if (event.target.matches('[data-compare]')) updateComparison(event.target.dataset.compare);
});
$('#comparison').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (button) {
    updateComparison(button.dataset.remove);
    if (comparison.length) $('#clear-comparison').focus();
    else $('#compare-title').focus();
  }
});
$('#clear-comparison').addEventListener('click', () => {
  comparison = [];
  syncComparison();
  $('#compare-title').focus();
  $('#comparison-feedback').textContent = '';
  announce('Comparison cleared. Choose up to two textiles from the atlas.');
});
$('#process-steps').addEventListener('click', event => {
  const button = event.target.closest('[data-stage]');
  if (button) { stopProcess(); selectStage(Number(button.dataset.stage)); }
});
$('#previous-step').addEventListener('click', () => { stopProcess(); selectStage(stage - 1); });
$('#next-step').addEventListener('click', () => { stopProcess(); selectStage(stage + 1); });
$('#play-process').addEventListener('click', () => {
  if (timer !== null) { stopProcess(); announce('Process animation stopped.'); return; }
  selectStage(0, false);
  $('#play-process').textContent = 'Stop process Ⅱ';
  $('#play-process').setAttribute('aria-pressed', 'true');
  timer = setInterval(() => {
    selectStage(stage + 1, false);
    if (stage === current.process.length - 1) {
      stopProcess();
      announce('All four making stages shown. Use the stage buttons to explore at your pace.');
    }
  }, 1800);
});
$('#motion').addEventListener('click', () => { paused = !paused; updateMotion(); });
media.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopProcess(); });

renderSources();
$('#general-context').append(citations(['unep-textile-roadmap']));
renderAtlas();
syncComparison();
const requestedId = new URL(location.href).searchParams.get('textile');
const requested = textiles.find(textile => textile.id === requestedId);
renderProfile(requested || textiles[0]);
if (requestedId && !requested) announce('That textile is not in this edition. The first field note is open instead.');
updateMotion();
