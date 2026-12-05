import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  customersApi,
  CustomerImportPreviewResult,
  CustomerImportRow,
} from '@/api/customers.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileUpload } from '@/components/ui/FileUpload';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import { trackGAEvent } from '@/utils/analytics';
import {
  ArrowLeft,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Store,
} from 'lucide-react';

export const CustomerImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [file, setFile] = useState<File | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<CustomerImportPreviewResult | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);

    setIsPreviewing(true);
    try {
      const res = await customersApi.previewImport(selected);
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
    if (!previewResult || previewResult.validRows === 0 || isConfirming) return;

    const validData: CustomerImportRow[] = previewResult.records
      .filter((r) => r.isValid)
      .map((r) => r.data);

    setIsConfirming(true);
    try {
      const result = await customersApi.confirmImport(validData);
      trackGAEvent('customer_excel_uploaded', {
        importedCount: result?.imported || 0,
        updatedCount: result?.updated || 0,
        totalRows: validData.length,
      });
      success(
        'Import Completed',
        `Successfully imported ${result?.imported || 0} new customers, updated ${result?.updated || 0}.`,
      );
      navigate('/customers');
    } catch (err: any) {
      showError('Import Confirmation Failed', err.message);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Batch Customer Import"
        description="Upload an Excel workbook (.xlsx, .xls) to register customers, link finance details, and initialize store outstanding ledgers."
        actions={
          <div className="flex items-center gap-2">
            <Link to="/customers">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                Back to Directory
              </Button>
            </Link>
          </div>
        }
      />

      {isStoreManager && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-amber-900 text-sm">
          <Store className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div>
            <span className="font-semibold">Store Import Mode:</span> All imported customer records and outstanding balances will automatically be bound to your assigned store location: <b>{user?.storeName || 'Assigned Store'}</b>.
          </div>
        </div>
      )}

      {/* Step 1: Upload */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
        <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
          1. Upload Customer Master Excel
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
          helperText="Columns: Customer ID, Name, Mobile No, OS amount, Store Name, Communication Address, Permanent Adress, Linked Finance, Finance Name, Last recovery Amount, Last Billed"
        />

        {!file && (
          <div className="flex justify-center mt-3">
            <a
              href="/customer-template.xlsx"
              download="customer-template.xlsx"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors bg-indigo-50/60 hover:bg-indigo-50 px-3.5 py-2 rounded-lg border border-indigo-100"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              Download Sample Customer Template (.xlsx)
            </a>
          </div>
        )}

        {isPreviewing && (
          <p className="text-xs text-indigo-600 animate-pulse font-medium">
            Validating rows and store mappings...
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
                Review verified customer accounts and balances before committing to database
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="neutral">Total: {previewResult.totalRows}</Badge>
              <Badge variant="success">Valid: {previewResult.validRows}</Badge>
              {previewResult.invalidRows > 0 && (
                <Badge variant="danger">Invalid: {previewResult.invalidRows}</Badge>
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
                  <th className="py-2.5 px-3">Customer ID</th>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Mobile No</th>
                  <th className="py-2.5 px-3">Store</th>
                  <th className="py-2.5 px-3">OS Amount</th>
                  <th className="py-2.5 px-3">Communication Address</th>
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
                      {r.data?.customerCode || '—'}
                    </td>
                    <td className="py-2 px-3 font-semibold text-stone-900">
                      {r.data?.name || '—'}
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-700">
                      {r.data?.phone || '—'}
                    </td>
                    <td className="py-2 px-3 text-stone-700">
                      {r.data?.storeName || r.data?.storeCode || '—'}
                    </td>
                    <td className="py-2 px-3 font-mono font-semibold text-stone-900">
                      {formatCurrency(r.data?.outstandingAmount || 0)}
                    </td>
                    <td className="py-2 px-3 text-stone-600 max-w-xs truncate">
                      {r.data?.address || '—'}
                    </td>
                    <td className="py-2 px-3 text-rose-700 font-medium">
                      {r.errors?.join(', ') || 'Ready to import'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Confirm Button */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-stone-500">
              Only valid customer rows ({previewResult.validRows}) will be imported into the system.
            </p>

            <Button
              variant="primary"
              onClick={handleConfirmImport}
              isLoading={isConfirming}
              disabled={previewResult.validRows === 0 || isConfirming}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Confirm Import ({previewResult.validRows} Customers)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
