export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');
export const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === 'true';

/**
 * Prefix root-relative static assets (/fixtures, /workers, /search-index.json) with Next.js basePath
 * so GitHub Pages subpath deployments (https://<user>.github.io/<repo>/) resolve cleanly.
 */
export function withBasePath(assetPath: string): string {
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${BASE_PATH}${normalized}`;
}
