import * as xlsx from 'xlsx';
import { AppError } from './AppError';

export interface ImportPreviewResult<T> {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  records: Array<{
    rowNumber: number;
    data: T;
    isValid: boolean;
    errors: string[];
  }>;
}

export const parseExcel = <T>(fileBuffer: Buffer): T[] => {
  try {
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    
    // Smart Sheet Selection: Find the sheet that looks like a Pricing sheet (has Store Name or Sales Price)
    // If not found, fallback to the first sheet.
    let targetSheetName = workbook.SheetNames[0];
    for (const name of workbook.SheetNames) {
      const tempSheet = workbook.Sheets[name];
      const sample = xlsx.utils.sheet_to_json<any[]>(tempSheet, { header: 1, range: 0 });
      let foundTarget = false;
      for (let i = 0; i < Math.min(20, sample.length); i++) {
        if (!sample[i]) continue;
        const rowStr = sample[i].join(' ').toLowerCase();
        // Look for pricing specific columns
        if (rowStr.includes('store') || rowStr.includes('sales price') || rowStr.includes('sales pri')) {
          targetSheetName = name;
          foundTarget = true;
          break;
        }
      }
      if (foundTarget) break;
    }
    
    const sheet = workbook.Sheets[targetSheetName];
    
    // Parse as 2D array to find the header row
    const rawData = xlsx.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
    if (rawData.length === 0) return [];

    let headerRowIndex = 0;
    
    // Scan up to first 20 rows to find the most likely header row
    // A header row usually contains keywords like 'Name', 'Price', 'ID'
    for (let i = 0; i < Math.min(20, rawData.length); i++) {
      const rowStr = rawData[i].join(' ').toLowerCase();
      if (rowStr.includes('product') || rowStr.includes('store') || rowStr.includes('price')) {
        headerRowIndex = i;
        break;
      }
    }

    // Now re-parse starting from the correct header row
    const actualData = xlsx.utils.sheet_to_json<T>(sheet, {
      range: headerRowIndex,
      defval: ''
    });

    return actualData;
  } catch (e) {
    throw new AppError('Failed to parse Excel file. Ensure the file is a valid .xlsx format.', 400);
  }
};

/**
 * A reusable import workflow processor.
 * Subclasses/consumers can pass a row validator function that performs DB lookups and returns errors.
 */
export const processImportPreview = async <Raw, Validated>(
  fileBuffer: Buffer,
  rowValidator: (row: Raw, index: number) => Promise<{ data: Validated; errors: string[] }>,
): Promise<ImportPreviewResult<Validated>> => {
  const rawRows = parseExcel<Raw>(fileBuffer);

  const result: ImportPreviewResult<Validated> = {
    totalRows: rawRows.length,
    validRows: 0,
    invalidRows: 0,
    records: [],
  };

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    
    // Skip completely empty rows
    if (!row || Object.keys(row).length === 0 || Object.values(row).every(v => !String(v).trim())) {
      continue;
    }
    
    const { data, errors } = await rowValidator(row, i);

    const isValid = errors.length === 0;
    if (isValid) {
      result.validRows++;
    } else {
      result.invalidRows++;
    }

    result.records.push({
      rowNumber: i + 2, // Excel rows are 1-indexed, +1 for header
      isValid,
      errors,
      data,
    });
  }

  return result;
};
