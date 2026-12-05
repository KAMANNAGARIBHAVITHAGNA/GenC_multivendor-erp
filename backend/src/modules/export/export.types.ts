import { BaseReportQuery } from '../reports/reports.types';

export interface ExportQuery extends BaseReportQuery {
  format?: 'xlsx' | 'csv';
  status?: string;
  city?: string;
}
