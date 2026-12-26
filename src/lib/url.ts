// Root-relative URL with the deployment base: links are built by this helper, never by hand.
export const href = (path: string): string => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
