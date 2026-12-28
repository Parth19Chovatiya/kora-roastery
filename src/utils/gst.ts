import type {
  GstLineBreakdown,
  WholesaleGstSummary,
  WholesaleLineItem,
} from '../types/kora.ts';

function round2(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateWholesaleGst(
  items: readonly WholesaleLineItem[],
  supplierStateCode: string,
  placeOfSupplyStateCode: string
): WholesaleGstSummary {
  const isIntraState = supplierStateCode.trim() === placeOfSupplyStateCode.trim();
  const supplyType = isIntraState ? 'intra-state' : 'inter-state';

  const lines: GstLineBreakdown[] = items.map((item) => {
    const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
    const unitPrice = Math.max(0, Number.isFinite(item.unitPriceInr) ? item.unitPriceInr : 0);
    const discountPct = Math.max(0, Math.min(100, item.discountPercent ?? 0));
    const gstRate = Math.max(0, Number.isFinite(item.gstRatePercent) ? item.gstRatePercent : 0);

    const grossInr = round2(qty * unitPrice);
    const discountInr = round2((grossInr * discountPct) / 100);
    const taxableValueInr = round2(grossInr - discountInr);

    let cgstInr = 0;
    let sgstInr = 0;
    let igstInr = 0;

    if (isIntraState) {
      const halfRate = gstRate / 2;
      cgstInr = round2((taxableValueInr * halfRate) / 100);
      sgstInr = round2((taxableValueInr * halfRate) / 100);
    } else {
      igstInr = round2((taxableValueInr * gstRate) / 100);
    }

    const totalTaxInr = round2(cgstInr + sgstInr + igstInr);
    const lineTotalInr = round2(taxableValueInr + totalTaxInr);

    return {
      lineId: item.id,
      sku: item.sku,
      description: item.description,
      hsnCode: item.hsnCode,
      quantity: qty,
      grossInr,
      discountInr,
      taxableValueInr,
      gstRatePercent: gstRate,
      cgstInr,
      sgstInr,
      igstInr,
      totalTaxInr,
      lineTotalInr,
    };
  });

  const grossSubtotalInr = round2(lines.reduce((s, l) => s + l.grossInr, 0));
  const discountTotalInr = round2(lines.reduce((s, l) => s + l.discountInr, 0));
  const taxableTotalInr = round2(lines.reduce((s, l) => s + l.taxableValueInr, 0));
  const cgstTotalInr = round2(lines.reduce((s, l) => s + l.cgstInr, 0));
  const sgstTotalInr = round2(lines.reduce((s, l) => s + l.sgstInr, 0));
  const igstTotalInr = round2(lines.reduce((s, l) => s + l.igstInr, 0));
  const taxTotalInr = round2(cgstTotalInr + sgstTotalInr + igstTotalInr);
  const grandTotalInr = round2(taxableTotalInr + taxTotalInr);

  return {
    supplyType,
    supplierStateCode,
    placeOfSupplyStateCode,
    lines,
    grossSubtotalInr,
    discountTotalInr,
    taxableTotalInr,
    cgstTotalInr,
    sgstTotalInr,
    igstTotalInr,
    taxTotalInr,
    grandTotalInr,
  };
}
