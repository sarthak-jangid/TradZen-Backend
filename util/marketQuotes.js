const marketQuotes = Object.freeze({
  BHARTIARTL: { price: 541.15, day: "+2.99%" },
  HDFCBANK: { price: 1522.35, day: "+0.11%" },
  HINDUNILVR: { price: 2417.4, day: "+0.21%" },
  INFY: { price: 1555.45, day: "-1.60%" },
  ITC: { price: 207.9, day: "+0.80%" },
  KPITTECH: { price: 266.45, day: "+3.54%" },
  "M&M": { price: 779.8, day: "-0.01%" },
  RELIANCE: { price: 2112.4, day: "+1.44%" },
  SBIN: { price: 430.2, day: "-0.34%" },
  SGBMAY29: { price: 4719, day: "+0.15%" },
  TATAPOWER: { price: 124.15, day: "-0.24%" },
  TCS: { price: 3194.8, day: "-0.25%" },
  WIPRO: { price: 577.75, day: "+0.32%" },
  ONGC: { price: 116.8, day: "-0.09%" },
  QUICKHEAL: { price: 308.55, day: "-0.15%" },
  HUL: { price: 512.4, day: "+1.04%" },
});

const getMarketQuote = (symbol) => {
  if (typeof symbol !== "string") return null;

  const normalizedSymbol = symbol.trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(marketQuotes, normalizedSymbol)) {
    return null;
  }

  return marketQuotes[normalizedSymbol];
};

module.exports = { getMarketQuote };
