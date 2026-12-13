# EvoVis — Interactive Evolution of Life

An educational web application that visualizes the evolution of life on Earth: from the first cells to modern humans. Built as a university-level diploma project.

## Features

- **Geological timeline** — 20 non-overlapping stages from the Hadean to the Holocene, including the Ediacaran and the Cenozoic epochs, with a proportional time scale and key evolutionary events.
- **Interactive phylogenetic tree** — radial/cladogram visualization with 34 terminal taxa, zoom, search, tooltips, and cross-linking to organisms.
- **3D organism viewer** — procedural 3D models rendered with React Three Fiber: bacteria, archaea, eukaryotes, fungi, plants, Ediacaran biota, jellyfish, trilobites, insects, fish, amphibians, reptiles, dinosaurs, birds, mammals, whales, and humans.
- **Organism cards** — scientific descriptions, habitat, diet, size, key adaptations, and fun facts.
- **Comparison mode** — compare two organisms side by side: taxonomy, temporal ranges, habitats, diets, sizes, and 3D models.
- **Tabbed pages** — an intro/tour, Timeline, Tree of Life and the 3D Viewer are separate routes that share selection state: choosing an organism on one page prepares it for the 3D tab without switching pages.
- **Bilingual UI** — full Russian and English localization.
- **Dark scientific design** — glassmorphism, neon accents, and responsive layout.

## Tech Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19**
- **TypeScript**
- **React Three Fiber v9** + **Drei** + **Three.js**
- **D3.js v7** for the phylogenetic tree and timeline
- **Zustand** for state management
- **Tailwind CSS v3**
- **Lucide React** icons

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The default locale is Russian; switch to English in the header.

## Project Structure

```
src/
  app/
    [lang]/            # intro (default), timeline, tree, viewer, compare
    globals.css
    layout.tsx
  components/
    cards/             # organism card, comparison panel
    layout/            # header, language switcher, footer
    timeline/          # geological timeline
    tree/              # D3 phylogenetic tree
    ui/                # shared UI primitives
    viewer3d/          # R3F canvas and procedural models
  data/
    organisms.ts       # organism dataset
    evolutionTree.ts   # tree + geological stages
    events.ts          # key evolutionary events
  i18n/                # dictionaries and locale config
  stores/              # Zustand store
  types/               # shared TypeScript types
```

## Scientific Accuracy

Dates are given in millions of years ago (Ma). The dataset follows current paleontological consensus for major transitions: the origin of life (~4.0 Ga), the Great Oxidation Event (~2.4 Ga), the Cambrian explosion (~541 Ma), the Permian–Triassic extinction (~252 Ma), the Cretaceous–Paleogene extinction (~66 Ma), and the emergence of *Homo sapiens* (~300 ka).

## AI-generated 3D models (optional)

The viewer supports hand-authored or AI-generated `.glb` models in addition to the built-in procedural specimens. Real models are loaded through `ModelFromUrl` and normalised to the chamber scale.

1. Copy `.env.example` to `.env.local` and add a 3D AI Studio API key.
2. Generate a model and save it into `public/models/`:

   ```bash
   node scripts/generate-3d.mjs tyrannosaurus
   node scripts/generate-3d.mjs trilobite
   node scripts/generate-3d.mjs human
   ```

3. Point the organism at the file in `src/data/organisms.ts`:

   ```ts
   modelUrl: "/models/tyrannosaurus.glb",
   ```

The script uses Tripo 3.2 text-to-3D with **detailed PBR textures, detailed geometry and a 200k face budget**. Available presets: `cyanobacteria`, `methanogen`, `eukaryote`, `tyrannosaurus`, `trilobite`, `human`, `mammoth`, `dunkleosteus`, `archaeopteryx`.

Higher detail can increase generation time and provider credit usage. Rodin is generated at a 200k face override and FlyMy uses detailed geometry/texture with the same 200k budget; check the provider balance before running a batch.

For a **free draft** (lower polygon budget, no credits), use three.ws:

```bash
node scripts/generate-3d-threews.mjs human
```

Hyper3D Rodin uses an active API subscription and costs **0.5 credits** per Gen-2.5 task:

```bash
node scripts/generate-3d-rodin.mjs human
```

### Model versions (New / Old)

Generated files are never overwritten: `scripts/unique-model-path.mjs` writes `name-v2.glb`, `name-v3.glb`, and so on when a file already exists. Attach an older mesh through `modelVersions` in `src/data/organisms.ts`:

```ts
modelUrl: "/models/homo-sapiens-rodin.glb", // newest
modelVersions: [
  {
    id: "threews-draft",
    url: "/models/homo-sapiens-threews.glb",
    label: { en: "Draft · three.ws", ru: "Черновик · three.ws" },
  },
],
```

When an organism has more than one AI mesh, the viewer shows a **New / Old** switch next to the **AI 3D / Anatomy** switch. The procedural model is always kept as **Anatomy**, so no original asset is lost.

> **Note:** generated meshes are usually a single object, so the pencil eraser removes the whole model rather than individual parts. For part-level erasing, switch to **Anatomy** or generate segmented parts (`generate_parts` in the Tripo API).

## License

Educational project. Free to use for learning and demonstration purposes.
