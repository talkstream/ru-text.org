// Constants shared by pages and endpoints. Relative imports carry the .ts extension so that the node
// test runner can load this file as it is.
import { REPO } from './jsonld.ts';

export { REPO };
/** The one address the site is indexed at; a build for any other address is a preview. */
export const ORIGIN = 'https://ru-text.org';
/** The git ref that links into the plugin repository point at: a release tag once there is one for the build. */
export const PLUGIN_REF = process.env.PLUGIN_REF || 'main';
export const CHATGPT_CARD = 'https://chatgpt.com/plugins/plugins_6a6b66a0142c81918659256b4a12adba';
/** The page of plugins in the visitor's own Claude account: «Add marketplace» is there. */
export const CLAUDE_PLUGINS = 'https://claude.ai/customize/plugins';
/** A file of the plugin repository on GitHub at the ref. */
export const repoFile = (path: string, ref: string = PLUGIN_REF): string => `${REPO}/blob/${ref}/${path}`;
