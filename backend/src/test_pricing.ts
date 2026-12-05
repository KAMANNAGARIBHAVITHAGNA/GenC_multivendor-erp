import { generatePricingPreview } from './modules/customer-pricing/customer-pricing.service';
import * as xlsx from 'xlsx';
import fs from 'fs';

async function test() {
  const data = [
    {
      'Store Name': 'Test Store',
      'Store ID': 'TS1',
      'Product Name': 'Roundup',
      'MRP': '795.00',
      'Sales Price': '0.00' // Wait! The user output shows 0.00! Did they have 0 in the sheet?
    },
    {
      'Product Name': 'Buonus',
      'MRP': '1630.00'
      // Sales Price completely missing
    }
  ];
  
  const ws = xlsx.utils.json_to_sheet(data);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
  
  const result = await generatePricingPreview(buf);
  console.log(JSON.stringify(result, null, 2));
}
test().catch(console.error);
