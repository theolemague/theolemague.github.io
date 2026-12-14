# theolemague.github.io

My personal site, live at **https://theolemague.github.io**.

It is not one portfolio, it is two. The site opens on a single question:

> **I have some time** or **I'm in a hurry** ?

Both answers lead to the same content — the same career, the same projects, the same
markdown files — rendered through two completely different lenses. One is a clean,
typographic, recruiter-friendly page. The other is a 3D space scene where you pilot a
ship through galaxies made of that content.

The point is that a portfolio should show _how_ someone builds, not just _what_ they
built. So it shows both hands: the disciplined one and the playful one.

---

## The concept

### The gate — `/`

A full-screen entry with one binary choice: _I have some time_ opens the flight, _I'm
in a hurry_ the serious page. Under the two doors, the language and theme switches, so
the version opens already set. No nav, no scroll, no content. The choice is remembered in `localStorage`, and either version
carries a small switch so you can cross over at any time without going back.

### Serious version — `/serious`

A restrained, content-first page. Sticky side navigation, generous typography, sections
that fade in as you scroll: intro, projects (current work, then side projects in a grid
with their app icons), parcours, contact. Fast, quiet,
readable on a phone in a waiting room. This is the version you send with a job
application.

### Not serious version — `/fun`

A real WebGL scene built with **React Three Fiber**. It opens on the presentation
alone, with _Shoot me_ and the Space key over it: the first thing the flight teaches is
that you can fire. The first hit reveals the rest. The presentation sits at the
centre; around it, four **galaxies** — work projects, side projects, parcours, contact —
each with a star at its centre and one planet per element. Links (App Store, Google
Play, email…) are small bodies orbiting their planet.

You fly freely: WASD/ZQSD or the arrows, or hold the pointer to steer toward it. A
reticle sits on the line of fire; whatever it lands on shows its description above it.
Galaxy stars only mark the centre: they are not aimed at and shots pass through. Space (or
the Fire button on touch screens) shoots, and a shot that hits a link opens it in a new
tab. When the browser blocks that tab, the HUD offers the link to click by hand. The HUD
reads out speed, the galaxy you are in, and a needle to the nearest other one.

It degrades honestly: no WebGL, or `prefers-reduced-motion`, and it falls back to the
serious version.

---

## Stack

| Concern         | Choice                                                        |
| --------------- | ------------------------------------------------------------- |
| Package manager | Bun                                                           |
| Build           | Vite 7                                                        |
| UI              | React 19 + TypeScript                                         |
| Styling         | Tailwind CSS 4 (CSS-first config, no `tailwind.config.js`)    |
| 3D              | three.js + `@react-three/fiber` + `@react-three/drei`         |
| Animation (2D)  | framer-motion                                                 |
| Routing         | react-router-dom 7                                            |
| i18n            | i18next + react-i18next — French and English                  |
| Hosting         | GitHub Pages, published by GitHub Actions on push to `master` |

---

## Project structure

```
.github/workflows/deploy.yml   # build + publish to GitHub Pages on push to master

content/
  en.md                        # single source of truth for the content — English
  fr.md                        # the same, French

src/
  main.tsx                     # React entry
  app.tsx                      # router — mounts the gate and both versions
  index.css                    # Tailwind import + design tokens

  data/
    parse-content.ts           # turns content/*.md into the shapes both versions read
    content.ts                 # the two parsed files

  lang/
    i18n.ts                    # i18next setup
    fr.json                    # UI strings — French
    en.json                    # UI strings — English

  components/
    ui/                        # shared: header, lang switcher, theme switcher
    serious/
      nav-bar.tsx              # vertical rail, scroll-spy
    fun/
      scene.tsx                # stars, grid, galaxies and every body
      planet.tsx               # a star, planet or link, and its description when aimed at
      ship.tsx                 # flight, the reticle, aiming and shooting
      hud.tsx                  # readouts, fire button, opened-link banner

  pages/
    gate/
      index.tsx                # the "serious or not serious ?" entry
    serious/
      index.tsx                # the one-pager: intro, projects, parcours, contact
      components/              # hero, projects, parcours, contact
    fun/
      index.tsx                # the <Canvas>, aim state, opening shot links

  utils/
    world-system.ts            # content → galaxies and bodies, colours, telemetry
    motion.ts                  # the shared framer-motion vocabulary

public/
  icons/                       # side-project app icons, from the App Store
```

**Conventions.** Files are kebab-case, including components. Imports use the `@/` alias
for `src/`. Each page folder owns its own `<Routes>`; `app.tsx` only mounts them.
Components used by a single page live in that page's `components/` folder. Formatting is
Prettier — never format by hand.

### Content lives in one place

`content/en.md` and `content/fr.md` hold every fact about my background, as markdown.
Both versions of the site read from them, so adding a job means editing one file and it
appears in both skins. `src/lang/*.json` holds only interface strings (button labels,
section titles).

The markdown carries its own structure, so nothing needs a schema:

| You write                     | It means                                   |
| ----------------------------- | ------------------------------------------ |
| `#`                           | my name                                    |
| `##`                          | a section — the English word is the key    |
| `###`                         | an entry: a job, a school, a project       |
| `_italic line_` under a title | who · when · where — order does not matter |
| `- bullet`                    | a detail line                              |
| `- **Label** [text](url)`     | a labelled link                            |
| `` `code` ``                  | a tag: stack, skill                        |
| `![name](/icons/x.jpg)`       | a project's icon, served from `public/`    |
| a table                       | the places, with their coordinates         |

In the italic line, anything containing `→` is the dates, anything matching a city in
the Places table is a place, and the rest becomes the subtitle. An end date that is not
a date (`now`, `aujourd'hui`) means still going. Sections the code does not know about
are simply ignored, so writing one costs nothing.

`src/data/parse-content.ts` is the whole reader — about a hundred lines, no dependency.
Vite imports the markdown with `?raw`, so editing a file hot-reloads the site.

---

## Install

```zsh
git clone https://github.com/theolemague/theolemague.github.io.git
cd theolemague.github.io
bun install
```

## Run

```zsh
bun run dev        # http://localhost:3000
```

## Other commands

```zsh
bun run build      # type-check, then build to dist/
bun run preview    # serve the production build locally
bun run format     # Prettier over the whole project
```

## Deployment

There is nothing to run. Pushing to `master` triggers `.github/workflows/deploy.yml`,
which builds the site and publishes `dist/` to GitHub Pages.

Two details make a single-page app work on Pages: the workflow copies `index.html` to
`404.html` so deep links like `/serious` survive a refresh, and it writes a `.nojekyll`
file so Jekyll doesn't eat the hashed asset filenames.

---

## Roadmap

The site has been restarted more than once. This is the list that ends it — small steps,
each one shippable on its own.

- [x] Audit the old project, decide the concept, write this README
- [x] **Design direction** — locked as "mission dossier", written up in `DESIGN.md`
- [x] **Foundation** — clean `src/`, upgrade dependencies, Prettier config, GitHub Actions
- [x] **The gate** — the entry choice, remembered between visits
- [x] **Serious version** — one page: intro, parcours, projects, contact
- [x] **Language switcher** — rebuild `en.json` against the real schema, wire the toggle
- [ ] **Ship it** — first deploy, live at theolemague.github.io
- [x] **Fun version, scene** — galaxies, stars, planets, link bodies
- [x] **Fun version, ship** — free flight, reticle, aim to read, shoot links to open
- [x] **Fun version, fallback** — no-WebGL and reduced-motion go to the serious version
- [x] **Projects first** — current work and side projects lead, the parcours map is gone
- [ ] **Content pass** — LinkedIn URL
- [ ] Mobile polish, social preview image, skills section if wanted

### Known debt, for the record

The rebuild starts from a broken state, and these are the reasons why:

- `Works.tsx` and `Resume.tsx` were pre-TypeScript leftovers importing JSON files that no
  longer exist — they broke `npm run build` even though nothing rendered them.
- `en.json` and `fr.json` used two different, non-overlapping key schemas, so English was
  unreachable and would have rendered raw key names.
- `npm run deploy` published `build/`, but Vite writes to `dist/` — the deploy command
  had never worked.
- Three sections in the about page shared `id="education"`, so the scroll-spy nav could
  never highlight correctly.

---

## Credit

The original version of this site was an adaptation of
[Brittany Chiang](https://brittanychiang.com)'s portfolio, built to learn React. This
rewrite keeps the debt of that inspiration for the serious version, and goes somewhere
else entirely for the other one.
