import type { APIRoute } from 'astro';
import { SEO } from '../lib/pages';
import { llmsTxt } from '../lib/seo';
import { CHATGPT_CARD, REPO, repoFile } from '../lib/site';
import { PHRASE } from '../lib/copy';
import { manifestVersion } from '../lib/plugin-facts';
import { pluginDir } from '../lib/install-paths';

export const GET: APIRoute = ({ site }) => {
  const text = llmsTxt({
    origin: site?.origin ?? '',
    base: import.meta.env.BASE_URL,
    description: SEO.home.en.description,
    notDetector: 'ru-text does not detect whether a text was written by a machine: it checks and corrects Russian text when you ask, and names the rule behind each edit.',
    phrase: PHRASE,
    version: manifestVersion(pluginDir()),
    repo: REPO,
    chatgptCard: CHATGPT_CARD,
    fileBase: repoFile('').replace(/\/$/, ''),
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
