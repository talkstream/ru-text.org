// JSON-LD of the two home pages: a WebSite in two languages and the skill's source code, one graph. The Russian and the English page name the same
// things by the same ids: the site has one address, the skill is described on each page in its language. The body is escaped so
// that no string can close the <script> block (JSON.stringify leaves < > & as they are).
export const REPO = 'https://github.com/talkstream/ru-text';

// `root` is the absolute URL of the site's home with the deployment base and a trailing slash
// (https://ru-text.org/ in production, https://<owner>.github.io/<repo>/ on a preview).
export function homeGraph(root: string, description: string, locale: 'ru' | 'en' = 'ru'): unknown {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${root}#website`, name: 'ru-text', url: root, inLanguage: ['ru', 'en'] },
      {
        '@type': 'SoftwareSourceCode',
        '@id': `${root}#code`,
        name: 'ru-text',
        description,
        url: locale === 'en' ? `${root}en/` : root,
        codeRepository: REPO,
        license: 'https://opensource.org/licenses/MIT',
        isAccessibleForFree: true,
        inLanguage: 'ru',
        author: { '@type': 'Person', name: 'Arseniy Kamyshev' },
      },
    ],
  };
}

export const jsonLdBody = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
