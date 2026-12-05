import { z } from 'zod';

export const confirmExcelUploadSchema = z.object({
  body: z.object({
    records: z
      .array(
        z.object({
          customerCode: z.string().min(1, 'Customer code is required'),
          name: z.string().min(1, 'Name is required'),
          mobileNumber: z.string().min(1, 'Mobile number is required'),
          creditLimit: z.number().min(0, 'Credit limit must be positive'),
          outstandingAmount: z.number().min(0, 'Outstanding amount must be positive'),
          storeCode: z.string().min(1, 'Store code is required'),
        }),
      )
      .min(1, 'At least one record is required to confirm upload'),
  }),
});
