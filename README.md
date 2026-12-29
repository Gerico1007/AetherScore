<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# AetherScore - Score Portal

A modern music notation application built with React, TypeScript, and ABC notation for creating and managing musical compositions.

View your app in AI Studio: https://ai.studio/apps/drive/1ZZeC1H4nicRMndebwuQBv3Pl183xKxmx

## 🎼 The shelf: gmusicassembly.com/partitions

The app is now a read-only shelf of scores. It lists the albums in `catalogue.json`, opens a composition from its `.gmusic` file in the browser, shows the score, plays the MP3, and offers each piece for download. It keeps nothing in the browser.

- `App.tsx`, `pages/AlbumsPage.tsx`, `pages/AlbumPage.tsx`, `pages/CompositionPage.tsx`, `components/{Cadre,Gravure,Lecteur}.tsx`, `utils/gmusic.ts`, `src/etagere.css`: the shelf.
- `pages/DashboardPage.tsx`, `pages/CapsulePage.tsx`, the modals, `PartEditor` and the store: the 2025 editor. The shelf does not load them. They wait for the editing step.
- `tools/gmusic.py`: makes, checks and opens a `.gmusic`, and writes the catalogue. Its first lines describe the format.

```bash
python3 tools/gmusic.py fabriquer <composition folder> <slug>.gmusic
python3 tools/gmusic.py verifier <slug>.gmusic
python3 tools/gmusic.py catalogue <folder of .gmusic> catalogue.json [documents.json]
python3 tools/test_gmusic.py
npm run build
```

The site serves `dist/` with `catalogue.json` and `capsules/<slug>.gmusic` beside `index.html`. No composition is kept in this repository.

## 📚 Project Documentation

**IMPORTANT**: Keep the following documentation files updated:

- **[REPOSITORY_STRUCTURE.md](REPOSITORY_STRUCTURE.md)** - Mermaid diagram of the codebase structure
  - **Update when**: Adding/removing/moving files or directories
  - **Why**: Helps all participants understand the project architecture

- **[ROADMAP.md](ROADMAP.md)** - Development roadmap and maintenance tasks
  - **Update when**: Completing features, planning new work, or after major changes
  - **Why**: Keeps everyone aligned on project goals and progress

- **[DEVELOPMENT.md](DEVELOPMENT.md)** - Development guidelines and technical details

## 🚀 Run Locally

**Prerequisites:**  Node.js (v18 or higher)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the app:
   ```bash
   npm run dev
   ```

## 🏗️ Project Structure

See [REPOSITORY_STRUCTURE.md](REPOSITORY_STRUCTURE.md) for a visual Mermaid diagram of the codebase.

Key directories:
- `components/` - React components (Header, PartEditor, CreateCapsuleModal)
- `pages/` - Page components (Dashboard, Capsule)
- `stores/` - Zustand state management
- `utils/` - Utility functions (capsuleManager)
- `types/` - TypeScript type definitions

## 🎯 Features

- 🎵 ABC notation editing with real-time preview
- 📦 Musical capsule management system
- 🎨 Modern UI with Tailwind CSS v4
- 🔄 State management with Zustand
- 📱 Responsive design with Framer Motion animations

## 📋 Development Workflow

1. **Before making structural changes**: Review `REPOSITORY_STRUCTURE.md`
2. **After adding/moving files**: Update the Mermaid diagram in `REPOSITORY_STRUCTURE.md`
3. **After completing features**: Update `ROADMAP.md` with progress
4. **When changing setup**: Update this `README.md`

## 🤝 Contributing

All contributors should maintain documentation as part of their workflow:
- Update Mermaid diagrams when restructuring code
- Mark completed items in the roadmap
- Document new features and setup changes

---

**Maintained by**: Jerry ⚡ and the G.Music Assembly (♠️🌿🎸🧵)
