import { X, AlertTriangle } from 'lucide-react';
import { FinancialTransaction } from '@/shared/types';

interface DeleteConfirmModalProps {
  transaction: FinancialTransaction;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
}

export default function DeleteConfirmModal({ transaction, onConfirm, onCancel, isDeleting }: DeleteConfirmModalProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-md mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-red-100 p-2 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Confirmar Exclusão</h2>
          </div>
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-gray-700">
            Tem certeza que deseja excluir esta transação?
          </p>
          
          <div className="bg-gray-50 p-4 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Descrição:</span>
              <span className="font-medium text-gray-900">{transaction.description}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Valor:</span>
              <span className={`font-semibold ${
                transaction.type === 'receita' ? 'text-emerald-600' : 'text-red-600'
              }`}>
                {transaction.type === 'receita' ? '+' : '-'}R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            {transaction.category && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Categoria:</span>
                <span className="font-medium text-gray-900">{transaction.category}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Data:</span>
              <span className="font-medium text-gray-900">{formatDate(transaction.transaction_date)}</span>
            </div>
          </div>

          <p className="text-sm text-red-600">
            ⚠️ Esta ação não pode ser desfeita.
          </p>
        </div>

        <div className="flex space-x-3 p-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {isDeleting ? 'Excluindo...' : 'Excluir'}
          </button>
        </div>
      </div>
    </div>
  );
}

