import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCurrencyCorridors, getFeaturedPairs } from './lib/calc.js';
import {
  renderHomePage,
  renderPlatformCalculatorPage,
  renderComparePage,
  renderCurrencyPage,
  renderChangelogPage,
  renderStaticProsePage,
  renderGuidesHubPage,
  renderGuideArticlePage,
} from './lib/templates.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE || process.env.RENDER || process.env.PORT ? '0.0.0.0' : '127.0.0.1';
const SITE_URL = (process.env.SITE_URL || 'https://feemarginhub.com').replace(/\/$/, '');
const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function loadData() {
  const platformsDoc = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'platforms.json'), 'utf8'));
  const ratesData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'rates.json'), 'utf8'));
  const changelog = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'changelog.json'), 'utf8'));
  const guidesDoc = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'guides.json'), 'utf8'));
  return {
    platforms: platformsDoc.platforms,
    lastVerified: platformsDoc.lastVerified,
    ratesData,
    changelog,
    guides: guidesDoc.guides || [],
  };
}

function send(res, status, contentType, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extraHeaders,
  });
  res.end(body);
}

function buildSitemap({ platforms, ratesData, guides }) {
  const lastMod = ratesData.date || new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0' },
    { loc: `${SITE_URL}/guides`, priority: '0.9' },
    { loc: `${SITE_URL}/changelog`, priority: '0.7' },
    { loc: `${SITE_URL}/about`, priority: '0.6' },
    { loc: `${SITE_URL}/contact`, priority: '0.6' },
    { loc: `${SITE_URL}/privacy`, priority: '0.4' },
    { loc: `${SITE_URL}/terms`, priority: '0.4' },
  ];

  for (const g of guides) {
    urls.push({ loc: `${SITE_URL}/guides/${g.slug}`, priority: '0.85' });
  }

  for (const p of platforms) {
    urls.push({ loc: `${SITE_URL}/calculator/${p.slug}-fee-calculator`, priority: '0.9' });
  }

  for (const [a, b] of getFeaturedPairs()) {
    urls.push({ loc: `${SITE_URL}/compare/${a}-vs-${b}`, priority: '0.8' });
  }

  for (const [from, to] of getCurrencyCorridors()) {
    urls.push({ loc: `${SITE_URL}/currency/${from.toLowerCase()}-to-${to.toLowerCase()}`, priority: '0.8' });
  }

  const entries = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function serveStatic(res, pathname) {
  const trimmed = pathname.replace(/^\/+/, '');
  const safeRel = path.normalize(trimmed).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, safeRel);
  if (!fullPath.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    return false;
  }
  const ext = path.extname(fullPath).toLowerCase();
  send(res, 200, MIME_TYPES[ext] || 'application/octet-stream', fs.readFileSync(fullPath), {
    'Cache-Control': 'public, max-age=3600',
  });
  return true;
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let pathname = reqUrl.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);

  try {
    const data = loadData();
    const { platforms, ratesData, changelog, guides } = data;

    if (pathname === '/api/data') {
      send(res, 200, 'application/json; charset=utf-8', JSON.stringify({ platforms, ratesData }), {
        'Cache-Control': 'public, max-age=300',
      });
      return;
    }

    if (pathname === '/api/health') {
      send(
        res,
        200,
        'application/json; charset=utf-8',
        JSON.stringify({
          status: 'ok',
          platforms: platforms.length,
          guides: guides.length,
          currencies: Object.keys(ratesData.rates).length,
          fxDate: ratesData.date,
        })
      );
      return;
    }

    if (pathname === '/robots.txt') {
      send(res, 200, 'text/plain; charset=utf-8', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
      return;
    }

    if (pathname === '/sitemap.xml') {
      send(res, 200, 'application/xml; charset=utf-8', buildSitemap({ platforms, ratesData, guides }), {
        'Cache-Control': 'public, max-age=3600',
      });
      return;
    }

    if (pathname === '/ads.txt') {
      const pubId = process.env.ADSENSE_PUBLISHER_ID || 'pub-0000000000000000';
      send(res, 200, 'text/plain; charset=utf-8', `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
      return;
    }

    if (pathname === '/') {
      send(res, 200, 'text/html; charset=utf-8', renderHomePage({ platforms, ratesData, siteUrl: SITE_URL }), {
        'Cache-Control': 'public, max-age=300',
      });
      return;
    }

    if (pathname === '/guides') {
      send(res, 200, 'text/html; charset=utf-8', renderGuidesHubPage({ guides, siteUrl: SITE_URL }), {
        'Cache-Control': 'public, max-age=300',
      });
      return;
    }

    const guideMatch = pathname.match(/^\/guides\/([a-z0-9-]+)$/);
    if (guideMatch) {
      const guide = guides.find((g) => g.slug === guideMatch[1]);
      if (guide) {
        send(res, 200, 'text/html; charset=utf-8', renderGuideArticlePage({ guide, guides, siteUrl: SITE_URL }), {
          'Cache-Control': 'public, max-age=300',
        });
        return;
      }
    }

    // /calculator/:slug-fee-calculator
    const calcMatch = pathname.match(/^\/calculator\/([a-z0-9-]+?)(?:-fee-calculator)?$/);
    if (calcMatch) {
      const platform = platforms.find((p) => p.slug === calcMatch[1]);
      if (platform) {
        send(
          res,
          200,
          'text/html; charset=utf-8',
          renderPlatformCalculatorPage({ platform, platforms, ratesData, siteUrl: SITE_URL }),
          { 'Cache-Control': 'public, max-age=300' }
        );
        return;
      }
    }

    // /compare/:slugA-vs-:slugB
    const cmpMatch = pathname.match(/^\/compare\/([a-z0-9-]+)-vs-([a-z0-9-]+)$/);
    if (cmpMatch) {
      const platformA = platforms.find((p) => p.slug === cmpMatch[1]);
      const platformB = platforms.find((p) => p.slug === cmpMatch[2]);
      if (platformA && platformB && platformA.slug !== platformB.slug) {
        send(
          res,
          200,
          'text/html; charset=utf-8',
          renderComparePage({ platformA, platformB, platforms, siteUrl: SITE_URL }),
          { 'Cache-Control': 'public, max-age=300' }
        );
        return;
      }
    }

    // /currency/:from-to-:to
    const fxMatch = pathname.match(/^\/currency\/([a-z]{3})-to-([a-z]{3})$/i);
    if (fxMatch) {
      const from = fxMatch[1].toUpperCase();
      const to = fxMatch[2].toUpperCase();
      if (ratesData.rates[from] && ratesData.rates[to] && from !== to) {
        send(
          res,
          200,
          'text/html; charset=utf-8',
          renderCurrencyPage({ from, to, ratesData, siteUrl: SITE_URL }),
          { 'Cache-Control': 'public, max-age=300' }
        );
        return;
      }
    }

    if (pathname === '/changelog') {
      send(res, 200, 'text/html; charset=utf-8', renderChangelogPage({ changelog, ratesData, siteUrl: SITE_URL }));
      return;
    }

    if (pathname === '/about' || pathname === '/privacy' || pathname === '/terms' || pathname === '/contact') {
      send(
        res,
        200,
        'text/html; charset=utf-8',
        renderStaticProsePage({ page: pathname.slice(1), siteUrl: SITE_URL })
      );
      return;
    }

    if (serveStatic(res, pathname)) return;

    send(
      res,
      404,
      'text/html; charset=utf-8',
      '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:48px;text-align:center;"><h1>404 — Page Not Found</h1><p><a href="/">Back to FeeMarginHub</a></p></body></html>'
    );
  } catch (err) {
    console.error('Server error:', err);
    send(res, 500, 'text/plain; charset=utf-8', 'Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`FeeMarginHub server listening at http://localhost:${PORT}`);
});
