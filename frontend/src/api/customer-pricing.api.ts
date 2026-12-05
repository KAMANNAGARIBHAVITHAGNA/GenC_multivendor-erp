import { apiClient } from './client';

export interface PricingImportRecordData {
  storeId?: string;
  productId?: string;
  mrp?: number;
  sellingPrice?: number;
  storeName?: string;
  productName?: string;
  eanCode?: string;
}

export interface PricingImportRecord {
  rowNumber: number;
  isValid: boolean;
  errors: string[];
  data: PricingImportRecordData;
}

export interface PricingImportPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  skippedRows?: number;
  validationErrors: Array<{
    rowNumber: number;
    errors: string[];
  }>;
  records: PricingImportRecord[];
}

export const customerPricingApi = {
  previewImport: async (file: File): Promise<PricingImportPreviewResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/customer-pricing/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  confirmImport: async (
    records: PricingImportRecordData[],
  ): Promise<{ createdCount: number; updatedCount: number }> => {
    const res = await apiClient.post('/customer-pricing/import/confirm', { records });
    return res.data.data;
  },
};
