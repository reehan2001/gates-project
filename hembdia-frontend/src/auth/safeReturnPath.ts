const HOME = '/';

/** Returns a path inside this app, or home if the value is missing, external or malformed. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return HOME;

  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return HOME;
  }

  // A path starting with "//" would be read as another website.
  if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return HOME;
  return url.pathname + url.search + url.hash;
}
