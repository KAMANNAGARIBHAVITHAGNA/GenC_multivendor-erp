export interface ParsedCustomerRecord {
  customerCode: string;
  name: string;
  mobileNumber: string;
  creditLimit: number;
  outstandingAmount: number;
  storeCode: string;
  lastPaymentAmount?: number;
  lastPaymentDate?: string;
}

export interface ConfirmExcelUploadInput {
  records: ParsedCustomerRecord[];
}
