import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle, Info, AlertCircle } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}) => {
  const iconConfig = {
    danger: {
      icon: AlertCircle,
      bgColor: 'bg-rose-50 text-rose-600',
      btnVariant: 'danger' as const,
    },
    warning: {
      icon: AlertTriangle,
      bgColor: 'bg-amber-50 text-amber-600',
      btnVariant: 'primary' as const,
    },
    info: {
      icon: Info,
      bgColor: 'bg-blue-50 text-blue-600',
      btnVariant: 'primary' as const,
    },
  };

  const { icon: Icon, bgColor, btnVariant } = iconConfig[variant];

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="sm" showCloseButton={false}>
      <div className="flex flex-col items-center text-center">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${bgColor}`}>
          <Icon className="w-6 h-6" />
        </div>
        <h4 className="text-base font-semibold text-stone-900 mb-1.5">{title}</h4>
        <p className="text-xs text-stone-600 leading-relaxed mb-6">{message}</p>
        <div className="flex items-center gap-3 w-full">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={btnVariant}
            className="flex-1"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
