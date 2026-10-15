/**
 * Pure money manipulation and formatting utilities.
 * All monetary amounts in application state are integer paise.
 */

export const toPaise = (rupees: number | string): number => {
  if (typeof rupees === "string") {
    const cleaned = rupees.replace(/,/g, "").trim();
    const parsed = parseFloat(cleaned);
    if (isNaN(parsed)) return 0;
    return Math.round(parsed * 100);
  }
  return Math.round(rupees * 100);
};

export const fromPaise = (paise: number): number => {
  return paise / 100;
};

export interface FormatMoneyOptions {
  showSign?: boolean;
  forceDecimals?: boolean;
  type?: "expense" | "income" | "neutral";
}

/**
 * Formats integer paise using the Indian numbering system.
 * Example: 12345600 -> "₹1,23,456"
 * Negative example: -5000 -> "−₹50"
 */
export const formatMoney = (
  paise: number,
  options: FormatMoneyOptions = {}
): string => {
  const { showSign = false, forceDecimals = false, type } = options;
  const isNegative = paise < 0 || type === "expense";
  const absPaise = Math.abs(paise);
  const rupees = Math.floor(absPaise / 100);
  const remainderPaise = absPaise % 100;

  // Format integer part with Indian comma grouping (XX,XX,XXX)
  const rupeesStr = rupees.toString();
  let formattedRupees = "";

  if (rupeesStr.length <= 3) {
    formattedRupees = rupeesStr;
  } else {
    const lastThree = rupeesStr.substring(rupeesStr.length - 3);
    const otherNumbers = rupeesStr.substring(0, rupeesStr.length - 3);
    const withCommas = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formattedRupees = `${withCommas},${lastThree}`;
  }

  let decimalPart = "";
  if (forceDecimals || remainderPaise > 0) {
    decimalPart = `.${remainderPaise.toString().padStart(2, "0")}`;
  }

  const baseFormatted = `₹${formattedRupees}${decimalPart}`;

  if (isNegative && paise !== 0) {
    return `−${baseFormatted}`;
  }

  if (showSign && (type === "income" || paise > 0)) {
    return `+${baseFormatted}`;
  }

  return baseFormatted;
};

/**
 * Compact Indian currency formatting:
 * < 1,000: full amount
 * 1,000 to 99,999: X.XK
 * 1,00,000 to 99,99,999: X.XL
 * >= 1,00,00,000: X.XCr
 */
export const formatCompact = (paise: number): string => {
  const absPaise = Math.abs(paise);
  const rupees = absPaise / 100;
  const isNegative = paise < 0;
  const sign = isNegative ? "−" : "";

  if (rupees >= 10000000) {
    const cr = (rupees / 10000000).toFixed(1).replace(/\.0$/, "");
    return `${sign}₹${cr}Cr`;
  }
  if (rupees >= 100000) {
    const l = (rupees / 100000).toFixed(1).replace(/\.0$/, "");
    return `${sign}₹${l}L`;
  }
  if (rupees >= 1000) {
    const k = (rupees / 1000).toFixed(1).replace(/\.0$/, "");
    return `${sign}₹${k}K`;
  }

  return formatMoney(paise);
};
