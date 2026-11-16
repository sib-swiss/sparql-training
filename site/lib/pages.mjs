// Finds the pages of the site from the directory structure, so a new page
// only has to be dropped into a directory:
//
// - `index.md` at the root is the home page, always first.
// - Every other top-level directory holding markdown is one nav dropdown.
//   Its pages are the `*.md` files in it (not `README.md`), in file name
//   order, so prefix them with `01_`, `02_` ... to set the order.
// - The directory's `README.md` names the dropdown and places it among the
//   others, with front matter like `nav: Basics` and `order: 1`. Without it
//   the dropdown is named after the directory and comes last.
// - A page's own front matter `nav: ...` is its short title in the nav. Without
//   it the page's first `# heading` is used.
// - A file named `<name>.<lang>.md` (e.g. `01_id_mapping.fr.md`) is a
//   translation of `<name>.md`. It gets `lang` set to that code and is left
//   out of the nav; every page shares a `translationKey` with its
//   translations so the build can link them.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'site']);
const README = 'README.md';
const HOME = 'index.md';

// A leading `---` YAML block. Returns the parsed values and the markdown after
// the block. Besides `nav`/`order`, a page's front matter can hold its
// Bioschemas fields (see site/build.mjs).
export function splitFrontMatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return { data: {}, body: markdown };
  const data = loadYaml(match[1]) ?? {};
  return { data, body: markdown.slice(match[0].length).replace(/^\r?\n/, '') };
}

function readFrontMatter(file) {
  return splitFrontMatter(readFileSync(file, 'utf8'));
}

function firstHeading(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : null;
}

const DEFAULT_LANG = 'en';
const TRANSLATION = /^(.*)\.([a-z]{2})\.md$/;

function page(root, src, group) {
  const { data, body } = readFrontMatter(path.join(root, src));
  const title = data.nav || firstHeading(body) || path.basename(src, '.md');
  const translation = src.match(TRANSLATION);
  const lang = translation ? translation[2] : DEFAULT_LANG;
  const translationKey = translation ? translation[1] : src.replace(/\.md$/, '');
  return { src, out: src.replace(/\.md$/, '.html'), title, lang, translationKey, ...(group ? { group } : {}) };
}

// The top-level directories with pages, as { dir, group, order }, in nav order.
export function findSections(root) {
  const sections = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    if (SKIPPED_DIRECTORIES.has(entry.name)) continue;
    const dir = path.join(root, entry.name);
    const hasPages = readdirSync(dir).some((name) => name.endsWith('.md') && name !== README);
    if (!hasPages) continue;
    const readme = path.join(dir, README);
    const data = existsSync(readme) ? readFrontMatter(readme).data : {};
    const order = data.order === undefined ? Infinity : Number(data.order);
    sections.push({ dir: entry.name, group: data.nav || entry.name, order });
  }
  return sections.sort((a, b) => a.order - b.order || a.dir.localeCompare(b.dir));
}

export function findPages(root) {
  const pages = [];
  if (existsSync(path.join(root, HOME))) pages.push(page(root, HOME));
  for (const { dir, group } of findSections(root)) {
    const files = readdirSync(path.join(root, dir))
      .filter((name) => name.endsWith('.md') && name !== README)
      .sort();
    for (const name of files) pages.push(page(root, `${dir}/${name}`, group));
  }
  return pages;
}
