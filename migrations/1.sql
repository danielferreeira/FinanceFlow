
CREATE TABLE financial_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL, -- 'receita' ou 'despesa'
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  category TEXT,
  transaction_date DATE NOT NULL,
  is_recurring BOOLEAN DEFAULT 0,
  recurring_frequency TEXT, -- 'mensal', 'semanal', 'anual'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notification_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL UNIQUE,
  whatsapp_number TEXT,
  telegram_user_id TEXT,
  notify_expenses BOOLEAN DEFAULT 1,
  notify_income BOOLEAN DEFAULT 1,
  notify_daily_summary BOOLEAN DEFAULT 0,
  notify_weekly_summary BOOLEAN DEFAULT 1,
  notify_monthly_summary BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'receita' ou 'despesa'
  color TEXT DEFAULT '#3B82F6',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_financial_transactions_user_id ON financial_transactions(user_id);
CREATE INDEX idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX idx_categories_user_id ON categories(user_id);
