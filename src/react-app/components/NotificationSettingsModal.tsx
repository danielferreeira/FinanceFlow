import { useState, useEffect } from 'react';
import { X, Smartphone, Bell } from 'lucide-react';
import { NotificationSettings, UpdateNotificationSettingsSchema } from '@/shared/types';

interface NotificationSettingsModalProps {
  onClose: () => void;
}

export default function NotificationSettingsModal({ onClose }: NotificationSettingsModalProps) {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/notification-settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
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
        whatsapp_number: settings.whatsapp_number || undefined,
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
        onClose();
      } else {
        setError('Erro ao salvar configurações');
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      setError('Erro ao salvar configurações');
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
      <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 w-full max-w-md mx-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-emerald-500 to-blue-600 p-2 rounded-lg">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Configurações WhatsApp</h2>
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

          {/* WhatsApp Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Número do WhatsApp
            </label>
            <div className="relative">
              <Smartphone className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="tel"
                value={settings.whatsapp_number || ''}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, whatsapp_number: e.target.value }) : null)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                placeholder="+55 11 99999-9999"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Incluir código do país (Ex: +55 para Brasil)
            </p>
          </div>

          {/* Notification Preferences */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-700">Receber notificações para:</h3>
            
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_income}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_income: e.target.checked }) : null)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Receitas</span>
                <p className="text-xs text-gray-500">Notificação quando uma receita for registrada</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_expenses}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_expenses: e.target.checked }) : null)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Despesas</span>
                <p className="text-xs text-gray-500">Notificação quando uma despesa for registrada</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_daily_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_daily_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Resumo diário</span>
                <p className="text-xs text-gray-500">Relatório das movimentações do dia</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_weekly_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_weekly_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Resumo semanal</span>
                <p className="text-xs text-gray-500">Relatório das movimentações da semana</p>
              </div>
            </label>

            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.notify_monthly_summary}
                onChange={(e) => setSettings(prev => prev ? ({ ...prev, notify_monthly_summary: e.target.checked }) : null)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">Resumo mensal</span>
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
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
