/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ProjectFile, ThemeConfig } from '../types';
import {
  FilePlus,
  FolderPlus,
  Search,
  Trash2,
  FileCode2,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  X,
} from 'lucide-react';

interface SidebarProps {
  files: ProjectFile[];
  activeFileId: string | null;
  theme: ThemeConfig;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (path: string) => void;
  onCreateFolder: (folderPath: string) => void;
  onRequestDeleteFile: (file: ProjectFile) => void;
  onRequestDeleteFolder: (folderPath: string) => void;
}

interface TreeNode {
  name: string;
  path: string;
  type: 'folder' | 'file';
  file?: ProjectFile;
  children: TreeNode[];
}

const FOLDER_MARKER = '.keep';

function normalizePath(raw: string): string {
  return raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');
}

function buildTree(files: ProjectFile[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', type: 'folder', children: [] };

  for (const file of files) {
    const cleanPath = normalizePath(file.path);
    if (!cleanPath) continue;
    const parts = cleanPath.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const nodePath = parts.slice(0, i + 1).join('/');

      if (isLast) {
        if (part === FOLDER_MARKER) {
          // Marker file keeps the parent folder node visible without rendering the hidden marker
          continue;
        }
        current.children.push({
          name: part,
          path: nodePath,
          type: 'file',
          file,
          children: [],
        });
      } else {
        let folder = current.children.find((c) => c.type === 'folder' && c.name === part);
        if (!folder) {
          folder = {
            name: part,
            path: nodePath,
            type: 'folder',
            children: [],
          };
          current.children.push(folder);
        }
        current = folder;
      }
    }
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach((n) => {
      if (n.type === 'folder') sortNodes(n.children);
    });
  };
  sortNodes(root.children);
  return root.children;
}

export const Sidebar: React.FC<SidebarProps> = ({
  files,
  activeFileId,
  theme,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onRequestDeleteFile,
  onRequestDeleteFolder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [createMode, setCreateMode] = useState<'none' | 'file' | 'folder'>('none');
  const [targetFolder, setTargetFolder] = useState('');
  const [createValue, setCreateValue] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const visibleFileCount = useMemo(
    () => files.filter((f) => normalizePath(f.path).split('/').pop() !== FOLDER_MARKER).length,
    [files]
  );

  const tree = useMemo(() => buildTree(files), [files]);

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderPath]: !(prev[folderPath] ?? true),
    }));
  };

  const openCreateFile = (folder = '') => {
    setCreateMode('file');
    setTargetFolder(folder);
    setCreateValue('');
    if (folder) {
      setExpandedFolders((prev) => ({ ...prev, [folder]: true }));
    }
  };

  const openCreateFolder = (folder = '') => {
    setCreateMode('folder');
    setTargetFolder(folder);
    setCreateValue('');
    if (folder) {
      setExpandedFolders((prev) => ({ ...prev, [folder]: true }));
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizePath(createValue);
    if (!cleaned) return;
    const fullPath = targetFolder ? `${targetFolder}/${cleaned}` : cleaned;

    if (createMode === 'folder') {
      onCreateFolder(fullPath);
      setExpandedFolders((prev) => ({ ...prev, [fullPath]: true }));
    } else if (createMode === 'file') {
      onCreateFile(fullPath);
    }

    setCreateMode('none');
    setTargetFolder('');
    setCreateValue('');
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return files.filter(
      (f) =>
        normalizePath(f.path).split('/').pop() !== FOLDER_MARKER &&
        f.path.toLowerCase().includes(q)
    );
  }, [files, searchQuery]);

  const renderNode = (node: TreeNode, depth: number) => {
    const paddingLeft = 10 + depth * 14;

    if (node.type === 'folder') {
      const isExpanded = expandedFolders[node.path] ?? true;
      return (
        <div key={`folder:${node.path}`}>
          <div
            onClick={() => toggleFolder(node.path)}
            className="flex items-center justify-between gap-1 pr-2 py-1.5 rounded-lg cursor-pointer transition-colors group"
            style={{ paddingLeft, color: theme.text }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-60" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
              )}
              {isExpanded ? (
                <FolderOpen className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
              ) : (
                <Folder className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
              )}
              <span className="truncate text-xs font-medium">{node.name}</span>
            </div>

            <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openCreateFile(node.path);
                }}
                className="p-1 rounded hover:opacity-100 opacity-75 cursor-pointer"
                title={`New file in ${node.path}`}
                aria-label={`New file in ${node.path}`}
              >
                <FilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openCreateFolder(node.path);
                }}
                className="p-1 rounded hover:opacity-100 opacity-75 cursor-pointer"
                title={`New folder in ${node.path}`}
                aria-label={`New folder in ${node.path}`}
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDeleteFolder(node.path);
                }}
                className="p-1 rounded hover:opacity-100 opacity-75 cursor-pointer"
                style={{ color: theme.danger }}
                title={`Delete folder ${node.path}`}
                aria-label={`Delete folder ${node.path}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isExpanded && (
            <div className="space-y-0.5">
              {node.children.length === 0 ? (
                <div
                  className="text-[11px] italic py-1 opacity-50"
                  style={{ paddingLeft: paddingLeft + 22, color: theme.textMuted }}
                >
                  Empty folder
                </div>
              ) : (
                node.children.map((child) => renderNode(child, depth + 1))
              )}
            </div>
          )}
        </div>
      );
    }

    const file = node.file!;
    const isActive = activeFileId === file.id;
    return (
      <div
        key={`file:${file.id}`}
        onClick={() => onSelectFile(file.id)}
        className="flex items-center justify-between gap-2 pr-2 py-1.5 rounded-lg cursor-pointer transition-colors group"
        style={{
          paddingLeft: paddingLeft + 12,
          backgroundColor: isActive ? theme.surfaceAlt : 'transparent',
          color: isActive ? theme.text : theme.textMuted,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: isActive ? theme.accent : theme.textMuted }}
          />
          <span className="truncate text-xs font-medium">{node.name}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRequestDeleteFile(file);
          }}
          className="p-1 rounded opacity-45 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
          style={{ color: theme.danger }}
          title={`Delete ${file.path}`}
          aria-label={`Delete ${file.path}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  return (
    <aside
      className="w-64 shrink-0 border-r flex flex-col h-full"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
        color: theme.text,
      }}
    >
      {/* Header & Create File / Folder buttons */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide" style={{ color: theme.textMuted }}>
          Files · {visibleFileCount}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => (createMode === 'file' && !targetFolder ? setCreateMode('none') : openCreateFile(''))}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={{
              backgroundColor: createMode === 'file' && !targetFolder ? theme.accent : theme.surfaceAlt,
              color: createMode === 'file' && !targetFolder ? theme.accentText : theme.text,
            }}
            title="New File"
            aria-label="New File"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => (createMode === 'folder' && !targetFolder ? setCreateMode('none') : openCreateFolder(''))}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={{
              backgroundColor: createMode === 'folder' && !targetFolder ? theme.accent : theme.surfaceAlt,
              color: createMode === 'folder' && !targetFolder ? theme.accentText : theme.text,
            }}
            title="New Folder"
            aria-label="New Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Create File or Folder Form */}
      {createMode !== 'none' && (
        <form onSubmit={handleCreateSubmit} className="px-3 pb-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]" style={{ color: theme.textMuted }}>
            <span className="truncate">
              {createMode === 'folder' ? 'New folder' : 'New file'}
              {targetFolder ? ` in ${targetFolder}/` : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setCreateMode('none');
                setTargetFolder('');
              }}
              className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
              aria-label="Cancel creation"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <input
            type="text"
            autoFocus
            value={createValue}
            onChange={(e) => setCreateValue(e.target.value)}
            placeholder={createMode === 'folder' ? 'components' : 'index.ts'}
            className="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-1"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.accent,
              color: theme.text,
            }}
          />
          <p className="text-[11px] px-0.5" style={{ color: theme.textMuted }}>
            Press Enter to create
          </p>
        </form>
      )}

      {/* Search */}
      <div className="px-3 pb-3">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-2.5 pointer-events-none"
            style={{ color: theme.textMuted }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter files..."
            aria-label="Filter files"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-1"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.border,
              color: theme.text,
            }}
          />
        </div>
      </div>

      {/* Tree / Search Results */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        {searchQuery.trim() ? (
          filteredFiles.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs" style={{ color: theme.textMuted }}>
              No matching files.
            </div>
          ) : (
            filteredFiles.map((file) => {
              const isActive = activeFileId === file.id;
              return (
                <div
                  key={file.id}
                  onClick={() => onSelectFile(file.id)}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isActive ? theme.surfaceAlt : 'transparent',
                    color: isActive ? theme.text : theme.textMuted,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileCode2
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: isActive ? theme.accent : theme.textMuted }}
                    />
                    <span className="truncate text-xs font-medium">{file.path}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDeleteFile(file);
                    }}
                    className="p-1 rounded opacity-45 hover:opacity-100 cursor-pointer shrink-0"
                    style={{ color: theme.danger }}
                    aria-label={`Delete ${file.path}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )
        ) : tree.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs" style={{ color: theme.textMuted }}>
            No files or folders yet.
          </div>
        ) : (
          tree.map((node) => renderNode(node, 0))
        )}
      </div>
    </aside>
  );
};
