import { useEffect, useState, useMemo } from 'react';
import { Plus, Settings, DollarSign, TrendingUp, TrendingDown, Search, Filter } from 'lucide-react';
import LoadingSpinner from '@/react-app/components/LoadingSpinner';
import StatsCard from '@/react-app/components/StatsCard';
import TransactionList from '@/react-app/components/TransactionList';
import TransactionModal from '@/react-app/components/TransactionModal';
import TelegramSettingsModal from '@/react-app/components/TelegramSettingsModal';
import { FinancialTransaction } from '@/shared/types';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Toaster } from 'react-hot-toast';

export default function Dashboard() {
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinancialTransaction | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  
  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'receita' | 'despesa'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'today' | 'week' | 'month' | 'year'>('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const response = await fetch('/api/transactions');
      if (response.ok) {
        const data = await response.json();
        setTransactions(data);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTransactionSaved = () => {
    loadTransactions();
    setIsModalOpen(false);
    setEditingTransaction(null);
  };

  const handleTransactionEdit = (transaction: FinancialTransaction) => {
    setEditingTransaction(transaction);
    setIsModalOpen(true);
  };

  const handleTransactionDeleted = (id: number) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleAddNew = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  // Filtros e busca
  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Filtro por tipo
    if (filterType !== 'all') {
      filtered = filtered.filter(t => t.type === filterType);
    }

    // Filtro por categoria
    if (filterCategory !== 'all') {
      filtered = filtered.filter(t => t.category === filterCategory);
    }

    // Filtro por período
    const now = new Date();
    if (filterPeriod === 'today') {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      filtered = filtered.filter(t => {
        const date = new Date(t.transaction_date);
        return date >= today;
      });
    } else if (filterPeriod === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(t => new Date(t.transaction_date) >= weekAgo);
    } else if (filterPeriod === 'month') {
      const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = filtered.filter(t => {
        const date = new Date(t.transaction_date);
        return date >= monthAgo;
      });
    } else if (filterPeriod === 'year') {
      const yearAgo = new Date(now.getFullYear(), 0, 1);
      filtered = filtered.filter(t => {
        const date = new Date(t.transaction_date);
        return date >= yearAgo;
      });
    }

    // Busca por descrição
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(t => 
        t.description.toLowerCase().includes(query) ||
        (t.category && t.category.toLowerCase().includes(query))
      );
    }

    return filtered.sort((a, b) => {
      const dateA = new Date(a.transaction_date).getTime();
      const dateB = new Date(b.transaction_date).getTime();
      return dateB - dateA;
    });
  }, [transactions, filterType, filterCategory, filterPeriod, searchQuery]);

  // Cálculos
  const calculateTotals = () => {
    const income = transactions
      .filter(t => t.type === 'receita')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = transactions
      .filter(t => t.type === 'despesa')
      .reduce((sum, t) => sum + t.amount, 0);

    return { income, expenses, balance: income - expenses };
  };

  const calculatePeriodTotals = () => {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisYear = new Date(now.getFullYear(), 0, 1);
    
    const thisMonthIncome = transactions
      .filter(t => t.type === 'receita' && new Date(t.transaction_date) >= thisMonth)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const thisMonthExpenses = transactions
      .filter(t => t.type === 'despesa' && new Date(t.transaction_date) >= thisMonth)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const thisYearIncome = transactions
      .filter(t => t.type === 'receita' && new Date(t.transaction_date) >= thisYear)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const thisYearExpenses = transactions
      .filter(t => t.type === 'despesa' && new Date(t.transaction_date) >= thisYear)
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      thisMonth: { income: thisMonthIncome, expenses: thisMonthExpenses, balance: thisMonthIncome - thisMonthExpenses },
      thisYear: { income: thisYearIncome, expenses: thisYearExpenses, balance: thisYearIncome - thisYearExpenses }
    };
  };

  const { income, expenses, balance } = calculateTotals();
  const periodTotals = calculatePeriodTotals();

  // Dados para gráficos
  const chartData = useMemo(() => {
    const incomeByCategory: Record<string, number> = {};
    const expensesByCategory: Record<string, number> = {};

    transactions.forEach(t => {
      const category = t.category || 'Sem categoria';
      if (t.type === 'receita') {
        incomeByCategory[category] = (incomeByCategory[category] || 0) + t.amount;
      } else {
        expensesByCategory[category] = (expensesByCategory[category] || 0) + t.amount;
      }
    });

    const pieData = [
      { name: 'Receitas', value: income, color: '#10B981' },
      { name: 'Despesas', value: expenses, color: '#EF4444' }
    ];

    const expensesChartData = Object.entries(expensesByCategory)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return { pieData, expensesChartData };
  }, [transactions, income, expenses]);

  // Categorias únicas para filtro
  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    transactions.forEach(t => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
        <p className="text-gray-600 mt-4">Carregando seus dados...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-white/20 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-emerald-500 to-blue-600 p-2 rounded-lg">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
                FinanceFlow
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsSettingsModalOpen(true)}
                className="p-2 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="Configurações do Telegram"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Receitas"
            value={`R$ ${income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            icon={<TrendingUp className="w-6 h-6 text-white" />}
            className="border-l-4 border-l-emerald-500"
          />
          
          <StatsCard
            title="Despesas"
            value={`R$ ${expenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            icon={<TrendingDown className="w-6 h-6 text-white" />}
            className="border-l-4 border-l-red-500"
          />
          
          <StatsCard
            title="Saldo"
            value={`R$ ${balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            icon={<DollarSign className="w-6 h-6 text-white" />}
            className={`border-l-4 ${balance >= 0 ? 'border-l-emerald-500' : 'border-l-red-500'}`}
          />
        </div>

        {/* Period Summary Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Este Mês</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Receitas:</span>
                <span className="font-semibold text-emerald-600">
                  R$ {periodTotals.thisMonth.income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Despesas:</span>
                <span className="font-semibold text-red-600">
                  R$ {periodTotals.thisMonth.expenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-700 font-medium">Saldo:</span>
                <span className={`font-bold ${periodTotals.thisMonth.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  R$ {periodTotals.thisMonth.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Este Ano</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Receitas:</span>
                <span className="font-semibold text-emerald-600">
                  R$ {periodTotals.thisYear.income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Despesas:</span>
                <span className="font-semibold text-red-600">
                  R$ {periodTotals.thisYear.expenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-700 font-medium">Saldo:</span>
                <span className={`font-bold ${periodTotals.thisYear.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  R$ {periodTotals.thisYear.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Receitas vs Despesas</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData.pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${percent ? (percent * 100).toFixed(0) : 0}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 5 Despesas por Categoria</h3>
            {chartData.expensesChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.expensesChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                  <Bar dataKey="value" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500">
                <p>Nenhuma despesa encontrada</p>
              </div>
            )}
          </div>
        </div>

        {/* Transactions Section */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-semibold text-gray-900">Movimentações</h2>
            <div className="flex items-center space-x-2 w-full md:w-auto">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="p-2 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="Filtros"
              >
                <Filter className="w-5 h-5" />
              </button>
              <button
                onClick={handleAddNew}
                className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg hover:shadow-xl flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Movimentação</span>
              </button>
            </div>
          </div>

          {/* Filtros */}
          {showFilters && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-gray-700">Filtros</h3>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterType('all');
                    setFilterCategory('all');
                    setFilterPeriod('all');
                  }}
                  className="text-sm text-gray-600 hover:text-gray-800"
                >
                  Limpar filtros
                </button>
              </div>
              
              {/* Busca */}
              <div className="relative">
                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Buscar por descrição ou categoria..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Filtro por tipo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as 'all' | 'receita' | 'despesa')}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="all">Todos</option>
                    <option value="receita">Receitas</option>
                    <option value="despesa">Despesas</option>
                  </select>
                </div>

                {/* Filtro por categoria */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="all">Todas</option>
                    {uniqueCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Filtro por período */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Período</label>
                  <select
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value as 'all' | 'today' | 'week' | 'month' | 'year')}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="all">Todos</option>
                    <option value="today">Hoje</option>
                    <option value="week">Últimos 7 dias</option>
                    <option value="month">Este mês</option>
                    <option value="year">Este ano</option>
                  </select>
                </div>
              </div>

              {/* Contador de resultados */}
              <div className="text-sm text-gray-600">
                Mostrando {filteredTransactions.length} de {transactions.length} transações
              </div>
            </div>
          )}
          
          <TransactionList 
            transactions={filteredTransactions}
            onTransactionDeleted={handleTransactionDeleted}
            onTransactionEdit={handleTransactionEdit}
          />
        </div>
      </main>

      {/* Modals */}
      {isModalOpen && (
        <TransactionModal
          onClose={() => {
            setIsModalOpen(false);
            setEditingTransaction(null);
          }}
          onTransactionSaved={handleTransactionSaved}
          transaction={editingTransaction}
        />
      )}
      
      {isSettingsModalOpen && (
        <TelegramSettingsModal
          onClose={() => setIsSettingsModalOpen(false)}
        />
      )}
    </div>
  );
}
