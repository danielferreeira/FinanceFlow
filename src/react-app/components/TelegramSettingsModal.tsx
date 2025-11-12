import { useState, useEffect } from 'react';
import { X, MessageCircle, Bell } from 'lucide-react';
import { NotificationSettings, UpdateNotificationSettingsSchema } from '@/shared/types';
import toast from 'react-hot-toast';

interface TelegramSettingsModalProps {
  onClose: () => void;
}

export default function TelegramSettingsModal({ onClose }: TelegramSettingsModalProps) {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/notification-settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
        // Show instructions if no Telegram ID is configured
        setShowInstructions(!data.telegram_user_id);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      setError('Erro ao carregar configurações');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setIsSubmitting(true);
    setError('');

    try {
      const data = {
        telegram_user_id: settings.telegram_user_id || undefined,
        notify_expenses: settings.notify_expenses,
        notify_income: settings.notify_income,
        notify_daily_summary: settings.notify_daily_summary,
        notify_weekly_summary: settings.notify_weekly_summary,
        notify_monthly_summary: settings.notify_monthly_summary
      };

      const validated = UpdateNotificationSettingsSchema.parse(data);

      const response = await fetch('/api/notification-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validated),
      });

      if (response.ok) {
        toast.success('Configurações salvas com sucesso!');
        onClose();
      } else {
        const errorMsg = 'Erro ao salvar configurações';
        setError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      const errorMsg = 'Erro ao salvar configurações';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-md mx-4 p-8">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-600">Carregando configurações...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!settings) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-2 rounded-lg">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Configurações Telegram</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Instructions */}
          {showInstructions && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <h3 className="text-blue-800 font-medium mb-3 flex items-center">
                <MessageCircle className="w-4 h-4 mr-2" />
                Como obter seu User ID do Telegram
              </h3>
              <div className="text-blue-700 text-sm space-y-3">
                <div className="bg-blue-100 p-3 rounded border-l-4 border-blue-500">
                  <p className="font-semibold mb-1">📱 Importante:</p>
                  <p>O User ID é diferente do Bot Token. Cada pessoa tem seu próprio User ID único.</p>
                </div>
                <div className="space-y-2">
                  <p className="font-semibold">Método 1: Usando o bot (Recomendado)</p>
                  <p><strong>1.</strong> Abra o Telegram no seu celular ou computador</p>
                  <p><strong>2.</strong> Procure pelo seu bot (use o nome que você deu ao criar no @BotFather)</p>
                  <p><strong>3.</strong> Clique em "Iniciar" ou envie <code className="bg-blue-100 px-2 py-1 rounded font-mono">/start</code></p>
                  <p><strong>4.</strong> O bot responderá com seu User ID automaticamente</p>
                  <p><strong>5.</strong> Copie esse número e cole no campo abaixo</p>
                  <p className="mt-2 text-xs text-blue-600">💡 Você também pode enviar <code className="bg-blue-100 px-2 py-1 rounded font-mono">/id</code> para ver seu ID novamente</p>
                </div>
                <div className="border-t border-blue-200 pt-2 mt-2">
                  <p className="font-semibold">Método 2: Usando outro bot</p>
                  <p><strong>1.</strong> Abra o Telegram</p>
                  <p><strong>2.</strong> Procure por <code className="bg-blue-100 px-2 py-1 rounded font-mono">@userinfobot</code></p>
                  <p><strong>3.</strong> Envie <code className="bg-blue-100 px-2 py-1 rounded font-mono">/start</code></p>
                  <p><strong>4.</strong> O bot mostrará seu User ID</p>
                  <p><strong>5.</strong> Copie o número e cole no campo abaixo</p>
                </div>
              </div>
            </div>
          )}

          {/* Telegram User ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Seu Telegram User ID
            </label>
            <div className="relative">
              <MessageCircle className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={settings.telegram_user_id || ''}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, telegram_user_id: e.target.value }) : null)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors font-mono"
                placeholder="123456789"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              💡 Cole aqui o número que o @FinanceFlowBot enviou para você no Telegram
            </p>
          </div>

          {/* Notification Preferences */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-700 flex items-center">
              <Bell className="w-4 h-4 mr-2" />
              Receber notificações para:
            </h3>
            
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_income}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_income: e.target.checked }) : null)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">💰 Receitas</span>
                <p className="text-xs text-gray-500">Notificação quando uma receita for registrada</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_expenses}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_expenses: e.target.checked }) : null)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">💸 Despesas</span>
                <p className="text-xs text-gray-500">Notificação quando uma despesa for registrada</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_daily_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_daily_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">📊 Resumo diário</span>
                <p className="text-xs text-gray-500">Relatório das movimentações do dia</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_weekly_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_weekly_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">📈 Resumo semanal</span>
                <p className="text-xs text-gray-500">Relatório das movimentações da semana</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_monthly_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_monthly_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">📅 Resumo mensal</span>
                <p className="text-xs text-gray-500">Relatório das movimentações do mês</p>
              </div>
            </label>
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
              className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
