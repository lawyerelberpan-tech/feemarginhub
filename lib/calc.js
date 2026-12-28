/**
 * Core fee & reverse-pricing math for FeeMarginHub.
 * All amounts in USD internally; converted to display currency via fxRate.
 */

export function calculateForward(platform, input) {
  const salePrice = Math.max(0, Number(input.salePrice) || 0);
  const shippingCharged = Math.max(0, Number(input.shippingCharged) || 0);
  const itemCost = Math.max(0, Number(input.itemCost) || 0);
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const adSpendPct = Math.max(0, Math.min(80, Number(input.adSpendPct) || 0));
  const isInternational = Boolean(input.isInternational);

  const grossOrder = salePrice + shippingCharged;
  if (grossOrder <= 0) {
    return {
      grossOrder: 0,
      platformFee: 0,
      paymentFee: 0,
      intlFee: 0,
      adFee: 0,
      totalFees: 0,
      totalCosts: itemCost + shippingCost,
      netProfit: -(itemCost + shippingCost),
      marginPct: 0,
      roiPct: 0,
      effectiveFeePct: 0,
    };
  }

  let platformFee = 0;
  let paymentFee = 0;

  if (
    platform.smallOrderThreshold &&
    grossOrder < platform.smallOrderThreshold &&
    platform.smallOrderFlatFee
  ) {
    platformFee = platform.smallOrderFlatFee;
  } else {
    platformFee = grossOrder * (platform.platformPct / 100) + (platform.listingFee || 0);
    const fixedDiff = Math.max(0, (platform.fixedFee || 0) - (platform.listingFee || 0) - (platform.paymentFixed || 0));
    platformFee += fixedDiff;
    paymentFee = grossOrder * (platform.paymentPct / 100) + (platform.paymentFixed || 0);
  }

  const intlPct = isInternational ? (platform.intlExtraPct || 0) + (platform.fxMarkupPct || 0) : 0;
  const intlFee = grossOrder * (intlPct / 100);
  const adFee = grossOrder * (adSpendPct / 100);

  const totalFees = platformFee + paymentFee + intlFee;
  const totalCosts = itemCost + shippingCost + adFee;
  const netProfit = grossOrder - totalFees - totalCosts;
  const marginPct = grossOrder > 0 ? (netProfit / grossOrder) * 100 : 0;
  const costBasis = itemCost + shippingCost;
  const roiPct = costBasis > 0 ? (netProfit / costBasis) * 100 : 0;
  const effectiveFeePct = grossOrder > 0 ? (totalFees / grossOrder) * 100 : 0;

  return {
    grossOrder,
    platformFee,
    paymentFee,
    intlFee,
    adFee,
    totalFees,
    totalCosts,
    netProfit,
    marginPct,
    roiPct,
    effectiveFeePct,
  };
}

/**
 * Reverse Pricing: Given desired net profit, solve for required selling price.
 * netProfit = (price + shipCharged) * (1 - pctSum) - fixedSum - itemCost - shipCost
 */
export function calculateReversePrice(platform, input) {
  const targetProfit = Math.max(0, Number(input.targetProfit) || 0);
  const shippingCharged = Math.max(0, Number(input.shippingCharged) || 0);
  const itemCost = Math.max(0, Number(input.itemCost) || 0);
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const adSpendPct = Math.max(0, Math.min(80, Number(input.adSpendPct) || 0));
  const isInternational = Boolean(input.isInternational);

  const intlPct = isInternational ? (platform.intlExtraPct || 0) + (platform.fxMarkupPct || 0) : 0;
  const pctSum = (platform.platformPct + platform.paymentPct + intlPct + adSpendPct) / 100;
  const fixedSum = platform.fixedFee || 0;

  const denom = Math.max(0.05, 1 - pctSum);
  let requiredGross = (targetProfit + itemCost + shippingCost + fixedSum) / denom;

  // Handle small-order flat fee platforms (e.g. Poshmark < $15)
  if (platform.smallOrderThreshold && platform.smallOrderFlatFee) {
    const flatGross =
      (targetProfit + itemCost + shippingCost + platform.smallOrderFlatFee) /
      Math.max(0.05, 1 - adSpendPct / 100);
    if (flatGross < platform.smallOrderThreshold) {
      requiredGross = flatGross;
    }
  }

  const requiredSalePrice = Math.max(0, requiredGross - shippingCharged);
  return {
    requiredSalePrice,
    breakdown: calculateForward(platform, {
      salePrice: requiredSalePrice,
      shippingCharged,
      itemCost,
      shippingCost,
      adSpendPct,
      isInternational,
    }),
  };
}

export function formatMoney(usdAmount, currency = 'USD', rate = 1) {
  const val = (Number(usdAmount) || 0) * rate;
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

export function getCurrencyCorridors() {
  return [
    ['USD', 'EUR'], ['USD', 'GBP'], ['USD', 'CAD'], ['USD', 'AUD'],
    ['USD', 'JPY'], ['USD', 'MXN'], ['USD', 'CNY'], ['USD', 'SGD'],
    ['USD', 'INR'], ['USD', 'HKD'], ['USD', 'NZD'], ['USD', 'CHF'],
    ['EUR', 'USD'], ['GBP', 'USD'], ['CAD', 'USD'], ['AUD', 'USD'],
    ['EUR', 'GBP'], ['GBP', 'EUR'], ['USD', 'KRW'], ['USD', 'BRL'],
    ['USD', 'PHP'], ['USD', 'PLN'], ['USD', 'SEK'], ['USD', 'THB'],
  ];
}

export function getFeaturedPairs() {
  return [
    ['etsy', 'shopify'], ['etsy', 'amazon-fba'], ['etsy', 'ebay'], ['etsy', 'tiktok-shop'],
    ['shopify', 'amazon-fba'], ['shopify', 'tiktok-shop'], ['shopify', 'ebay'], ['shopify', 'gumroad'],
    ['amazon-fba', 'ebay'], ['amazon-fba', 'tiktok-shop'], ['ebay', 'mercari'], ['ebay', 'poshmark'],
    ['ebay', 'depop'], ['poshmark', 'depop'], ['poshmark', 'mercari'], ['depop', 'mercari'],
    ['depop', 'etsy'], ['tiktok-shop', 'ebay'], ['stripe', 'paypal'], ['stripe', 'square'],
    ['paypal', 'square'], ['stripe', 'gumroad'], ['paypal', 'etsy'], ['stripe', 'shopify'],
    ['upwork', 'fiverr'], ['upwork', 'stripe'], ['upwork', 'paypal'], ['fiverr', 'paypal'],
    ['fiverr', 'gumroad'], ['gumroad', 'shopify'], ['gumroad', 'etsy'], ['tiktok-shop', 'poshmark'],
  ];
}
