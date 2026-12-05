export interface RawPricingExcelRow {
  'Store Name'?: string;
  'Store ID'?: string;
  Location?: string;
  'Product ID'?: string;
  'Brand Name'?: string;
  'Product Name'?: string;
  Category?: string;
  'EAN Code'?: string;
  'HSN Code'?: string;
  MRP?: number;
  GST?: number;
  'Grammge -ml/g'?: string;
  'Sales Price'?: number;
  'Selling Price'?: number;
}

export interface ValidatedPricingRecord {
  storeId: string;
  productId: string; // May be empty if willCreateProduct is true
  mrp: number;
  sellingPrice: number;

  // Stored for tracing / reference during confirm
  storeName: string;
  productName: string;
  eanCode: string;
  
  // For product creation
  willCreateProduct?: boolean;
  productCode?: string;
  brandName?: string;
  categoryName?: string;
  hsnCode?: string;
  gst?: number;
  grammage?: string;
}

export interface ConfirmPricingImportInput {
  records: ValidatedPricingRecord[];
}
