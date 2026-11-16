# Contributing

This repo is plain Markdown, built into a static site by `site/build.mjs`. This
page explains that structure: how a page's Markdown turns into an interactive,
in-browser-runnable tutorial, and every place you need to register a new page
or a new kind of example so the build, the query verifier, and the Jupyter
notebook / Quarto document exports all agree on it.

## Repository layout

- `index.md` - the home page.
- `basic/` - the basics: RDF, RDF formats, the "SPARQL basics" tutorial
  (`03_sparql.md`), schema.org, tools and publishing tips, plus the plain
  Turtle files behind the SPARQL basics example dataset (`ontology.ttl`,
  `resource.ttl`) and its SHACL shape (`shapes.ttl`). See `basic/README.md`.
- `UniProt/` - one file per topic (`00_introduction.md`,
  `01_basic_information.md`, ...), each a self-contained mini tutorial built
  from queries in [sparql-examples](https://github.com/sib-swiss/sparql-examples).
- `Rhea/` - the metabolism/federated-query tutorial (`01_rhea.md`) and
  citations and cross-references (`02_citations_xrefs.md`).
- `site/` - everything that turns the Markdown above into `_site/`
  (details below).
- `TODO.md` - a plain checkbox task list (`[]` / `[x]`); when a task
  needs more than one line, indent the continuation under it, same as the
  existing entries.

Also see `CLAUDE.md` for house style (simple language, terse commit messages)
if you're an AI agent working in this repo.

## The fence-block conventions

A tutorial page is Markdown, with SPARQL/Turtle examples written as fenced
code blocks carrying `key=value` attributes on the opening fence line (values
with spaces need quotes: `key="some value"`). These attributes are parsed
once, identically, by `site/lib/blocks.mjs` and consumed by the build, the
verifier, and the notebook exporter, so all three agree on one syntax. There
is no schema to update elsewhere for these - just write the fence.

### `` ```turtle fixture=<id> [title="..."] ``

An editable, in-page RDF dataset. Rendered as a collapsible box with the raw
Turtle (editable, click-to-reset), and a **Visualize as graph** button that
draws it as a force-directed graph in the browser. `<id>` is an arbitrary
short identifier local to that page - every `sparql fixture=<id>` block
using the same id queries this dataset.

### `` ```sparql fixture=<id> ``

A query that runs, live in the browser (via [Comunica](https://comunica.dev/)),
against the `turtle fixture=<id>` dataset with the same id on that page. Has
**Run query** and **Reset query** buttons. This is what `npm run verify`
actually executes (see below) - it must return at least one row (or,
for an `ASK` query, just needs to evaluate) or verification fails. A query
that's intentionally an unsolved exercise (contains a `***` placeholder) is
skipped by the verifier rather than treated as a failure.

### `` ```sparql live="<endpoint>" ``

A query with no local fixture, run live against a real public SPARQL
endpoint. Used when the point of the example *is* querying the real service.
Also executed by `npm run verify`, over the network, against the real
endpoint - expect it to be slower and occasionally flaky for reasons
outside this repo's control.

### `` ```sparql reference="..." ``

A query shown as reference material only - never executed on the page
or by the verifier. Use this for queries that are real but that a small
in-browser fixture or engine can't honestly represent: heavy federated
queries across multiple live endpoints, queries that only make sense against
the full production dataset, or ones hitting a non-standard SPARQL extension
(e.g. IDSM/Sachem's `sachem:similaritySearch`) that this site's engine
doesn't reliably support. The `reference="..."` text is shown to the reader
as a one-line explanation of what it is / where to run it for real.

### `` ```note ``

The one consistent way to mark up a short side-remark - a caveat, a "worth knowing", an aside that isn't part of the main flow of prose. Content is plain inline Markdown (links, `code`, `**bold**` all work). Don't write an unstyled lead-in instead ("Note:", "One honest caveat:", "Worth remembering:", ...) - every page uses this one block for that, so an aside looks the same everywhere.

### `` ```note type=comunica-limitation ``

The same block, styled instead with Comunica's own brand color and icon, for the one specific case where an example doesn't run in-page *because of a genuine limitation in this site's own Comunica engine* - not because the underlying query or service is somehow at fault. Use this only for that specific "it's Comunica, not the query" case; the more common "this needs the full production dataset" or "this needs a live/federated service a toy fixture can't stand in for" case is a plain `` ```note `` (or just a prose paragraph next to a `reference="..."` or `live="..."` block), not this one.

### `` ```turtle shapes=<id> [title="..."] ``

A SHACL shapes graph (see `basic/shapes.ttl`). Rendered like a data fixture,
but with a **Visualize shape diagram** button instead of a data-graph one
(shapes, target classes and datatypes as nodes; `sh:node`/`sh:property` as
edges). Not queried by `sparql fixture=` blocks and not executed by the
verifier - it's diagram-only, reference material for what "valid data"
means for the dataset shown alongside it.

## Adding a new page

There is no list of pages to update. The build finds them from the directory
structure (see `site/lib/pages.mjs`):

1. Put the Markdown file in the top-level directory it belongs to. Each
   top-level directory is one nav dropdown, and its pages are shown in file
   name order, so name the file with a number prefix (`03_sparql.md`) to put
   a prerequisite page before the pages that assume it. Every `*.md` file
   except `README.md` becomes a page. The built HTML path is the same path
   with `.html` instead of `.md`.
2. Start the file with front matter giving its short nav label:

   ```
   ---
   nav: Taxonomy
   ---
   ```

   Without it the page's first `# heading` is used.
3. For a new top-level directory, add a `README.md` whose front matter names
   the dropdown and places it among the others (`nav: Basics`, `order: 1`).
   Without one the dropdown is named after the directory and comes last.
4. That's it - `site/verify-examples.mjs`, `site/export-notebooks.mjs` and
   `site/export-quarto.mjs` all run automatically over the same `PAGES` list
   (via `import { PAGES } from './build.mjs'`), so there's no second list to
   keep in sync. A page with no `fixture=`/`live=` blocks (a pure-prose intro,
   or one with only `reference=` blocks) is harmless to include in all three:
   the verifier finds nothing to run, and the notebook/Quarto exporters
   silently give it no download link, which is correct, not a bug to fix.
5. A page can ship a sibling `assets/` folder (images etc.) referenced with a
   relative path from its Markdown (see `basic/assets/`) - the build
   copies it next to the built page automatically; no registration needed.

## Adding Bioschemas markup to a page

A page can carry [Bioschemas TrainingMaterial](https://bioschemas.org/profiles/TrainingMaterial/1.0-RELEASE)
markup as JSON-LD.
TrainingMaterial (a schema.org `LearningResource`) is the profile for a single tutorial page, while `Course`/`CourseInstance` is for a taught course with a schedule.
See `Rhea/01_rhea.md` for an example.

1. Put the fields in the page's YAML front matter, next to `nav:`.
   Quote a `nav:` value that contains `: `.
   The front matter is removed before the page is rendered.
2. The keys are schema.org property names, written in schema.org shape (for example `author` as a list of `Person`/`Organization` objects).
   The build passes them through as they are.
   `description` and `keywords` are the minimum.
   Add others that apply: `audience`, `author`, `competencyRequired`, `educationalLevel`, `learningResourceType`, `teaches`, `timeRequired`.
3. Don't set `name`, `url`, `@id` or `inLanguage`.
   `buildBioschemasJsonLd()` in `site/build.mjs` fills them in from the page title and output path.
   The site keys `nav` and `order` are left out of the JSON-LD.
4. A page with only `nav:` in its front matter gets no JSON-LD.
5. The build also combines all pages' markup into `data/schema-org.jsonld`, `data/schema-org.ttl` and `data/schema-org.nt` (see `writeBioschemasAggregate()`).
   The combined file's `@context` is `{"@vocab": "http://schema.org/"}`, not the `"https://schema.org/"` string.
   The string form makes `jsonld.toRDF()` download the schema.org context on every build.

## Adding a translation of an existing page

A page can exist in more than one language.
See the `MetaNetX/*.md` and `MetaNetX/*.fr.md` pairs for an example.

1. Put the translation next to the original, with the language code before `.md`: `01_id_mapping.fr.md` translates `01_id_mapping.md`.
   The file name is what pairs them; there is nothing else to register.
2. Add the language's display name to `LANG_NAMES` in `site/build.mjs` the first time a new language is used.
3. Both pages get a small "English · Français" switch at the top, and their Bioschemas markup links them with `workTranslation`.
   A translation gets no nav entry of its own; readers reach it from the switch on the English page.
4. Example blocks, the verifier and the notebook/Quarto exports work the same on a translated page.
   Only the prose (and any `#` comments in queries) needs translating.
   The notes added to the notebook and Quarto downloads stay in English.

## Adding a new *kind* of fence block

The conventions above are all you need for an ordinary tutorial page.
If you need a genuinely new interactive block type (not just a new page using
the existing ones), you're extending the renderer itself:

1. Add a case for it in `buildMarkdownRenderer()`'s `md.renderer.rules.fence`
   override in **`site/build.mjs`** - this is what turns the fence into
   HTML (typically a `<details>`/`<div>` with `data-*` attributes the
   client-side runner reads).
2. Add the matching client-side behavior in
   **`site/assets/js/sparql-runner.js`** (parses the `data-*` attributes,
   wires up buttons, does the actual work - e.g. `initShaclFixtures()`
   for `shapes=`).
3. Decide whether **`site/verify-examples.mjs`** should execute it (only
   makes sense for something that produces a checkable SPARQL result) and
   whether **`site/export-notebooks.mjs`** and **`site/export-quarto.mjs`**
   should render it into a notebook cell / Quarto code chunk (their default
   for an unrecognized fence type is to fall through to an inert Markdown
   code block, which is a safe, correct default if the new block type isn't
   something a static notebook or document can meaningfully reproduce).

## Building and checking your changes

```sh
npm install
npm run build    # builds the site into _site/
npm run verify   # runs every fixture=/live= example through Comunica; must pass before you're done
npm run serve    # serves _site/ locally so you can look at it in a browser
```

Run `npm run build && npm run verify` after any content change, not just
code changes - a typo in a fence attribute (e.g. a `fixture=` id that
doesn't match between the data block and the query block) is a silent no-op
in the renderer but a hard failure in the verifier, so the verifier is what
actually catches many bugs.

Every pull request to `master` runs `npm run verify` and `npm run build` on GitHub Actions (`.github/workflows/verify.yml`).
A failing example is printed in red as `FAIL` with its `file:line`, and all failures are listed again at the end of the output.
On GitHub the failures also show up as errors on the changed lines of the pull request, and as a table in the run's summary page.
