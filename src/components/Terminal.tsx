/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { ProjectFile, ThemeConfig } from '../types';
import { Terminal as TermIcon, Trash2, X } from 'lucide-react';

interface TerminalProps {
  files: ProjectFile[];
  userEmail?: string;
  theme: ThemeConfig;
  onCreateFile: (path: string, content?: string) => void;
  onCreateFolder: (folderPath: string) => void;
  onDeleteFile: (fileId: string) => void;
  onClose?: () => void;
}

interface LogEntry {
  id: string;
  text: string;
  type: 'output' | 'error' | 'command' | 'success';
}

export const Terminal: React.FC<TerminalProps> = ({
  files,
  userEmail,
  theme,
  onCreateFile,
  onCreateFolder,
  onDeleteFile,
  onClose,
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: '1', text: 'CodeSphere Console ready. Type "help" for available commands.', type: 'output' },
  ]);
  const [input, setInput] = useState('');
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;

    setLogs((prev) => [
      ...prev,
      { id: `${Date.now()}-cmd`, text: `$ ${cmd}`, type: 'command' },
    ]);
    setInput('');

    const args = cmd.split(/\s+/);
    const command = args[0].toLowerCase();

    switch (command) {
      case 'help':
        setLogs((prev) => [
          ...prev,
          {
            id: `${Date.now()}-out`,
            text: [
              'Available commands:',
              '  help               Show this help message',
              '  ls                 List files in workspace',
              '  mkdir <folder>     Create a new folder',
              '  touch <file>       Create a new file',
              '  cat <file>         Display file content',
              '  rm <file>          Delete a file',
              '  clear              Clear console output',
              '  whoami             Show current account',
              '  date               Show current date and time',
            ].join('\n'),
            type: 'output',
          },
        ]);
        break;

      case 'ls': {
        const visible = files
          .map((f) => f.path)
          .filter((p) => !p.endsWith('/.keep') && p !== '.keep');
        setLogs((prev) => [
          ...prev,
          { id: `${Date.now()}-out`, text: visible.join('  ') || '(empty workspace)', type: 'output' },
        ]);
        break;
      }

      case 'pwd':
        setLogs((prev) => [...prev, { id: `${Date.now()}-out`, text: '/workspace', type: 'output' }]);
        break;

      case 'mkdir':
        if (!args[1]) {
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-err`, text: 'Usage: mkdir <folder>', type: 'error' },
          ]);
        } else {
          onCreateFolder(args[1]);
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-ok`, text: `Created folder: ${args[1]}`, type: 'success' },
          ]);
        }
        break;

      case 'touch':
        if (!args[1]) {
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-err`, text: 'Usage: touch <filename>', type: 'error' },
          ]);
        } else {
          onCreateFile(args[1], '// New file\n');
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-ok`, text: `Created file: ${args[1]}`, type: 'success' },
          ]);
        }
        break;

      case 'cat': {
        if (!args[1]) {
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-err`, text: 'Usage: cat <filename>', type: 'error' },
          ]);
        } else {
          const found = files.find((f) => f.path === args[1] || f.path.endsWith('/' + args[1]));
          setLogs((prev) => [
            ...prev,
            found
              ? { id: `${Date.now()}-out`, text: found.content, type: 'output' }
              : { id: `${Date.now()}-err`, text: `cat: ${args[1]}: No such file`, type: 'error' },
          ]);
        }
        break;
      }

      case 'rm': {
        if (!args[1]) {
          setLogs((prev) => [
            ...prev,
            { id: `${Date.now()}-err`, text: 'Usage: rm <filename>', type: 'error' },
          ]);
        } else {
          const found = files.find((f) => f.path === args[1] || f.path.endsWith('/' + args[1]));
          if (found) {
            onDeleteFile(found.id);
            setLogs((prev) => [
              ...prev,
              { id: `${Date.now()}-ok`, text: `Deleted file: ${found.path}`, type: 'success' },
            ]);
          } else {
            setLogs((prev) => [
              ...prev,
              { id: `${Date.now()}-err`, text: `rm: ${args[1]}: No such file`, type: 'error' },
            ]);
          }
        }
        break;
      }

      case 'clear':
        setLogs([]);
        break;

      case 'whoami':
        setLogs((prev) => [
          ...prev,
          { id: `${Date.now()}-out`, text: userEmail || 'developer', type: 'output' },
        ]);
        break;

      case 'date':
        setLogs((prev) => [
          ...prev,
          { id: `${Date.now()}-out`, text: new Date().toUTCString(), type: 'output' },
        ]);
        break;

      default:
        setLogs((prev) => [
          ...prev,
          {
            id: `${Date.now()}-err`,
            text: `Command not found: ${command}. Type "help" for available commands.`,
            type: 'error',
          },
        ]);
        break;
    }
  };

  return (
    <div
      className="flex flex-col h-full font-mono text-xs border-t text-slate-200"
      style={{ backgroundColor: theme.terminalBg, borderColor: theme.border }}
    >
      <div
        className="flex items-center justify-between px-4 py-2 border-b shrink-0"
        style={{ borderColor: theme.border, backgroundColor: theme.surface }}
      >
        <div className="flex items-center gap-2 text-xs font-sans font-medium" style={{ color: theme.text }}>
          <TermIcon className="w-3.5 h-3.5" style={{ color: theme.accent }} />
          <span>Console</span>
        </div>
        <div className="flex items-center gap-1.5" style={{ color: theme.textMuted }}>
          <button
            type="button"
            onClick={() => setLogs([])}
            className="p-1 rounded hover:opacity-100 opacity-70 cursor-pointer"
            title="Clear console"
            aria-label="Clear console"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:opacity-100 opacity-70 cursor-pointer"
              title="Close console"
              aria-label="Close console"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 px-4 py-3 overflow-y-auto space-y-1">
        {logs.map((log) => (
          <div
            key={log.id}
            className={`whitespace-pre-wrap leading-5 ${
              log.type === 'error'
                ? 'text-red-400'
                : log.type === 'success'
                ? 'text-emerald-400'
                : log.type === 'command'
                ? 'text-sky-300 font-medium'
                : 'text-slate-300'
            }`}
          >
            {log.text}
          </div>
        ))}
        <div ref={terminalEndRef} />
      </div>

      <form
        onSubmit={handleCommand}
        className="flex items-center px-4 py-2.5 border-t"
        style={{ borderColor: 'rgba(148,163,184,0.15)' }}
      >
        <span className="text-sky-400 mr-2 shrink-0">$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-transparent focus:outline-none text-slate-100 font-mono text-xs"
          placeholder="Type a command (e.g., help, ls, mkdir components)..."
        />
      </form>
    </div>
  );
};
