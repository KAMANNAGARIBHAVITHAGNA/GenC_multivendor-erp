export interface BaseReportQuery {
  startDate?: string;
  endDate?: string;
  vendorId?: string;
  storeId?: string;
  customerId?: string;
  productId?: string;
  categoryId?: string;
  brandId?: string;
  paymentMethod?: string;
  orderStatus?: string;
  page?: number;
  limit?: number;
}
