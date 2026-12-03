import CMS from '@studio/eleventy-preset/admin';

async function loadScript(filename) {
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(filename, window.location.href).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error('A Councils.gov editor component could not be loaded.'));
    document.body.append(script);
  });
}

async function initialize() {
  // Await a proxy call: the public admin entry resolves runtime readiness and
  // registers its shared components before invoking this method.
  window.CMS = CMS;
  // The local component uses the SAME ID as the preset's card. Decap's keyed
  // registration replaces it; do not register a second, differently named card.
  await CMS.registerEventListener({ name: 'preSave', handler: ({ entry }) => {
    const data = entry.get('data');
    const collection = entry.get('collection');
    if (collection !== 'resources' && collection !== 'news_events') return data;
    const key = collection === 'resources' ? 'resources' : 'news';
    const items = data.get(key);
    if (!items || typeof items.map !== 'function') return data;
    const timestamp = Date.now();
    let sequence = 0;
    return data.set(key, items.map((item) => {
      let updated = item;
      if (!String(item.get('id') || '').trim()) {
        const council = item.get('councilAcronym');
        const first = council && typeof council.first === 'function' ? council.first() : council;
        const fallback = collection === 'resources' ? 'RESOURCE' : 'NEWS';
        const prefix = String(first || fallback).trim() || fallback;
        updated = updated.set('id', `${prefix}-${timestamp}${String(++sequence).padStart(3, '0')}`);
      }
      if (collection === 'news_events') {
        const slug = String(item.get('title') || '').toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
        if (slug) updated = updated.set('slug', slug);
      }
      return updated;
    }));
  } });
  await loadScript('editor-component-utils.js');
  await loadScript('captioned-image.js');
  await loadScript('uswds-card-group.js');
  await CMS.init();
}

initialize().catch(() => {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = 'The content manager could not start. Please reload or contact support.';
  document.body.append(message);
});
