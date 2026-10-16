/**
 * Helpers Notion partagés par sync-journal et reorganize-journal.
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  JOURNAL_PHASES,
  phaseForTranche,
  trancheNumber,
} from '../docs/journal/phases.mjs';

export { JOURNAL_PHASES, phaseForTranche, trancheNumber };

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export function loadEnv(path = resolve(root, '.env')) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    process.env[m[1]] = m[2].trim();
  }
}

const NOTION_VERSION = '2022-06-28';

export function createNotionClient(token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Notion-Version': NOTION_VERSION,
    'Content-Type': 'application/json',
  };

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

  async function listChildren(blockId) {
    const all = [];
    let cursor;
    do {
      const q = cursor
        ? `?start_cursor=${cursor}&page_size=100`
        : '?page_size=100';
      const page = await notion(`/blocks/${blockId}/children${q}`, 'GET');
      all.push(...(page.results || []));
      cursor = page.has_more ? page.next_cursor : undefined;
    } while (cursor);
    return all;
  }

  async function appendBlocks(pageId, blocks) {
    for (let i = 0; i < blocks.length; i += 100) {
      await notion(`/blocks/${pageId}/children`, 'PATCH', {
        children: blocks.slice(i, i + 100),
      });
    }
  }

  function pageTitle(page) {
    const titleProp = Object.values(page.properties || {}).find(
      (p) => p.type === 'title',
    );
    return titleProp?.title?.map((x) => x.plain_text).join('') || '';
  }

  async function findChildPageByTitle(parentPageId, title) {
    const children = await listChildren(parentPageId);
    for (const b of children) {
      if (b.type !== 'child_page') continue;
      if (b.child_page?.title === title) return b.id;
    }
    return null;
  }

  async function ensurePage(parentPageId, title) {
    const existing = await findChildPageByTitle(parentPageId, title);
    if (existing) return existing;
    const page = await notion('/pages', 'POST', {
      parent: { page_id: parentPageId },
      properties: {
        title: {
          title: [{ type: 'text', text: { content: title.slice(0, 2000) } }],
        },
      },
    });
    return page.id;
  }

  async function archivePage(pageId) {
    await notion(`/pages/${pageId}`, 'PATCH', { archived: true });
  }

  /** Archive toute page du workspace portant exactement ce titre. */
  async function archivePagesNamed(title, exceptIds = new Set()) {
    const search = await notion('/search', 'POST', {
      query: title,
      filter: { property: 'object', value: 'page' },
      page_size: 20,
    });
    for (const page of search.results || []) {
      if (exceptIds.has(page.id)) continue;
      if (pageTitle(page) === title) {
        await archivePage(page.id);
        console.log(`Archived: ${title}`);
      }
    }
  }

  /** Page de phase sous la racine journal ; crée un court rappel si nouvelle. */
  async function ensurePhasePage(journalParentId, phase) {
    const existing = await findChildPageByTitle(journalParentId, phase.title);
    if (existing) return existing;
    const id = await ensurePage(journalParentId, phase.title);
    await appendBlocks(id, [
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [
            {
              type: 'text',
              text: { content: phase.blurb },
            },
          ],
        },
      },
    ]);
    console.log(`Created phase: ${phase.title}`);
    return id;
  }

  return {
    notion,
    listChildren,
    appendBlocks,
    pageTitle,
    findChildPageByTitle,
    ensurePage,
    archivePage,
    archivePagesNamed,
    ensurePhasePage,
  };
}
