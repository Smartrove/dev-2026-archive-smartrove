# 2026 Archive — DEV New Year Challenge Submission

An interactive **2026 Year in Review & Digital Time Capsule** built for the **DEV New Year Challenge: Build Your 2026 Archive** (targeting the **Best use of Google AI** prize track).

## Features
- **Live GitHub & DEV.to Sync:** Pulls public repositories, star counts, languages, and DEV.to articles on demand.
- **Interactive 2026 Timeline:** Filter milestones (`Shipped`, `Learning`, `Milestone`, `Article`) and add new memories.
- **2026 → 2027 Digital Time Capsule:** Write, seal, and export your 2026 archive & 2027 letter as Markdown (`2026-archive.md`).
- **Google AI Studio (`@google/genai`):** Synthesizes your 2026 narrative, top 3 growth themes, and 2027 roadmap using `gemini-3.5-flash-lite`, plus conversational Q&A over your archive.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
3. Start both the Express Gemini backend (`:3001`) and Vite frontend (`:5174`):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
