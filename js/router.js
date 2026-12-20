// Hash-based routing (#/path) so the app works as static files on any host.

export function getPath() {
  const raw = decodeURIComponent(location.hash.replace(/^#/, ''));
  return raw.startsWith('/') ? raw : '/';
}

export function navigate(path) {
  if (getPath() === path) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = path;
  }
}

export function onRouteChange(listener) {
  window.addEventListener('hashchange', () => listener(getPath()));
}
