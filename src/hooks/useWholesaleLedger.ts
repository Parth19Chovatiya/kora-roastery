import { useCallback } from 'react';
import { useKoraStore } from '../store/koraStore.tsx';
import type {
  WholesaleInquiryInput,
  WholesaleInquiryStatus,
  WholesaleLineItem,
  WholesaleOrderStatus,
} from '../types/kora.ts';
import {
  exportWholesaleInquiriesCsv,
  exportWholesaleLedgerCsv,
  triggerCsvDownload,
} from '../utils/csv.ts';
import { calculateWholesaleGst } from '../utils/gst.ts';

export function useWholesaleLedger() {
  const { state, dispatch, lastError, lastMessage } = useKoraStore();
  const { inquiries, orders } = state.wholesale;
  const supplierStateCode = state.tenant.stateCode;

  const submitInquiry = useCallback(
    (input: WholesaleInquiryInput) => dispatch({ type: 'WHOLESALE_SUBMIT_INQUIRY', input }),
    [dispatch]
  );

  const updateInquiryStatus = useCallback(
    (inquiryId: string, status: WholesaleInquiryStatus) =>
      dispatch({ type: 'WHOLESALE_UPDATE_INQUIRY_STATUS', inquiryId, status }),
    [dispatch]
  );

  const createOrder = useCallback(
    (params: {
      buyerName: string;
      buyerGstin: string;
      placeOfSupplyStateCode: string;
      dueDate: string;
      items: WholesaleLineItem[];
    }) => dispatch({ type: 'WHOLESALE_CREATE_ORDER', ...params }),
    [dispatch]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: WholesaleOrderStatus) =>
      dispatch({ type: 'WHOLESALE_UPDATE_ORDER_STATUS', orderId, status }),
    [dispatch]
  );

  const getOrderGstSummary = useCallback(
    (items: readonly WholesaleLineItem[], placeOfSupplyStateCode: string) =>
      calculateWholesaleGst(items, supplierStateCode, placeOfSupplyStateCode),
    [supplierStateCode]
  );

  const buildLedgerCsv = useCallback(
    () => exportWholesaleLedgerCsv(orders, supplierStateCode),
    [orders, supplierStateCode]
  );

  const buildInquiriesCsv = useCallback(
    () => exportWholesaleInquiriesCsv(inquiries),
    [inquiries]
  );

  const downloadLedgerCsv = useCallback(() => {
    const csv = exportWholesaleLedgerCsv(orders, supplierStateCode);
    triggerCsvDownload('kora-wholesale-gst-ledger.csv', csv);
    return csv;
  }, [orders, supplierStateCode]);

  const downloadInquiriesCsv = useCallback(() => {
    const csv = exportWholesaleInquiriesCsv(inquiries);
    triggerCsvDownload('kora-wholesale-inquiries.csv', csv);
    return csv;
  }, [inquiries]);

  return {
    supplierStateCode,
    inquiries,
    orders,
    lastError,
    lastMessage,
    submitInquiry,
    updateInquiryStatus,
    createOrder,
    updateOrderStatus,
    getOrderGstSummary,
    buildLedgerCsv,
    buildInquiriesCsv,
    downloadLedgerCsv,
    downloadInquiriesCsv,
  };
}
