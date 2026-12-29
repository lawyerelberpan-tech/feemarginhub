import {
  calculateForward,
  formatMoney,
  getCurrencyCorridors,
  getFeaturedPairs,
} from './calc.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderAdUnit() {
  const pubId = process.env.ADSENSE_PUBLISHER_ID;
  if (!pubId || pubId === 'pub-0000000000000000') return '';
  return `<div class="ad-unit-live" aria-label="Advertisement"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-${esc(pubId)}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
}

function layout({ title, description, canonicalPath, activeNav, siteUrl, schemaJson, ogImage, body }) {
  const canonical = `${siteUrl}${canonicalPath}`;
  const shareImg = `${siteUrl}${ogImage || '/images/hero-studio.jpg'}`;
  const gtmId = process.env.GTM_ID || 'GTM-WTGXBZ2D';
  const schemaTag = schemaJson
    ? `<script type="application/ld+json">${JSON.stringify(schemaJson)}</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${esc(gtmId)}');</script>
  <!-- End Google Tag Manager -->
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/images/app-icon.jpg" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(shareImg)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="/styles.css" />
  ${schemaTag}
</head>
<body>
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${esc(gtmId)}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->
  <header class="site-header">
    <div class="header-inner">
      <a href="/" class="brand">
        <span class="brand-mark">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
        </span>
        <span>FeeMarginHub</span>
      </a>
      <nav class="site-nav" aria-label="Main navigation">
        <a href="/" class="${activeNav === 'home' ? 'active' : ''}">Calculator</a>
        <a href="/compare/etsy-vs-shopify" class="${activeNav === 'compare' ? 'active' : ''}">Compare</a>
        <a href="/currency/usd-to-eur" class="${activeNav === 'currency' ? 'active' : ''}">FX Payouts</a>
        <a href="/guides" class="${activeNav === 'guides' ? 'active' : ''}">Guides</a>
        <a href="/about" class="${activeNav === 'about' ? 'active' : ''}">About</a>
      </nav>
    </div>
  </header>

  <main>
    ${body}
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <div>&copy; 2026 FeeMarginHub. Independent seller profit &amp; fee estimator.</div>
      <div class="footer-links">
        <a href="/">Calculator</a>
        <a href="/guides">Guides</a>
        <a href="/compare/etsy-vs-shopify">Compare</a>
        <a href="/currency/usd-to-eur">FX Payouts</a>
        <a href="/changelog">Updates</a>
        <a href="/about">About</a>
        <a href="/contact">Contact</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
      </div>
    </div>
  </footer>

  <script src="/app.js"></script>
</body>
</html>`;
}

function renderCalculatorWidget({ defaultPlatformSlug, platforms, ratesData }) {
  const quickSlugs = ['etsy', 'shopify', 'amazon-fba', 'ebay', 'tiktok-shop', 'stripe', 'paypal', 'upwork'];
  const quickPills = quickSlugs
    .map((slug) => platforms.find((p) => p.slug === slug))
    .filter(Boolean)
    .map(
      (p) => `
      <button type="button" class="platform-pill${p.slug === defaultPlatformSlug ? ' active' : ''}" data-slug="${esc(p.slug)}">
        <span class="brand-dot" style="background:${esc(p.color || '#0f766e')}"></span>
        <span>${esc(p.name.replace(' (Basic)', ''))}</span>
      </button>`
    )
    .join('');

  const options = platforms
    .map(
      (p) =>
        `<option value="${esc(p.slug)}"${p.slug === defaultPlatformSlug ? ' selected' : ''}>${esc(p.name)} — ${esc(p.category)}</option>`
    )
    .join('');

  const currencyList = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN', 'CNY', 'SGD', 'INR', 'KRW'];
  const currencyOptions = currencyList
    .filter((c) => ratesData.rates[c])
    .map((c) => `<option value="${c}">${c}</option>`)
    .join('');

  return `
  <section class="workspace-card calc-shell" data-default-platform="${esc(defaultPlatformSlug)}">
    <div class="workspace-bar">
      <div class="platform-strip" role="group" aria-label="Quick select platform">
        ${quickPills}
      </div>
      <div class="bar-controls">
        <select id="mp-platform" class="compact-select" aria-label="All 14 platforms">${options}</select>
        <select id="mp-currency" class="compact-select mono" aria-label="Currency">${currencyOptions}</select>
      </div>
    </div>

    <div class="calc-grid">
      <div class="input-pane">
        <div class="mode-tabs" role="tablist" aria-label="Calculation mode">
          <button type="button" class="mode-tab active" data-mode="forward" role="tab" aria-selected="true">Net Profit</button>
          <button type="button" class="mode-tab" data-mode="reverse" role="tab" aria-selected="false">Reverse Price Finder</button>
        </div>

        <div class="preset-bar" aria-label="Quick example presets">
          <span class="preset-label">Presets:</span>
          <button type="button" class="preset-chip active" data-preset="craft">Handmade $49</button>
          <button type="button" class="preset-chip" data-preset="apparel">Apparel $78</button>
          <button type="button" class="preset-chip" data-preset="tech">Gadget $199</button>
          <button type="button" class="preset-chip" data-preset="freelance">Gig $500</button>
        </div>

        <div class="field-row-2">
          <div class="field">
            <label for="mp-sale-price" id="label-primary-input">Selling Price</label>
            <div class="input-affix">
              <span class="affix-sym" data-currency-sym>$</span>
              <input id="mp-sale-price" type="number" min="0" step="1" value="49" />
            </div>
          </div>
          <div class="field">
            <label for="mp-ship-charged">Buyer Shipping</label>
            <div class="input-affix">
              <span class="affix-sym" data-currency-sym>$</span>
              <input id="mp-ship-charged" type="number" min="0" step="0.5" value="6" />
            </div>
          </div>
        </div>

        <div class="field-row-2">
          <div class="field">
            <label for="mp-item-cost">Product Cost</label>
            <div class="input-affix">
              <span class="affix-sym" data-currency-sym>$</span>
              <input id="mp-item-cost" type="number" min="0" step="0.5" value="14" />
            </div>
          </div>
          <div class="field">
            <label for="mp-ship-cost">Shipping Cost</label>
            <div class="input-affix">
              <span class="affix-sym" data-currency-sym>$</span>
              <input id="mp-ship-cost" type="number" min="0" step="0.5" value="5.5" />
            </div>
          </div>
        </div>

        <div class="slider-box">
          <div class="field-header">
            <label for="mp-ad-pct">Ads / Affiliate Commission</label>
            <span id="mp-ad-val" class="slider-pill mono">0%</span>
          </div>
          <input id="mp-ad-pct" type="range" min="0" max="40" step="1" value="0" />
        </div>

        <label class="toggle-tile" for="mp-intl">
          <div>
            <strong>International Buyer</strong>
            <small>Include cross-border card &amp; FX markup</small>
          </div>
          <input id="mp-intl" type="checkbox" class="toggle-check" />
        </label>
      </div>

      <div class="visual-pane">
        <div class="visual-top">
          <div class="donut-box" aria-label="Revenue breakdown donut chart">
            <svg viewBox="0 0 180 180" class="donut-svg">
              <circle class="donut-track" cx="90" cy="90" r="70" />
              <circle id="seg-cost" class="donut-seg seg-cost" cx="90" cy="90" r="70" />
              <circle id="seg-ads" class="donut-seg seg-ads" cx="90" cy="90" r="70" />
              <circle id="seg-fees" class="donut-seg seg-fees" cx="90" cy="90" r="70" />
              <circle id="seg-profit" class="donut-seg seg-profit" cx="90" cy="90" r="70" />
            </svg>
            <div class="donut-center">
              <span id="mp-donut-sub" class="donut-sub">MARGIN</span>
              <strong id="mp-margin-pct" class="donut-big mono">0%</strong>
            </div>
          </div>

          <div class="hero-metrics">
            <div id="mp-hero-label" class="metric-eyebrow">Estimated Net Profit</div>
            <div id="mp-hero-value" class="metric-huge mono">$0.00</div>
            <div id="mp-hero-sub" class="metric-caption">Calculating...</div>

            <div class="kpi-row">
              <div class="kpi-chip">
                <span>ROI</span>
                <strong id="mp-roi-pct" class="mono">0%</strong>
              </div>
              <div class="kpi-chip">
                <span>Effective Fee</span>
                <strong id="mp-fee-pct" class="mono">0.0%</strong>
              </div>
            </div>
          </div>
        </div>

        <div id="mp-legend-grid" class="legend-grid"></div>

        <div id="mp-breakdown-rows" class="breakdown-compact"></div>

        <div id="mp-hidden-note" class="insight-strip"></div>

        <div class="action-bar">
          <button type="button" id="mp-copy-btn" class="btn-ghost">Copy Breakdown</button>
          <a id="mp-compare-link" href="/compare/etsy-vs-shopify" class="btn-inline-link">Compare vs Shopify &rarr;</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderHomePage({ platforms, ratesData, siteUrl }) {
  const sampleInput = { salePrice: 49, shippingCharged: 6, itemCost: 14, shippingCost: 5.5, adSpendPct: 0 };
  const initialRanked = platforms
    .map((p) => ({ p, res: calculateForward(p, sampleInput) }))
    .sort((a, b) => b.res.netProfit - a.res.netProfit);

  const maxProfit = Math.max(...initialRanked.map((x) => x.res.netProfit), 1);

  const ssrLeaderboard = initialRanked
    .map(({ p, res }, idx) => {
      const pct = Math.max(4, Math.round((Math.max(0, res.netProfit) / maxProfit) * 100));
      return `
        <div class="lb-row${idx === 0 ? ' top-pick' : ''}">
          <div class="lb-name">
            <span class="brand-dot" style="background:${esc(p.color || '#0f766e')}"></span>
            <a href="/calculator/${esc(p.slug)}-fee-calculator">${esc(p.name)}</a>
            ${idx === 0 ? '<span class="winner-tag">Highest Profit</span>' : ''}
          </div>
          <div class="lb-bar-wrap">
            <div class="lb-bar-fill" style="width:${pct}%"></div>
          </div>
          <div class="lb-stats">
            <strong class="mono">${formatMoney(res.netProfit)}</strong>
            <span class="lb-fee mono">-${res.effectiveFeePct.toFixed(1)}% fee</span>
          </div>
        </div>`;
    })
    .join('');

  const directoryCards = platforms
    .map(
      (p) => `
      <a class="dir-card" href="/calculator/${esc(p.slug)}-fee-calculator">
        <div class="dir-top">
          <span class="dir-brand">
            <span class="brand-dot" style="background:${esc(p.color || '#0f766e')}"></span>
            <strong>${esc(p.name)}</strong>
          </span>
          <span class="cat-tag">${esc(p.category)}</span>
        </div>
        <div class="dir-fee mono">${esc(p.feeSummary)}</div>
      </a>`
    )
    .join('');

  const compareLinks = getFeaturedPairs()
    .slice(0, 12)
    .map(([a, b]) => {
      const pa = platforms.find((x) => x.slug === a);
      const pb = platforms.find((x) => x.slug === b);
      if (!pa || !pb) return '';
      return `<a class="chip" href="/compare/${esc(a)}-vs-${esc(b)}">${esc(pa.name.replace(' (Basic)', ''))} vs ${esc(pb.name.replace(' (Basic)', ''))}</a>`;
    })
    .join('');

  const fxLinks = getCurrencyCorridors()
    .slice(0, 12)
    .map(
      ([from, to]) =>
        `<a class="chip" href="/currency/${from.toLowerCase()}-to-${to.toLowerCase()}">${from} &rarr; ${to}</a>`
    )
    .join('');

  const body = `
    <div class="hero-band">
      <div class="container">
        <div class="hero-split">
          <div class="hero-copy">
            <h1>Know your exact profit before you list.</h1>
            <p>Visual fee breakdown, reverse target pricing, and live ECB exchange rates across 14 selling &amp; freelance platforms.</p>
            <div class="hero-actions">
              <a href="#calculator" class="btn-primary">Start Calculating</a>
              <a href="/compare/etsy-vs-shopify" class="btn-ghost">Compare Platforms</a>
            </div>
            <div class="hero-trust">
              <span><strong>14</strong> Platforms</span>
              <span><strong>23</strong> Currencies</span>
              <span><strong>Daily</strong> ECB FX Sync</span>
            </div>
          </div>
          <div class="hero-media">
            <img src="/images/hero-studio.jpg" alt="Modern e-commerce seller workspace with shipping parcels and laptop" loading="eager" />
            <div class="hero-float-card">
              <div class="float-label">Sample $49 Order · Shopify</div>
              <div class="float-val mono">+$27.78 Net Profit</div>
              <div class="float-sub">50.5% margin after fees &amp; shipping</div>
            </div>
          </div>
        </div>

        <div id="calculator">
          ${renderCalculatorWidget({
            defaultPlatformSlug: 'etsy',
            platforms,
            ratesData,
          })}
        </div>
      </div>
    </div>

    <div class="container">
      ${renderAdUnit()}

      <section class="section-block">
        <div class="section-head-row">
          <div>
            <h2 class="section-heading">Where You Keep the Most Profit</h2>
            <p class="section-sub">Your exact item ranked live across all 14 platforms.</p>
          </div>
          <span class="meta-pill">ECB Rates · ${esc(ratesData.date)}</span>
        </div>
        <div class="leaderboard-card" id="mp-leaderboard">
          ${ssrLeaderboard}
        </div>
      </section>

      <section class="section-block two-col">
        <a class="photo-feature-card" href="/compare/etsy-vs-shopify">
          <div class="photo-wrap">
            <img src="/images/sellers-studio.jpg" alt="Handmade linen and ceramic products ready for shipping" loading="lazy" />
          </div>
          <div class="photo-body">
            <span class="photo-kicker">Marketplace Comparisons</span>
            <h3>Etsy vs. Shopify vs. Amazon FBA</h3>
            <p>See how much commission you save per order and per year as your shop scales from 25 to 1,000 monthly orders.</p>
            <span class="photo-cta">Compare fees side-by-side &rarr;</span>
          </div>
        </a>

        <a class="photo-feature-card" href="/currency/usd-to-eur">
          <div class="photo-wrap">
            <img src="/images/global-payouts.jpg" alt="Minimalist 3D illustration of global currency tokens and payment card" loading="lazy" />
          </div>
          <div class="photo-body">
            <span class="photo-kicker">Cross-Border FX Payouts</span>
            <h3>Stop Losing 3.5% to Hidden FX Spreads</h3>
            <p>Compare live European Central Bank mid-market rates against PayPal, Stripe, and Wise across 24 currency corridors.</p>
            <span class="photo-cta">Check live FX spreads &rarr;</span>
          </div>
        </a>
      </section>

      <section class="section-block">
        <h2 class="section-heading">All Platform Calculators</h2>
        <p class="section-sub">Open a dedicated calculator with fee schedules and hidden cost alerts.</p>
        <div class="dir-grid">${directoryCards}</div>
      </section>

      <section class="section-block two-col">
        <div class="soft-card">
          <h2 class="card-title">Head-to-Head Comparisons</h2>
          <p class="card-sub">Compare fees and annual savings side-by-side.</p>
          <div class="chip-wrap">${compareLinks}</div>
        </div>
        <div class="soft-card">
          <h2 class="card-title">Cross-Border FX Payouts</h2>
          <p class="card-sub">Spot PayPal, Stripe, and Wise conversion spreads.</p>
          <div class="chip-wrap">${fxLinks}</div>
        </div>
      </section>

      <section class="section-block">
        <h2 class="section-heading">Quick Answers</h2>
        <div class="faq-list">
          <details class="faq-item">
            <summary>How does Reverse Price Finder work?</summary>
            <p>Enter the exact profit you want to take home (for example, $25 per order). FeeMarginHub solves for platform commissions, payment fees, shipping, cost of goods, and ad spend to give you the exact retail price to set.</p>
          </details>
          <details class="faq-item">
            <summary>Which platform has the lowest seller fees?</summary>
            <p>For your own store traffic, Shopify Basic (with Shopify Payments) and Stripe charge 2.9% + $0.30 with 0% marketplace commission. Among marketplaces, Depop (3.3% + $0.45 in US/UK) and TikTok Shop (6%) have the lowest base fees.</p>
          </details>
          <details class="faq-item">
            <summary>How fresh are the currency conversion rates?</summary>
            <p>Exchange rates sync automatically every weekday from official European Central Bank (ECB) reference data via the Frankfurter API.</p>
          </details>
        </div>
      </section>
    </div>
  `;

  return layout({
    title: 'FeeMarginHub — Visual Seller Fee & Reverse Profit Calculator (2026)',
    description:
      'Interactive profit calculator, visual fee breakdown chart, and reverse pricing tool for Etsy, Shopify, Amazon FBA, eBay, TikTok Shop, Stripe, PayPal, and Upwork.',
    canonicalPath: '/',
    activeNav: 'home',
    siteUrl,
    schemaJson: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'FeeMarginHub Seller Fee & Profit Calculator',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    body,
  });
}

export function renderPlatformCalculatorPage({ platform, platforms, ratesData, siteUrl }) {
  const samplePrices = [15, 25, 50, 100, 250, 500];
  const refRows = samplePrices
    .map((price) => {
      const r = calculateForward(platform, {
        salePrice: price,
        shippingCharged: 0,
        itemCost: 0,
        shippingCost: 0,
        adSpendPct: 0,
      });
      return `
        <tr>
          <td class="num"><strong>${formatMoney(price)}</strong></td>
          <td class="num">${formatMoney(r.platformFee)}</td>
          <td class="num">${formatMoney(r.paymentFee)}</td>
          <td class="num">${formatMoney(r.totalFees)}</td>
          <td class="num">${r.effectiveFeePct.toFixed(1)}%</td>
          <td class="num"><strong class="accent-text">${formatMoney(price - r.totalFees)}</strong></td>
        </tr>`;
    })
    .join('');

  const relatedComparisons = platforms
    .filter((other) => other.slug !== platform.slug)
    .slice(0, 6)
    .map(
      (other) =>
        `<a class="chip" href="/compare/${esc(platform.slug)}-vs-${esc(other.slug)}">${esc(platform.name)} vs ${esc(other.name)}</a>`
    )
    .join('');

  const faqHtml = (platform.faqs || [])
    .map(
      (f) => `
      <details class="faq-item">
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`
    )
    .join('');

  const body = `
    <div class="hero-band">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a> / <span>${esc(platform.name)} Calculator</span>
        </nav>
        <div class="hero-compact">
          <div class="brand-heading">
            <span class="brand-dot lg" style="background:${esc(platform.color || '#0f766e')}"></span>
            <h1>${esc(platform.name)} Fee &amp; Profit Calculator</h1>
          </div>
          <p>${esc(platform.feeSummary)} — see your visual profit split or reverse-solve your ideal price.</p>
        </div>

        ${renderCalculatorWidget({
          defaultPlatformSlug: platform.slug,
          platforms,
          ratesData,
        })}
      </div>
    </div>

    <div class="container">
      ${renderAdUnit()}

      <section class="section-block">
        <h2 class="section-heading">${esc(platform.name)} Fee Reference Chart</h2>
        <p class="section-sub">Standard domestic payout after fees (before product cost &amp; shipping).</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th class="num">Sale Price</th>
                <th class="num">Platform Fee</th>
                <th class="num">Payment Fee</th>
                <th class="num">Total Fees</th>
                <th class="num">Fee %</th>
                <th class="num">You Keep</th>
              </tr>
            </thead>
            <tbody>${refRows}</tbody>
          </table>
        </div>
        <p class="source-link">
          Source: <a href="${esc(platform.officialUrl)}" target="_blank" rel="noopener">${esc(platform.name)} official fee schedule &rarr;</a>
        </p>
      </section>

      <section class="section-block soft-card">
        <h2 class="card-title">Compare ${esc(platform.name)} Against Alternatives</h2>
        <p class="card-sub">${esc(platform.hiddenFeeNote)}</p>
        <div class="chip-wrap">${relatedComparisons}</div>
      </section>

      <section class="section-block">
        <h2 class="section-heading">${esc(platform.name)} FAQs</h2>
        <div class="faq-list">${faqHtml}</div>
      </section>
    </div>
  `;

  return layout({
    title: `${platform.name} Fee Calculator (2026) — Visual Profit & Reverse Pricing | FeeMarginHub`,
    description: `Visual ${platform.name} fee calculator (${platform.feeSummary}). Calculate net profit, margin donut chart, and reverse selling price.`,
    canonicalPath: `/calculator/${platform.slug}-fee-calculator`,
    activeNav: 'home',
    siteUrl,
    schemaJson: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: (platform.faqs || []).map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    body,
  });
}

export function renderComparePage({ platformA, platformB, platforms, siteUrl }) {
  const sample100A = calculateForward(platformA, { salePrice: 100, shippingCharged: 0, itemCost: 30, shippingCost: 6, adSpendPct: 0 });
  const sample100B = calculateForward(platformB, { salePrice: 100, shippingCharged: 0, itemCost: 30, shippingCost: 6, adSpendPct: 0 });

  const winner = sample100A.totalFees <= sample100B.totalFees ? platformA : platformB;
  const loser = winner.slug === platformA.slug ? platformB : platformA;
  const feeDiff100 = Math.abs(sample100A.totalFees - sample100B.totalFees);
  const maxFee = Math.max(sample100A.totalFees, sample100B.totalFees, 1);

  const volumes = [25, 100, 500, 1000];
  const volumeRows = volumes
    .map((orders) => {
      const annualDiff = feeDiff100 * orders * 12;
      return `
        <tr>
          <td class="num"><strong>${orders.toLocaleString()} orders/mo</strong></td>
          <td class="num">${formatMoney(sample100A.totalFees * orders)}/mo</td>
          <td class="num">${formatMoney(sample100B.totalFees * orders)}/mo</td>
          <td class="num"><strong class="accent-text">${formatMoney(annualDiff)}/yr saved</strong></td>
        </tr>`;
    })
    .join('');

  const selectorOpts = (selected) =>
    platforms
      .map((p) => `<option value="${esc(p.slug)}"${p.slug === selected ? ' selected' : ''}>${esc(p.name)}</option>`)
      .join('');

  const body = `
    <div class="hero-band">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> / <span>Compare</span></nav>
        <div class="hero-compact">
          <h1>${esc(platformA.name)} vs ${esc(platformB.name)}</h1>
          <p>Visual fee comparison and annual profit savings at scale.</p>
        </div>

        <div class="workspace-card" style="padding:20px 24px;">
          <div class="compare-picker-grid">
            <div>
              <label for="cmp-a">Platform A</label>
              <select id="cmp-a">${selectorOpts(platformA.slug)}</select>
            </div>
            <div class="vs-pill">VS</div>
            <div>
              <label for="cmp-b">Platform B</label>
              <select id="cmp-b">${selectorOpts(platformB.slug)}</select>
            </div>
            <div>
              <button type="button" id="cmp-go-btn" class="btn-primary">Compare</button>
            </div>
          </div>

          <div class="cmp-bars-box">
            <div class="cmp-bar-row">
              <div class="cmp-bar-label">
                <span class="brand-dot" style="background:${esc(platformA.color || '#0f766e')}"></span>
                <strong>${esc(platformA.name)}</strong>
                <span class="mono">${formatMoney(sample100A.totalFees)} fee per $100</span>
              </div>
              <div class="lb-bar-wrap"><div class="lb-bar-fill${winner.slug === platformA.slug ? ' win' : ' lose'}" style="width:${Math.max(8, Math.round((sample100A.totalFees / maxFee) * 100))}%"></div></div>
            </div>
            <div class="cmp-bar-row">
              <div class="cmp-bar-label">
                <span class="brand-dot" style="background:${esc(platformB.color || '#0f766e')}"></span>
                <strong>${esc(platformB.name)}</strong>
                <span class="mono">${formatMoney(sample100B.totalFees)} fee per $100</span>
              </div>
              <div class="lb-bar-wrap"><div class="lb-bar-fill${winner.slug === platformB.slug ? ' win' : ' lose'}" style="width:${Math.max(8, Math.round((sample100B.totalFees / maxFee) * 100))}%"></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="container">
      <div class="verdict-banner">
        ${
          feeDiff100 < 0.01
            ? `<strong>Tie on standard fees:</strong> Both <strong>${esc(platformA.name)}</strong> and <strong>${esc(platformB.name)}</strong> charge <strong>${formatMoney(sample100A.totalFees)}</strong> per $100 sale.`
            : `<strong>${esc(winner.name)} keeps more margin:</strong> Saves <strong>${formatMoney(feeDiff100)}</strong> per $100 order vs ${esc(loser.name)} — <strong>${formatMoney(feeDiff100 * 100 * 12)}/year</strong> at 100 orders/month.`
        }
      </div>

      <section class="two-col" style="margin-bottom:28px;">
        <div class="soft-card">
          <div class="dir-top" style="margin-bottom:10px;">
            <span class="dir-brand"><span class="brand-dot" style="background:${esc(platformA.color || '#0f766e')}"></span><strong>${esc(platformA.name)}</strong></span>
            <span class="cat-tag">${esc(platformA.category)}</span>
          </div>
          <div class="kv-row"><span>Fee Formula</span><strong class="mono">${esc(platformA.feeSummary)}</strong></div>
          <div class="kv-row"><span>Fee on $100</span><strong class="mono">${formatMoney(sample100A.totalFees)} (${sample100A.effectiveFeePct.toFixed(1)}%)</strong></div>
          <div class="kv-row"><span>Intl / FX Markup</span><strong class="mono">+${(platformA.intlExtraPct + platformA.fxMarkupPct).toFixed(1)}%</strong></div>
          <p style="margin:14px 0 0;"><a href="/calculator/${esc(platformA.slug)}-fee-calculator">Open ${esc(platformA.name)} calculator &rarr;</a></p>
        </div>

        <div class="soft-card">
          <div class="dir-top" style="margin-bottom:10px;">
            <span class="dir-brand"><span class="brand-dot" style="background:${esc(platformB.color || '#0f766e')}"></span><strong>${esc(platformB.name)}</strong></span>
            <span class="cat-tag">${esc(platformB.category)}</span>
          </div>
          <div class="kv-row"><span>Fee Formula</span><strong class="mono">${esc(platformB.feeSummary)}</strong></div>
          <div class="kv-row"><span>Fee on $100</span><strong class="mono">${formatMoney(sample100B.totalFees)} (${sample100B.effectiveFeePct.toFixed(1)}%)</strong></div>
          <div class="kv-row"><span>Intl / FX Markup</span><strong class="mono">+${(platformB.intlExtraPct + platformB.fxMarkupPct).toFixed(1)}%</strong></div>
          <p style="margin:14px 0 0;"><a href="/calculator/${esc(platformB.slug)}-fee-calculator">Open ${esc(platformB.name)} calculator &rarr;</a></p>
        </div>
      </section>

      ${renderAdUnit()}

      <section class="section-block">
        <h2 class="section-heading">Annual Fee Savings at Scale</h2>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th class="num">Monthly Volume</th>
                <th class="num">${esc(platformA.name)}</th>
                <th class="num">${esc(platformB.name)}</th>
                <th class="num">Annual Difference</th>
              </tr>
            </thead>
            <tbody>${volumeRows}</tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  return layout({
    title: `${platformA.name} vs ${platformB.name} Fees (2026) | FeeMarginHub`,
    description: `Visual fee comparison of ${platformA.name} vs ${platformB.name}. ${winner.name} saves ${formatMoney(feeDiff100)} per $100 order.`,
    canonicalPath: `/compare/${platformA.slug}-vs-${platformB.slug}`,
    activeNav: 'compare',
    siteUrl,
    body,
  });
}

export function renderCurrencyPage({ from, to, ratesData, siteUrl }) {
  const rateFrom = ratesData.rates[from];
  const rateTo = ratesData.rates[to];
  const crossRate = rateTo / rateFrom;

  const amounts = [100, 500, 1000, 5000];
  const rows = amounts
    .map((amt) => {
      const mid = amt * crossRate;
      const wise = mid * 0.9945;
      const stripe = mid * 0.99;
      const paypal = mid * 0.965;
      return `
        <tr>
          <td class="num"><strong>${formatMoney(amt, from, 1)}</strong></td>
          <td class="num">${formatMoney(mid, to, 1)}</td>
          <td class="num">${formatMoney(wise, to, 1)}</td>
          <td class="num">${formatMoney(stripe, to, 1)}</td>
          <td class="num">${formatMoney(paypal, to, 1)}</td>
          <td class="num warn-text">-${formatMoney(mid - paypal, to, 1)}</td>
        </tr>`;
    })
    .join('');

  const otherCorridors = getCurrencyCorridors()
    .filter(([a, b]) => !(a === from && b === to))
    .slice(0, 14)
    .map(([a, b]) => `<a class="chip" href="/currency/${a.toLowerCase()}-to-${b.toLowerCase()}">${a} &rarr; ${b}</a>`)
    .join('');

  const body = `
    <div class="hero-band">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> / <span>FX Payouts</span> / <span>${from} to ${to}</span></nav>
        <div class="hero-compact">
          <h1>${from} to ${to} Seller Payout &amp; FX Spread</h1>
          <p>Live ECB mid-market rate (${esc(ratesData.date)}): <strong class="mono">1 ${from} = ${crossRate.toFixed(4)} ${to}</strong></p>
        </div>

        <section class="workspace-card" style="padding:24px;" id="fx-calc-box" data-from="${from}" data-to="${to}" data-rate="${crossRate}">
          <div class="field-row-2" style="max-width:480px;margin-bottom:20px;">
            <div class="field">
              <label for="fx-amount">Payout Amount (${from})</label>
              <input id="fx-amount" type="number" min="0" step="50" value="1000" />
            </div>
            <div class="field">
              <label>ECB Mid-Market (${to})</label>
              <div id="fx-mid-out" class="metric-huge mono" style="font-size:28px;padding-top:4px;">${formatMoney(1000 * crossRate, to, 1)}</div>
            </div>
          </div>

          <div class="fx-cards-3">
            <div class="fx-card best">
              <div class="metric-eyebrow">Wise (~0.55% FX)</div>
              <div id="fx-wise-out" class="fx-big mono">${formatMoney(1000 * crossRate * 0.9945, to, 1)}</div>
              <div class="fx-sub">Closest to mid-market</div>
            </div>
            <div class="fx-card">
              <div class="metric-eyebrow">Stripe (~1.0% FX)</div>
              <div id="fx-stripe-out" class="fx-big mono">${formatMoney(1000 * crossRate * 0.99, to, 1)}</div>
              <div class="fx-sub">Standard card FX</div>
            </div>
            <div class="fx-card warn">
              <div class="metric-eyebrow">PayPal (~3.5% Spread)</div>
              <div id="fx-paypal-out" class="fx-big mono">${formatMoney(1000 * crossRate * 0.965, to, 1)}</div>
              <div id="fx-paypal-loss" class="fx-sub">-${formatMoney(1000 * crossRate * 0.035, to, 1)} hidden FX cost</div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div class="container">
      ${renderAdUnit()}

      <section class="section-block">
        <h2 class="section-heading">${from} &rarr; ${to} Payout Table</h2>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th class="num">Amount (${from})</th>
                <th class="num">Mid-Market</th>
                <th class="num">Wise</th>
                <th class="num">Stripe</th>
                <th class="num">PayPal</th>
                <th class="num">PayPal FX Loss</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>

      <section class="section-block">
        <h2 class="section-heading">More Currency Corridors</h2>
        <div class="chip-wrap">${otherCorridors}</div>
      </section>
    </div>
  `;

  return layout({
    title: `${from} to ${to} Seller FX & PayPal Fee Calculator | FeeMarginHub`,
    description: `Live ${from} to ${to} rate (${crossRate.toFixed(4)}) comparing Wise, Stripe, and PayPal seller payout spreads.`,
    canonicalPath: `/currency/${from.toLowerCase()}-to-${to.toLowerCase()}`,
    activeNav: 'currency',
    siteUrl,
    body,
  });
}

export function renderChangelogPage({ changelog, ratesData, siteUrl }) {
  const items = (changelog.entries || [])
    .map(
      (e) => `
      <article class="soft-card" style="margin-bottom:14px;">
        <div class="dir-top" style="margin-bottom:6px;">
          <strong style="font-size:16px;">${esc(e.title)}</strong>
          <span class="cat-tag">${esc(e.type)} · ${esc(e.date)}</span>
        </div>
        <p style="margin:0;color:var(--ink-secondary);">${esc(e.summary)}</p>
      </article>`
    )
    .join('');

  return layout({
    title: 'Fee & FX Rate Updates — FeeMarginHub',
    description: 'Automated daily ECB exchange rate syncs and platform fee schedule updates.',
    canonicalPath: '/changelog',
    activeNav: 'changelog',
    siteUrl,
    body: `
      <div class="container" style="padding-top:32px;max-width:820px;">
        <h1 style="margin:0 0 8px;font-size:32px;letter-spacing:-0.03em;">Fee &amp; FX Rate Updates</h1>
        <p style="margin:0 0 24px;color:var(--ink-secondary);">Current ECB reference date: <strong class="mono">${esc(ratesData.date)}</strong></p>
        ${items}
      </div>
    `,
  });
}

export function renderStaticProsePage({ page, siteUrl }) {
  const pages = {
    about: {
      title: 'About & Methodology — FeeMarginHub',
      desc: 'How FeeMarginHub calculates seller fees, reverse pricing, and live ECB exchange rates.',
      path: '/about',
      nav: 'about',
      html: `
        <h1>About FeeMarginHub</h1>
        <p>FeeMarginHub is a free, independent profit and fee calculator built for online sellers, DTC brands, resellers, and freelancers.</p>
        <h2>How Calculations Work</h2>
        <ul>
          <li><strong>Net Profit Mode:</strong> Deducts marketplace commissions, payment processing percentages, fixed per-order fees, product cost, shipping, and ad spend.</li>
          <li><strong>Reverse Price Finder:</strong> Solves for the exact selling price needed to hit your target net profit after all fees.</li>
          <li><strong>Live Exchange Rates:</strong> Syncs automatically every weekday from European Central Bank (ECB) reference data.</li>
        </ul>
        <h2>Contact</h2>
        <p>Spotted a fee change? Email <a href="mailto:hello@feemarginhub.com">hello@feemarginhub.com</a>.</p>
      `,
    },
    privacy: {
      title: 'Privacy Policy — FeeMarginHub',
      desc: 'FeeMarginHub privacy policy covering calculator inputs, cookies, and Google AdSense.',
      path: '/privacy',
      nav: '',
      html: `
        <h1>Privacy Policy</h1>
        <p><strong>Effective Date:</strong> December 28, 2026</p>
        <p>All profit and fee calculations run directly in your browser. We do not require accounts and do not store your prices or margins on our servers.</p>
        <h2>Cookies &amp; Advertising</h2>
        <p>We may display advertisements via Google AdSense and third-party ad partners. Third-party vendors, including Google, use cookies to serve ads based on prior visits.</p>
        <p>You may opt out of personalized advertising at <a href="https://adssettings.google.com" target="_blank" rel="noopener">Google Ads Settings</a>.</p>
      `,
    },
    terms: {
      title: 'Terms of Service — FeeMarginHub',
      desc: 'Terms of service and estimation disclaimer for FeeMarginHub.',
      path: '/terms',
      nav: '',
      html: `
        <h1>Terms of Service</h1>
        <p><strong>Effective Date:</strong> December 28, 2026</p>
        <p>FeeMarginHub provides fee, profit, and currency conversion estimates for informational purposes only and does not constitute financial, tax, or accounting advice. Actual platform invoices may vary by category, sales tax, VAT, or bank FX spreads.</p>
      `,
    },
    contact: {
      title: 'Contact & Fee Corrections — FeeMarginHub',
      desc: 'Reach the FeeMarginHub editorial team to report marketplace fee changes, request new platform calculators, or ask partnership questions.',
      path: '/contact',
      nav: '',
      html: `
        <h1>Contact FeeMarginHub</h1>
        <p>We keep our fee schedules and calculators accurate with help from active sellers and freelancers. If you spot a rate change or want us to add a new marketplace, reach out anytime.</p>
        <h2>Direct Email</h2>
        <p><strong>Fee updates &amp; corrections:</strong> <a href="mailto:hello@feemarginhub.com">hello@feemarginhub.com</a></p>
        <p><strong>Response time:</strong> We typically review and verify fee correction reports within 2 business days.</p>
        <h2>What to Include in a Fee Correction</h2>
        <ul>
          <li>Platform name and seller country (e.g., Etsy US, eBay UK, Amazon DE)</li>
          <li>Link to the official updated fee announcement or help article</li>
          <li>Which fee tier or category changed</li>
        </ul>
      `,
    },
  };

  const p = pages[page];
  return layout({
    title: p.title,
    description: p.desc,
    canonicalPath: p.path,
    activeNav: p.nav,
    siteUrl,
    body: `<div class="container"><article class="prose-card">${p.html}</article></div>`,
  });
}

export function renderGuidesHubPage({ guides, siteUrl }) {
  const cards = guides
    .map(
      (g) => `
      <a class="photo-feature-card" href="/guides/${esc(g.slug)}">
        <div class="photo-wrap">
          <img src="${esc(g.image)}" alt="${esc(g.title)}" loading="lazy" />
        </div>
        <div class="photo-body">
          <span class="photo-kicker">${esc(g.category)} · ${esc(g.readTime)}</span>
          <h3>${esc(g.title)}</h3>
          <p>${esc(g.description)}</p>
          <span class="photo-cta">Read guide &rarr;</span>
        </div>
      </a>`
    )
    .join('');

  return layout({
    title: 'Seller Pricing & Profit Margin Guides (2026) — FeeMarginHub',
    description:
      'In-depth e-commerce and freelance pricing guides with worked fee math for Etsy, Shopify, Amazon FBA, TikTok Shop, PayPal FX, and Upwork.',
    canonicalPath: '/guides',
    activeNav: 'guides',
    siteUrl,
    body: `
      <div class="hero-band">
        <div class="container">
          <div class="hero-compact" style="margin-bottom:0;">
            <h1>Seller Pricing &amp; Margin Guides</h1>
            <p>Actionable fee breakdowns and worked profit examples written for independent sellers, DTC brands, and freelancers.</p>
          </div>
        </div>
      </div>
      <div class="container">
        <section class="section-block two-col">${cards}</section>
      </div>
    `,
  });
}

export function renderGuideArticlePage({ guide, guides, siteUrl }) {
  const sectionsHtml = (guide.sections || [])
    .map(
      (s) => `
      <h2>${esc(s.heading)}</h2>
      ${(s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')}`
    )
    .join('');

  const related = guides
    .filter((g) => g.slug !== guide.slug)
    .slice(0, 3)
    .map((g) => `<a class="chip" href="/guides/${esc(g.slug)}">${esc(g.title)}</a>`)
    .join('');

  return layout({
    title: `${guide.title} | FeeMarginHub`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
    activeNav: 'guides',
    siteUrl,
    schemaJson: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      datePublished: guide.published,
      dateModified: guide.published,
      author: { '@type': 'Organization', name: 'FeeMarginHub Editorial' },
    },
    body: `
      <div class="container">
        <article class="prose-card" style="margin-top:28px;">
          <nav class="breadcrumb" style="padding-top:0;"><a href="/">Home</a> / <a href="/guides">Guides</a> / <span>${esc(guide.category)}</span></nav>
          <div style="margin:12px 0 8px;">
            <span class="photo-kicker">${esc(guide.category)} · ${esc(guide.readTime)} · Updated ${esc(guide.published)}</span>
          </div>
          <h1 style="margin:0 0 14px;font-size:clamp(26px,3.4vw,36px);line-height:1.18;letter-spacing:-0.03em;">${esc(guide.title)}</h1>
          <p style="font-size:16.5px;color:var(--ink);font-weight:500;">${esc(guide.intro)}</p>
          <div class="guide-hero-img">
            <img src="${esc(guide.image)}" alt="${esc(guide.title)}" />
          </div>
          ${sectionsHtml}
          <div class="guide-cta-box">
            <div>
              <strong>Run your exact numbers now</strong>
              <p style="margin:4px 0 0;font-size:13.5px;">Plug your product cost, shipping, and ad spend into our free calculator.</p>
            </div>
            <a class="btn-primary" href="${esc(guide.ctaPath)}">${esc(guide.ctaLabel)} &rarr;</a>
          </div>
          <div style="margin-top:26px;padding-top:18px;border-top:1px solid var(--border);">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px;">More Pricing Guides</div>
            <div class="chip-wrap">${related}</div>
          </div>
        </article>
      </div>
    `,
  });
}
