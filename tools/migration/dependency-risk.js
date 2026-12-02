import { readFile, mkdir, writeFile } from 'node:fs/promises';

// Read a previously captured audit, not credentials or the environment. This
// command never installs packages, changes the lockfile, or runs audit fix.
const auditPath = process.argv[2] || '.migration/npm-audit-current.json';
const audit = JSON.parse(await readFile(auditPath, 'utf8'));
if (audit.error || !audit.metadata?.vulnerabilities || !audit.vulnerabilities) {
  throw new Error('A successful npm audit JSON capture is required.');
}
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
const areas = {
  astro: 'retained Astro tooling', vite: 'retained Astro tooling',
  undici: 'retained Astro tooling', devalue: 'retained Astro tooling',
  zod: 'retained Astro tooling', 'smol-toml': 'retained Astro tooling',
  svgo: 'retained Astro tooling', sharp: 'shared image build tooling',
  'js-yaml': 'shared build and CMS parsing',
  'source-map-js': 'shared CSS/build tooling',
  glob: 'Eleventy SVG build tooling', minimatch: 'Eleventy SVG build tooling',
};
const report = {
  checkedAt: new Date().toISOString(), counts: audit.metadata.vulnerabilities,
  vulnerabilities: Object.entries(audit.vulnerabilities).map(([name, item]) => ({
    name, severity: item.severity, direct: item.isDirect,
    area: areas[name] || (name.includes('decap') || name.includes('remark') || ['trim', 'mdast-util-to-hast'].includes(name) ? 'CMS Markdown dependency chain' : 'dependency-owner review'),
    installed: item.nodes.map((path) => ({ path, version: lock.packages[path]?.version || null })),
    fixAvailable: item.fixAvailable,
    advisories: item.via.filter((via) => typeof via !== 'string').map(({ title, url, range }) => ({ title, url, range })),
    inheritedFrom: item.via.filter((via) => typeof via === 'string'),
  })).sort((a, b) => a.name.localeCompare(b.name)),
  limitations: ['Audit package counts are not independently demonstrated exploits.', 'No dependency changes or risk acceptance performed.'],
};
await mkdir('.migration', { recursive: true, mode: 0o700 });
await writeFile('.migration/dependency-risk.json', JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
console.log(JSON.stringify({ counts: report.counts, areas: [...new Set(report.vulnerabilities.map((item) => item.area))], evidence: '.migration/dependency-risk.json' }, null, 2));
