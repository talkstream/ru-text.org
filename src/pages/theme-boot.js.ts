// The theme boot script as a file, for a preview host whose own CSP header forbids inline scripts
// (SITE_PREVIEW=1 builds load it with <script src>). Production keeps it inline: no extra request
// before the first paint.
import { THEME_BOOT } from '../lib/theme';

export const GET = () => new Response(THEME_BOOT, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
