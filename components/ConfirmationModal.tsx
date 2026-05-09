
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning';
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  variant = 'danger'
}) => {
  if (!isOpen) return null;

  const accentColor = variant === 'danger' ? 'red' : 'orange';

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="p-6 pb-2 flex justify-end">
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400">
            <X size={20} />
          </button>
        </div>
        
        <div className="px-8 pb-8 flex flex-col items-center text-center">
          <div className={`w-16 h-16 rounded-3xl mb-6 flex items-center justify-center ${variant === 'danger' ? 'bg-red-50 text-red-500' : 'bg-orange-50 text-orange-500'}`}>
            <AlertTriangle size={32} />
          </div>
          
          <h3 className="text-xl font-black text-slate-800 mb-2">{title}</h3>
          <p className="text-sm font-medium text-slate-500 leading-relaxed mb-8">
            {message}
          </p>
          
          <div className="flex flex-col w-full gap-3">
            <button 
              onClick={() => { onConfirm(); onClose(); }}
              className={`w-full py-4 rounded-2xl font-black transition-all active:scale-95 shadow-lg ${
                variant === 'danger' 
                ? 'bg-red-500 text-white shadow-red-200 hover:bg-red-600' 
                : 'bg-orange-500 text-white shadow-orange-200 hover:bg-orange-600'
              }`}
            >
              {confirmText}
            </button>
            <button 
              onClick={onClose}
              className="w-full py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-50 transition-all"
            >
              {cancelText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
