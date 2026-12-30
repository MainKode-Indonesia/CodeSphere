/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ProjectFile, ThemeConfig } from '../types';
import { X, RefreshCw, Globe } from 'lucide-react';

interface PreviewProps {
  files: ProjectFile[];
  theme: ThemeConfig;
  onClose: () => void;
}

export const Preview: React.FC<PreviewProps> = ({ files, theme, onClose }) => {
  const htmlFile = files.find((f) => f.path === 'index.html');
  const cssFile = files.find((f) => f.path === 'style.css' || f.path.endsWith('index.css'));

  let previewContent = '';
  if (htmlFile) {
    previewContent = htmlFile.content;
    if (cssFile && !previewContent.includes('style.css')) {
      previewContent = previewContent.replace('</head>', `<style>${cssFile.content}</style></head>`);
    }
  } else {
    previewContent = `<!DOCTYPE html><html><body style="background:#0f172a;color:#e2e8f0;font-family:system-ui,sans-serif;padding:2.5rem;"><h2>Live Preview</h2><p style="color:#94a3b8;">Add an index.html file to render a live preview here.</p></body></html>`;
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden" style={{ backgroundColor: theme.bg }}>
      <div
        className="flex items-center justify-between gap-4 px-4 h-12 border-b shrink-0"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border, color: theme.text }}
      >
        <div
          className="flex items-center gap-2.5 flex-1 max-w-xl px-3 py-1.5 rounded-lg border text-xs font-mono truncate"
          style={{
            backgroundColor: theme.inputBg,
            borderColor: theme.border,
            color: theme.textMuted,
          }}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
          <span className="truncate">preview.codesphere.local</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const iframe = document.getElementById('preview-iframe') as HTMLIFrameElement | null;
              if (iframe) iframe.srcdoc = previewContent;
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
            title="Back to Editor"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <iframe
        id="preview-iframe"
        srcDoc={previewContent}
        title="Live Preview"
        className="flex-1 w-full h-full border-0 bg-white"
        sandbox="allow-scripts allow-modals allow-forms"
      />
    </div>
  );
};
