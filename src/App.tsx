/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { auth, db, handleFirestoreError, testConnection } from './firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import {
  Project,
  ProjectFile,
  ThemeId,
  ToastMessage,
  WorkspaceView,
} from './types';
import { THEMES } from './utils/themes';
import { TEMPLATES } from './utils/templates';
import { AuthModal } from './components/AuthModal';
import { ProjectManager } from './components/ProjectManager';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { Terminal } from './components/Terminal';
import { Preview } from './components/Preview';
import { SettingsPanel } from './components/SettingsPanel';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer } from './components/Toast';
import { Terminal as TermIcon, ArrowLeft } from 'lucide-react';

const FOLDER_MARKER = '.keep';

function normalizePath(raw: string): string {
  return raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');
}

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [openFileIds, setOpenFileIds] = useState<string[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [currentTheme, setCurrentTheme] = useState<ThemeId>('obsidian');
  const [activeView, setActiveView] = useState<WorkspaceView>('editor');
  const [showTerminal, setShowTerminal] = useState(false);

  const [pendingDeleteFile, setPendingDeleteFile] = useState<ProjectFile | null>(null);
  const [pendingDeleteFolder, setPendingDeleteFolder] = useState<string | null>(null);
  const [pendingDeleteWorkspace, setPendingDeleteWorkspace] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const theme = THEMES[currentTheme];

  const pushToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    testConnection();
    return () => unsubscribe();
  }, []);

  // Fetch projects when user is authenticated (scoped queries matching security rules)
  useEffect(() => {
    if (!authReady || !user) {
      setProjects([]);
      setCurrentProject(null);
      return;
    }

    const ownedMap = new Map<string, Project>();
    const collabMap = new Map<string, Project>();

    const syncMergedProjects = () => {
      const merged = new Map<string, Project>();
      ownedMap.forEach((p, id) => merged.set(id, p));
      collabMap.forEach((p, id) => merged.set(id, p));
      const list = Array.from(merged.values());
      setProjects(list);
      setCurrentProject((prev) => {
        if (!prev) return null;
        return merged.get(prev.id) ?? null;
      });
    };

    const ownedQuery = query(
      collection(db, 'projects'),
      where('ownerId', '==', user.uid),
      limit(50)
    );

    const unsubOwned = onSnapshot(
      ownedQuery,
      (snapshot) => {
        ownedMap.clear();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Project;
          ownedMap.set(docSnap.id, { ...data, id: docSnap.id });
        });
        syncMergedProjects();
      },
      (err) => {
        handleFirestoreError(err, 'list', 'projects');
      }
    );

    let unsubCollab: (() => void) | undefined;
    if (user.email) {
      const collabQuery = query(
        collection(db, 'projects'),
        where('collaborators', 'array-contains', user.email),
        limit(50)
      );
      unsubCollab = onSnapshot(
        collabQuery,
        (snapshot) => {
          collabMap.clear();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Project;
            collabMap.set(docSnap.id, { ...data, id: docSnap.id });
          });
          syncMergedProjects();
        },
        (err) => {
          handleFirestoreError(err, 'list', 'projects');
        }
      );
    }

    return () => {
      unsubOwned();
      if (unsubCollab) unsubCollab();
    };
  }, [authReady, user?.uid, user?.email]);

  // Fetch files when current project changes
  useEffect(() => {
    const projectId = currentProject?.id;
    if (!authReady || !user || !projectId) {
      setFiles([]);
      setOpenFileIds([]);
      setActiveFileId(null);
      return;
    }

    let initialized = false;
    const filesPath = `projects/${projectId}/files`;
    const filesQuery = query(collection(db, filesPath), limit(200));
    const unsubFiles = onSnapshot(
      filesQuery,
      (snapshot) => {
        const fs: ProjectFile[] = [];
        snapshot.forEach((docSnap) => {
          fs.push({ ...(docSnap.data() as ProjectFile), id: docSnap.id });
        });
        fs.sort((a, b) => a.path.localeCompare(b.path));
        setFiles(fs);

        if (!initialized && fs.length > 0) {
          const firstEditable = fs.find(
            (f) => normalizePath(f.path).split('/').pop() !== FOLDER_MARKER
          );
          if (firstEditable) {
            initialized = true;
            setOpenFileIds([firstEditable.id]);
            setActiveFileId(firstEditable.id);
          }
        }
      },
      (err) => {
        handleFirestoreError(err, 'list', filesPath);
      }
    );

    return () => {
      unsubFiles();
      Object.values(saveTimersRef.current).forEach(clearTimeout);
      saveTimersRef.current = {};
    };
  }, [authReady, user?.uid, currentProject?.id]);

  const handleCreateProject = async (
    name: string,
    description: string,
    templateId: string,
    collaborators: string[]
  ) => {
    if (!user) return;
    const now = new Date().toISOString();
    const projectRef = doc(collection(db, 'projects'));
    const normalizedCollaborators = Array.from(
      new Set(collaborators.map((c) => c.trim().toLowerCase()).filter(Boolean))
    ).slice(0, 50);

    const newProject: Project = {
      id: projectRef.id,
      name: name.trim().slice(0, 128),
      description: description.trim().slice(0, 512),
      ownerId: user.uid,
      collaborators: normalizedCollaborators,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(projectRef, newProject);
    } catch (err) {
      handleFirestoreError(err, 'create', `projects/${projectRef.id}`);
      pushToast('Failed to create workspace.', 'error');
      throw err;
    }

    const template = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
    for (const f of template.files) {
      const fileRef = doc(collection(db, 'projects', projectRef.id, 'files'));
      try {
        await setDoc(fileRef, {
          id: fileRef.id,
          projectId: projectRef.id,
          path: f.path.slice(0, 256),
          content: f.content,
          updatedAt: now,
        });
      } catch (err) {
        handleFirestoreError(err, 'create', `projects/${projectRef.id}/files/${fileRef.id}`);
        throw err;
      }
    }

    setActiveView('editor');
    setCurrentProject(newProject);
    pushToast(`Workspace "${newProject.name}" created.`, 'success');
  };

  const handleUpdateProject = async (updates: {
    name?: string;
    description?: string;
    collaborators?: string[];
  }) => {
    if (!currentProject || !user) return;
    const now = new Date().toISOString();
    const payload: Record<string, unknown> = { updatedAt: now };

    if (updates.name !== undefined) {
      payload.name = updates.name.trim().slice(0, 128);
    }
    if (updates.description !== undefined) {
      payload.description = updates.description.trim().slice(0, 512);
    }
    if (updates.collaborators !== undefined) {
      const nextCollabs = Array.from(
        new Set(updates.collaborators.map((c) => c.trim().toLowerCase()).filter(Boolean))
      ).slice(0, 50);

      // Guard: only the workspace owner may remove existing collaborators
      if (currentProject.ownerId !== user.uid) {
        const existingCollabs = currentProject.collaborators || [];
        const removedAny = existingCollabs.some(
          (email) => !nextCollabs.includes(email.toLowerCase())
        );
        if (removedAny) {
          pushToast('Only the workspace owner can remove collaborators.', 'error');
          return;
        }
      }
      payload.collaborators = nextCollabs;
    }

    try {
      await updateDoc(doc(db, 'projects', currentProject.id), payload);
      setCurrentProject((prev) =>
        prev && prev.id === currentProject.id ? { ...prev, ...payload } : prev
      );
      pushToast('Workspace settings updated.', 'success');
    } catch (err) {
      handleFirestoreError(err, 'update', `projects/${currentProject.id}`);
      pushToast('Failed to update workspace settings.', 'error');
      throw err;
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      if (currentProject?.id === projectId) {
        Object.values(saveTimersRef.current).forEach(clearTimeout);
        saveTimersRef.current = {};
      }

      const [filesSnap, legacyCommitsSnap] = await Promise.all([
        getDocs(query(collection(db, 'projects', projectId, 'files'), limit(200))),
        getDocs(query(collection(db, 'projects', projectId, 'commits'), limit(200))),
      ]);

      await Promise.all([
        ...filesSnap.docs.map((d) => deleteDoc(d.ref)),
        ...legacyCommitsSnap.docs.map((d) => deleteDoc(d.ref)),
      ]);

      await deleteDoc(doc(db, 'projects', projectId));

      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (currentProject?.id === projectId) {
        setCurrentProject(null);
      }
      pushToast('Workspace deleted.', 'success');
    } catch (err) {
      handleFirestoreError(err, 'delete', `projects/${projectId}`);
      pushToast('Could not delete workspace. Only the owner can delete it.', 'error');
    }
  };

  const handleCreateFile = async (path: string, content = '// New file\n') => {
    if (!currentProject) return;
    const cleanPath = normalizePath(path).slice(0, 256);
    if (!cleanPath) return;

    const existing = files.find((f) => normalizePath(f.path) === cleanPath);
    if (existing) {
      handleSelectFile(existing.id);
      pushToast(`"${cleanPath}" already exists.`, 'info');
      return;
    }

    const fileRef = doc(collection(db, 'projects', currentProject.id, 'files'));
    try {
      await setDoc(fileRef, {
        id: fileRef.id,
        projectId: currentProject.id,
        path: cleanPath,
        content,
        updatedAt: new Date().toISOString(),
      });
      if (cleanPath.split('/').pop() !== FOLDER_MARKER) {
        setOpenFileIds((prev) => (prev.includes(fileRef.id) ? prev : [...prev, fileRef.id]));
        setActiveFileId(fileRef.id);
        setActiveView('editor');
      }
      pushToast(`Created ${cleanPath}`, 'success');
    } catch (err) {
      handleFirestoreError(err, 'create', `projects/${currentProject.id}/files/${fileRef.id}`);
      pushToast('Failed to create file.', 'error');
    }
  };

  const handleCreateFolder = async (folderPath: string) => {
    if (!currentProject) return;
    const cleanFolder = normalizePath(folderPath);
    if (!cleanFolder) return;

    const alreadyExists = files.some((f) => {
      const p = normalizePath(f.path);
      return p === `${cleanFolder}/${FOLDER_MARKER}` || p.startsWith(`${cleanFolder}/`);
    });
    if (alreadyExists) {
      pushToast(`Folder "${cleanFolder}" already exists.`, 'info');
      return;
    }

    const markerPath = `${cleanFolder}/${FOLDER_MARKER}`.slice(0, 256);
    const fileRef = doc(collection(db, 'projects', currentProject.id, 'files'));
    try {
      await setDoc(fileRef, {
        id: fileRef.id,
        projectId: currentProject.id,
        path: markerPath,
        content: '',
        updatedAt: new Date().toISOString(),
      });
      pushToast(`Created folder "${cleanFolder}".`, 'success');
    } catch (err) {
      handleFirestoreError(err, 'create', `projects/${currentProject.id}/files/${fileRef.id}`);
      pushToast('Failed to create folder.', 'error');
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!currentProject) return;
    if (saveTimersRef.current[fileId]) {
      clearTimeout(saveTimersRef.current[fileId]);
      delete saveTimersRef.current[fileId];
    }

    try {
      await deleteDoc(doc(db, 'projects', currentProject.id, 'files', fileId));
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      setOpenFileIds((prev) => {
        const remaining = prev.filter((id) => id !== fileId);
        setActiveFileId((curr) =>
          curr === fileId ? (remaining.length > 0 ? remaining[remaining.length - 1] : null) : curr
        );
        return remaining;
      });
      pushToast('File deleted.', 'success');
    } catch (err) {
      handleFirestoreError(err, 'delete', `projects/${currentProject.id}/files/${fileId}`);
      pushToast('Failed to delete file.', 'error');
    }
  };

  const handleDeleteFolder = async (folderPath: string) => {
    if (!currentProject) return;
    const prefix = `${normalizePath(folderPath)}/`;
    const targets = files.filter((f) => normalizePath(f.path).startsWith(prefix));
    if (targets.length === 0) return;

    const targetIds = new Set(targets.map((t) => t.id));
    targets.forEach((t) => {
      if (saveTimersRef.current[t.id]) {
        clearTimeout(saveTimersRef.current[t.id]);
        delete saveTimersRef.current[t.id];
      }
    });

    try {
      await Promise.all(
        targets.map((t) => deleteDoc(doc(db, 'projects', currentProject.id, 'files', t.id)))
      );
      setFiles((prev) => prev.filter((f) => !targetIds.has(f.id)));
      setOpenFileIds((prev) => {
        const remaining = prev.filter((id) => !targetIds.has(id));
        setActiveFileId((curr) =>
          curr && targetIds.has(curr)
            ? remaining.length > 0
              ? remaining[remaining.length - 1]
              : null
            : curr
        );
        return remaining;
      });
      pushToast(`Deleted folder "${folderPath}".`, 'success');
    } catch (err) {
      handleFirestoreError(err, 'delete', `projects/${currentProject.id}/files`);
      pushToast('Failed to delete folder.', 'error');
    }
  };

  const handleConfirmDeleteFile = async () => {
    if (!pendingDeleteFile) return;
    setIsDeleting(true);
    try {
      await handleDeleteFile(pendingDeleteFile.id);
      setPendingDeleteFile(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteFolder = async () => {
    if (!pendingDeleteFolder) return;
    setIsDeleting(true);
    try {
      await handleDeleteFolder(pendingDeleteFolder);
      setPendingDeleteFolder(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteCurrentWorkspace = async () => {
    if (!currentProject) return;
    setIsDeleting(true);
    try {
      await handleDeleteProject(currentProject.id);
      setPendingDeleteWorkspace(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateFileContent = (fileId: string, content: string) => {
    if (!currentProject) return;
    const projectId = currentProject.id;

    setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, content } : f)));

    if (saveTimersRef.current[fileId]) {
      clearTimeout(saveTimersRef.current[fileId]);
    }
    saveTimersRef.current[fileId] = setTimeout(async () => {
      const fileRef = doc(db, 'projects', projectId, 'files', fileId);
      try {
        await updateDoc(fileRef, { content, updatedAt: new Date().toISOString() });
      } catch (err) {
        handleFirestoreError(err, 'update', `projects/${projectId}/files/${fileId}`);
      }
    }, 800);
  };

  const handleSelectFile = (fileId: string) => {
    setOpenFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    setActiveFileId(fileId);
    setActiveView('editor');
  };

  const handleCloseTab = (fileId: string) => {
    setOpenFileIds((prev) => {
      const next = prev.filter((id) => id !== fileId);
      setActiveFileId((curr) =>
        curr === fileId ? (next.length > 0 ? next[next.length - 1] : null) : curr
      );
      return next;
    });
  };

  if (!authReady) {
    return (
      <div className="h-screen bg-[#0b0e14] flex items-center justify-center">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-[#222a3a] border-t-[#6366f1]" />
      </div>
    );
  }

  if (!user) {
    return <AuthModal onSuccess={() => {}} />;
  }

  if (!currentProject) {
    return (
      <>
        <ProjectManager
          projects={projects}
          currentUserId={user.uid}
          userEmail={user.email || undefined}
          theme={theme}
          onSelectProject={(project) => {
            setActiveView('editor');
            setCurrentProject(project);
          }}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          onSignOut={() => signOut(auth)}
        />
        <ToastContainer toasts={toasts} theme={theme} onDismiss={dismissToast} />
      </>
    );
  }

  const navItems: { id: WorkspaceView; label: string }[] = [
    { id: 'editor', label: 'Code' },
    { id: 'preview', label: 'Preview' },
    { id: 'settings', label: 'Settings' },
  ];

  const isOwner = currentProject.ownerId === user.uid;

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Top Bar */}
      <header
        className="h-14 px-5 border-b flex items-center justify-between gap-6 shrink-0"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setCurrentProject(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            title="All Workspaces"
          >
            <ArrowLeft className="w-4 h-4 opacity-70" />
            <span>CodeSphere</span>
          </button>
          <span className="opacity-30 shrink-0">/</span>
          <span className="text-sm font-medium truncate max-w-[200px]" style={{ color: theme.textMuted }}>
            {currentProject.name}
          </span>
        </div>

        <nav
          className="flex items-center gap-1 p-1 rounded-lg border shrink-0"
          style={{ backgroundColor: theme.bg, borderColor: theme.border }}
          aria-label="Workspace views"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: active ? theme.surfaceAlt : 'transparent',
                  color: active ? theme.text : theme.textMuted,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setShowTerminal((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: showTerminal ? theme.accent : theme.surface,
              borderColor: showTerminal ? theme.accent : theme.border,
              color: showTerminal ? theme.accentText : theme.text,
            }}
          >
            <TermIcon className="w-3.5 h-3.5" />
            <span>Console</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {activeView !== 'settings' && (
          <Sidebar
            files={files}
            activeFileId={activeFileId}
            theme={theme}
            onSelectFile={handleSelectFile}
            onCreateFile={handleCreateFile}
            onCreateFolder={handleCreateFolder}
            onRequestDeleteFile={(file) => setPendingDeleteFile(file)}
            onRequestDeleteFolder={(folderPath) => setPendingDeleteFolder(folderPath)}
          />
        )}

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 flex overflow-hidden min-h-0">
            {activeView === 'editor' && (
              <Editor
                files={files}
                openFileIds={openFileIds}
                activeFileId={activeFileId}
                theme={theme}
                onSelectTab={handleSelectFile}
                onCloseTab={handleCloseTab}
                onUpdateFileContent={handleUpdateFileContent}
              />
            )}

            {activeView === 'preview' && (
              <Preview
                files={files}
                theme={theme}
                onClose={() => setActiveView('editor')}
              />
            )}

            {activeView === 'settings' && (
              <SettingsPanel
                project={currentProject}
                isOwner={isOwner}
                currentUserEmail={user.email || undefined}
                currentTheme={currentTheme}
                theme={theme}
                onThemeChange={setCurrentTheme}
                onUpdateProject={handleUpdateProject}
                onRequestDeleteProject={() => setPendingDeleteWorkspace(true)}
              />
            )}
          </div>

          {showTerminal && (
            <div className="h-56 shrink-0">
              <Terminal
                files={files}
                userEmail={user.email || undefined}
                theme={theme}
                onCreateFile={handleCreateFile}
                onCreateFolder={handleCreateFolder}
                onDeleteFile={handleDeleteFile}
                onClose={() => setShowTerminal(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Delete File Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingDeleteFile)}
        title={`Delete "${pendingDeleteFile?.path ?? ''}"?`}
        description="This file will be permanently removed from the workspace for all collaborators."
        confirmLabel="Delete File"
        loading={isDeleting}
        theme={theme}
        onConfirm={handleConfirmDeleteFile}
        onCancel={() => setPendingDeleteFile(null)}
      />

      {/* Delete Folder Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingDeleteFolder)}
        title={`Delete folder "${pendingDeleteFolder ?? ''}"?`}
        description="This folder and all files inside it will be permanently removed from the workspace."
        confirmLabel="Delete Folder"
        loading={isDeleting}
        theme={theme}
        onConfirm={handleConfirmDeleteFolder}
        onCancel={() => setPendingDeleteFolder(null)}
      />

      {/* Delete Workspace Confirmation Modal */}
      <ConfirmModal
        open={pendingDeleteWorkspace}
        title={`Delete "${currentProject.name}"?`}
        description="This permanently deletes this workspace and all files and folders inside it. This action cannot be undone."
        confirmLabel="Delete Workspace"
        loading={isDeleting}
        theme={theme}
        onConfirm={handleConfirmDeleteCurrentWorkspace}
        onCancel={() => setPendingDeleteWorkspace(false)}
      />

      <ToastContainer toasts={toasts} theme={theme} onDismiss={dismissToast} />
    </div>
  );
}
