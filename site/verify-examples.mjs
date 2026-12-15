// Parses every `turtle fixture=X` / `sparql fixture=X` pair out of the training
// markdown and actually runs it through Comunica, the same way the in-browser
// runner does. Catches broken fixtures/queries (and zero-result examples) before
// they ship. Run with `npm run verify`.
//
// Uses the full query-sparql engine (see site/src/comunica-entry.js for why),
// so examples using SERVICE, or a `sparql live="<endpoint>"` block with no
// local fixture at all, make real network calls to live public endpoints
// during verification -- that's intentional: it's the only way to actually
// verify a federated or live example works, not just that it parses.
import { readFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QueryEngine } from '@comunica/query-sparql';
import { Parser, Store } from 'n3';
import { parseMarkdownSegments, isAskQuery } from './lib/blocks.mjs';
import { PAGES } from './build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Every page in build.mjs's PAGES list, checked here too -- one list, not two
// kept manually in sync. A page with no turtle/sparql fences (e.g. index.md)
// is harmless to include: extractBlocks() below just finds nothing to run.
const FILES = PAGES.map((page) => page.src);

function extractBlocks(markdown) {
  return parseMarkdownSegments(markdown)
    .filter((s) => s.type === 'fence' && (s.lang === 'turtle' || s.lang === 'sparql'))
    .map(({ lang, attrs, content, line }) => ({ lang, attrs, content, line }));
}

// See site/assets/js/sparql-runner.js's extractServiceUris/buildQueryContext
// for why: pre-registering SERVICE targets as `{ type: 'sparql', value }`
// sources avoids a broken endpoint-discovery probe some real endpoints
// (e.g. IDSM/Sachem) fail on, and `lenient: true` keeps the query going even
// if that same source also gets (harmlessly) probed for the rest of the query.
function extractServiceUris(query) {
  const uris = [];
  const seen = new Set();
  const re = /SERVICE\s+(?:SILENT\s+)?<([^>]+)>/gi;
  let m;
  while ((m = re.exec(query))) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      uris.push(m[1]);
    }
  }
  return uris;
}

function buildQueryContext(query, store) {
  const sources = [store, ...extractServiceUris(query).map((value) => ({ type: 'sparql', value }))];
  return { sources, lenient: true };
}

// For `sparql live="<endpoint>"` blocks: no local fixture, run directly
// against the real endpoint (see sparql-runner.js's buildLiveQueryContext).
function buildLiveQueryContext(query, endpoint) {
  const sources = [
    { type: 'sparql', value: endpoint },
    ...extractServiceUris(query)
      .filter((uri) => uri !== endpoint)
      .map((value) => ({ type: 'sparql', value })),
  ];
  return { sources, lenient: true };
}

// Failures are easy to miss among 100+ OK lines, so each one is printed in
// red, listed again at the end, and on GitHub Actions also shown as an error
// on the failing line of the pull request and in the job summary.
const useColor = process.stdout.isTTY || Boolean(process.env.GITHUB_ACTIONS) || Boolean(process.env.FORCE_COLOR);
const red = (text) => (useColor ? `\x1b[1;31m${text}\x1b[0m` : text);
const green = (text) => (useColor ? `\x1b[1;32m${text}\x1b[0m` : text);

const failures = [];
let totalOk = 0;

function fail(file, block, label, message) {
  failures.push({ file, line: block.line, label, message });
  console.log(`  ${red('FAIL')} ${label} ${file}:${block.line}`);
  console.log(`       ${red(message)}`);
}

// GitHub annotation text must escape %, CR and LF.
function annotationEscape(text) {
  return text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

async function runQuery(engine, query, context) {
  if (isAskQuery(query)) {
    return { ok: true, text: `ASK OK -> ${await engine.queryBoolean(query, context)}` };
  }
  const bindings = await (await engine.queryBindings(query, context)).toArray();
  if (bindings.length === 0) return { ok: false, text: 'SELECT returned zero rows' };
  return { ok: true, text: `SELECT OK -> ${bindings.length} row(s)` };
}

async function check(engine, file, block, label, query, context) {
  try {
    const result = await runQuery(engine, query, context);
    if (result.ok) {
      console.log(`  ${label} ${result.text}`);
      totalOk++;
    } else {
      fail(file, block, label, result.text);
    }
  } catch (err) {
    fail(file, block, label, `QUERY ERROR: ${err.message}`);
  }
}

for (const file of FILES) {
  const markdown = readFileSync(path.join(ROOT, file), 'utf8');
  const blocks = extractBlocks(markdown);
  const stores = {};
  const brokenFixtures = {};

  console.log(`\n=== ${file} ===`);

  for (const block of blocks) {
    if (block.lang === 'turtle' && block.attrs.fixture) {
      const id = block.attrs.fixture;
      try {
        const store = new Store();
        const parser = new Parser({ baseIRI: 'https://sparql-training.example/' });
        store.addQuads(parser.parse(block.content));
        stores[id] = store;
        console.log(`  [fixture ${id}] OK (${store.size} quads)`);
      } catch (err) {
        brokenFixtures[id] = block.line;
        fail(file, block, `[fixture ${id}]`, `PARSE ERROR: ${err.message}`);
      }
    }
  }

  const engine = new QueryEngine();
  for (const block of blocks) {
    if (block.lang === 'sparql' && block.attrs.fixture) {
      const id = block.attrs.fixture;
      const label = `[query -> ${id}]`;
      const store = stores[id];
      if (brokenFixtures[id]) {
        console.log(`  ${label} SKIPPED (fixture failed to parse, see ${file}:${brokenFixtures[id]})`);
        continue;
      }
      if (!store) {
        fail(file, block, label, `NO FIXTURE: no \`turtle fixture=${id}\` block on this page`);
        continue;
      }
      if (block.content.includes('***')) {
        console.log(`  ${label} SKIPPED (unsolved exercise with *** blanks, expected to fail as written)`);
        continue;
      }
      await check(engine, file, block, label, block.content, buildQueryContext(block.content, store));
    } else if (block.lang === 'sparql' && block.attrs.live) {
      const endpoint = block.attrs.live;
      await check(engine, file, block, `[live -> ${endpoint}]`, block.content, buildLiveQueryContext(block.content, endpoint));
    } else if (block.lang === 'sparql' && block.attrs.reference) {
      console.log(`  [reference: ${block.attrs.reference.slice(0, 60)}] (not executed, by design)`);
    }
  }
}

console.log(`\n\nTOTAL: ${totalOk} ok, ${failures.length} failed`);

if (failures.length > 0) {
  console.log(red(`\n${failures.length} FAILED:`));
  for (const f of failures) {
    console.log(red(`  ${f.file}:${f.line} ${f.label} ${f.message}`));
  }
} else {
  console.log(green('All examples passed.'));
}

if (process.env.GITHUB_ACTIONS) {
  for (const f of failures) {
    console.log(`::error file=${f.file},line=${f.line},title=${annotationEscape(f.label)}::${annotationEscape(f.message)}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const cell = (text) => text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const summary = failures.length === 0
      ? `### Example check: all ${totalOk} passed\n`
      : `### Example check: ${failures.length} failed, ${totalOk} passed\n\n` +
        '| Where | Block | Error |\n|---|---|---|\n' +
        failures.map((f) => `| \`${f.file}:${f.line}\` | ${cell(f.label)} | ${cell(f.message)} |`).join('\n') + '\n';
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
}

if (failures.length > 0) process.exit(1);
