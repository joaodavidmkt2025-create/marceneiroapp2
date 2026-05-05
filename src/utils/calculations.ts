export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatPercentage(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 }).format(value);
}

export interface QuoteCalculations {
  totalItems: number;
  totalAdditionalCosts: number;
  costTotal: number;
  lossValue: number;
  baseWithLoss: number;
  taxValue: number;
  commissionValue: number;
  baseWithCharges: number;
  valueWithMargin: number;
  valueWithDiscount: number;
  paymentFeeValue: number;
  finalValue: number;
  installmentValue: number;
}

export function calculateQuote(
  itemsSubtotal: number,
  additionalCostsTotal: number,
  lossPercentage: number,
  taxPercentage: number,
  commissionPercentage: number,
  profitMarginPercentage: number,
  discount: number,
  paymentFeePercentage: number,
  paymentFeeFixed: number,
  installments: number,
  roundingType: string
): QuoteCalculations {
  const costTotal = itemsSubtotal + additionalCostsTotal;
  const lossValue = costTotal * (lossPercentage / 100);
  const baseWithLoss = costTotal + lossValue;
  
  const taxValue = baseWithLoss * (taxPercentage / 100);
  const commissionValue = baseWithLoss * (commissionPercentage / 100);
  const baseWithCharges = baseWithLoss + taxValue + commissionValue;

  let valueWithMargin = baseWithCharges;
  if (profitMarginPercentage < 100 && profitMarginPercentage >= 0) {
    valueWithMargin = baseWithCharges / (1 - (profitMarginPercentage / 100));
  }
  
  const valueWithDiscount = valueWithMargin - discount;
  
  const paymentFeeValue = (valueWithDiscount * (paymentFeePercentage / 100)) + paymentFeeFixed;
  let finalValueRaw = valueWithDiscount + paymentFeeValue;

  let finalValue = finalValueRaw;
  switch (roundingType) {
    case 'up':
      finalValue = Math.ceil(finalValue);
      break;
    case 'multiple-10':
      finalValue = Math.ceil(finalValue / 10) * 10;
      break;
    case 'multiple-50':
      finalValue = Math.ceil(finalValue / 50) * 50;
      break;
    case 'multiple-100':
      finalValue = Math.ceil(finalValue / 100) * 100;
      break;
    case 'none':
    default:
      finalValue = Number(finalValue.toFixed(2));
  }

  const installmentValue = installments > 0 ? (finalValue / installments) : finalValue;

  return {
    totalItems: itemsSubtotal,
    totalAdditionalCosts: additionalCostsTotal,
    costTotal,
    lossValue,
    baseWithLoss,
    taxValue,
    commissionValue,
    baseWithCharges,
    valueWithMargin,
    valueWithDiscount,
    paymentFeeValue,
    finalValue,
    installmentValue
  };
}
