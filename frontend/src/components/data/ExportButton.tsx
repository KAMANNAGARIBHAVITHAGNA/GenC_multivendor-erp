import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import { apiClient } from '@/api/client';
import { useToast } from '@/context/ToastContext';

interface ExportButtonProps {
  endpoint: string;
  filename?: string;
  queryParams?: Record<string, any>;
  className?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  endpoint,
  filename = 'export',
  queryParams = {},
  className,
}) => {
  const { error } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: 'xlsx' | 'csv') => {
    setIsExporting(true);
    setIsOpen(false);
    try {
      const response = await apiClient.get(`/export/${endpoint}`, {
        params: { ...queryParams, format },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${filename}-${new Date().toISOString().slice(0, 10)}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      error('Export Failed', err.message || 'Could not download export file');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative inline-block text-left">
      <Button
        variant="outline"
        size="sm"
        isLoading={isExporting}
        leftIcon={<Download className="w-3.5 h-3.5" />}
        rightIcon={<ChevronDown className="w-3 h-3 text-stone-400" />}
        onClick={() => setIsOpen((prev) => !prev)}
        className={className}
      >
        Export
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-white border border-stone-200 shadow-dropdown py-1 z-40 animate-fadeIn">
            <button
              onClick={() => handleExport('xlsx')}
              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-stone-700 hover:bg-stone-50 transition-colors text-left"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-stone-700 hover:bg-stone-50 transition-colors text-left"
            >
              <FileText className="w-4 h-4 text-sky-600" />
              <span>CSV (.csv)</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
