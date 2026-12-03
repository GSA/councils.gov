import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html lang="en"><body></body></html>');
  await page.evaluate(() => {
    window.components = {};
    window.CMS = { registerEditorComponent(component) { window.components[component.id] = component; } };
  });
  for (const file of ['editor-component-utils.js', 'captioned-image.js', 'uswds-card-group.js']) {
    await page.addScriptTag({ content: await readFile(`public/admin/${file}`, 'utf8') });
  }
  const authored = await readFile('src/content/councils/cioc/about.md', 'utf8');
  const result = await page.evaluate((source) => {
    const card = window.components['uswds-card-group'];
    const blocks = source.match(/<!--\s*uswds-card-group:start\s*-->[\s\S]*?<!--\s*uswds-card-group:end\s*-->/g) || [];
    const checks = blocks.map((block) => {
      const parsed = card.fromBlock(block.match(card.pattern));
      const saved = card.toBlock(parsed);
      const reparsed = card.fromBlock(saved.match(card.pattern));
      return { cards: parsed.cards.length, stable: JSON.stringify(parsed) === JSON.stringify(reparsed), markers: saved.startsWith('<!-- uswds-card-group:start -->') && saved.endsWith('<!-- uswds-card-group:end -->') };
    });
    const emptyDescription = card.toBlock({ cards: [{ header: 'Empty description', fullContent: '**Details**' }] });
    const fixture = document.createElement('div');
    fixture.innerHTML = emptyDescription;
    const control = fixture.querySelector('[aria-controls]');
    const target = fixture.querySelector(`[id="${control.getAttribute('aria-controls')}"]`);
    const image = window.components.image;
    const data = { image: '/assets/img/example.png', alt: 'Example & caption', caption: 'A caption' };
    const savedImage = image.toBlock(data);
    const parsedImage = image.fromBlock(savedImage.match(image.pattern));
    return { checks, emptyDescriptionTarget: Boolean(target?.hidden), imageStable: image.toBlock(parsedImage) === savedImage };
  }, authored);
  assert.ok(result.checks.length > 0);
  assert.ok(result.checks.every((check) => check.cards > 0 && check.stable && check.markers));
  assert.equal(result.emptyDescriptionTarget, true);
  assert.equal(result.imageStable, true);
  console.log('CMS editor DOM round trips passed: existing CIOC blocks, HTML markers, empty-description full content, captioned image. Live Decap startup/auth/save is a separate acceptance gate.');
} finally { await browser.close(); }
