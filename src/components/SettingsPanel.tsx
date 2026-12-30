/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Project, ThemeConfig, ThemeId } from '../types';
import { THEMES } from '../utils/themes';
import { UserPlus, Trash2, Check, AlertTriangle } from 'lucide-react';

interface SettingsPanelProps {
  project: Project;
  isOwner: boolean;
  currentUserEmail?: string;
  currentTheme: ThemeId;
  theme: ThemeConfig;
  onThemeChange: (themeId: ThemeId) => void;
  onUpdateProject: (updates: {
    name?: string;
    description?: string;
    collaborators?: string[];
  }) => Promise<void>;
  onRequestDeleteProject: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  project,
  isOwner,
  currentUserEmail,
  currentTheme,
  theme,
  onThemeChange,
  onUpdateProject,
  onRequestDeleteProject,
}) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || '');
  const [savingDetails, setSavingDetails] = useState(false);

  const [collabEmail, setCollabEmail] = useState('');
  const [collabError, setCollabError] = useState('');
  const [savingCollab, setSavingCollab] = useState(false);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description || '');
  }, [project.id, project.name, project.description]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingDetails(true);
    try {
      await onUpdateProject({
        name: name.trim(),
        description: description.trim(),
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    setCollabError('');
    const normalized = collabEmail.trim().toLowerCase();

    if (!normalized) {
      setCollabError('Please enter an email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      setCollabError('Please enter a valid email address.');
      return;
    }
    if (currentUserEmail && normalized === currentUserEmail.toLowerCase()) {
      setCollabError('You are already a member of this workspace.');
      return;
    }
    const existing = project.collaborators || [];
    if (existing.some((c) => c.toLowerCase() === normalized)) {
      setCollabError('This collaborator has already been added.');
      return;
    }
    if (existing.length >= 50) {
      setCollabError('Maximum of 50 collaborators reached.');
      return;
    }

    setSavingCollab(true);
    try {
      await onUpdateProject({
        collaborators: [...existing, normalized],
      });
      setCollabEmail('');
    } finally {
      setSavingCollab(false);
    }
  };

  const handleRemoveCollaborator = async (email: string) => {
    setSavingCollab(true);
    try {
      const next = (project.collaborators || []).filter((c) => c !== email);
      await onUpdateProject({ collaborators: next });
    } finally {
      setSavingCollab(false);
    }
  };

  const collaborators = project.collaborators || [];

  return (
    <div
      className="flex-1 overflow-y-auto px-6 py-8 md:px-10"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <div className="max-w-3xl mx-auto space-y-10 pb-12">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Workspace Settings</h2>
          <p className="text-sm mt-1" style={{ color: theme.textMuted }}>
            Manage collaborators, workspace details, appearance, and deletion.
          </p>
        </div>

        {/* Collaborators Section */}
        <section
          className="rounded-xl border p-6 space-y-5"
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        >
          <div>
            <h3 className="text-base font-semibold">Collaborators</h3>
            <p className="text-sm mt-1" style={{ color: theme.textMuted }}>
              Invite teammates by email to edit files together in real time.
              {!isOwner && ' Only the workspace owner can remove collaborators.'}
            </p>
          </div>

          <form onSubmit={handleAddCollaborator} className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                value={collabEmail}
                onChange={(e) => {
                  setCollabEmail(e.target.value);
                  if (collabError) setCollabError('');
                }}
                placeholder="teammate@example.com"
                aria-label="Collaborator email address"
                className="flex-1 rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: collabError ? theme.danger : theme.border,
                  color: theme.text,
                }}
              />
              <button
                type="submit"
                disabled={savingCollab}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: theme.accent, color: theme.accentText }}
              >
                <UserPlus className="w-4 h-4" />
                <span>{savingCollab ? 'Saving...' : 'Add Collaborator'}</span>
              </button>
            </div>
            {collabError && (
              <p className="text-xs" style={{ color: theme.danger }}>
                {collabError}
              </p>
            )}
          </form>

          <div
            className="rounded-lg border divide-y"
            style={{ borderColor: theme.border, backgroundColor: theme.inputBg }}
          >
            {/* Owner row */}
            <div
              className="px-4 py-3 flex items-center justify-between gap-4"
              style={{ borderColor: theme.border }}
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {isOwner ? currentUserEmail || 'Workspace Owner' : 'Workspace Owner'}
                </p>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Owner · Full access
                </p>
              </div>
            </div>

            {collaborators.length === 0 ? (
              <div className="px-4 py-5 text-sm text-center" style={{ color: theme.textMuted }}>
                No collaborators added yet. Enter an email above to share this workspace.
              </div>
            ) : (
              collaborators.map((email) => (
                <div
                  key={email}
                  className="px-4 py-3 flex items-center justify-between gap-4"
                  style={{ borderColor: theme.border }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{email}</p>
                    <p className="text-xs" style={{ color: theme.textMuted }}>
                      Collaborator · Edit access
                    </p>
                  </div>
                  {isOwner ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveCollaborator(email)}
                      disabled={savingCollab}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-100 opacity-80 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
                      style={{ color: theme.danger, backgroundColor: `${theme.danger}15` }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  ) : (
                    <span className="text-xs shrink-0" style={{ color: theme.textMuted }}>
                      Member
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {/* General Details */}
        <section
          className="rounded-xl border p-6 space-y-5"
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        >
          <div>
            <h3 className="text-base font-semibold">General</h3>
            <p className="text-sm mt-1" style={{ color: theme.textMuted }}>
              Update the name and summary shown in your workspace list.
            </p>
          </div>

          <form onSubmit={handleSaveDetails} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="workspace-name" className="text-sm font-medium">
                Workspace Name
              </label>
              <input
                id="workspace-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="workspace-description" className="text-sm font-medium">
                Description
              </label>
              <input
                id="workspace-description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description of this project"
                className="w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingDetails}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: theme.accent, color: theme.accentText }}
              >
                {savingDetails ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Appearance / Themes */}
        <section
          className="rounded-xl border p-6 space-y-5"
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        >
          <div>
            <h3 className="text-base font-semibold">Appearance</h3>
            <p className="text-sm mt-1" style={{ color: theme.textMuted }}>
              Choose a studio palette for your editor, console, and panels.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const t = THEMES[id];
              const isActive = currentTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onThemeChange(id)}
                  className="text-left rounded-xl border p-3 transition-transform active:scale-98 cursor-pointer"
                  style={{
                    backgroundColor: t.surface,
                    borderColor: isActive ? theme.accent : theme.border,
                    boxShadow: isActive ? `0 0 0 1px ${theme.accent}` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded-full border"
                        style={{ backgroundColor: t.bg, borderColor: t.border }}
                      />
                      <span
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: t.accent }}
                      />
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5" style={{ color: t.accent }} />}
                  </div>
                  <p className="text-xs font-medium truncate" style={{ color: t.text }}>
                    {t.name}
                  </p>
                  <p className="text-[11px] capitalize" style={{ color: t.textMuted }}>
                    {t.mode}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Danger Zone */}
        {isOwner && (
          <section
            className="rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ backgroundColor: theme.surface, borderColor: `${theme.danger}55` }}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: theme.danger }} />
              <div>
                <h3 className="text-base font-semibold">Delete Workspace</h3>
                <p className="text-sm mt-0.5" style={{ color: theme.textMuted }}>
                  Permanently remove this workspace and all of its files and folders.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRequestDeleteProject}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: theme.danger }}
            >
              Delete Workspace
            </button>
          </section>
        )}
      </div>
    </div>
  );
};
