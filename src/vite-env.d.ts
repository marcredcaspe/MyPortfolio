/// <reference types="vite/client" />

/** "owner/repo" — from GITHUB_REPOSITORY in Actions, or your git remote locally. Empty if unknown. */
declare const __GITHUB_REPO__: string;
/** Public URL of the live site from GitHub Pages (Actions only). Empty locally. */
declare const __SITE_URL__: string;
