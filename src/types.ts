/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  id: string;
  email: string;
  displayName?: string;
  createdAt?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  collaborators: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  path: string;
  content: string;
  updatedAt: string;
}

export type WorkspaceView = 'editor' | 'preview' | 'settings';

export type ThemeId =
  | 'obsidian'
  | 'paper-light'
  | 'midnight-forest'
  | 'nordic'
  | 'github-dark'
  | 'warm-graphite'
  | 'monokai'
  | 'dracula';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  mode: 'dark' | 'light';
  bg: string;
  surface: string;
  surfaceAlt: string;
  headerBg: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  editorBg: string;
  editorText: string;
  terminalBg: string;
  inputBg: string;
  danger: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
