/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Project, ThemeConfig } from '../types';
import { TEMPLATES } from '../utils/templates';
import { ConfirmModal } from './ConfirmModal';
import { Plus, Trash2, ArrowUpRight, LogOut, X, UserPlus } from 'lucide-react';

interface ProjectManagerProps {
  projects: Project[];
  currentUserId: string;
  userEmail?: string;
  theme: ThemeConfig;
  onSelectProject: (p: Project) => void;
  onCreateProject: (
    name: string,
    description: string,
    templateId: string,
    collaborators: string[]
  ) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onSignOut: () => void;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  projects,
  currentUserId,
  userEmail,
  theme,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onSignOut,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('react-ts');
  const [collaboratorInput, setCollaboratorInput] = useState('');
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleAddCollaborator = () => {
    const email = collaboratorInput.trim().toLowerCase();
    if (email && !collaborators.includes(email)) {
      setCollaborators([...collaborators, email]);
      setCollaboratorInput('');
    }
  };

  const handleRemoveCollaborator = (email: string) => {
    setCollaborators(collaborators.filter((c) => c !== email));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onCreateProject(name, description, selectedTemplate, collaborators);
      setName('');
      setDescription('');
      setCollaborators([]);
      setShowCreateModal(false);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteProject(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Clean 3-zone top bar */}
      <header
        className="h-16 px-6 md:px-10 border-b flex items-center justify-between gap-8"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
      >
        <span className="text-lg font-semibold tracking-tight whitespace-nowrap shrink-0">
          CodeSphere
        </span>

        <div className="hidden sm:block text-sm truncate" style={{ color: theme.textMuted }}>
          {userEmail}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-medium transition-opacity hover:opacity-85 cursor-pointer whitespace-nowrap shrink-0"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.text,
          }}
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Workspaces</h1>
            <p className="text-sm mt-2" style={{ color: theme.textMuted }}>
              {projects.length} {projects.length === 1 ? 'workspace' : 'workspaces'} · Select a project to open the studio or invite teammates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            <Plus className="w-4 h-4" />
            <span>New Workspace</span>
          </button>
        </div>

        {projects.length === 0 ? (
          <div
            className="rounded-2xl border p-14 text-center"
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          >
            <h2 className="text-lg font-semibold">No workspaces yet</h2>
            <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: theme.textMuted }}>
              Create your first workspace to write code, organize folders, run the interactive console, and collaborate in real time.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: theme.accent, color: theme.accentText }}
            >
              <Plus className="w-4 h-4" />
              <span>Create First Workspace</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => {
              const isOwner = project.ownerId === currentUserId;
              const collabCount = project.collaborators?.length || 0;
              return (
                <article
                  key={project.id}
                  onClick={() => onSelectProject(project)}
                  className="rounded-xl border p-6 flex flex-col justify-between gap-6 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold truncate">{project.name}</h3>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDelete(project);
                          }}
                          className="p-1.5 rounded-lg transition-opacity opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                          style={{ color: theme.danger }}
                          title="Delete workspace"
                          aria-label={`Delete ${project.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <p
                      className="text-sm mt-2 line-clamp-2 leading-relaxed"
                      style={{ color: theme.textMuted }}
                    >
                      {project.description || 'Collaborative cloud workspace.'}
                    </p>
                  </div>

                  <div
                    className="pt-4 border-t flex items-center justify-between gap-3 text-xs tabular-nums"
                    style={{ borderColor: theme.border, color: theme.textMuted }}
                  >
                    <span className="truncate">
                      {isOwner ? 'Owner' : 'Shared'} · {collabCount}{' '}
                      {collabCount === 1 ? 'collaborator' : 'collaborators'}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0"
                      style={{ color: theme.accent }}
                    >
                      Open
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Workspace Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !loading && setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-7 shadow-2xl"
            style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold">New Workspace</h2>
                <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                  Choose a starter template and optionally invite collaborators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium" style={{ color: theme.textMuted }}>
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="my-web-app"
                  className="w-full px-3.5 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" style={{ color: theme.textMuted }}>
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you building?"
                  className="w-full px-3.5 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" style={{ color: theme.textMuted }}>
                  Starter Template
                </label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: theme.border }}>
                <div>
                  <label className="block text-sm font-medium">Collaborators (Optional)</label>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    Add emails now to work together simultaneously, or manage them anytime in Settings.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={collaboratorInput}
                    onChange={(e) => setCollaboratorInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCollaborator();
                      }
                    }}
                    placeholder="colleague@example.com"
                    className="flex-1 px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddCollaborator}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: theme.surfaceAlt,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
                {collaborators.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {collaborators.map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs"
                        style={{ backgroundColor: theme.inputBg, borderColor: theme.border }}
                      >
                        <span className="truncate">{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCollaborator(email)}
                          className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                          style={{ color: theme.danger }}
                          aria-label={`Remove ${email}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t" style={{ borderColor: theme.border }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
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
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: theme.accent, color: theme.accentText }}
                >
                  {loading ? 'Creating...' : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={`Delete "${pendingDelete?.name ?? ''}"?`}
        description="This permanently deletes the workspace and all files and folders inside it. This action cannot be undone."
        confirmLabel="Delete Workspace"
        loading={deleting}
        theme={theme}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
