import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { productsApi, ImportPreviewResult } from '@/api/products.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileUpload } from '@/components/ui/FileUpload';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { trackGAEvent } from '@/utils/analytics';
import {
  ArrowLeft,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Upload,
  ArrowRight,
} from 'lucide-react';

export const ProductImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [file, setFile] = useState<File | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<ImportPreviewResult | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);

    setIsPreviewing(true);
    try {
      const res = await productsApi.previewImport(selected);
      setPreviewResult(res);
      success('File Analyzed', `Found ${res.totalRows} rows (${res.validRows} valid)`);
    } catch (err: any) {
      showError('Preview Failed', err.message || 'Could not parse Excel workbook');
      setFile(null);
      setPreviewResult(null);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewResult || previewResult.validRows === 0) return;

    // Filter only valid records data
    const validData = previewResult.records
      .filter((r) => r.isValid)
      .map((r) => r.data);

    setIsConfirming(true);
    try {
      const result = await productsApi.confirmImport(validData);
      trackGAEvent('product_excel_imported', {
        importedCount: result?.imported || 0,
        updatedCount: result?.updated || 0,
        totalRows: validData.length,
        storeName: user?.storeName || 'Store',
      });
      success(
        'Import Completed',
        `Successfully imported ${result?.imported || 0} products, updated ${result?.updated || 0}.`,
      );
      navigate('/products');
    } catch (err: any) {
      showError('Import Confirmation Failed', err.message);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Batch Product Import"
        description="Upload an Excel sheet (.xlsx) containing master SKUs, EAN codes, pricing, and classifications."
        actions={
          <Link to="/products">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Catalog
            </Button>
          </Link>
        }
      />

      {isStoreManager && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-amber-900 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div>
            <span className="font-semibold">Store Catalog Import Mode:</span> All imported products will be automatically assigned to your store and initialized in your store inventory and pricing.
          </div>
        </div>
      )}

      {/* Step 1: Upload */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
        <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
          1. Upload Product Catalog Excel
        </h3>

        <FileUpload
          accept=".xlsx, .xls"
          maxSizeMB={50}
          fileTypeLabel="Excel Spreadsheet (.xlsx, .xls)"
          selectedFiles={file ? [file] : []}
          onFileSelect={handleFileSelect}
          onRemoveFile={() => {
            setFile(null);
            setPreviewResult(null);
          }}
          helperText="Required columns: Product ID, SKU, EAN, Product_Name, Brand, Category, Manufacturer, Pack_Form, Pack_Size, HSN, GST, Status"
        />
          {!file && (
            <div className="flex justify-center mt-4">
              <a 
                href="/product-template.xlsx" 
                download="product-template.xlsx"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Download Sample Template
              </a>
            </div>
          )}


        {isPreviewing && (
          <p className="text-xs text-indigo-600 animate-pulse font-medium">
            Validating rows against database constraints...
          </p>
        )}
      </div>

      {/* Step 2: Verification Preview Summary */}
      {previewResult && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                2. Validation Results & Summary
              </h3>
              <p className="text-xs text-stone-500">
                Review verified rows before committing to database
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="neutral">Total: {previewResult.totalRows}</Badge>
              <Badge variant="success">Valid: {previewResult.validRows}</Badge>
              {previewResult.invalidRows > 0 && (
                <Badge variant="danger">Invalid: {previewResult.invalidRows}</Badge>
              )}
              {previewResult.duplicateRows > 0 && (
                <Badge variant="warning">Duplicates: {previewResult.duplicateRows}</Badge>
              )}
            </div>
          </div>

          {/* Records Table Preview */}
          <div className="overflow-x-auto max-h-96 rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Row #</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Product ID</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">Brand</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Validation Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {previewResult.records.map((r) => (
                  <tr
                    key={`row-${r.rowNumber}`}
                    className={r.isValid ? 'hover:bg-stone-50/60' : 'bg-rose-50/40'}
                  >
                    <td className="py-2 px-3 font-mono text-stone-400">
                      {r.rowNumber}
                    </td>
                    <td className="py-2 px-3">
                      {r.isValid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5" /> Error
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-800">
                      {r.data?.productCode || '—'}
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-800">
                      {r.data?.sku || '—'}
                    </td>
                    <td className="py-2 px-3 font-medium text-stone-900">
                      {r.data?.name || '—'}
                    </td>
                    <td className="py-2 px-3 text-stone-600">
                      {r.data?.willCreateBrand ? `Auto-create: ${r.data?.brandName}` : (r.data?.brandId ? 'Resolved' : '—')}
                    </td>
                    <td className="py-2 px-3 text-stone-600">
                      {r.data?.willCreateCategory ? `Auto-create: ${r.data?.categoryName}` : (r.data?.categoryId ? 'Resolved' : '—')}
                    </td>
                    <td className="py-2 px-3 text-rose-700 font-medium">
                      {r.errors?.join(', ') || 'OK'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Confirm Button */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-stone-500">
              Only valid rows ({previewResult.validRows}) will be imported or updated.
            </p>

            <Button
              variant="primary"
              onClick={handleConfirmImport}
              isLoading={isConfirming}
              disabled={previewResult.validRows === 0}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Confirm Import ({previewResult.validRows} Products)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
