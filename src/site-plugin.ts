import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { applyBrandHtml } from './brand-html';
import { loadPosts, type Post } from './blog';
import { isPageLike, markdownPages, negotiate } from './markdown-pages';
import {
  injectHome,
  renderArticleDocument,
  renderLlms,
  renderRobots,
  renderSectionDocument,
  renderSitemap,
  sitemapPaths,
  type SectionId,
} from './site-html';
import { DAILY_BLENDS } from './daily-line';
import { handleCheckout, handleOrderStatus, handleWebhook } from './stripe-backend';
import { renderBlendDocument, renderCartDocument, renderThanksDocument } from './shop-html';

const SECTIONS: readonly SectionId[] = ['finden', 'create', 'zubehoer', 'blog'];

const REDIRECTS: Record<string, string> = {
  '/entdecken': '/finden',
  '/entdecken.html': '/finden',
  '/blog/cold-brew-flasche': '/blog',
  '/blog/cold-brew-flasche.html': '/blog',
  '/blog/matcha-starterset': '/blog',
  '/blog/matcha-starterset.html': '/blog',
};

const CLEAN: Record<string, string> = {
  '/finden': '/finden.html',
  '/create': '/create.html',
  '/zubehoer': '/zubehoer.html',
  '/blog': '/blog.html',
  '/sitemap.xml': '/sitemap.xml',
  '/robots.txt': '/robots.txt',
  '/llms.txt': '/llms.txt',
  '/warenkorb': '/warenkorb.html',
  '/danke': '/danke.html',
  '/tee/first-light': '/tee/first-light.html',
  '/tee/midday-pause': '/tee/midday-pause.html',
  '/tee/slow-down': '/tee/slow-down.html',
};

function draftsInThisBuild(): boolean {
  return process.env.VERCEL_ENV === 'preview';
}

function normalize(url: string): string {
  const path = url.split('?')[0] ?? '';
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path;
}

export function sitePages(): Plugin {
  let serve = false;
  const postsDir = resolve(process.cwd(), 'content/blog');
  const indexPath = resolve(process.cwd(), 'index.html');
  const source = (): string => readFileSync(indexPath, 'utf8');
  const posts = (): Post[] => loadPosts(postsDir);

  return {
    name: 'site-pages',
    configResolved(config) {
      serve = config.command === 'serve';
    },
    transformIndexHtml(html) {
      if (!html.includes('<!-- blog:list -->')) return html;
      const includeDrafts = serve || draftsInThisBuild();
      return injectHome(html, posts(), includeDrafts);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void serveApi(req, res).then((handled) => {
          if (handled) return;
          const path = normalize(req.url ?? '');
          const redirectTarget = REDIRECTS[path];
          if (redirectTarget) {
            res.statusCode = 308;
            res.setHeader('Location', redirectTarget);
            res.end();
            return;
          }
          if (isPageLike(path)) res.setHeader('Vary', 'Accept');
          const markdown = negotiate(path, headerValue(req.headers.accept), true);
          if (markdown) {
            writeMarkdown(res, markdown.status, markdown.body);
            return;
          }
          const body = routeBody(path, source(), posts(), true, '/src/style.css', '/src/main.ts');
          if (!body) return next();
          res.statusCode = 200;
          res.setHeader('Content-Type', body.type);
          res.end(body.type.startsWith('text/html') ? applyBrandHtml(body.text) : body.text);
        }, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void serveApi(req, res).then((handled) => {
          if (handled) return;
          const url = req.url ?? '';
          const path = normalize(url);
          const redirectTarget = REDIRECTS[path];
          if (redirectTarget) {
            res.statusCode = 308;
            res.setHeader('Location', redirectTarget);
            res.end();
            return;
          }
          if (isPageLike(path)) res.setHeader('Vary', 'Accept');
          const markdown = negotiate(path, headerValue(req.headers.accept), draftsInThisBuild());
          if (markdown) {
            writeMarkdown(res, markdown.status, markdown.body);
            return;
          }
          const query = url.includes('?') ? url.slice(url.indexOf('?')) : '';
          const mapped = CLEAN[path] ?? blogFile(path);
          if (mapped) req.url = `${mapped}${query}`;
          next();
        }, next);
      });
    },
    generateBundle(_options, bundle) {
      const includeDrafts = draftsInThisBuild();
      const allPosts = posts();
      const css = Object.keys(bundle).find((name) => name.endsWith('.css'));
      const entry = Object.entries(bundle).find(([, item]) => {
        return (
          item.type === 'chunk' &&
          item.isEntry &&
          item.facadeModuleId?.replaceAll('\\', '/').endsWith('/index.html')
        );
      });
      if (!css || !entry) this.error('Stil oder Skript fehlt im Build.');
      const styleHref = `/${css}`;
      const scriptHref = `/${entry[0]}`;
      const html = source();
      for (const section of SECTIONS) {
        this.emitFile({
          type: 'asset',
          fileName: section === 'blog' ? 'blog.html' : `${section}.html`,
          source: applyBrandHtml(
            renderSectionDocument({
              sourceHtml: html,
              section,
              posts: allPosts,
              includeDrafts,
              styleHref,
              scriptHref,
            }),
          ),
        });
      }
      for (const post of allPosts) {
        if (post.draft && !includeDrafts) continue;
        this.emitFile({
          type: 'asset',
          fileName: `blog/${post.slug}.html`,
          source: applyBrandHtml(
            renderArticleDocument({
              sourceHtml: html,
              post,
              styleHref,
              scriptHref,
            }),
          ),
        });
      }
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: renderSitemap(sitemapPaths(allPosts)),
      });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: renderRobots() });
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: renderLlms(allPosts) });
      for (const [route, body] of markdownPages(includeDrafts)) {
        const fileName = route === '/' ? 'agent-md/index.md' : `agent-md${route}.md`;
        this.emitFile({ type: 'asset', fileName, source: body });
      }
      this.emitFile({ type: 'asset', fileName: 'agent-md/404.md', source: negotiate('/fehlt', 'text/markdown', includeDrafts)?.body ?? '' });
      for (const blend of DAILY_BLENDS) {
        const page = renderBlendDocument({
          sourceHtml: html,
          slug: blend.id,
          styleHref,
          scriptHref,
        });
        if (!page) this.error(`Sortenseite fehlt: ${blend.id}`);
        this.emitFile({ type: 'asset', fileName: `tee/${blend.id}.html`, source: page! });
      }
      this.emitFile({
        type: 'asset',
        fileName: 'warenkorb.html',
        source: renderCartDocument({ sourceHtml: html, styleHref, scriptHref }),
      });
      this.emitFile({
        type: 'asset',
        fileName: 'danke.html',
        source: renderThanksDocument({ sourceHtml: html, styleHref, scriptHref }),
      });
    },
  };
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

async function serveApi(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const path = normalize(req.url ?? '');
  if (
    path !== '/api/checkout' &&
    path !== '/api/webhook' &&
    path !== '/api/stripe-webhook' &&
    path !== '/api/order-status'
  ) {
    return false;
  }
  const host = req.headers.host ?? '127.0.0.1';
  const method = req.method ?? 'GET';
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }
  const init: RequestInit = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') {
    const raw = await readBody(req);
    if (raw.length > 0) init.body = new Uint8Array(raw);
  }
  const request = new Request(`http://${host}${req.url ?? path}`, init);
  const response =
    path === '/api/checkout'
      ? await handleCheckout(request)
      : path === '/api/order-status'
        ? await handleOrderStatus(request)
        : await handleWebhook(request);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}

function headerValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value.join(',');
  return value ?? null;
}

function writeMarkdown(res: ServerResponse, status: number, body: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Vary', 'Accept');
  res.end(body);
}

function blogFile(path: string): string | null {
  const match = path.match(/^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  return match?.[1] ? `/blog/${match[1]}.html` : null;
}

function routeBody(
  path: string,
  html: string,
  allPosts: Post[],
  includeDrafts: boolean,
  styleHref: string,
  scriptHref: string,
): { type: string; text: string } | null {
  if (path === '/sitemap.xml') {
    return { type: 'application/xml; charset=utf-8', text: renderSitemap(sitemapPaths(allPosts)) };
  }
  if (path === '/robots.txt') return { type: 'text/plain; charset=utf-8', text: renderRobots() };
  if (path === '/llms.txt') return { type: 'text/plain; charset=utf-8', text: renderLlms(allPosts) };
  if (path === '/warenkorb') {
    return {
      type: 'text/html; charset=utf-8',
      text: renderCartDocument({ sourceHtml: html, styleHref, scriptHref }),
    };
  }
  if (path === '/danke') {
    return {
      type: 'text/html; charset=utf-8',
      text: renderThanksDocument({ sourceHtml: html, styleHref, scriptHref }),
    };
  }
  const blendSlug = path.match(/^\/tee\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
  if (blendSlug) {
    const page = renderBlendDocument({ sourceHtml: html, slug: blendSlug, styleHref, scriptHref });
    if (!page) return null;
    return { type: 'text/html; charset=utf-8', text: page };
  }
  const section = SECTIONS.find((item) => `/${item}` === path);
  if (section) {
    return {
      type: 'text/html; charset=utf-8',
      text: renderSectionDocument({
        sourceHtml: html,
        section,
        posts: allPosts,
        includeDrafts,
        styleHref,
        scriptHref,
      }),
    };
  }
  const slug = path.match(/^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
  if (!slug) return null;
  const post = allPosts.find((item) => item.slug === slug);
  if (!post || (post.draft && !includeDrafts)) return null;
  return {
    type: 'text/html; charset=utf-8',
    text: renderArticleDocument({ sourceHtml: html, post, styleHref, scriptHref }),
  };
}
