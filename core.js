export function normalize(value) {
  return value.normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function filterTextiles(textiles, { query = '', region = 'all', family = 'all' } = {}) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return textiles.filter(textile => {
    const searchable = normalize([
      textile.name, textile.place, textile.region, textile.subtitle, textile.structure,
      textile.summary, textile.history.text, textile.environment.adaptation,
      textile.environment.tradeoff, textile.evolution.text, textile.fact.text,
      textile.identification.text, textile.recognition.text,
      ...textile.process.map(entry => `${entry.title} ${entry.text}`),
      ...textile.timeline.map(entry => `${entry.label} ${entry.text}`),
      ...textile.uses.map(use => `${use.label} ${use.reason}`),
    ].join(' '));
    return (region === 'all' || textile.region === region)
      && (family === 'all' || textile.family === family)
      && terms.every(term => searchable.includes(term));
  });
}

export function toggleComparison(ids, id, availableIds) {
  if (!availableIds.includes(id)) throw new RangeError('Unknown textile');
  if (new Set(ids).size !== ids.length || ids.length > 2 || ids.some(item => !availableIds.includes(item))) {
    throw new RangeError('Invalid comparison selection');
  }
  if (ids.includes(id)) return { ids: ids.filter(item => item !== id), message: 'Removed from comparison.' };
  if (ids.length === 2) return { ids: [...ids], message: 'Compare two at a time. Remove one before adding another.' };
  return { ids: [...ids, id], message: 'Added to comparison.' };
}

export function patternFor(textile) {
  const name = normalize(textile.name);
  if (name.includes('bark')) return 'bark';
  if (name.includes('batik')) return 'batik';
  if (name.includes('tweed')) return 'tweed';
  if (name.includes('kasuri')) return 'kasuri';
  if (name.includes('atlas') || name.includes('adras') || name.includes('uzbek')) return 'ikat';
  if (name.includes('andean') || name.includes('camelid') || name.includes('peru') || name.includes('alpaca')) return 'andean';
  if (name.includes('khadi')) return 'khadi';
  return 'linen';
}

export function validateContent(textiles, sources) {
  const errors = [];
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const validId = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  if (!Array.isArray(textiles) || !Array.isArray(sources)) return ['Content must contain textile and source arrays.'];
  const sourceIds = new Set();
  for (const source of sources) {
    if (!validId(source.id) || sourceIds.has(source.id)) errors.push(`Invalid or duplicate source ID: ${source.id}`);
    sourceIds.add(source.id);
    for (const field of ['title', 'organization', 'note']) {
      if (!text(source[field])) errors.push(`${source.id}: missing ${field}`);
    }
    if (!['museum', 'heritage', 'academic', 'legal', 'technical'].includes(source.kind)) errors.push(`${source.id}: invalid source kind`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(source.checked || '') || !Number.isFinite(Date.parse(source.checked))
        || source.checked > '2026-11-30') errors.push(`${source.id}: invalid source check date`);
    let url;
    try { url = new URL(source.url); } catch { errors.push(`${source.id}: invalid source URL`); }
    if (url && (url.protocol !== 'https:' || url.username || url.password)) errors.push(`${source.id}: source must use credential-free HTTPS`);
  }
  const textileIds = new Set();
  const regions = ['Africa', 'South Asia', 'Europe', 'East Asia', 'South America', 'Central Asia', 'Southeast Asia'];
  function citations(section, label, profileIds) {
    if (!Array.isArray(section?.sourceIds) || section.sourceIds.length === 0) {
      errors.push(`${label}: missing citations`); return;
    }
    for (const id of section.sourceIds) {
      if (!sourceIds.has(id)) errors.push(`${label}: unknown source ${id}`);
      if (!profileIds.includes(id)) errors.push(`${label}: source ${id} missing from profile bibliography`);
    }
  }
  for (const textile of textiles) {
    const id = textile.id;
    if (!validId(id) || textileIds.has(id)) errors.push(`Invalid or duplicate textile ID: ${id}`);
    textileIds.add(id);
    for (const field of ['name', 'subtitle', 'place', 'structure', 'summary']) {
      if (!text(textile[field])) errors.push(`${id}: missing ${field}`);
    }
    if (!regions.includes(textile.region)) errors.push(`${id}: invalid region`);
    if (!['plant', 'animal', 'bark', 'mixed'].includes(textile.family)) errors.push(`${id}: invalid family`);
    if (!Number.isFinite(textile.coordinates?.x) || textile.coordinates.x < 0 || textile.coordinates.x > 1000
        || !Number.isFinite(textile.coordinates?.y) || textile.coordinates.y < 0 || textile.coordinates.y > 500) errors.push(`${id}: invalid coordinates`);
    if (!Array.isArray(textile.colors) || textile.colors.length !== 2
        || textile.colors.some(color => !/^#[0-9a-f]{6}$/i.test(color))) errors.push(`${id}: invalid illustration colors`);
    const profileIds = Array.isArray(textile.sourceIds) ? textile.sourceIds : [];
    citations(textile, id, profileIds);
    for (const field of ['history', 'evolution', 'fact', 'identification', 'recognition']) {
      if (!text(textile[field]?.text)) errors.push(`${id}: missing ${field} text`);
      citations(textile[field], `${id}/${field}`, profileIds);
    }
    if (!text(textile.environment?.adaptation) || !text(textile.environment?.tradeoff)) errors.push(`${id}: missing environmental context`);
    citations(textile.environment, `${id}/environment`, profileIds);
    for (const [field, count] of [['process', 4], ['timeline', 3]]) {
      if (!Array.isArray(textile[field]) || textile[field].length !== count) { errors.push(`${id}: expected ${count} ${field} entries`); continue; }
      for (const entry of textile[field]) {
        if (!text(entry[field === 'process' ? 'title' : 'label']) || !text(entry.text)) errors.push(`${id}: incomplete ${field} entry`);
        citations(entry, `${id}/${field}`, profileIds);
      }
    }
    if (!Array.isArray(textile.uses) || textile.uses.length < 2) errors.push(`${id}: missing modern use suggestions`);
    for (const use of textile.uses || []) {
      if (!text(use.label) || !text(use.reason) || !use.reason.startsWith('Editorial suggestion:')) errors.push(`${id}: modern uses must be labelled editorial suggestions`);
      citations(use, `${id}/uses`, profileIds);
    }
  }
  return errors;
}
