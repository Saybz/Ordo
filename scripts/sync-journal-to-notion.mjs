#!/usr/bin/env node
/**
 * Sync a docs/journal/*.md entry to Notion (readable layout).
 * Usage: node scripts/sync-journal-to-notion.mjs docs/journal/000-socle.md [--replace]
 * --replace : archive existing child pages with the same title, then recreate.
 */

import { readFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
loadEnv(resolve(root, '.env'));

const token = process.env.NOTION_TOKEN;
const parentId = process.env.NOTION_JOURNAL_PARENT_ID;
const args = process.argv.slice(2);
const replace = args.includes('--replace');
const fileArg = args.find((a) => !a.startsWith('--'));

if (!token || !parentId) {
  console.error('Missing NOTION_TOKEN or NOTION_JOURNAL_PARENT_ID in .env');
  process.exit(1);
}
if (!fileArg) {
  console.error(
    'Usage: node scripts/sync-journal-to-notion.mjs docs/journal/NNN-slug.md [--replace]',
  );
  process.exit(1);
}

const mdPath = resolve(root, fileArg);
const markdown = readFileSync(mdPath, 'utf8');
const titleMatch = markdown.match(/^#\s+(.+)$/m);
const title = titleMatch ? titleMatch[1].trim() : basename(mdPath, '.md');

const NOTION_VERSION = '2022-06-28';
const headers = {
  Authorization: `Bearer ${token}`,
  'Notion-Version': NOTION_VERSION,
  'Content-Type': 'application/json',
};

function loadEnv(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    process.env[m[1]] = m[2].trim();
  }
}

function rt(content, extra = {}) {
  const chunks = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m;
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) {
      chunks.push({
        type: 'text',
        text: { content: content.slice(last, m.index) },
        ...extra,
      });
    }
    const tok = m[0];
    if (tok.startsWith('**')) {
      chunks.push({
        type: 'text',
        text: { content: tok.slice(2, -2) },
        annotations: { bold: true },
      });
    } else if (tok.startsWith('`')) {
      chunks.push({
        type: 'text',
        text: { content: tok.slice(1, -1) },
        annotations: { code: true },
      });
    } else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const url = lm[2].startsWith('http') ? lm[2] : undefined;
      chunks.push({
        type: 'text',
        text: url ? { content: lm[1], link: { url } } : { content: lm[1] },
      });
    }
    last = m.index + tok.length;
  }
  if (last < content.length) {
    chunks.push({ type: 'text', text: { content: content.slice(last) } });
  }
  if (chunks.length === 0)
    chunks.push({ type: 'text', text: { content: ' ' } });
  return chunks.flatMap((c) => {
    const t = c.text.content;
    if (t.length <= 2000) return [c];
    const out = [];
    for (let i = 0; i < t.length; i += 2000) {
      out.push({ ...c, text: { ...c.text, content: t.slice(i, i + 2000) } });
    }
    return out;
  });
}

function block(type, payload) {
  return { object: 'block', type, [type]: payload };
}

function mdToBlocks(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  let inCode = false;
  let codeLang = 'plain text';
  let codeLines = [];
  let inQuote = false;
  let quoteLines = [];
  let firstH1Skipped = false;
  let sectionCount = 0;

  const flushCode = () => {
    const text = codeLines.join('\n') || ' ';
    for (let off = 0; off < text.length; off += 2000) {
      blocks.push(
        block('code', {
          rich_text: [
            { type: 'text', text: { content: text.slice(off, off + 2000) } },
          ],
          language: codeLang,
        }),
      );
    }
    codeLines = [];
  };

  const flushQuote = () => {
    const joined = quoteLines.join('\n').replace(/^>\s?/gm, '').trim();
    quoteLines = [];
    inQuote = false;
    if (!joined) return;
    // Metadata callout vs oral quote
    if (
      /^\*\*Métadonnées\*\*/.test(joined) ||
      joined.startsWith('**Métadonnées**')
    ) {
      blocks.push(
        block('callout', {
          icon: { type: 'emoji', emoji: '📋' },
          color: 'blue_background',
          rich_text: rt(joined.replace(/^\*\*Métadonnées\*\*\s*/, '')),
        }),
      );
      return;
    }
    blocks.push(
      block('quote', {
        rich_text: rt(joined),
      }),
    );
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      if (inQuote) flushQuote();
      if (!inCode) {
        inCode = true;
        let lang = line.slice(3).trim() || 'plain text';
        if (['sh', 'bash'].includes(lang)) lang = 'shell';
        if (['ts', 'tsx'].includes(lang)) lang = 'typescript';
        if (['md', 'markdown'].includes(lang)) lang = 'markdown';
        if (['text', 'env', ''].includes(lang)) lang = 'plain text';
        codeLang = lang;
      } else {
        inCode = false;
        flushCode();
      }
      i++;
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      i++;
      continue;
    }

    if (line.startsWith('>')) {
      inQuote = true;
      quoteLines.push(line.replace(/^>\s?/, ''));
      i++;
      continue;
    }
    if (inQuote) {
      flushQuote();
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    if (line.startsWith('# ') && !firstH1Skipped) {
      firstH1Skipped = true;
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push(
        block('heading_3', { rich_text: rt(line.slice(4)), color: 'default' }),
      );
    } else if (line.startsWith('## ')) {
      if (sectionCount > 0) {
        blocks.push(block('divider', {}));
      }
      sectionCount++;
      blocks.push(
        block('heading_2', { rich_text: rt(line.slice(3)), color: 'default' }),
      );
    } else if (line.startsWith('# ')) {
      blocks.push(block('heading_1', { rich_text: rt(line.slice(2)) }));
    } else if (/^[-*]\s+/.test(line)) {
      blocks.push(
        block('bulleted_list_item', {
          rich_text: rt(line.replace(/^[-*]\s+/, '')),
        }),
      );
    } else if (/^\d+\.\s+/.test(line)) {
      blocks.push(
        block('numbered_list_item', {
          rich_text: rt(line.replace(/^\d+\.\s+/, '')),
        }),
      );
    } else {
      blocks.push(block('paragraph', { rich_text: rt(line) }));
    }
    i++;
  }
  if (inQuote) flushQuote();
  if (inCode) flushCode();

  return blocks;
}

async function notion(path, method, body) {
  const res = await fetch(`https://api.notion.com/v1${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.message || res.statusText);
    err.body = data;
    throw err;
  }
  return data;
}

async function appendBlocks(pageId, blocks) {
  for (let i = 0; i < blocks.length; i += 100) {
    await notion(`/blocks/${pageId}/children`, 'PATCH', {
      children: blocks.slice(i, i + 100),
    });
  }
}

async function archiveSameTitle() {
  const search = await notion('/search', 'POST', {
    query: title,
    filter: { property: 'object', value: 'page' },
    page_size: 20,
  });
  for (const page of search.results || []) {
    const titleProp = Object.values(page.properties || {}).find(
      (p) => p.type === 'title',
    );
    const t = titleProp?.title?.map((x) => x.plain_text).join('') || '';
    if (t === title && page.id !== parentId) {
      await notion(`/pages/${page.id}`, 'PATCH', { archived: true });
      console.log(`Archived previous: ${page.id}`);
    }
  }
}

async function ensureParentIntro() {
  const children = await notion(
    `/blocks/${parentId}/children?page_size=5`,
    'GET',
  );
  if ((children.results || []).length > 0) return;
  await appendBlocks(parentId, [
    block('callout', {
      icon: { type: 'emoji', emoji: '📓' },
      color: 'gray_background',
      rich_text: rt(
        'Journal de bord Ordo — une entrée par tranche. Source de vérité : `docs/journal/` dans le dépôt Git. Voix impersonnelle, pour un recruteur ou un entretien.',
      ),
    }),
    block('paragraph', {
      rich_text: rt(
        'Ouvrir une sous-page ci-dessous pour une tranche (000 = socle, puis 001…).',
      ),
    }),
  ]);
}

if (replace) await archiveSameTitle();
await ensureParentIntro();

const blocks = mdToBlocks(markdown);
const page = await notion('/pages', 'POST', {
  parent: { page_id: parentId },
  properties: {
    title: {
      title: [{ type: 'text', text: { content: title.slice(0, 2000) } }],
    },
  },
});

await appendBlocks(page.id, blocks);
console.log(`Synced: ${title}`);
console.log(page.url || `https://notion.so/${page.id.replace(/-/g, '')}`);
