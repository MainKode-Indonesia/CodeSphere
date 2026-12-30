/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  files: { path: string; content: string }[];
}

export const TEMPLATES: ProjectTemplate[] = [
  {
    id: 'react-ts',
    name: 'React + TypeScript Web App',
    description: 'Modern Vite React TypeScript template with Tailwind CSS.',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React App</title>
  </head>
  <body class="bg-gray-900 text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`
      },
      {
        path: 'src/main.tsx',
        content: `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`
      },
      {
        path: 'src/App.tsx',
        content: `import React, { useState } from 'react';
import { Sparkles, Terminal, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white p-8 flex flex-col items-center justify-center">
      <div className="max-w-xl w-full bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-blue-500/20 rounded-xl border border-blue-500/30 text-blue-400">
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              CodeSphere React Project
            </h1>
            <p className="text-slate-400 text-sm">Built with React, TypeScript & Tailwind CSS</p>
          </div>
        </div>

        <div className="bg-black/40 rounded-xl p-6 mb-6 border border-white/10 text-center">
          <p className="text-slate-300 mb-4">Interactive Counter State Test</p>
          <button
            onClick={() => setCount(c => c + 1)}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-medium rounded-xl shadow-lg transition-all transform active:scale-95"
          >
            Count is: {count}
          </button>
        </div>

        <div className="space-y-2 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Real-time collaborative editing supported</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Interactive browser terminal & Git integration active</span>
          </div>
        </div>
      </div>
    </div>
  );
}`
      },
      {
        path: 'src/index.css',
        content: `@import "tailwindcss";`
      },
      {
        path: 'package.json',
        content: `{\n  "name": "react-project",\n  "version": "1.0.0",\n  "dependencies": {\n    "react": "^19.0.1",\n    "react-dom": "^19.0.1",\n    "lucide-react": "^0.546.0"\n  }\n}`
      }
    ]
  },
  {
    id: 'vanilla-html',
    name: 'Vanilla HTML / CSS / JS',
    description: 'Simple static website template ready for instant live preview.',
    files: [
      {
        path: 'index.html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Vanilla Web Page</title>
    <link rel="stylesheet" href="style.css">
</head>
<body class="bg-slate-900 text-white flex items-center justify-center h-screen m-0 font-sans">
    <div class="text-center p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 max-w-md">
        <h1 class="text-3xl font-bold text-cyan-400 mb-4">Hello CodeSphere!</h1>
        <p class="text-slate-300 mb-6">Edit index.html, style.css, or script.js to see instant live updates.</p>
        <button id="btn" class="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg transition">Click Me</button>
    </div>
    <script src="script.js"></script>
</body>
</html>`
      },
      {
        path: 'style.css',
        content: `body {
    background-color: #0f172a;
    color: #f8fafc;
}`
      },
      {
        path: 'script.js',
        content: `document.getElementById('btn').addEventListener('click', () => {
    alert('Button clicked successfully inside CodeSphere IDE!');
});`
      }
    ]
  },
  {
    id: 'node-express',
    name: 'Node.js Express API',
    description: 'Backend server API template with express routes.',
    files: [
      {
        path: 'server.js',
        content: `const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from CodeSphere Node Express backend!' });
});

app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`
      },
      {
        path: 'package.json',
        content: `{\n  "name": "node-express-app",\n  "version": "1.0.0",\n  "main": "server.js",\n  "dependencies": {\n    "express": "^4.21.2"\n  }\n}`
      },
      {
        path: 'README.md',
        content: `# Node Express Project\n\nRun npm install and node server.js in the terminal.`
      }
    ]
  },
  {
    id: 'blank',
    name: 'Blank Project',
    description: 'Empty workspace with a starter README.md.',
    files: [
      {
        path: 'README.md',
        content: `# Welcome to your new CodeSphere Project\n\nStart creating files using the file explorer sidebar.`
      }
    ]
  }
];
