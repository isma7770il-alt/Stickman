// The project currently open in the studio. Its id is remembered between visits.

const STORAGE_KEY = 'stickman.currentProjectId';

let currentProject = null;
const listeners = new Set();

export function getCurrentProject() {
  return currentProject;
}

export function setCurrentProject(project) {
  currentProject = project ?? null;
  try {
    if (currentProject) localStorage.setItem(STORAGE_KEY, currentProject.id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage can be unavailable (for example, strict privacy settings).
  }
  for (const listener of listeners) listener(currentProject);
}

export function getStoredProjectId() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function onProjectChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
