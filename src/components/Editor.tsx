/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ProjectFile, ThemeConfig } from '../types';
import { X, Wand2, Copy, Check, AlertCircle, FileCode2 } from 'lucide-react';

interface EditorProps {
  files: ProjectFile[];
  openFileIds: string[];
  activeFileId: string | null;
  theme: ThemeConfig;
  onSelectTab: (fileId: string) => void;
  onCloseTab: (fileId: string) => void;
  onUpdateFileContent: (fileId: string, content: string) => void;
}

export const Editor: React.FC<EditorProps> = ({
  files,
  openFileIds,
  activeFileId,
  theme,
  onSelectTab,
  onCloseTab,
  onUpdateFileContent,
}) => {
  const activeFile = files.find((f) => f.id === activeFileId);
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (activeFile) {
      setContent(activeFile.content || '');
    }
  }, [activeFileId, activeFile]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    if (activeFile) {
      onUpdateFileContent(activeFile.id, val);
    }
  };

  const handleCopy = () => {
    if (activeFile) {
      navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAiAssistant = async () => {
    if (!aiPrompt.trim() || !activeFile) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath: activeFile.path,
          fileContent: content,
          prompt: aiPrompt,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      if (typeof data.code !== 'string') {
        throw new Error('Unexpected response from AI assistant.');
      }

      setContent(data.code);
      onUpdateFileContent(activeFile.id, data.code);
      setShowAiModal(false);
      setAiPrompt('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI code generation failed.';
      console.error('AI assistant error:', err);
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  if (!activeFile || openFileIds.length === 0) {
    return (
      <div
        className="flex-1 flex flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: theme.editorBg, color: theme.textMuted }}
      >
        <FileCode2 className="w-10 h-10 opacity-30 mb-3" />
        <h2 className="text-base font-semibold" style={{ color: theme.text }}>
          No file open
        </h2>
        <p className="text-sm mt-1">
          Select a file on the left or create a new one to start editing.
        </p>
      </div>
    );
  }

  const lineCount = content.split('\n').length;
  const lines = Array.from({ length: lineCount }, (_, i) => i + 1);

  return (
    <div
      className="flex-1 flex flex-col h-full overflow-hidden"
      style={{ backgroundColor: theme.editorBg, color: theme.editorText }}
    >
      {/* Document Tab Strip + Actions */}
      <div
        className="flex items-center justify-between gap-4 px-4 h-12 border-b shrink-0"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 py-1">
          {openFileIds.map((id) => {
            const file = files.find((f) => f.id === id);
            if (!file) return null;
            const isActive = id === activeFileId;
            return (
              <div
                key={id}
                onClick={() => onSelectTab(id)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors shrink-0 max-w-[180px]"
                style={{
                  backgroundColor: isActive ? theme.surfaceAlt : 'transparent',
                  color: isActive ? theme.text : theme.textMuted,
                }}
              >
                <span className="truncate">{file.path}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(id);
                  }}
                  className="p-0.5 rounded opacity-55 hover:opacity-100 cursor-pointer"
                  aria-label={`Close ${file.path}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Edit with AI</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Code Surface with Tabular Line Numbers */}
      <div className="flex-1 flex overflow-hidden relative font-mono text-[13px]">
        <div
          className="py-4 pl-4 pr-3 select-none text-right shrink-0 tabular-nums border-r overflow-hidden"
          style={{ borderColor: theme.border, color: theme.textMuted }}
        >
          {lines.map((num) => (
            <div key={num} className="leading-6">
              {num}
            </div>
          ))}
        </div>

        <textarea
          value={content}
          onChange={handleChange}
          spellCheck={false}
          className="flex-1 py-4 px-5 bg-transparent resize-none focus:outline-none leading-6 font-mono whitespace-pre overflow-auto"
          style={{ color: theme.editorText }}
        />
      </div>

      {/* AI Edit Modal */}
      {showAiModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!aiLoading) {
              setShowAiModal(false);
              setAiError('');
            }
          }}
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
            style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4" style={{ color: theme.accent }} />
                <h3 className="font-semibold text-base">AI Code Assistant</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAiModal(false);
                  setAiError('');
                }}
                className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs mb-4" style={{ color: theme.textMuted }}>
              Describe the change you want to apply to{' '}
              <code className="font-mono" style={{ color: theme.text }}>
                {activeFile.path}
              </code>
              .
            </p>

            {aiError && (
              <div
                className="mb-4 p-3 rounded-lg border text-xs flex items-start gap-2"
                style={{
                  borderColor: `${theme.danger}55`,
                  backgroundColor: `${theme.danger}15`,
                  color: theme.danger,
                }}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <textarea
              rows={4}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g., Add form validation and improve error states..."
              className="w-full p-3 rounded-lg border text-sm focus:outline-none focus:ring-2 mb-4 resize-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.border,
                color: theme.text,
              }}
            />

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowAiModal(false);
                  setAiError('');
                }}
                className="px-4 py-2 rounded-lg border text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceAlt,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAiAssistant}
                disabled={aiLoading || !aiPrompt.trim()}
                className="px-5 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: theme.accent, color: theme.accentText }}
              >
                {aiLoading ? 'Generating...' : 'Apply Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
