import type { WholesaleInquiry, WholesaleOrder } from '../types/kora.ts';
import { calculateWholesaleGst } from './gst.ts';

function sanitizeCsvValue(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  // Mitigate CSV formula injection when opened in spreadsheet software
  const formulaNeutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = formulaNeutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvDocument(
  headers: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[]
): string {
  const headerLine = headers.map((h) => sanitizeCsvValue(h)).join(',');
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvValue(cell)).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function exportWholesaleLedgerCsv(
  orders: readonly WholesaleOrder[],
  supplierStateCode: string
): string {
  const headers = [
    'Order Number',
    'Invoice Number',
    'Status',
    'Buyer Name',
    'Buyer GSTIN',
    'Place of Supply',
    'Supply Type',
    'SKU',
    'Description',
    'HSN',
    'Qty',
    'Taxable (INR)',
    'GST %',
    'CGST (INR)',
    'SGST (INR)',
    'IGST (INR)',
    'Line Total (INR)',
  ] as const;

  const rows: (string | number | null)[][] = [];

  for (const order of orders) {
    const summary = calculateWholesaleGst(
      order.items,
      supplierStateCode,
      order.placeOfSupplyStateCode
    );
    for (const line of summary.lines) {
      rows.push([
        order.orderNumber,
        order.invoiceNumber ?? 'PENDING',
        order.status,
        order.buyerName,
        order.buyerGstin,
        order.placeOfSupplyStateCode,
        summary.supplyType,
        line.sku,
        line.description,
        line.hsnCode,
        line.quantity,
        line.taxableValueInr.toFixed(2),
        line.gstRatePercent,
        line.cgstInr.toFixed(2),
        line.sgstInr.toFixed(2),
        line.igstInr.toFixed(2),
        line.lineTotalInr.toFixed(2),
      ]);
    }
  }

  return buildCsvDocument(headers, rows);
}

export function exportWholesaleInquiriesCsv(inquiries: readonly WholesaleInquiry[]): string {
  const headers = [
    'Inquiry Code',
    'Status',
    'Business Name',
    'Contact Name',
    'Email',
    'GSTIN',
    'State Code',
    'Est. kg/month',
    'Preferred Products',
    'Notes',
    'Created At',
  ] as const;

  const rows = inquiries.map((inq) => [
    inq.inquiryCode,
    inq.status,
    inq.businessName,
    inq.contactName,
    inq.contactEmail,
    inq.gstin,
    inq.stateCode,
    inq.estimatedKgPerMonth,
    inq.preferredProducts,
    inq.notes ?? '',
    inq.createdAt,
  ]);

  return buildCsvDocument(headers, rows);
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
