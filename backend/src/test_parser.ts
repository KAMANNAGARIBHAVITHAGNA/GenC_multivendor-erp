import * as xlsx from 'xlsx';
import * as fs from 'fs';

const data = [
  ['Store Name', 'MRP', 'Sales Price '],
  ['Sri Jyotiba', 795, 517]
];

const ws = xlsx.utils.aoa_to_sheet(data);
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, ws, 'Sheet1');
const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

const sheet = xlsx.read(buf, { type: 'buffer' }).Sheets['Sheet1'];

const rawData = xlsx.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
let headerRowIndex = 0;

for (let i = 0; i < Math.min(20, rawData.length); i++) {
  const rowStr = rawData[i].join(' ').toLowerCase();
  if (rowStr.includes('product') || rowStr.includes('store') || rowStr.includes('price')) {
    headerRowIndex = i;
    break;
  }
}

console.log("Found header index:", headerRowIndex);

const actualData = xlsx.utils.sheet_to_json(sheet, {
  range: headerRowIndex,
  defval: ''
});

console.log("Actual Data:", actualData);
