import { useState, useEffect } from 'react';
import { X, DollarSign, Calendar, Tag, Plus } from 'lucide-react';
import { CreateTransactionSchema, Category, FinancialTransaction } from '@/shared/types';
import toast from 'react-hot-toast';

interface TransactionModalProps {
  onClose: () => void;
  onTransactionSaved: () => void;
  transaction?: FinancialTransaction | null;
}

const formatAmountForDisplay = (amount: number | string | undefined): string => {
  if (!amount) return '';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '';
  return num.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export default function TransactionModal({ onClose, onTransactionSaved, transaction }: TransactionModalProps) {
  const isEditing = !!transaction;
  const [categories, setCategories] = useState<Category[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [formData, setFormData] = useState({
    type: (transaction?.type || 'despesa') as 'receita' | 'despesa',
    description: transaction?.description || '',
    amount: formatAmountForDisplay(transaction?.amount) || '',
    category: transaction?.category || '',
    transaction_date: transaction?.transaction_date ? new Date(transaction.transaction_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    is_recurring: transaction?.is_recurring || false,
    recurring_frequency: transaction?.recurring_frequency || undefined as 'mensal' | 'semanal' | 'anual' | undefined
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  useEffect(() => {
    loadCategories();
  }, [formData.type]);

  const loadCategories = async () => {
    try {
      setIsLoadingCategories(true);
      const response = await fetch('/api/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data || []);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const formatCurrency = (value: string): string => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '');
    if (!numbers) return '';
    
    // Converte para número e divide por 100 para ter centavos
    const amount = parseFloat(numbers) / 100;
    
    // Formata como moeda brasileira
    return amount.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Se o campo estiver vazio, permite limpar
    if (value === '') {
      setFormData(prev => ({ ...prev, amount: '' }));
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.amount;
        return newErrors;
      });
      return;
    }
    
    // Formata o valor
    const formatted = formatCurrency(value);
    setFormData(prev => ({ ...prev, amount: formatted }));
    
    // Validação em tempo real
    const numericValue = parseFloat(formatted.replace(/\./g, '').replace(',', '.'));
    if (isNaN(numericValue) || numericValue <= 0) {
      setErrors(prev => ({ ...prev, amount: 'Valor deve ser maior que zero' }));
    } else {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.amount;
        return newErrors;
      });
    }
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, description: value }));
    
    // Validação em tempo real
    if (value.trim().length === 0) {
      setErrors(prev => ({ ...prev, description: 'Descrição é obrigatória' }));
    } else {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.description;
        return newErrors;
      });
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Nome da categoria é obrigatório');
      return;
    }

    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          type: formData.type,
          color: formData.type === 'receita' ? '#10B981' : '#EF4444'
        }),
      });

      if (response.ok) {
        toast.success('Categoria criada com sucesso!');
        setFormData(prev => ({ ...prev, category: newCategoryName.trim() }));
        setNewCategoryName('');
        setShowNewCategory(false);
        loadCategories();
      } else {
        toast.error('Erro ao criar categoria');
      }
    } catch (error) {
      console.error('Error creating category:', error);
      toast.error('Erro ao criar categoria');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Converte valor formatado para número
      const numericAmount = parseFloat(formData.amount.replace(/\./g, '').replace(',', '.'));
      
      if (isNaN(numericAmount) || numericAmount <= 0) {
        setErrors({ amount: 'Valor inválido' });
        toast.error('Valor inválido');
        setIsSubmitting(false);
        return;
      }

      const data = {
        type: formData.type,
        description: formData.description.trim(),
        amount: numericAmount,
        category: formData.category || undefined,
        transaction_date: formData.transaction_date,
        is_recurring: formData.is_recurring,
        recurring_frequency: formData.is_recurring ? formData.recurring_frequency : undefined
      };

      const validated = CreateTransactionSchema.parse(data);

      const url = isEditing ? `/api/transactions/${transaction.id}` : '/api/transactions';
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validated),
      });

      if (response.ok) {
        toast.success(isEditing ? 'Transação atualizada com sucesso!' : 'Transação criada com sucesso!');
        onTransactionSaved();
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Erro ao salvar movimentação');
      }
    } catch (err: any) {
      console.error('Error saving transaction:', err);
      if (err.errors) {
        const zodErrors: Record<string, string> = {};
        err.errors.forEach((error: any) => {
          if (error.path) {
            zodErrors[error.path[0]] = error.message;
          }
        });
        setErrors(zodErrors);
      }
      toast.error('Erro ao salvar movimentação');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(cat => cat.type === formData.type);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-white/95 backdrop-blur-sm z-10">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditing ? 'Editar Movimentação' : 'Nova Movimentação'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormData(prev => ({ ...prev, type: 'receita', category: '' }));
                  setShowNewCategory(false);
                }}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.type === 'receita'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-gray-200 hover:border-emerald-300'
                }`}
              >
                + Receita
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormData(prev => ({ ...prev, type: 'despesa', category: '' }));
                  setShowNewCategory(false);
                }}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.type === 'despesa'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-200 hover:border-red-300'
                }`}
              >
                - Despesa
              </button>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descrição <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.description}
              onChange={handleDescriptionChange}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
                errors.description ? 'border-red-500' : 'border-gray-200'
              }`}
              placeholder="Ex: Salário, Mercado, Gasolina..."
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1">{errors.description}</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Valor <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                required
                value={formData.amount}
                onChange={handleAmountChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
                  errors.amount ? 'border-red-500' : 'border-gray-200'
                }`}
                placeholder="0,00"
              />
            </div>
            {errors.amount && (
              <p className="text-red-500 text-xs mt-1">{errors.amount}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categoria
            </label>
            {!showNewCategory ? (
              <div className="space-y-2">
                <div className="relative">
                  <Tag className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors appearance-none bg-white"
                    disabled={isLoadingCategories}
                  >
                    <option value="">Selecione uma categoria</option>
                    {filteredCategories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewCategory(true)}
                  className="w-full flex items-center justify-center space-x-2 text-sm text-emerald-600 hover:text-emerald-700 py-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Criar nova categoria</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="Nome da categoria"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateCategory();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="px-4 py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
                  >
                    Criar
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCategory(false);
                    setNewCategoryName('');
                  }}
                  className="w-full text-sm text-gray-600 hover:text-gray-700 py-2"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="date"
                required
                value={formData.transaction_date}
                onChange={(e) => setFormData(prev => ({ ...prev, transaction_date: e.target.value }))}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {/* Recurring */}
          <div>
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={formData.is_recurring}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  is_recurring: e.target.checked,
                  recurring_frequency: e.target.checked ? 'mensal' : undefined
                }))}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Movimentação recorrente
              </span>
            </label>

            {formData.is_recurring && (
              <div className="mt-3">
                <select
                  value={formData.recurring_frequency || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    recurring_frequency: e.target.value as 'mensal' | 'semanal' | 'anual'
                  }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                >
                  <option value="semanal">Semanal</option>
                  <option value="mensal">Mensal</option>
                  <option value="anual">Anual</option>
                </select>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : (isEditing ? 'Atualizar' : 'Salvar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

