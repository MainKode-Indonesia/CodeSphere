# CodeSphere

**CodeSphere** is a modern, collaborative web-based code studio built with React, TypeScript, Express, Tailwind CSS, and Firebase. It offers real-time cloud workspaces, hierarchical folder and file management, an interactive browser console, live web previews, customizable themes, and a server-side Gemini AI code assistant.

---

## Features

- **Cloud Workspaces & Authentication**
  - Email and password sign-up / sign-in powered by Firebase Authentication.
  - Create, rename, describe, open, and permanently delete workspaces (with automatic subcollection cleanup and in-app confirmation modals).
  - Starter templates for React + TypeScript, Vanilla HTML/CSS/JS, Node.js Express, or Blank projects.

- **Real-Time Collaboration & Role Controls**
  - Invite teammates by email during workspace creation or anytime in **Settings > Collaborators**.
  - Changes to files sync live across collaborators via Cloud Firestore listeners.
  - **Owner-only removal**: Only the workspace owner can remove collaborators or delete the workspace—enforced both in the UI and server-side in `firestore.rules`.

- **Folder & File Explorer**
  - Hierarchical, expandable folder tree with search/filtering.
  - Create files and nested folders directly from the sidebar (`New File`, `New Folder`, or per-folder quick actions) or via the console.
  - Delete individual files or entire folders cleanly with confirmation prompts.

- **Code Editor & AI Code Assistant**
  - Multi-tab editor with tabular line numbers (`JetBrains Mono`), debounced auto-save to Firestore, and one-click copy.
  - Integrated **Edit with AI** modal powered by `@google/genai` (`gemini-helium`) through a dedicated Express endpoint (`POST /api/ai/edit`), keeping API keys strictly on the server.

- **Live Preview & Interactive Console**
  - Embedded sandboxed preview tab for HTML/CSS projects with one-click reload.
  - Toggleable console supporting `help`, `ls`, `pwd`, `mkdir`, `touch`, `cat`, `rm`, `clear`, `whoami`, and `date`.

- **Custom Studio Themes**
  - 8 built-in palettes switchable from **Settings > Appearance**: *Obsidian Slate*, *Paper Daylight*, *Midnight Forest*, *Nordic Calm*, *Graphite Deep*, *Warm Graphite*, *Monokai Studio*, and *Dracula Soft*.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons |
| Backend | Node.js (v22+), Express 4, `tsx` |
| AI SDK | `@google/genai` (server-side Interactions API) |
| Database & Auth | Firebase Authentication (Email/Password) & Cloud Firestore |
| Typography | Plus Jakarta Sans & JetBrains Mono |

---

## Project Structure

```text
.
├── server.ts                    # Express server, Vite middleware, and /api/ai/edit endpoint
├── firestore.rules              # Firestore security rules (owner-only collaborator removal & scoped access)
├── firebase-blueprint.json      # Schema blueprint reference
├── .env.example                 # Environment variable template
├── index.html                   # App entry point & Google Fonts
└── src/
    ├── App.tsx                  # Workspace orchestration, Firestore listeners & CRUD handlers
    ├── firebase.ts              # Firebase SDK initialization & error helpers
    ├── types.ts                 # Shared TypeScript interfaces
    ├── utils/
    │   ├── themes.ts            # Studio color theme configurations
    │   └── templates.ts         # Starter project templates
    └── components/
        ├── AuthModal.tsx        # Email/password authentication view
        ├── ProjectManager.tsx   # Workspace dashboard & creation modal
        ├── Sidebar.tsx          # Hierarchical folder/file explorer & search
        ├── Editor.tsx           # Multi-tab code editor & AI edit modal
        ├── Preview.tsx          # Sandboxed HTML/CSS live preview
        ├── Terminal.tsx         # Interactive browser console
        ├── SettingsPanel.tsx    # Collaborators, general settings, themes & danger zone
        ├── ConfirmModal.tsx     # Reusable in-app confirmation modal
        └── Toast.tsx            # Non-blocking notification toasts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22.0.0`
- A **Firebase** project with **Authentication (Email/Password)** and **Cloud Firestore** enabled
- A **Gemini API Key** (for the AI Code Assistant)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### 3. Configure Firebase

Provide your web app credentials in `firebase-applet-config.json` at the project root (ignored by Git):

```json
{
  "projectId": "YOUR_PROJECT_ID",
  "appId": "YOUR_APP_ID",
  "apiKey": "YOUR_FIREBASE_API_KEY",
  "authDomain": "YOUR_PROJECT_ID.firebaseapp.com",
  "firestoreDatabaseId": "YOUR_DATABASE_ID",
  "storageBucket": "YOUR_PROJECT_ID.firebasestorage.app",
  "messagingSenderId": "YOUR_SENDER_ID"
}
```

Deploy the security rules in `firestore.rules` to your Firestore database and make sure **Email/Password** sign-in is enabled in the Firebase Console.

### 4. Run Locally

```bash
npm run dev
```

The application and API server will start on `http://localhost:3000`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Builds the frontend production bundle into `dist/` |
| `npm start` | Runs the production server (`node server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes build output artifacts |

---

## Security Notes

- **Secrets management**: `.env*`, `firebase-applet-config.json`, service account keys, and certificate files are listed in `.gitignore` and must never be committed to version control.
- **Server-side AI calls**: All Gemini API requests are proxied through `/api/ai/edit` on the Express server using `process.env.GEMINI_API_KEY`.
- **Firestore rules**: Always review and test `firestore.rules` before sharing your deployment broadly. Project queries are scoped by `ownerId` and `collaborators`, and only the workspace owner can delete the workspace or remove existing collaborators.
