import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { customerPricingApi, PricingImportPreviewResult } from '@/api/customer-pricing.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileUpload } from '@/components/ui/FileUpload';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import {
  ArrowLeft,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

export const PricingImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [file, setFile] = useState<File | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<PricingImportPreviewResult | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);

    setIsPreviewing(true);
    try {
      const res = await customerPricingApi.previewImport(selected);
      setPreviewResult(res);
      success('Pricing Sheet Analyzed', `Found ${res.totalRows} records (${res.validRows} valid)`);
    } catch (err: any) {
      showError('Preview Failed', err.message || 'Could not parse Excel pricing sheet');
      setFile(null);
      setPreviewResult(null);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewResult || previewResult.validRows === 0) return;

    const validData = previewResult.records
      .filter((r) => r.isValid)
      .map((r) => r.data);

    setIsConfirming(true);
    try {
      const result = await customerPricingApi.confirmImport(validData);
      success(
        'Pricing Imported',
        `Successfully updated pricing for ${result?.updatedCount || 0} items, created ${result?.createdCount || 0}.`,
      );
      navigate('/pricing');
    } catch (err: any) {
      showError('Import Failed', err.message);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Batch Pricing List Import"
        description="Upload an Excel workbook (.xlsx) to bulk update or insert store-specific MRP and selling prices."
        actions={
          <Link to="/pricing">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Pricing
            </Button>
          </Link>
        }
      />

      {/* Upload Step */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
        <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
          1. Select Pricing Spreadsheet
        </h3>

        {isStoreManager && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
            <span>
              Target Store: <strong>{user?.storeName}</strong> ({user?.storeCode || 'Assigned Branch'})
            </span>
            <Badge variant="success" size="sm">Store Scoped</Badge>
          </div>
        )}

        {isPreviewing ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4 bg-stone-50/50 rounded-xl border border-stone-200/60 border-dashed">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <div className="text-center">
              <p className="text-sm font-semibold text-stone-900">Analyzing Pricing Sheet...</p>
              <p className="text-xs text-stone-500 mt-1">This might take a few moments depending on the file size.</p>
            </div>
          </div>
        ) : (
          <>
            <FileUpload
              accept=".xlsx, .xls"
              maxSizeMB={50}
              fileTypeLabel="Pricing Sheet (.xlsx, .xls)"
              selectedFiles={file ? [file] : []}
              onFileSelect={handleFileSelect}
              onRemoveFile={() => {
                setFile(null);
                setPreviewResult(null);
              }}
              helperText="Expected columns: 'Store Name', 'Store ID', 'Product ID', 'Brand Name', 'Product Name', 'Category', 'EAN Code' (Optional), 'HSN Code', 'MRP', 'GST', 'Grammge -ml/g', 'Sales Price'"
            />
            
            {!file && (
              <div className="flex justify-center mt-4">
                <a 
                  href="/pricing-template.xlsx" 
                  download="pricing-template.xlsx"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Download Sample Template
                </a>
              </div>
            )}
          </>)}
        </div>

      {/* Preview Step */}
      {previewResult && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                2. Pricing Matrix Verification
              </h3>
              <p className="text-xs text-stone-500">
                Review pricing rates mapped to store locations
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="neutral">Total: {previewResult.totalRows}</Badge>
              <Badge variant="success">Valid: {previewResult.validRows}</Badge>
              {previewResult.invalidRows > 0 && (
                <Badge variant="danger">Errors: {previewResult.invalidRows}</Badge>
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
                  <th className="py-2.5 px-3">Store</th>
                  <th className="py-2.5 px-3">EAN / Product</th>
                  <th className="py-2.5 px-3 text-right">MRP</th>
                  <th className="py-2.5 px-3 text-right">Sales Price</th>
                  <th className="py-2.5 px-3">Notes</th>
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
                    <td className="py-2 px-3 font-medium text-stone-900">
                      {r.data?.storeName || '—'}
                    </td>
                    <td className="py-2 px-3 text-stone-700">
                      {r.data?.productName || r.data?.eanCode || '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-stone-500">
                      {formatCurrency(r.data?.mrp)}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-stone-900 font-mono">
                      {formatCurrency(r.data?.sellingPrice)}
                    </td>
                    <td className="py-2 px-3 text-rose-700 font-medium">
                      {r.errors?.join(', ') || 'OK'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-stone-500">
              Only valid price rows ({previewResult.validRows}) will be applied.
            </p>

            <Button
              variant="primary"
              onClick={handleConfirmImport}
              isLoading={isConfirming}
              disabled={previewResult.validRows === 0}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Apply Pricing Updates ({previewResult.validRows} Records)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
