import z from "zod";

// Financial Transaction Schema
export const FinancialTransactionSchema = z.object({
  id: z.number().optional(),
  user_id: z.string(),
  type: z.enum(['receita', 'despesa']),
  description: z.string().min(1, 'Descrição é obrigatória'),
  amount: z.number().positive('Valor deve ser positivo'),
  category: z.string().optional(),
  transaction_date: z.string(),
  is_recurring: z.boolean().default(false),
  recurring_frequency: z.enum(['mensal', 'semanal', 'anual']).optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional()
});

export type FinancialTransaction = z.infer<typeof FinancialTransactionSchema>;

// Category Schema
export const CategorySchema = z.object({
  id: z.number().optional(),
  user_id: z.string(),
  name: z.string().min(1, 'Nome da categoria é obrigatório'),
  type: z.enum(['receita', 'despesa']),
  color: z.string().default('#3B82F6'),
  created_at: z.string().optional(),
  updated_at: z.string().optional()
});

export type Category = z.infer<typeof CategorySchema>;

// Notification Settings Schema
export const NotificationSettingsSchema = z.object({
  id: z.number().optional(),
  user_id: z.string(),
  whatsapp_number: z.string().optional(),
  telegram_user_id: z.string().optional(),
  notify_expenses: z.boolean().default(true),
  notify_income: z.boolean().default(true),
  notify_daily_summary: z.boolean().default(false),
  notify_weekly_summary: z.boolean().default(true),
  notify_monthly_summary: z.boolean().default(true),
  created_at: z.string().optional(),
  updated_at: z.string().optional()
});

export type NotificationSettings = z.infer<typeof NotificationSettingsSchema>;

// API Request/Response Schemas
export const CreateTransactionSchema = FinancialTransactionSchema.omit({
  id: true,
  user_id: true,
  created_at: true,
  updated_at: true
});

export const CreateCategorySchema = CategorySchema.omit({
  id: true,
  user_id: true,
  created_at: true,
  updated_at: true
});

export const UpdateNotificationSettingsSchema = NotificationSettingsSchema.omit({
  id: true,
  user_id: true,
  created_at: true,
  updated_at: true
});
