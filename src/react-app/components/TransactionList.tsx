import { useState } from 'react';
import { Trash2, Calendar, Tag, Edit } from 'lucide-react';
import { FinancialTransaction } from '@/shared/types';
import DeleteConfirmModal from './DeleteConfirmModal';
import toast from 'react-hot-toast';

interface TransactionListProps {
  transactions: FinancialTransaction[];
  onTransactionDeleted: (id: number) => void;
  onTransactionEdit: (transaction: FinancialTransaction) => void;
}

export default function TransactionList({ transactions, onTransactionDeleted, onTransactionEdit }: TransactionListProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<FinancialTransaction | null>(null);

  const handleDeleteClick = (transaction: FinancialTransaction) => {
    setTransactionToDelete(transaction);
  };

  const handleDeleteConfirm = async () => {
    if (!transactionToDelete?.id) return;
    
    setDeletingId(transactionToDelete.id);
    try {
      const response = await fetch(`/api/transactions/${transactionToDelete.id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        toast.success('Transação excluída com sucesso!');
        onTransactionDeleted(transactionToDelete.id);
        setTransactionToDelete(null);
      } else {
        toast.error('Erro ao excluir transação');
      }
    } catch (error) {
      console.error('Error deleting transaction:', error);
      toast.error('Erro ao excluir transação');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <Calendar className="w-16 h-16 mx-auto" />
        </div>
        <h3 className="text-lg font-medium text-gray-500 mb-2">
          Nenhuma movimentação encontrada
        </h3>
        <p className="text-gray-400">
          Adicione sua primeira receita ou despesa para começar
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {transactions.map((transaction) => (
        <div
          key={transaction.id}
          className="bg-white/60 backdrop-blur-sm p-4 rounded-lg border border-white/30 hover:shadow-md transition-all duration-200"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${
                  transaction.type === 'receita' ? 'bg-emerald-500' : 'bg-red-500'
                }`} />
                <h3 className="font-medium text-gray-900">{transaction.description}</h3>
                {transaction.category && (
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <Tag className="w-3 h-3" />
                    <span>{transaction.category}</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(transaction.transaction_date)}</span>
                </div>
                {transaction.is_recurring && (
                  <span className="bg-blue-100 text-blue-600 px-2 py-1 rounded-full text-xs font-medium">
                    {transaction.recurring_frequency}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <span className={`text-lg font-semibold ${
                transaction.type === 'receita' ? 'text-emerald-600' : 'text-red-600'
              }`}>
                {transaction.type === 'receita' ? '+' : '-'}R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              
              <button
                onClick={() => onTransactionEdit(transaction)}
                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Editar"
              >
                <Edit className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => handleDeleteClick(transaction)}
                disabled={deletingId === transaction.id}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
      
      {transactionToDelete && (
        <DeleteConfirmModal
          transaction={transactionToDelete}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setTransactionToDelete(null)}
          isDeleting={deletingId === transactionToDelete.id}
        />
      )}
    </div>
  );
}
