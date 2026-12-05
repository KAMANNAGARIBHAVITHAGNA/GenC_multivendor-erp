import { ProductStatus } from '@prisma/client';

export interface GetProductsQuery {
  page?: number;
  limit?: number;
  search?: string; // name, sku, eanCode
  categoryId?: string;
  brandId?: string;
  manufacturerId?: string;
  status?: ProductStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductCatalogQuery {
  page?: number;
  limit?: number;
  search?: string; // name, sku, eanCode, brand, category
  categoryId?: string;
  brandId?: string;
  status?: ProductStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductImportRawRow {
  Product_Name?: string;
  Description?: string;
  SKU?: string;
  EAN?: string;
  Brand?: string;
  Category?: string;
  Manufacturer?: string;
  Pack_Form?: string;
  Pack_Size?: string;
  HSN?: string;
  GST?: number;
  Status?: string;
}

export interface ProductImportValidatedRow {
  sku: string;
  productCode?: string;
  eanCode?: string;
  name: string;
  description: string | null;
  brandId: string;
  categoryId: string;
  manufacturerId: string;
  packForm: string;
  packSize: string;
  hsnCode: string;
  gstPercentage: number;
  status: ProductStatus;

  willCreateBrand?: boolean;
  brandName?: string;
  willCreateCategory?: boolean;
  categoryName?: string;
  willCreateManufacturer?: boolean;
  manufacturerName?: string;
  initialQuantity?: number;
  mrp?: number;
  sellingPrice?: number;
}
