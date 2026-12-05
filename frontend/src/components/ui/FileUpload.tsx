import React, { useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet, Image as ImageIcon, X, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from './Button';

interface FileUploadProps {
  accept?: string;
  maxSizeMB?: number;
  label?: string;
  helperText?: string;
  fileTypeLabel?: string;
  multiple?: boolean;
  onFileSelect: (files: File[]) => void;
  selectedFiles?: File[];
  onRemoveFile?: (index: number) => void;
  className?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  accept = '.xlsx, .xls',
  maxSizeMB = 50,
  label,
  helperText,
  fileTypeLabel = 'Excel file (.xlsx, .xls)',
  multiple = false,
  onFileSelect,
  selectedFiles = [],
  onRemoveFile,
  className,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const validateAndAddFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const validFiles: File[] = [];
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    Array.from(fileList).forEach((file) => {
      if (file.size > maxSizeBytes) {
        setError(`File ${file.name} exceeds max size of ${maxSizeMB}MB.`);
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length > 0) {
      onFileSelect(validFiles);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndAddFiles(e.dataTransfer.files);
  };

  const isExcel = accept.includes('xls');

  return (
    <div className={cn('w-full space-y-2', className)}>
      {label && (
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
          {label}
        </label>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-150 text-center bg-white',
          isDragging
            ? 'border-indigo-500 bg-indigo-50/50 scale-[1.005]'
            : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/50',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => validateAndAddFiles(e.target.files)}
        />

        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
          {isExcel ? (
            <FileSpreadsheet className="w-6 h-6" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>

        <p className="text-sm font-medium text-stone-800 mb-1">
          <span className="text-indigo-600 font-semibold hover:underline">
            Click to upload
          </span>{' '}
          or drag and drop
        </p>

        <p className="text-xs text-stone-500">
          {fileTypeLabel} (up to {maxSizeMB}MB)
        </p>

        {helperText && (
          <p className="text-xs text-stone-400 mt-2">{helperText}</p>
        )}
      </div>

      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

      {/* Selected Files Preview */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2 mt-3">
          <p className="text-xs font-semibold text-stone-600 uppercase tracking-wider">
            Selected File{selectedFiles.length > 1 ? 's' : ''} ({selectedFiles.length})
          </p>
          <div className="space-y-1.5">
            {selectedFiles.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{file.name}</p>
                    <p className="text-[10px] text-stone-400">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                {onRemoveFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(idx);
                    }}
                    className="p-1 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-stone-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
