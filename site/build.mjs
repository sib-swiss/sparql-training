import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import MarkdownIt from 'markdown-it';
import jsonld from 'jsonld';
import { Parser as N3Parser, Writer as N3Writer } from 'n3';
import { parseFenceAttrs } from './lib/blocks.mjs';
import { findPages, splitFrontMatter } from './lib/pages.mjs';
import { exportNotebooks } from './export-notebooks.mjs';
import { exportQuarto } from './export-quarto.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const SITE_URL = 'https://sib-swiss.github.io/sparql-training/';

// Ordered list of pages that make up the site nav, found from the directory
// structure -- see site/lib/pages.mjs for the rules. Pages sharing a `group`
// are folded into one dropdown in the header nav.
export const PAGES = findPages(ROOT);

// Pages that moved: the old URL gets a small page that sends the reader on,
// so links from elsewhere keep working. Old output path -> new output path.
const REDIRECTS = {
  'intro/tutorial.html': 'basic/01_rdf.html',
  'intro/formats.html': 'basic/02_formats.html',
  'basic/tutorial.html': 'basic/03_sparql.html',
  'intro/schema_org.html': 'basic/04_schema_org.html',
  'tools/tools.html': 'basic/05_tools.html',
  'intro/tips-and-tricks.html': 'basic/06_tips_and_tricks.html',
  'Rhea/rhea.html': 'Rhea/01_rhea.html',
  'Rhea/citations-xrefs.html': 'Rhea/02_citations_xrefs.html',
};

function depthPrefix(outRelPath) {
  const depth = outRelPath.split('/').length - 1;
  return depth === 0 ? '' : '../'.repeat(depth);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

// Comunica's own logo mark (just the icon glyph, not its "Comunica" wordmark
// -- the note itself spells that out as real, styleable text), vendored
// inline so a `note type=comunica-limitation` block never depends on an
// external asset path or its build-time depth from the page.
// Source: https://comunica.dev/img/comunica_red_no_fill.svg
const COMUNICA_ICON_SVG =
  '<svg viewBox="55 38 140 140" class="comunica-icon" aria-hidden="true">' +
  '<rect x="60" y="105.27" width="47.97" height="47.97"/>' +
  '<path d="M182,153.24H142v-48h48v40A8,8,0,0,1,182,153.24Z"/>' +
  '<path d="M189.67,82.72H60v-40a8,8,0,0,1,8-8H181.67a8,8,0,0,1,8,8Z"/>' +
  '<rect x="141.8" y="86.64" width="47.97" height="14.83"/>' +
  '<rect x="60" y="86.64" width="47.97" height="14.83"/>' +
  '<rect x="112.08" y="105.55" width="26.03" height="47.97"/>' +
  '<path d="M181.77,173.42h-32a8,8,0,0,1-8-8v-8.15h48v8.15A8,8,0,0,1,181.77,173.42Z"/>' +
  '<path d="M100,173.42H68a8,8,0,0,1-8-8v-8.15h48v8.15A8,8,0,0,1,100,173.42Z"/>' +
  '</svg>';

// A plain info-circle glyph for the generic `note` block -- deliberately not
// tied to any brand (unlike COMUNICA_ICON_SVG), so it can be recolored via
// CSS `currentColor` alone, no per-theme fill values to keep in sync.
const NOTE_ICON_SVG =
  '<svg viewBox="0 0 24 24" class="sparql-note-icon" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/>' +
  '<circle cx="12" cy="7.5" r="1.3" fill="currentColor"/>' +
  '<rect x="10.8" y="10.5" width="2.4" height="7" rx="1" fill="currentColor"/>' +
  '</svg>';

function buildMarkdownRenderer() {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: true });
  const defaultFence = md.renderer.rules.fence;

  // GitHub-style heading anchors (e.g. `## Q30: Foo` -> id="q30-foo"), so
  // pages can deep-link into each other's sections with a plain #fragment.
  // Also collects h2/h3 headings into `state.env.headings` (skipping the
  // page's own h1 title) so buildPages() can render an "on this page"
  // sidebar without a second markdown pass.
  md.core.ruler.push('heading_anchors', (state) => {
    const seen = new Map();
    const headings = (state.env.headings = state.env.headings || []);
    state.tokens.forEach((token, idx) => {
      if (token.type !== 'heading_open') return;
      const level = Number(token.tag.slice(1));
      const inline = state.tokens[idx + 1];
      const text = inline ? inline.content : '';
      let slug = slugify(text) || 'section';
      const count = seen.get(slug) || 0;
      seen.set(slug, count + 1);
      if (count > 0) slug = `${slug}-${count}`;
      token.attrSet('id', slug);
      if (level === 2 || level === 3) headings.push({ id: slug, text, level });
    });
  });

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const info = token.info.trim();
    const lang = info.split(/\s+/, 1)[0];
    const attrs = parseFenceAttrs(info);
    const code = escapeHtml(token.content.replace(/\n$/, ''));

    if (lang === 'turtle' && attrs.fixture) {
      return (
        `<details class="sparql-fixture" data-fixture-id="${attrs.fixture}" open>` +
        `<summary>Example data (Turtle)${attrs.title ? ' &ndash; ' + escapeHtml(attrs.title) : ''} <span class="sparql-editable-hint">&mdash; edit it, then re-run any query below</span></summary>` +
        `<pre class="sparql-fixture-data" contenteditable="true" spellcheck="false"><code class="language-turtle">${code}</code></pre>` +
        `<div class="sparql-fixture-toolbar">` +
        `<button type="button" class="sparql-btn sparql-graph-toggle">&#9679; Visualize as graph</button>` +
        `<button type="button" class="sparql-btn sparql-btn-secondary sparql-reset" data-reset-target="fixture">&#8630; Reset data</button>` +
        `</div>` +
        `<div class="sparql-graph" hidden></div>` +
        `</details>`
      );
    }

    if (lang === 'turtle' && attrs.shapes) {
      return (
        `<details class="sparql-fixture sparql-shacl-fixture" data-shapes-id="${attrs.shapes}" open>` +
        `<summary>SHACL shapes (Turtle)${attrs.title ? ' &ndash; ' + escapeHtml(attrs.title) : ''}</summary>` +
        `<pre class="sparql-fixture-data"><code class="language-turtle">${code}</code></pre>` +
        `<div class="sparql-fixture-toolbar">` +
        `<button type="button" class="sparql-btn sparql-shacl-graph-toggle">&#9679; Visualize shape diagram</button>` +
        `</div>` +
        `<div class="sparql-shacl-graph" hidden></div>` +
        `</details>`
      );
    }

    if (lang === 'sparql' && attrs.fixture) {
      return (
        `<div class="sparql-example" data-fixture-id="${attrs.fixture}">` +
        `<pre class="sparql-query" contenteditable="true" spellcheck="false"><code class="language-sparql">${code}</code></pre>` +
        `<div class="sparql-example-toolbar">` +
        `<button type="button" class="sparql-btn sparql-run">&#9654; Run query</button>` +
        `<button type="button" class="sparql-btn sparql-btn-secondary sparql-reset" data-reset-target="query">&#8630; Reset query</button>` +
        `</div>` +
        `<div class="sparql-results"></div>` +
        `</div>`
      );
    }

    if (lang === 'sparql' && attrs.live) {
      return (
        `<div class="sparql-example" data-live-endpoint="${escapeHtml(attrs.live)}">` +
        `<p class="sparql-reference-note">This query runs live against the real public endpoint ` +
        `<a href="${escapeHtml(attrs.live)}">${escapeHtml(attrs.live)}</a> &mdash; there's no local example data here, ` +
        `so it makes a real network request and results (and response time) depend on that service.</p>` +
        `<pre class="sparql-query" contenteditable="true" spellcheck="false"><code class="language-sparql">${code}</code></pre>` +
        `<div class="sparql-example-toolbar">` +
        `<button type="button" class="sparql-btn sparql-run">&#9654; Run query</button>` +
        `<button type="button" class="sparql-btn sparql-btn-secondary sparql-reset" data-reset-target="query">&#8630; Reset query</button>` +
        `</div>` +
        `<div class="sparql-results"></div>` +
        `</div>`
      );
    }

    if (lang === 'note' && attrs.type === 'comunica-limitation') {
      return (
        `<div class="comunica-note">` +
        COMUNICA_ICON_SVG +
        `<div class="comunica-note-body">` +
        `<p class="comunica-note-label">Comunica limitation</p>` +
        md.renderInline(token.content.trim()) +
        `</div>` +
        `</div>`
      );
    }

    // Every other `note` block (no `type=`, or any `type=` other than the
    // specific `comunica-limitation` one above): a plain, generic aside --
    // the one consistent way this site marks up a short side-remark, instead
    // of each page inventing its own ad-hoc "One honest caveat:"/"Note:"/
    // "Worth remembering:" lead-in with no visual distinction from the
    // surrounding prose.
    if (lang === 'note') {
      return (
        `<div class="sparql-note">` +
        NOTE_ICON_SVG +
        `<div class="sparql-note-body">` +
        `<p class="sparql-note-label">Note</p>` +
        md.renderInline(token.content.trim()) +
        `</div>` +
        `</div>`
      );
    }

    if (lang === 'sparql' && attrs.reference) {
      return (
        `<div class="reference-block">` +
        `<p class="reference-label">Reference only &mdash; not runnable on this page: ${escapeHtml(attrs.reference)}</p>` +
        `<pre><code class="language-sparql">${code}</code></pre>` +
        `</div>`
      );
    }

    return defaultFence(tokens, idx, options, env, self);
  };

  return md;
}

function extractTitle(markdown, fallback) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

// Display names for the language switch, see renderLangSwitch().
const LANG_NAMES = { en: 'English', fr: 'Français' };

// Translations are reached from the language switch on their English page,
// so only English pages get a nav entry.
function renderNav(currentOut) {
  const base = depthPrefix(currentOut);
  const navPages = PAGES.filter((p) => p.lang === 'en');

  const groupPages = new Map();
  for (const page of navPages) {
    if (!page.group) continue;
    if (!groupPages.has(page.group)) groupPages.set(page.group, []);
    groupPages.get(page.group).push(page);
  }

  const renderedGroups = new Set();
  const items = [];

  for (const page of navPages) {
    if (page.group) {
      if (renderedGroups.has(page.group)) continue;
      renderedGroups.add(page.group);

      const pages = groupPages.get(page.group);
      const isActiveGroup = pages.some((p) => p.out === currentOut);
      const links = pages
        .map((p) => {
          const href = base + p.out;
          const isActive = p.out === currentOut;
          return `        <a href="${href}"${isActive ? ' class="active"' : ''}>${escapeHtml(p.title)}</a>`;
        })
        .join('\n');

      items.push(
        `    <details class="nav-dropdown"${isActiveGroup ? ' open' : ''}>\n` +
          `      <summary${isActiveGroup ? ' class="active"' : ''}>${escapeHtml(page.group)}</summary>\n` +
          `      <div class="nav-dropdown-menu">\n${links}\n      </div>\n` +
          `    </details>`
      );
    } else {
      const href = base + page.out;
      const isActive = page.out === currentOut;
      items.push(`    <a href="${href}"${isActive ? ' class="active"' : ''}>${escapeHtml(page.title)}</a>`);
    }
  }

  return items.join('\n');
}

// Each client bundle is self-contained and loaded via a plain <script> tag in
// that order from templates/layout.html.
const CLIENT_BUNDLES = [
  ['src/comunica-entry.js', 'assets/js/comunica-bundle.js'],
  ['src/graph-entry.js', 'assets/js/graph-bundle.js'],
  ['src/prism-entry.js', 'assets/js/prism-bundle.js'],
];

function buildClientBundles() {
  for (const [entry, outfile] of CLIENT_BUNDLES) {
    esbuild.buildSync({
      entryPoints: [path.join(__dirname, entry)],
      bundle: true,
      minify: true,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      outfile: path.join(OUT, outfile),
      logLevel: 'info',
    });
  }
}

function copyStaticAssets() {
  mkdirSync(path.join(OUT, 'assets/css'), { recursive: true });
  mkdirSync(path.join(OUT, 'assets/js'), { recursive: true });
  cpSync(path.join(__dirname, 'assets/css/style.css'), path.join(OUT, 'assets/css/style.css'));
  cpSync(path.join(__dirname, 'assets/js/sparql-runner.js'), path.join(OUT, 'assets/js/sparql-runner.js'));
}

// Strips the light inline markdown a heading might carry (`` `code` ``,
// **bold**) down to plain text for the sidebar, since it's not rendered
// through markdown-it a second time.
function headingText(text) {
  return escapeHtml(text.replace(/`([^`]*)`/g, '$1').replace(/\*\*([^*]*)\*\*/g, '$1'));
}

function renderPageToc(headings) {
  if (!headings || headings.length === 0) return '';
  const items = headings
    .map((h) => `      <li class="page-toc-h${h.level}"><a href="#${h.id}">${headingText(h.text)}</a></li>`)
    .join('\n');
  return (
    `<nav class="page-toc" aria-label="On this page">\n` +
    `    <p class="page-toc-title">On this page</p>\n` +
    `    <ul>\n${items}\n    </ul>\n` +
    `  </nav>`
  );
}

// A `<details>` disclosure, same mechanics as the header's `.nav-dropdown`
// (plain HTML/CSS, no JS) -- one "Download" control instead of a separate
// pill per format, so a third export format later is one more <a> in the
// menu, not a wider row of pills.
function renderDownloadLinks(base, notebookPath, quartoPath) {
  const links = [];
  if (notebookPath) links.push(`<a href="${base}${notebookPath}" download>Jupyter notebook (.ipynb)</a>`);
  if (quartoPath) links.push(`<a href="${base}${quartoPath}" download>Quarto document (.qmd)</a>`);
  if (links.length === 0) return '';
  return (
    `<div class="download"><details>` +
    `<summary>&#128229; Download</summary>` +
    `<div class="menu">${links.join('')}</div>` +
    `</details></div>`
  );
}

// Bioschemas TrainingMaterial profile (a schema.org LearningResource). There
// is no Bioschemas "CourseMaterial" type; TrainingMaterial is the one for a
// single tutorial page. A page opts in by putting the fields it can't infer
// (description, keywords, author, teaches, ...) in its front matter. name,
// @id and url are computed here, so they are not repeated in the page.
const BIOSCHEMAS_TRAININGMATERIAL_PROFILE = 'https://bioschemas.org/profiles/TrainingMaterial/1.0-RELEASE';

// Front matter keys used by the site itself, not part of the JSON-LD.
const SITE_KEYS = new Set(['nav', 'order']);

// A page with translations gets a small "English · Français" switch linking
// them. English comes first.
function translationsOf(page) {
  return PAGES.filter((p) => p.translationKey === page.translationKey).sort(
    (a, b) => (a.lang === 'en' ? -1 : b.lang === 'en' ? 1 : a.lang.localeCompare(b.lang))
  );
}

function renderLangSwitch(page) {
  const group = translationsOf(page);
  if (group.length < 2) return '';
  const base = depthPrefix(page.out);
  const items = group
    .map((p) => {
      const name = escapeHtml(LANG_NAMES[p.lang] || p.lang);
      if (p.out === page.out) return `<span class="current">${name}</span>`;
      return `<a href="${base}${p.out}" hreflang="${p.lang}">${name}</a>`;
    })
    .join(' · ');
  return `<p class="lang-switch">${items}</p>`;
}

function buildBioschemasJsonLd(page, frontMatter, title) {
  const data = Object.fromEntries(Object.entries(frontMatter).filter(([key]) => !SITE_KEYS.has(key)));
  if (Object.keys(data).length === 0) return null;

  const url = `${SITE_URL}${page.out}`;
  const translations = translationsOf(page).filter((p) => p.out !== page.out);
  return {
    '@context': 'https://schema.org/',
    '@type': 'LearningResource',
    '@id': url,
    'http://purl.org/dc/terms/conformsTo': { '@id': BIOSCHEMAS_TRAININGMATERIAL_PROFILE, '@type': 'CreativeWork' },
    name: title,
    url,
    inLanguage: page.lang,
    ...data,
    ...(translations.length ? { workTranslation: translations.map((p) => ({ '@id': `${SITE_URL}${p.out}` })) } : {}),
  };
}

function renderBioschemas(doc) {
  if (!doc) return '';
  return `<script type="application/ld+json">\n${JSON.stringify(doc, null, 2)}\n</script>`;
}

// Returns every page's Bioschemas JSON-LD object, for writeBioschemasAggregate().
function buildPages(md, layout, notebookFor, quartoFor) {
  const bioschemasDocs = [];

  for (const page of PAGES) {
    const srcPath = path.join(ROOT, page.src);
    const { data: frontMatter, body: markdown } = splitFrontMatter(readFileSync(srcPath, 'utf8'));
    const title = extractTitle(markdown, page.title);
    const env = {};
    const contentHtml = md.render(markdown, env);
    const base = depthPrefix(page.out);
    const doc = buildBioschemasJsonLd(page, frontMatter, title);
    if (doc) bioschemasDocs.push(doc);

    const html = layout
      .replaceAll('{{TITLE}}', escapeHtml(title))
      .replaceAll('{{BASE}}', base)
      .replace('{{HTMLLANG}}', page.lang)
      .replace('{{LANGSWITCH}}', renderLangSwitch(page))
      .replace('{{BIOSCHEMAS}}', renderBioschemas(doc))
      .replace('{{NAV}}', renderNav(page.out))
      .replace('{{NOTEBOOK}}', renderDownloadLinks(base, notebookFor.get(page.out), quartoFor.get(page.out)))
      .replace('{{TOC}}', renderPageToc(env.headings))
      .replace('{{CONTENT}}', contentHtml);

    const outPath = path.join(OUT, page.out);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    console.log('wrote', page.out);

    // Pages may ship a sibling `assets/` folder (images, etc.) referenced with a
    // relative path from the markdown; mirror it next to the built page.
    const srcAssets = path.join(path.dirname(srcPath), 'assets');
    if (existsSync(srcAssets)) {
      cpSync(srcAssets, path.join(path.dirname(outPath), 'assets'), { recursive: true });
    }
  }

  return bioschemasDocs;
}

// Writes all pages' Bioschemas markup as one file in data/: JSON-LD, Turtle
// and N-Triples. The combined @context is an inline @vocab map, not the
// "https://schema.org/" string, so jsonld.toRDF() does not fetch the
// schema.org context over the network on every build.
async function writeBioschemasAggregate(docs) {
  const dataDir = path.join(OUT, 'data');
  mkdirSync(dataDir, { recursive: true });

  const graph = docs.map(({ '@context': _dropped, ...rest }) => rest);
  const combined = { '@context': { '@vocab': 'http://schema.org/' }, '@graph': graph };

  writeFileSync(path.join(dataDir, 'schema-org.jsonld'), JSON.stringify(combined, null, 2));
  console.log('wrote data/schema-org.jsonld');

  const nquads = await jsonld.toRDF(combined, { format: 'application/n-quads' });
  const quads = new N3Parser({ format: 'N-Quads' }).parse(nquads);

  function write(writer, filename) {
    return new Promise((resolve, reject) => {
      writer.addQuads(quads);
      writer.end((err, result) => {
        if (err) return reject(err);
        writeFileSync(path.join(dataDir, filename), result);
        console.log('wrote data/' + filename);
        resolve();
      });
    });
  }

  await write(new N3Writer({ format: 'N-Triples' }), 'schema-org.nt');
  await write(
    new N3Writer({ prefixes: { schema: 'http://schema.org/', dct: 'http://purl.org/dc/terms/' } }),
    'schema-org.ttl'
  );
}

function buildRedirects() {
  for (const [from, to] of Object.entries(REDIRECTS)) {
    const href = depthPrefix(from) + to;
    const html =
      `<!doctype html>\n<meta charset="utf-8">\n<title>Moved</title>\n` +
      `<link rel="canonical" href="${href}">\n<meta http-equiv="refresh" content="0; url=${href}">\n` +
      `<p>This page moved to <a href="${href}">${href}</a>.</p>\n`;
    const outPath = path.join(OUT, from);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    console.log('redirect', from, '->', to);
  }
}

async function main() {
  if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  buildClientBundles();
  copyStaticAssets();
  const notebookFor = exportNotebooks(PAGES, ROOT, OUT);
  const quartoFor = exportQuarto(PAGES, ROOT, OUT);

  const md = buildMarkdownRenderer();
  const layout = readFileSync(path.join(__dirname, 'templates/layout.html'), 'utf8');
  const bioschemasDocs = buildPages(md, layout, notebookFor, quartoFor);
  await writeBioschemasAggregate(bioschemasDocs);
  buildRedirects();

  console.log(`\nBuilt site into ${path.relative(ROOT, OUT)}/`);
}

// Only run the build when this file is executed directly (`node
// site/build.mjs`) -- not when another script (e.g. verify-examples.mjs)
// imports `PAGES` from it, which must not have the side effect of building
// the whole site.
if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
