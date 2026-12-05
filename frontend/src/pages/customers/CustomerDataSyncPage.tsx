import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customerDashboardApi } from '@/api/customer-dashboard.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { FileUpload } from '@/components/ui/FileUpload';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/utils/formatters';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Play,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const CustomerDataSyncPage: React.FC = () => {
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';
  const { success, error: showError } = useToast();

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState(isStoreManager && user?.storeId ? user.storeId : '');
  const [file, setFile] = useState<File | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewRecords, setPreviewRecords] = useState<any[] | null>(null);
  const [isQueueing, setIsQueueing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isStoreManager && user?.storeId) {
      setSelectedStoreId(user.storeId);
    }
  }, [isStoreManager, user?.storeId]);

  useEffect(() => {
    const loadStores = async () => {
      try {
        const res = await storesApi.getAll({ limit: 100 });
        setStores(res.stores || []);
        if (!isStoreManager && res.stores?.length) {
          setSelectedStoreId(res.stores[0].id);
        }
      } catch (err: any) {
        showError('Store Lookup Error', 'Failed to load store locations: ' + (err.message || 'Network error'));
      }
    };
    loadStores();
  }, [isStoreManager]);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);

    setIsPreviewing(true);
    try {
      const parsed = await customerDashboardApi.previewSyncExcel(selected);
      setPreviewRecords(parsed);
      success('File Analyzed', `Parsed ${parsed.length} customer records from spreadsheet.`);
    } catch (err: any) {
      showError('Preview Failed', err.message || 'Could not parse Excel workbook');
      setFile(null);
      setPreviewRecords(null);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleQueueRecords = async () => {
    if (isQueueing) return;
    if (!previewRecords || previewRecords.length === 0) return;

    setIsQueueing(true);
    try {
      const res = await customerDashboardApi.confirmSyncQueue(previewRecords);
      success('Queued for Synchronization', `${res.queuedCount} items queued for processing.`);
      setPreviewRecords(null);
      setFile(null);
    } catch (err: any) {
      showError('Queueing Failed', err.message);
    } finally {
      setIsQueueing(false);
    }
  };

  const handleExecuteSync = async () => {
    if (isSyncing) return;
    const targetStoreId = isStoreManager ? (user?.storeId || selectedStoreId) : selectedStoreId;
    if (!targetStoreId) {
      showError('Sync Error', isStoreManager ? 'No store assigned to your account.' : 'Please select a store to synchronize.');
      return;
    }

    setIsSyncing(true);
    try {
      if (!isStoreManager && targetStoreId === 'all') {
        const syncEnabledStores = stores.filter(s => s.isSyncEnabled);
        if (syncEnabledStores.length === 0) {
          showError('Sync Failed', 'No stores found with Sync Enabled.');
          return;
        }
        
        let totalCreated = 0;
        let totalUpdated = 0;
        let failedStores = 0;
        
        for (const store of syncEnabledStores) {
          try {
            const res = await customerDashboardApi.executeSync(store.id);
            totalCreated += res.createdCount;
            totalUpdated += res.updatedCount;
          } catch (err) {
            failedStores++;
          }
        }
        
        success(
          'Bulk Synchronization Complete',
          `Created ${totalCreated} new accounts, updated ${totalUpdated} balances across ${syncEnabledStores.length - failedStores} stores.`
        );
        if (failedStores > 0) {
          showError('Sync Partial Failure', `${failedStores} stores failed to sync. Ensure registration payments are cleared.`);
        }
      } else {
        const res = await customerDashboardApi.executeSync(targetStoreId);
        success(
          'Synchronization Complete',
          `Created ${res.createdCount} new customer accounts, updated ${res.updatedCount} balances.`,
        );
      }
    } catch (err: any) {
      showError('Sync Failed', err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title={isStoreManager ? `${user?.storeName || 'Store'} Customer Sync Feed` : 'Customer Data Synchronization Feed'}
        description={
          isStoreManager
            ? `Sync customer records and outstanding ledgers strictly for ${user?.storeName || 'your store'}.`
            : 'Ingest batch ERP customer master records and outstanding ledgers per store location.'
        }
        actions={
          <Link to="/customers">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Customers
            </Button>
          </Link>
        }
      />

      {/* Store Isolation Banner */}
      {isStoreManager && (
        <div className="bg-indigo-50 border border-indigo-200 text-indigo-950 p-4 rounded-xl flex items-start gap-3 shadow-sm">
          <ShieldCheck className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h4 className="text-sm font-semibold text-indigo-950">Store Isolation Active</h4>
            <p className="text-xs text-indigo-800 leading-relaxed">
              You are signed in as Store Owner for <b>{user?.storeName || 'Your Store'}</b>. Any customers or outstanding amounts you upload or sync are automatically assigned solely to your store. You cannot view or modify other stores' records.
            </p>
          </div>
        </div>
      )}

      {/* Sync Execution Card */}
      <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200 shadow-sm flex items-start gap-3">
        <div className="bg-amber-100 p-2 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-semibold text-amber-900">Important Tip</h4>
          <p className="text-xs text-amber-800 leading-relaxed">
            {isStoreManager
              ? 'Upload your store customers in the upload box below, click "Push to Sync Queue", and then click "Execute Sync Now" to apply them to your database.'
              : 'You only need to upload your Excel sheet ONE time, even if it contains customers for multiple stores. The system automatically sorts rows by Store Name. Just click "Push to Sync Queue" once, and then you can select each store in the dropdown below and hit "Execute Sync Now" to process them.'}
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              1. Execute Pending Sync Queue
            </h3>
            <p className="text-xs text-stone-500">
              Run synchronization worker for verified store locations
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-700">Sync Worker Online</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-end gap-3 pt-1">
          <div className="flex-1 w-full">
            {isStoreManager ? (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">Target Store Location</label>
                <div className="flex items-center justify-between px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg">
                  <span className="text-xs font-semibold text-stone-800">{user?.storeName || 'Assigned Store'}</span>
                  <Badge variant="success">Auto Scoped</Badge>
                </div>
              </div>
            ) : (
              <Select
                label="Select Target Store Location *"
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
              >
                <option value="all">-- All Sync-Enabled Stores --</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code}) — {s.isSyncEnabled ? 'Sync Enabled' : 'Payment Pending'}
                  </option>
                ))}
              </Select>
            )}
          </div>

          <Button
            variant="primary"
            onClick={handleExecuteSync}
            isLoading={isSyncing}
            disabled={isSyncing}
            leftIcon={<Play className="w-4 h-4 fill-current" />}
            className="w-full sm:w-auto"
          >
            Execute Sync Now
          </Button>
        </div>
      </div>

      {/* Upload Spreadsheet to Queue Card */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
        <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
          2. Stage New Customer Data Excel to Queue
        </h3>

        <FileUpload
          accept=".xlsx, .xls"
          maxSizeMB={50}
          fileTypeLabel="Customer Excel Spreadsheet (.xlsx, .xls)"
          selectedFiles={file ? [file] : []}
          onFileSelect={handleFileSelect}
          onRemoveFile={() => {
            setFile(null);
            setPreviewRecords(null);
          }}
          helperText="Expected columns: customerCode, name, mobileNumber, creditLimit, outstandingAmount, storeCode"
        />

        {/* Staging Table Preview */}
        {previewRecords && previewRecords.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-stone-100 animate-fadeIn">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Staged Rows Preview ({previewRecords.length})
              </h4>
              <Badge variant="default">{previewRecords.length} Records Verified</Badge>
            </div>

            <div className="overflow-x-auto max-h-72 rounded-xl border border-stone-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Customer ID</th>
                    <th className="py-2 px-3">Name</th>
                    <th className="py-2 px-3">Mobile</th>
                    <th className="py-2 px-3">Store Code</th>
                    <th className="py-2 px-3 text-right">Credit Limit</th>
                    <th className="py-2 px-3 text-right">Outstanding Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {previewRecords.slice(0, 10).map((r, idx) => (
                    <tr key={idx} className="hover:bg-stone-50">
                      <td className="py-2 px-3 font-mono font-medium text-stone-900">
                        {r.customerCode}
                      </td>
                      <td className="py-2 px-3 font-medium text-stone-800">{r.name}</td>
                      <td className="py-2 px-3 font-mono text-stone-600">{r.mobileNumber}</td>
                      <td className="py-2 px-3 font-mono text-indigo-600">
                        {r.storeCode || (isStoreManager ? (user?.storeName || 'My Store') : '—')}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-stone-600">
                        {formatCurrency(r.creditLimit)}
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-amber-700 font-mono">
                        {formatCurrency(r.outstandingAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                onClick={handleQueueRecords}
                isLoading={isQueueing}
                disabled={isQueueing}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Push {previewRecords.length} Records to Sync Queue
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
