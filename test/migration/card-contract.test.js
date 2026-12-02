import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';

async function loadCardEditor() {
  const components = new Map();
  const context = vm.createContext({
    URL,
    window: { CMS: { registerEditorComponent: (component) => components.set(component.id, component) } },
  });
  vm.runInContext(await readFile('public/admin/editor-component-utils.js', 'utf8'), context);
  vm.runInContext(await readFile('public/admin/uswds-card-group.js', 'utf8'), context);
  return components.get('uswds-card-group');
}

test('existing card editor keeps its ID, fields, and HTML comment block contract', async () => {
  const editor = await loadCardEditor();
  assert.equal(editor.id, 'uswds-card-group');
  assert.deepEqual(Array.from(editor.fields[0].fields, (field) => field.name), [
    'header', 'image', 'imageAlt', 'description', 'fullContent', 'buttonUrl', 'buttonText',
  ]);
  const html = editor.toBlock({ cards: [{
    header: 'Council & partners', description: 'Plain description',
    image: '/assets/img/example.png', imageAlt: 'Example',
    buttonUrl: '/resources/', buttonText: 'View resources',
  }] });
  assert.ok(html.startsWith('<!-- uswds-card-group:start -->'));
  assert.ok(html.endsWith('<!-- uswds-card-group:end -->'));
  assert.match(html, /Council &amp; partners/);
  assert.match(html, /desktop:grid-col-6/);
  assert.match(html, /href="\/resources\/"/);
  assert.equal(html.match(editor.pattern)?.[0], html);
  assert.doesNotMatch(html, /\{% uswds_card_group/);
});

test('existing card serializer omits empty images and unsafe destinations', async () => {
  const editor = await loadCardEditor();
  const html = editor.toBlock({ cards: [{
    header: '<Unsafe>', description: 'Description', image: '',
    buttonUrl: 'javascript:alert(1)', buttonText: 'Do not follow',
  }] });
  assert.match(html, /&lt;Unsafe&gt;/);
  assert.doesNotMatch(html, /<img|javascript:|Do not follow/);
});

test('existing expandable cards associate a unique control with hidden full content', async () => {
  const editor = await loadCardEditor();
  const html = editor.toBlock({ cards: [
    { header: 'First', description: 'Summary', fullContent: '**Details**', buttonText: 'Read details' },
    { header: 'Second', description: 'Summary', fullContent: 'More details' },
  ] });
  const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(controls.length, 2);
  assert.equal(new Set(controls).size, 2);
  for (const id of controls) assert.ok(html.includes(`id="${id}" hidden`));
  assert.match(html, /<strong>Details<\/strong>/);
  assert.match(html, /data-card-accordion-close-label="Close details"/);
});

test('approved fix keeps full content available when description is empty', async () => {
  const editor = await loadCardEditor();
  const html = editor.toBlock({ cards: [{ header: 'Example', description: '', fullContent: 'Details' }] });
  assert.match(html, /aria-controls=/);
  const id = html.match(/aria-controls="([^"]+)"/)[1];
  assert.ok(html.includes(`id="${id}" hidden`));
  assert.match(html, /class="usa-card__full-content/);
  assert.doesNotMatch(html, /class="usa-card__description/);
});
