import { formatDate, visiblePosts, type Post } from './blog';
import { DISCOVER_LISTS, teasForList } from './collections';
import { readPublisher } from './publisher';
import { SITE } from './site-origin';

export { SITE };

export const NAV = [
  { href: '/finden', label: 'Finden' },
  { href: '/entdecken', label: 'Entdecken' },
  { href: '/create', label: 'Create' },
  { href: '/zubehoer', label: 'Zubehör' },
  { href: '/blog', label: 'Blog' },
] as const;

export type SectionId = 'finden' | 'entdecken' | 'create' | 'zubehoer' | 'blog';

export const SECTION_META: Record<SectionId, { title: string; description: string; path: string; label: string }> = {
  finden: {
    title: 'Finden – Teelotse',
    description: 'Tee für den Moment vorschlagen lassen. Sechs Momente, Geschmack nach Wunsch, Koffein. Die Auswahl bleibt im Browser.',
    path: '/finden',
    label: 'Finden',
  },
  entdecken: {
    title: 'Entdecken – Teelotse',
    description: 'Tees nach Anlass: fokussierter Start, Feierabend, nach dem Essen, kalte Tage, nach dem Training, etwas Süßes.',
    path: '/entdecken',
    label: 'Entdecken',
  },
  create: {
    title: 'Create – Teelotse',
    description: 'Create ist eine Vorschau. Bis zu fünf Teesorten, die Anteile bleiben zusammen bei 100 %. Noch ohne Bestellung.',
    path: '/create',
    label: 'Create',
  },
  zubehoer: {
    title: 'Zubehör – Teelotse',
    description: 'Sieb, Kanne, Thermoskanne, Becher und Filter für den Tee im Alltag. Die Kauf-Links sind Werbung.',
    path: '/zubehoer',
    label: 'Zubehör',
  },
  blog: {
    title: 'Blog – Teelotse',
    description: 'Ratgeber zu Wasserkocher, Teekanne, Teedose, Matcha, Sieb und losem Tee, dazu Sencha, Earl Grey und Rooibos.',
    path: '/blog',
    label: 'Blog',
  },
};

const HOME = {
  title: 'Teelotse – Daily Line',
  description: 'Daily Line: First Light, Midday Pause und Slow Down. Dazu der Teefinder nach Moment, Geschmack und Koffein.',
  path: '/',
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function pageUrl(path: string): string {
  if (path === '/') return `${SITE}/`;
  return `${SITE}${path}`;
}

export function jsonLdScript(data: unknown): string {
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function organization(): Record<string, unknown> {
  const facts = readPublisher();
  return {
    '@type': 'Organization',
    name: 'Teelotse',
    description: 'Teelotse ist ein deutscher Teeratgeber mit Teefinder, Zubereitung und Kaufratgebern.',
    url: `${SITE}/`,
    logo: `${SITE}/brand/teelotse-logo-b-icon.svg`,
    email: facts.email,
    contactPoint: {
      '@type': 'ContactPoint',
      email: facts.email,
      contactType: 'customer support',
      availableLanguage: 'de',
    },
  };
}

function teaLists(): Record<string, unknown>[] {
  return DISCOVER_LISTS.map((list) => {
    const entries = teasForList(list);
    return {
      '@type': 'ItemList',
      name: list.title,
      url: `${SITE}/entdecken#liste-${list.id}`,
      numberOfItems: entries.length,
      itemListElement: entries.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.tea.name,
        url: `${SITE}/entdecken#liste-${list.id}`,
      })),
    };
  });
}

export function homeJsonLd(): unknown {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'Teelotse',
        url: `${SITE}/`,
        description: HOME.description,
        inLanguage: 'de',
      },
      organization(),
      ...teaLists(),
    ],
  };
}

export function sectionJsonLd(section: SectionId): unknown {
  const meta = SECTION_META[section];
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl(meta.path),
      inLanguage: 'de',
      isPartOf: { '@type': 'WebSite', name: 'Teelotse', url: `${SITE}/` },
    },
    breadcrumbData([{ name: 'Teelotse', path: '/' }, { name: meta.label, path: meta.path }]),
  ];
  if (section === 'entdecken' || section === 'finden') graph.push(...teaLists());
  if (section === 'zubehoer') {
    graph.push({
      '@type': 'ItemList',
      name: 'Zubehör',
      url: pageUrl('/zubehoer'),
      itemListElement: [
        'Teesieb',
        'Teekanne',
        'Thermoskanne',
        'Teebecher und Teetasse',
        'Teefilter',
        'Wasserkocher',
        'Waage',
        'Bambusbesen',
      ].map((name, index) => ({ '@type': 'ListItem', position: index + 1, name })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function breadcrumbData(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: pageUrl(item.path),
    })),
  };
}

function absolute(path: string): string {
  return `${SITE}${path}`;
}

function howToNode(post: Post): Record<string, unknown> | null {
  if (post.steps.length < 2) return null;
  const node: Record<string, unknown> = {
    '@type': 'HowTo',
    name: post.title,
    description: post.description,
    inLanguage: 'de',
    step: post.steps.map((step, index) => {
      const item: Record<string, unknown> = {
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
        url: `${pageUrl(`/blog/${post.slug}`)}#${step.anchor}`,
      };
      if (step.image) item.image = absolute(step.image);
      return item;
    }),
  };
  if (post.images.length > 0) node.image = post.images.map((image) => absolute(image.src));
  if (post.tools.length > 0) node.tool = post.tools.map((name) => ({ '@type': 'HowToTool', name }));
  if (post.supplies.length > 0) node.supply = post.supplies.map((name) => ({ '@type': 'HowToSupply', name }));
  return node;
}

function faqNode(post: Post): Record<string, unknown> | null {
  if (post.faqs.length === 0) return null;
  return {
    '@type': 'FAQPage',
    inLanguage: 'de',
    mainEntity: post.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function articleJsonLd(post: Post): unknown {
  const posting: Record<string, unknown> = {
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    inLanguage: 'de',
    mainEntityOfPage: pageUrl(`/blog/${post.slug}`),
    author: { '@type': 'Organization', name: 'Teelotse', url: `${SITE}/` },
    publisher: organization(),
  };
  if (post.updated) posting.dateModified = post.updated;
  if (post.images[0]) posting.image = absolute(post.images[0].src);
  const graph: Record<string, unknown>[] = [
    posting,
    breadcrumbData([
      { name: 'Teelotse', path: '/' },
      { name: 'Blog', path: '/blog' },
      { name: post.title, path: `/blog/${post.slug}` },
    ]),
  ];
  const howTo = howToNode(post);
  const faq = faqNode(post);
  if (howTo) graph.push(howTo);
  if (faq) graph.push(faq);
  return { '@context': 'https://schema.org', '@graph': graph };
}

export type ShareImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
};

const LIGHTHOUSE_IMAGE: ShareImage = {
  url: 'https://teelotse.de/hero/leuchtturm-1120.webp',
  alt: 'Zeichnung eines Leuchtturms auf einer Klippe, im Hintergrund Berge.',
  width: 1120,
  height: 511,
};

export function renderHead(options: {
  title: string;
  description: string;
  path: string;
  styleHref: string;
  jsonLd?: unknown;
  robots?: string;
  ogType?: string;
  image?: ShareImage;
  published?: string;
  modified?: string;
}): string {
  const url = pageUrl(options.path);
  const robots = options.robots ?? 'index, follow';
  const image = options.image ?? LIGHTHOUSE_IMAGE;
  const json = options.jsonLd ? `\n  ${jsonLdScript(options.jsonLd)}` : '';
  const published = options.ogType === 'article' && options.published
    ? `\n  <meta property="article:published_time" content="${escapeHtml(options.published)}">`
    : '';
  const modified = published && options.modified
    ? `\n  <meta property="article:modified_time" content="${escapeHtml(options.modified)}">`
    : '';
  return `  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(options.title)}</title>
  <meta name="description" content="${escapeHtml(options.description)}">
  <link rel="canonical" href="${escapeHtml(url)}">
  <meta name="robots" content="${escapeHtml(robots)}">
  <meta property="og:type" content="${escapeHtml(options.ogType ?? 'website')}">
  <meta property="og:site_name" content="Teelotse">
  <meta property="og:locale" content="de_DE">
  <meta property="og:title" content="${escapeHtml(options.title)}">
  <meta property="og:description" content="${escapeHtml(options.description)}">
  <meta property="og:url" content="${escapeHtml(url)}">
  <meta property="og:image" content="${escapeHtml(image.url)}">
  <meta property="og:image:alt" content="${escapeHtml(image.alt)}">
  <meta property="og:image:width" content="${image.width}">
  <meta property="og:image:height" content="${image.height}">${published}${modified}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(options.title)}">
  <meta name="twitter:description" content="${escapeHtml(options.description)}">
  <meta name="twitter:image" content="${escapeHtml(image.url)}">
  <meta name="theme-color" content="#FFFCF5">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">${json}
  <link rel="stylesheet" href="${escapeHtml(options.styleHref)}">`;
}

export function sliceMarked(html: string, name: string): string {
  const start = `<!-- ${name} -->`;
  const end = `<!-- /${name} -->`;
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < from) throw new Error(`Marker fehlt: ${name}`);
  return html.slice(from + start.length, to).trim();
}

export function replaceMarked(html: string, name: string, replacement: string): string {
  const start = `<!-- ${name} -->`;
  const end = `<!-- /${name} -->`;
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < from) throw new Error(`Marker fehlt: ${name}`);
  return `${html.slice(0, from)}${replacement}${html.slice(to + end.length)}`;
}

export function renderBlogList(posts: readonly Post[], includeDrafts: boolean): string {
  const visible = visiblePosts(posts, includeDrafts);
  if (visible.length === 0) {
    return '<p class="hint">Veröffentlichte Beiträge erscheinen hier.</p>';
  }
  const cards = visible
    .map((post) => {
      const flag = post.draft ? '\n            <p class="draft-flag">Entwurf</p>' : '';
      return `          <a class="blog-card" href="/blog/${escapeHtml(post.slug)}">
            <p class="blog-date"><time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time></p>${flag}
            <h3>${escapeHtml(post.title)}</h3>
            <p>${escapeHtml(post.description)}</p>
          </a>`;
    })
    .join('\n');
  return `<div class="blog-list">\n${cards}\n          </div>`;
}

function blogTileMedia(post: Post): string {
  const image = post.images[0];
  if (!image) return '';
  const base = image.src.replace(/-1280\.webp$/, '');
  const sizes = '(min-width: 900px) 32vw, (min-width: 640px) 46vw, calc(100vw - 2.5rem)';
  return `<span class="blog-card-media"><picture><source type="image/avif" srcset="${base}-640.avif 640w, ${base}-1280.avif 1280w" sizes="${sizes}"><source type="image/webp" srcset="${base}-640.webp 640w, ${base}-1280.webp 1280w" sizes="${sizes}"><img src="${escapeHtml(image.src)}" alt="" width="${image.width}" height="${image.height}" loading="lazy" decoding="async"></picture></span>\n            `;
}

/** Übersicht und Startseiten-Blog: nur Bild und Überschrift, für jeden Beitrag gleich. */
export function renderBlogTiles(posts: readonly Post[], includeDrafts: boolean): string {
  const visible = visiblePosts(posts, includeDrafts);
  if (visible.length === 0) {
    return '<p class="hint">Veröffentlichte Beiträge erscheinen hier.</p>';
  }
  const cards = visible
    .map((post) => {
      const flag = post.draft ? '\n            <p class="draft-flag">Entwurf</p>' : '';
      return `          <a class="blog-card" href="/blog/${escapeHtml(post.slug)}">
            ${blogTileMedia(post)}<span class="blog-card-copy">${flag}
            <h3>${escapeHtml(post.title)}</h3>
            </span>
          </a>`;
    })
    .join('\n');
  return `<div class="blog-list">\n${cards}\n          </div>`;
}

export function injectHome(html: string, posts: readonly Post[], includeDrafts: boolean): string {
  const withBlog = replaceMarked(html, 'blog:list', renderBlogTiles(posts, includeDrafts));
  return withBlog.replace('<!-- jsonld:home -->', jsonLdScript(homeJsonLd()));
}

function takeLeadFigure(html: string): { hero: string; rest: string } {
  const start = html.indexOf('<figure class="post-figure">');
  if (start < 0) return { hero: '', rest: html };
  const end = html.indexOf('</figure>', start);
  if (end < 0) return { hero: '', rest: html };
  const figure = html.slice(start, end + '</figure>'.length);
  const hero = figure.replace('class="post-figure"', 'class="post-figure post-hero"');
  const rest = `${html.slice(0, start)}${html.slice(end + '</figure>'.length)}`.replace(/^\n+/, '');
  return { hero, rest };
}

function markCurrent(headerHtml: string, path: string): string {
  const href = `href="${path}"`;
  if (!headerHtml.includes(href)) return headerHtml;
  return headerHtml.replace(href, `${href} aria-current="page"`);
}

function promoteFirstHeading(sectionHtml: string): string {
  return sectionHtml.replace('<h2 ', '<h1 ').replace('</h2>', '</h1>');
}

function crumbs(items: { name: string; path?: string }[]): string {
  const parts = items
    .map((item, index) => {
      const last = index === items.length - 1;
      if (last || !item.path) return `<li aria-current="page">${escapeHtml(item.name)}</li>`;
      return `<li><a href="${escapeHtml(item.path)}">${escapeHtml(item.name)}</a></li>`;
    })
    .join('');
  return `<nav class="crumbs wrap" aria-label="Brotkrumen"><ol>${parts}</ol></nav>`;
}

function documentHtml(options: {
  head: string;
  header: string;
  main: string;
  footer: string;
  scriptHref: string;
}): string {
  return `<!DOCTYPE html>
<html lang="de">
<head>
${options.head}
</head>
<body>
  <a class="skip" href="#inhalt">Zum Inhalt</a>
  ${options.header}
  <main id="inhalt" class="page">
    ${options.main}
  </main>
  ${options.footer}
  <script type="module" src="${escapeHtml(options.scriptHref)}"></script>
</body>
</html>
`;
}

export function renderSectionDocument(options: {
  sourceHtml: string;
  section: SectionId;
  posts: readonly Post[];
  includeDrafts: boolean;
  styleHref: string;
  scriptHref: string;
}): string {
  const meta = SECTION_META[options.section];
  const sourceHtml = options.section === 'blog'
    ? replaceMarked(options.sourceHtml, 'blog:list', renderBlogTiles(options.posts, options.includeDrafts))
    : options.sourceHtml;
  const prepared = options.section === 'blog'
    ? sourceHtml
    : injectHome(sourceHtml, options.posts, options.includeDrafts);
  const header = markCurrent(sliceMarked(prepared, 'chrome:header'), meta.path);
  const footer = sliceMarked(prepared, 'chrome:footer');
  const sectionHtml = promoteFirstHeading(sliceMarked(prepared, `section:${options.section}`));
  const affiliateNote =
    options.section === 'finden' || options.section === 'entdecken' || options.section === 'zubehoer'
      ? '\n    <p class="visually-hidden" id="affiliate-hinweis">Amazon-Partnerlink zu einem externen Shop.</p>'
      : '';
  const main = `${crumbs([
    { name: 'Teelotse', path: '/' },
    { name: meta.label },
  ])}
    ${sectionHtml}${affiliateNote}`;
  return documentHtml({
    head: renderHead({
      title: meta.title,
      description: meta.description,
      path: meta.path,
      styleHref: options.styleHref,
      jsonLd: sectionJsonLd(options.section),
    }),
    header,
    main,
    footer,
    scriptHref: options.scriptHref,
  });
}

export function renderArticleDocument(options: {
  sourceHtml: string;
  post: Post;
  styleHref: string;
  scriptHref: string;
}): string {
  const header = markCurrent(sliceMarked(options.sourceHtml, 'chrome:header'), '/blog');
  const footer = sliceMarked(options.sourceHtml, 'chrome:footer');
  const flag = options.post.draft ? '\n      <p class="draft-flag">Entwurf</p>' : '';
  const updated = options.post.updated
    ? `\n      <p class="blog-date">Aktualisiert am <time datetime="${escapeHtml(options.post.updated)}">${escapeHtml(formatDate(options.post.updated))}</time></p>`
    : '';
  const { hero, rest } = takeLeadFigure(options.post.bodyHtml);
  const main = `${crumbs([
    { name: 'Teelotse', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: options.post.title },
  ])}
    <article class="article">
      ${hero}
      <div class="wrap prose article-copy">
      <p class="eyebrow">Blog</p>${flag}
      <h1>${escapeHtml(options.post.title)}</h1>
      <p class="blog-date"><time datetime="${escapeHtml(options.post.date)}">${escapeHtml(formatDate(options.post.date))}</time></p>${updated}
      <p class="area-lead">${escapeHtml(options.post.description)}</p>
      ${rest}
      </div>
    </article>
    <p class="visually-hidden" id="affiliate-hinweis">Amazon-Partnerlink zu einem externen Shop.</p>`;
  const lead = options.post.images[0];
  return documentHtml({
    head: renderHead({
      title: `${options.post.title} – Teelotse`,
      description: options.post.description,
      path: `/blog/${options.post.slug}`,
      styleHref: options.styleHref,
      jsonLd: articleJsonLd(options.post),
      robots: options.post.draft ? 'noindex, follow' : 'index, follow',
      ogType: 'article',
      published: options.post.date,
      ...(options.post.updated ? { modified: options.post.updated } : {}),
      ...(lead
        ? {
            image: {
              url: `${SITE}${lead.src}`,
              alt: lead.alt,
              width: lead.width,
              height: lead.height,
            },
          }
        : {}),
    }),
    header,
    main,
    footer,
    scriptHref: options.scriptHref,
  });
}

export function sitemapPaths(posts: readonly Post[]): string[] {
  const paths = [
    '/',
    ...NAV.map((item) => item.href),
    '/tee/first-light',
    '/tee/midday-pause',
    '/tee/slow-down',
    '/ueber-uns',
    '/impressum',
    '/datenschutz',
    '/kontakt',
  ];
  for (const post of visiblePosts(posts, false)) paths.push(`/blog/${post.slug}`);
  return paths;
}

export function renderSitemap(paths: readonly string[]): string {
  const urls = paths.map((path) => `  <url><loc>${escapeHtml(pageUrl(path))}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function renderRobots(): string {
  return `User-agent: *
Allow: /
Disallow: /go/

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: GoogleOther
Allow: /

User-agent: Bingbot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Amazonbot
Allow: /

User-agent: Applebot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: CCBot
Allow: /

User-agent: Bytespider
Allow: /

Disallow: /agent-md/

Sitemap: ${SITE}/sitemap.xml
`;
}

const LLMS_PAGES: readonly { label: string; path: string; line?: string }[] = [
  { label: 'Start', path: '/', line: 'Tee nach Moment, Geschmack und Koffein, dazu Listen, Zubehör und Blog.' },
  { label: 'Finden', path: '/finden', line: 'Ein bis drei Sorten aus Moment, Geschmack und Koffein.' },
  { label: 'Entdecken', path: '/entdecken', line: 'Dieselben Tees in Listen nach Anlass.' },
  { label: 'Create', path: '/create' },
  { label: 'Zubehör', path: '/zubehoer', line: 'Kanne, Sieb, Wasserkocher und weiteres Gerät, Shop-Links als Werbung.' },
  { label: 'Blog', path: '/blog', line: 'Ratgeber zu Zubereitung, Sorten und Zubehör.' },
  { label: 'Über uns', path: '/ueber-uns', line: 'Wer die Seite führt und wie die Empfehlungen entstehen.' },
  { label: 'Impressum', path: '/impressum' },
  { label: 'Datenschutz', path: '/datenschutz' },
  { label: 'Kontakt', path: '/kontakt', line: 'E-Mail für Fragen zur Website.' },
];

function llmsLink(label: string, path: string, line?: string): string {
  const item = `- [${label}](${SITE}${path})`;
  return line ? `${item}: ${line}` : item;
}

export function renderLlms(posts: readonly Post[] = []): string {
  const articles = visiblePosts(posts, false)
    .map((post) => llmsLink(post.title, `/blog/${post.slug}`, post.description))
    .join('\n');
  const articleBlock = articles.length > 0 ? `\n## Beiträge\n\n${articles}\n` : '';
  const pages = LLMS_PAGES.map((page) => llmsLink(page.label, page.path, page.line)).join('\n');
  return `# Teelotse

Teelotse ist eine Website für Tee nach Moment, Geschmack und Koffein. Sie schlägt aus einem festen Satz gängiger Tees ein bis drei Sorten vor und listet Tees nach Anlass. Create ist eine Vorschau zum Zusammenstellen, noch ohne Bestellung. Zubehör verlinkt auf Shop-Suchen und ist als Werbung gekennzeichnet. Es gibt keine eigenen Produkte. Die Texte bleiben bei Geschmack, Aroma, Temperatur, Moment, Herkunft und Zubereitung.

## Wann teelotse nutzen

Teelotse passt, wenn ein Tee nach Geschmack, Moment oder Koffein gesucht wird, wenn die Zubereitung einer Sorte gebraucht wird (Temperatur, Ziehzeit und Menge je Tee) oder wenn ein Kaufratgeber zu Tee-Zubehör gesucht wird.

So lässt sich die Website nutzen:

- Die Seiten: Start, Finden, Entdecken, Create, Zubehör, Blog, Über uns und Kontakt. Beiträge liegen unter Blog.
- Dieselbe Adresse liefert eine Markdown-Fassung, wenn die Anfrage \`Accept: text/markdown\` sendet. Der Typ ist \`text/markdown; charset=utf-8\`. Die Antwort trägt \`Vary: Accept\`, auch die HTML-Fassung dieser Seiten.
- Im Browser stehen lesende WebMCP-Werkzeuge bereit, sobald \`navigator.modelContext\` vorhanden ist: \`tee_finden\`, \`zubereitung_abrufen\` und \`ratgeber_suchen\`. Sie lesen nur, speichern nichts und brauchen kein Konto.

Wofür Teelotse nicht gedacht ist: keine Beratung zu Gesundheit und keine Heilaussagen.

## Seiten

${pages}
${articleBlock}`;
}
