import { z } from 'zod';
import { baseReportQuerySchema } from '../reports/reports.validation';

export const exportQuerySchema = z.object({
  query: baseReportQuerySchema.shape.query.extend({
    format: z.enum(['xlsx', 'csv']).optional().default('xlsx'),
    status: z.string().optional(),
    city: z.string().optional(),
  }),
});
