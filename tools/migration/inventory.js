import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export async function walkFiles(root, relative = '') {
  const files = [];
  for (const entry of await readdir(path.join(root, relative), { withFileTypes: true })) {
    const name = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await walkFiles(root, name));
    else if (entry.isFile()) files.push(name);
    else throw new Error(`Unexpected non-regular entry: ${name}`);
  }
  return files.sort();
}

export function htmlContract(html) {
  const readAttribute = (tag, name) => {
    const match = tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'));
    return match?.[1] ?? null;
  };
  const metadata = [];
  for (const match of html.matchAll(/<(?:meta|link)\b[^>]*>/gi)) {
    const tag = match[0];
    const name = readAttribute(tag, 'name') || readAttribute(tag, 'property');
    const rel = readAttribute(tag, 'rel');
    if (name && /^(description|robots|og:|twitter:)/.test(name)) {
      metadata.push({ name, content: readAttribute(tag, 'content') });
    } else if (rel === 'canonical') {
      metadata.push({ rel, href: readAttribute(tag, 'href') });
    }
  }
  return {
    title: html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? null,
    metadata,
    redirect: /<meta\b[^>]*http-equiv=["']refresh["']/i.test(html),
    headings: [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
      .map((match) => ({ level: Number(match[1]), text: match[2].replace(/<[^>]*>/g, '') })),
    interfaces: {
      cards: /data-card-accordion-button/.test(html),
      resources: /resource-cards-grid/.test(html),
      news: /Filter news and events/.test(html),
      search: /search_form_page/.test(html),
      admin: /Councils.gov CMS/.test(html),
    },
  };
}

export async function inventory(root) {
  const files = [];
  for (const name of await walkFiles(root)) {
    const buffer = await readFile(path.join(root, name));
    const record = {
      path: name,
      bytes: buffer.length,
      sha256: createHash('sha256').update(buffer).digest('hex'),
    };
    if (name.endsWith('.html')) {
      record.url = name === 'index.html' ? '/' : `/${name.replace(/index\.html$/, '')}`;
      record.contract = htmlContract(buffer.toString('utf8'));
    }
    files.push(record);
  }
  return files;
}
