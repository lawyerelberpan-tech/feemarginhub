const CURRENCY_SYMBOLS = {
  USD: '$', EUR: '€', GBP: '£', CAD: 'C$', AUD: 'A$',
  JPY: '¥', MXN: 'MX$', CNY: '¥', SGD: 'S$', INR: '₹', KRW: '₩',
};

const SCENARIO_PRESETS = {
  craft: { salePrice: 49, shippingCharged: 6, itemCost: 14, shippingCost: 5.5, adSpendPct: 0, targetProfit: 24 },
  apparel: { salePrice: 78, shippingCharged: 0, itemCost: 22, shippingCost: 7, adSpendPct: 10, targetProfit: 35 },
  tech: { salePrice: 199, shippingCharged: 0, itemCost: 82, shippingCost: 11, adSpendPct: 8, targetProfit: 65 },
  freelance: { salePrice: 500, shippingCharged: 0, itemCost: 0, shippingCost: 0, adSpendPct: 0, targetProfit: 450 },
};

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 70; // r=70 => ~439.82

function fmtCurrency(val, currency) {
  const zeroDec = currency === 'JPY' || currency === 'KRW';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDec ? 0 : 2,
      maximumFractionDigits: zeroDec ? 0 : 2,
    }).format(val);
  } catch {
    return `${currency} ${val.toFixed(zeroDec ? 0 : 2)}`;
  }
}

function calcForward(p, input, fxRate) {
  const salePrice = Math.max(0, Number(input.salePrice) || 0);
  const shippingCharged = Math.max(0, Number(input.shippingCharged) || 0);
  const itemCost = Math.max(0, Number(input.itemCost) || 0);
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const adSpendPct = Math.max(0, Math.min(80, Number(input.adSpendPct) || 0));
  const isInternational = Boolean(input.isInternational);

  const gross = salePrice + shippingCharged;
  if (gross <= 0) {
    return {
      gross: 0, platformFee: 0, paymentFee: 0, intlFee: 0, adFee: 0, totalFees: 0,
      itemCost, shippingCost, netProfit: -(itemCost + shippingCost),
      marginPct: 0, roiPct: 0, effectiveFeePct: 0,
    };
  }

  let platformFee = 0;
  let paymentFee = 0;

  if (p.smallOrderThreshold && gross < p.smallOrderThreshold * fxRate && p.smallOrderFlatFee) {
    platformFee = p.smallOrderFlatFee * fxRate;
  } else {
    platformFee = gross * (p.platformPct / 100) + (p.listingFee || 0) * fxRate;
    const extraFixed = Math.max(0, (p.fixedFee || 0) - (p.listingFee || 0) - (p.paymentFixed || 0));
    platformFee += extraFixed * fxRate;
    paymentFee = gross * (p.paymentPct / 100) + (p.paymentFixed || 0) * fxRate;
  }

  const intlPct = isInternational ? (p.intlExtraPct || 0) + (p.fxMarkupPct || 0) : 0;
  const intlFee = gross * (intlPct / 100);
  const adFee = gross * (adSpendPct / 100);
  const totalFees = platformFee + paymentFee + intlFee;
  const netProfit = gross - totalFees - itemCost - shippingCost - adFee;
  const marginPct = gross > 0 ? (netProfit / gross) * 100 : 0;
  const costBasis = itemCost + shippingCost;
  const roiPct = costBasis > 0 ? (netProfit / costBasis) * 100 : 0;
  const effectiveFeePct = gross > 0 ? (totalFees / gross) * 100 : 0;

  return {
    gross, platformFee, paymentFee, intlFee, adFee, totalFees,
    itemCost, shippingCost, netProfit, marginPct, roiPct, effectiveFeePct,
  };
}

function calcReverse(p, input, fxRate) {
  const targetProfit = Math.max(0, Number(input.targetProfit) || 0);
  const shippingCharged = Math.max(0, Number(input.shippingCharged) || 0);
  const itemCost = Math.max(0, Number(input.itemCost) || 0);
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const adSpendPct = Math.max(0, Math.min(80, Number(input.adSpendPct) || 0));
  const isInternational = Boolean(input.isInternational);

  const intlPct = isInternational ? (p.intlExtraPct || 0) + (p.fxMarkupPct || 0) : 0;
  const pctSum = (p.platformPct + p.paymentPct + intlPct + adSpendPct) / 100;
  const fixedScaled = (p.fixedFee || 0) * fxRate;

  let requiredGross = (targetProfit + itemCost + shippingCost + fixedScaled) / Math.max(0.05, 1 - pctSum);

  if (p.smallOrderThreshold && p.smallOrderFlatFee) {
    const flatGross =
      (targetProfit + itemCost + shippingCost + p.smallOrderFlatFee * fxRate) /
      Math.max(0.05, 1 - adSpendPct / 100);
    if (flatGross < p.smallOrderThreshold * fxRate) requiredGross = flatGross;
  }

  const requiredSalePrice = Math.max(0, requiredGross - shippingCharged);
  return {
    requiredSalePrice,
    res: calcForward(
      p,
      { salePrice: requiredSalePrice, shippingCharged, itemCost, shippingCost, adSpendPct, isInternational },
      fxRate
    ),
  };
}

function updateDonut(segments) {
  let offset = 0;
  for (const { el, frac } of segments) {
    if (!el) continue;
    const len = Math.max(0, Math.min(1, frac)) * DONUT_CIRCUMFERENCE;
    el.style.strokeDasharray = `${len.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`;
    el.style.strokeDashoffset = `${(-offset).toFixed(2)}`;
    offset += len;
  }
}

async function initMainCalculator() {
  const shell = document.querySelector('.calc-shell');
  if (!shell) return;

  const res = await fetch('/api/data');
  if (!res.ok) return;
  const { platforms, ratesData } = await res.json();

  let mode = 'forward';
  let currency = 'USD';

  const els = {
    platform: document.getElementById('mp-platform'),
    currency: document.getElementById('mp-currency'),
    primaryInput: document.getElementById('mp-sale-price'),
    primaryLabel: document.getElementById('label-primary-input'),
    shipCharged: document.getElementById('mp-ship-charged'),
    itemCost: document.getElementById('mp-item-cost'),
    shipCost: document.getElementById('mp-ship-cost'),
    adRange: document.getElementById('mp-ad-pct'),
    adVal: document.getElementById('mp-ad-val'),
    intl: document.getElementById('mp-intl'),
    heroLabel: document.getElementById('mp-hero-label'),
    heroValue: document.getElementById('mp-hero-value'),
    heroSub: document.getElementById('mp-hero-sub'),
    marginPct: document.getElementById('mp-margin-pct'),
    roiPct: document.getElementById('mp-roi-pct'),
    feePct: document.getElementById('mp-fee-pct'),
    segProfit: document.getElementById('seg-profit'),
    segFees: document.getElementById('seg-fees'),
    segCost: document.getElementById('seg-cost'),
    segAds: document.getElementById('seg-ads'),
    legendGrid: document.getElementById('mp-legend-grid'),
    rows: document.getElementById('mp-breakdown-rows'),
    note: document.getElementById('mp-hidden-note'),
    copyBtn: document.getElementById('mp-copy-btn'),
    compareLink: document.getElementById('mp-compare-link'),
    leaderboard: document.getElementById('mp-leaderboard'),
  };

  let lastSummaryText = '';

  // Sync top platform pills with select
  function syncPlatformPills(slug) {
    document.querySelectorAll('.platform-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.slug === slug);
    });
  }

  document.querySelectorAll('.platform-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.platform.value = btn.dataset.slug;
      syncPlatformPills(btn.dataset.slug);
      render();
    });
  });

  els.platform.addEventListener('change', () => {
    syncPlatformPills(els.platform.value);
    render();
  });

  // Mode toggle
  document.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('.mode-tab').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      if (mode === 'reverse') {
        els.primaryLabel.textContent = 'Target Net Profit';
        els.primaryInput.value = '25';
      } else {
        els.primaryLabel.textContent = 'Selling Price';
        els.primaryInput.value = '49';
      }
      render();
    });
  });

  // Scenario presets
  document.querySelectorAll('.preset-chip[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pre = SCENARIO_PRESETS[btn.dataset.preset];
      if (!pre) return;
      document.querySelectorAll('.preset-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      els.primaryInput.value = mode === 'reverse' ? pre.targetProfit : pre.salePrice;
      els.shipCharged.value = pre.shippingCharged;
      els.itemCost.value = pre.itemCost;
      els.shipCost.value = pre.shippingCost;
      els.adRange.value = pre.adSpendPct;
      if (btn.dataset.preset === 'freelance') {
        els.platform.value = 'upwork';
        syncPlatformPills('upwork');
      }
      render();
    });
  });

  [els.currency, els.primaryInput, els.shipCharged, els.itemCost, els.shipCost, els.adRange, els.intl].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  if (els.copyBtn) {
    els.copyBtn.addEventListener('click', async () => {
      if (!lastSummaryText) return;
      try {
        await navigator.clipboard.writeText(lastSummaryText);
        els.copyBtn.textContent = 'Copied!';
        setTimeout(() => { els.copyBtn.textContent = 'Copy Breakdown'; }, 1500);
      } catch {
        els.copyBtn.textContent = 'Copy failed';
      }
    });
  }

  function render() {
    currency = els.currency?.value || 'USD';
    const fxRate = ratesData.rates[currency] || 1;
    const sym = CURRENCY_SYMBOLS[currency] || currency;
    document.querySelectorAll('[data-currency-sym]').forEach((s) => { s.textContent = sym; });

    const p = platforms.find((x) => x.slug === els.platform.value) || platforms[0];
    const adPct = Number(els.adRange.value) || 0;
    els.adVal.textContent = `${adPct}%`;

    const baseInput = {
      shippingCharged: Number(els.shipCharged.value) || 0,
      itemCost: Number(els.itemCost.value) || 0,
      shippingCost: Number(els.shipCost.value) || 0,
      adSpendPct: adPct,
      isInternational: els.intl.checked,
    };

    let result;
    let displaySalePrice;

    if (mode === 'reverse') {
      const target = Number(els.primaryInput.value) || 0;
      const rev = calcReverse(p, { ...baseInput, targetProfit: target }, fxRate);
      result = rev.res;
      displaySalePrice = rev.requiredSalePrice;
      els.heroLabel.textContent = `Recommended ${p.name} Price`;
      els.heroValue.textContent = fmtCurrency(displaySalePrice, currency);
      els.heroValue.classList.remove('negative');
      els.heroSub.textContent = `Nets ${fmtCurrency(result.netProfit, currency)} after ${fmtCurrency(result.totalFees, currency)} fees`;
    } else {
      displaySalePrice = Number(els.primaryInput.value) || 0;
      result = calcForward(p, { ...baseInput, salePrice: displaySalePrice }, fxRate);
      els.heroLabel.textContent = `Net Profit on ${p.name}`;
      els.heroValue.textContent = fmtCurrency(result.netProfit, currency);
      els.heroValue.classList.toggle('negative', result.netProfit < 0);
      els.heroSub.textContent = `From ${fmtCurrency(result.gross, currency)} gross order`;
    }

    els.marginPct.textContent = `${result.marginPct.toFixed(1)}%`;
    els.roiPct.textContent = result.itemCost + result.shippingCost > 0 ? `${Math.round(result.roiPct)}%` : '—';
    els.feePct.textContent = `${result.effectiveFeePct.toFixed(1)}%`;

    // Animate SVG Donut
    const totalParts = Math.max(result.gross, 0.01);
    const fProfit = Math.max(0, result.netProfit) / totalParts;
    const fFees = Math.max(0, result.totalFees) / totalParts;
    const fCost = Math.max(0, result.itemCost + result.shippingCost) / totalParts;
    const fAds = Math.max(0, result.adFee) / totalParts;

    updateDonut([
      { el: els.segProfit, frac: fProfit },
      { el: els.segFees, frac: fFees },
      { el: els.segAds, frac: fAds },
      { el: els.segCost, frac: fCost },
    ]);

    els.legendGrid.innerHTML = `
      <div class="legend-pill">
        <div class="legend-head"><span class="brand-dot" style="background:var(--profit)"></span>Profit</div>
        <div class="legend-val">${fmtCurrency(result.netProfit, currency)}</div>
      </div>
      <div class="legend-pill">
        <div class="legend-head"><span class="brand-dot" style="background:var(--fees)"></span>Fees</div>
        <div class="legend-val">${fmtCurrency(result.totalFees, currency)}</div>
      </div>
      <div class="legend-pill">
        <div class="legend-head"><span class="brand-dot" style="background:var(--cost)"></span>COGS+Ship</div>
        <div class="legend-val">${fmtCurrency(result.itemCost + result.shippingCost, currency)}</div>
      </div>
      <div class="legend-pill">
        <div class="legend-head"><span class="brand-dot" style="background:var(--ads)"></span>Ads</div>
        <div class="legend-val">${fmtCurrency(result.adFee, currency)}</div>
      </div>
    `;

    els.rows.innerHTML = `
      <div class="kv-row"><span>Platform Commission / Listing</span><strong class="mono warn-text">-${fmtCurrency(result.platformFee, currency)}</strong></div>
      <div class="kv-row"><span>Payment Processing</span><strong class="mono warn-text">-${fmtCurrency(result.paymentFee, currency)}</strong></div>
      ${result.intlFee > 0 ? `<div class="kv-row"><span>International / FX Markup</span><strong class="mono warn-text">-${fmtCurrency(result.intlFee, currency)}</strong></div>` : ''}
    `;

    els.note.innerHTML = `<strong>Watch out:</strong> ${p.hiddenFeeNote}`;

    const otherSlug = p.slug === 'shopify' ? 'etsy' : 'shopify';
    const otherName = otherSlug === 'etsy' ? 'Etsy' : 'Shopify';
    if (els.compareLink) {
      els.compareLink.href = `/compare/${p.slug}-vs-${otherSlug}`;
      els.compareLink.innerHTML = `Compare ${p.name} vs ${otherName} &rarr;`;
    }

    lastSummaryText = [
      `FeeMarginHub ${p.name} (${currency})`,
      `Price: ${fmtCurrency(displaySalePrice, currency)} + Shipping: ${fmtCurrency(baseInput.shippingCharged, currency)}`,
      `Fees: -${fmtCurrency(result.totalFees, currency)} (${result.effectiveFeePct.toFixed(1)}%)`,
      `COGS & Shipping: -${fmtCurrency(result.itemCost + result.shippingCost, currency)}`,
      `Net Profit: ${fmtCurrency(result.netProfit, currency)} (${result.marginPct.toFixed(1)}% margin)`,
    ].join('\n');

    // Update Live Visual Bar Leaderboard
    if (els.leaderboard) {
      const compareInput = { ...baseInput, salePrice: displaySalePrice };
      const ranked = platforms
        .map((pl) => ({ pl, r: calcForward(pl, compareInput, fxRate) }))
        .sort((a, b) => b.r.netProfit - a.r.netProfit);
      const maxP = Math.max(...ranked.map((x) => x.r.netProfit), 1);

      els.leaderboard.innerHTML = ranked
        .map(({ pl, r }, idx) => {
          const pct = Math.max(4, Math.round((Math.max(0, r.netProfit) / maxP) * 100));
          return `
            <div class="lb-row${idx === 0 ? ' top-pick' : ''}">
              <div class="lb-name">
                <span class="brand-dot" style="background:${pl.color || '#0f766e'}"></span>
                <a href="/calculator/${pl.slug}-fee-calculator">${pl.name}</a>
                ${idx === 0 ? '<span class="winner-tag">Highest Profit</span>' : ''}
              </div>
              <div class="lb-bar-wrap">
                <div class="lb-bar-fill" style="width:${pct}%"></div>
              </div>
              <div class="lb-stats">
                <strong class="mono">${fmtCurrency(r.netProfit, currency)}</strong>
                <span class="lb-fee mono">-${r.effectiveFeePct.toFixed(1)}% fee</span>
              </div>
            </div>`;
        })
        .join('');
    }
  }

  render();
}

function initCompareSwitcher() {
  const btn = document.getElementById('cmp-go-btn');
  const selA = document.getElementById('cmp-a');
  const selB = document.getElementById('cmp-b');
  if (!btn || !selA || !selB) return;

  btn.addEventListener('click', () => {
    if (selA.value === selB.value) return;
    window.location.href = `/compare/${selA.value}-vs-${selB.value}`;
  });
}

function initFxCalculator() {
  const box = document.getElementById('fx-calc-box');
  if (!box) return;
  const input = document.getElementById('fx-amount');
  const to = box.dataset.to;
  const rate = Number(box.dataset.rate) || 1;

  const midOut = document.getElementById('fx-mid-out');
  const wiseOut = document.getElementById('fx-wise-out');
  const stripeOut = document.getElementById('fx-stripe-out');
  const paypalOut = document.getElementById('fx-paypal-out');
  const paypalLoss = document.getElementById('fx-paypal-loss');

  function update() {
    const amt = Math.max(0, Number(input.value) || 0);
    const mid = amt * rate;
    midOut.textContent = fmtCurrency(mid, to);
    wiseOut.textContent = fmtCurrency(mid * 0.9945, to);
    stripeOut.textContent = fmtCurrency(mid * 0.99, to);
    paypalOut.textContent = fmtCurrency(mid * 0.965, to);
    paypalLoss.textContent = `-${fmtCurrency(mid * 0.035, to)} hidden FX cost`;
  }

  input.addEventListener('input', update);
}

document.addEventListener('DOMContentLoaded', () => {
  initMainCalculator().catch(console.error);
  initCompareSwitcher();
  initFxCalculator();
});
