#!/usr/bin/env node
/**
 * Chapitre le miroir Notion : pages de phase sous la racine journal,
 * puis resync de chaque tranche sous sa phase.
 *
 * Usage: node scripts/reorganize-journal-notion.mjs
 */

import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  JOURNAL_PHASES,
  createNotionClient,
  loadEnv,
} from './journal-notion-lib.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
loadEnv(resolve(root, '.env'));

const token = process.env.NOTION_TOKEN;
const parentId = process.env.NOTION_JOURNAL_PARENT_ID;
if (!token || !parentId) {
  console.error('Missing NOTION_TOKEN or NOTION_JOURNAL_PARENT_ID in .env');
  process.exit(1);
}

const api = createNotionClient(token);
const {
  listChildren,
  appendBlocks,
  archivePage,
  ensurePhasePage,
  findChildPageByTitle,
} = api;

function rtPlain(content) {
  return [{ type: 'text', text: { content } }];
}

async function clearNonPhaseBlocks() {
  const children = await listChildren(parentId);
  for (const b of children) {
    if (b.type === 'child_page') {
      const title = b.child_page?.title || '';
      const isPhase = JOURNAL_PHASES.some((p) => p.title === title);
      if (!isPhase) {
        await archivePage(b.id);
        console.log(`Archived root page: ${title}`);
      }
      continue;
    }
    // Paragraphes / callouts d'intro obsolètes
    await api.notion(`/blocks/${b.id}`, 'DELETE');
    console.log(`Removed root block: ${b.type}`);
  }
}

async function writeRootIntro() {
  await appendBlocks(parentId, [
    {
      object: 'block',
      type: 'callout',
      callout: {
        icon: { type: 'emoji', emoji: '📓' },
        color: 'gray_background',
        rich_text: rtPlain(
          'Journal de bord Ordo — une entrée par tranche, groupée par phase. Source de vérité : docs/journal/ dans le dépôt Git.',
        ),
      },
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: rtPlain(
          'Ouvrir une phase ci-dessous, puis une tranche. Voix impersonnelle, pour un recruteur ou un entretien.',
        ),
      },
    },
  ]);
}

async function main() {
  console.log('1/4 Clean root (archive flat tranches, drop old intro)…');
  await clearNonPhaseBlocks();

  console.log('2/4 Ensure phase pages…');
  for (const phase of JOURNAL_PHASES) {
    await ensurePhasePage(parentId, phase);
  }

  console.log('3/4 Write root intro…');
  await writeRootIntro();

  console.log('4/4 Resync all tranches under their phase…');
  const journalDir = resolve(root, 'docs/journal');
  const files = readdirSync(journalDir)
    .filter((f) => /^\d{3}-.+\.md$/.test(f))
    .sort();
  for (const f of files) {
    const r = spawnSync(
      process.execPath,
      [
        resolve(root, 'scripts/sync-journal-to-notion.mjs'),
        `docs/journal/${f}`,
        '--replace',
      ],
      { cwd: root, encoding: 'utf8' },
    );
    process.stdout.write(r.stdout || '');
    if (r.status !== 0) {
      console.error(r.stderr || `Failed ${f}`);
      process.exit(r.status ?? 1);
    }
  }

  // Verify structure
  console.log('\nStructure:');
  for (const phase of JOURNAL_PHASES) {
    const id = await findChildPageByTitle(parentId, phase.title);
    const kids = id ? await listChildren(id) : [];
    const pages = kids
      .filter((b) => b.type === 'child_page')
      .map((b) => b.child_page.title);
    console.log(`  ${phase.title} (${pages.length})`);
    for (const t of pages) console.log(`    - ${t}`);
  }
  console.log('Done.');
}

main().catch((err) => {
  console.error(err.message || err);
  if (err.body) console.error(JSON.stringify(err.body, null, 2));
  process.exit(1);
});
