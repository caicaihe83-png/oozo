/**
 * Resolves a public/ asset path against Vite's configured BASE_URL
 * (e.g. "/" in local dev, "/oozo/" in GitHub Pages production builds).
 */
export function resolvePublicAsset(assetPath: string): string {
  if (!assetPath) return '';
  if (/^(https?:|data:|blob:|\/\/)/i.test(assetPath)) {
    return assetPath;
  }

  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  if (normalizedBase !== '/' && assetPath.startsWith(normalizedBase)) {
    return assetPath;
  }

  const cleanPath = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
