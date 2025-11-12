import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  CreateTransactionSchema,
  CreateCategorySchema,
  UpdateNotificationSettingsSchema
} from "@/shared/types";

type Bindings = {
  DB: D1Database;
  TELEGRAM_BOT_TOKEN: string;
};

// Fixed user ID for development (no auth)
const DEFAULT_USER_ID = 'default-user';

console.log('=== WORKER LOADED ===');
console.log('Worker iniciado em:', new Date().toISOString());
console.log('Modo: SEM AUTENTICAÇÃO (user_id fixo:', DEFAULT_USER_ID, ')');

const app = new Hono<{ Bindings: Bindings }>();

// Log all requests for debugging
app.use('*', async (c, next) => {
  console.log('=== WORKER REQUEST ===');
  console.log('Method:', c.req.method);
  console.log('URL:', c.req.url);
  console.log('Path:', c.req.path);
  await next();
});

// Enable CORS
app.use('*', cors({
  origin: '*',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Helper functions (removed generateId as it's not used without auth)

// Test route to check database connection
app.get('/api/test-db', async (c) => {
  try {
    // Try to query a simple table to check if DB is accessible
    const result = await c.env.DB.prepare('SELECT name FROM sqlite_master WHERE type="table"').all();
    return c.json({ 
      success: true, 
      tables: result.results?.map((r: any) => r.name) || [],
      message: 'Database connection OK'
    });
  } catch (error) {
    console.error('Database test error:', error);
    return c.json({ 
      success: false, 
      error: error instanceof Error ? error.message : String(error) 
    }, 500);
  }
});

// Financial transactions routes
app.get('/api/transactions', async (c) => {
  try {
    const { results, error } = await c.env.DB.prepare(`
      SELECT * FROM financial_transactions 
      WHERE user_id = ? 
      ORDER BY transaction_date DESC, created_at DESC
    `).bind(DEFAULT_USER_ID).all();

    if (error) {
      console.error('Database error in GET /api/transactions:', error);
      return c.json({ error: 'Database error', details: error }, 500);
    }

    return c.json(results || []);
  } catch (error) {
    console.error('Error in GET /api/transactions:', error);
    return c.json({ 
      error: 'Failed to load transactions', 
      details: error instanceof Error ? error.message : String(error) 
    }, 500);
  }
});

app.post('/api/transactions', async (c) => {
  try {
    const body = await c.req.json();
    const validatedData = CreateTransactionSchema.parse(body);
    
    const { success } = await c.env.DB.prepare(`
      INSERT INTO financial_transactions (
        user_id, type, description, amount, category, 
        transaction_date, is_recurring, recurring_frequency
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      DEFAULT_USER_ID,
      validatedData.type,
      validatedData.description,
      validatedData.amount,
      validatedData.category || null,
      validatedData.transaction_date,
      validatedData.is_recurring ? 1 : 0,
      validatedData.recurring_frequency || null
    ).run();

    if (success) {
      // Send Telegram notification
      await sendTelegramNotification(c.env, DEFAULT_USER_ID, validatedData);
      return c.json({ success: true }, 201);
    }

    return c.json({ error: 'Failed to create transaction' }, 500);
  } catch (error) {
    console.error('Error creating transaction:', error);
    return c.json({ error: 'Invalid transaction data' }, 400);
  }
});

app.put('/api/transactions/:id', async (c) => {
  try {
    const transactionId = c.req.param('id');
    const body = await c.req.json();
    const validatedData = CreateTransactionSchema.parse(body);
    
    const { success } = await c.env.DB.prepare(`
      UPDATE financial_transactions SET
        type = ?,
        description = ?,
        amount = ?,
        category = ?,
        transaction_date = ?,
        is_recurring = ?,
        recurring_frequency = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).bind(
      validatedData.type,
      validatedData.description,
      validatedData.amount,
      validatedData.category || null,
      validatedData.transaction_date,
      validatedData.is_recurring ? 1 : 0,
      validatedData.recurring_frequency || null,
      transactionId,
      DEFAULT_USER_ID
    ).run();

    if (success) {
      return c.json({ success: true });
    }

    return c.json({ error: 'Transaction not found' }, 404);
  } catch (error) {
    console.error('Error updating transaction:', error);
    return c.json({ error: 'Invalid transaction data' }, 400);
  }
});

app.delete('/api/transactions/:id', async (c) => {
  const transactionId = c.req.param('id');
  
  const { success } = await c.env.DB.prepare(`
    DELETE FROM financial_transactions 
    WHERE id = ? AND user_id = ?
  `).bind(transactionId, DEFAULT_USER_ID).run();

  if (success) {
    return c.json({ success: true });
  }

  return c.json({ error: 'Transaction not found' }, 404);
});

// Categories routes
app.get('/api/categories', async (c) => {
  try {
    const { results, error } = await c.env.DB.prepare(`
      SELECT * FROM categories 
      WHERE user_id = ? OR user_id = 'seed'
      ORDER BY name ASC
    `).bind(DEFAULT_USER_ID).all();

    if (error) {
      console.error('Database error in GET /api/categories:', error);
      return c.json({ error: 'Database error', details: error }, 500);
    }

    return c.json(results || []);
  } catch (error) {
    console.error('Error in GET /api/categories:', error);
    return c.json({ 
      error: 'Failed to load categories', 
      details: error instanceof Error ? error.message : String(error) 
    }, 500);
  }
});

app.post('/api/categories', async (c) => {
  try {
    const body = await c.req.json();
    const validatedData = CreateCategorySchema.parse(body);
    
    const { success } = await c.env.DB.prepare(`
      INSERT INTO categories (user_id, name, type, color) 
      VALUES (?, ?, ?, ?)
    `).bind(
      DEFAULT_USER_ID,
      validatedData.name,
      validatedData.type,
      validatedData.color
    ).run();

    if (success) {
      return c.json({ success: true }, 201);
    }

    return c.json({ error: 'Failed to create category' }, 500);
  } catch (error) {
    console.error('Error creating category:', error);
    return c.json({ error: 'Invalid category data' }, 400);
  }
});

// Notification settings routes
app.get('/api/notification-settings', async (c) => {
  try {
    let result = await c.env.DB.prepare(`
      SELECT * FROM notification_settings WHERE user_id = ?
    `).bind(DEFAULT_USER_ID).first();

    if (!result) {
      // Create default settings if none exist
      const { success, error: insertError } = await c.env.DB.prepare(`
        INSERT INTO notification_settings (
          user_id, 
          notify_expenses, 
          notify_income, 
          notify_daily_summary, 
          notify_weekly_summary, 
          notify_monthly_summary
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).bind(DEFAULT_USER_ID, 1, 1, 0, 1, 1).run();
      
      if (insertError) {
        console.error('Error creating default notification settings:', insertError);
        return c.json({ 
          error: 'Failed to create notification settings', 
          details: insertError 
        }, 500);
      }
      
      if (success) {
        result = await c.env.DB.prepare(`
          SELECT * FROM notification_settings WHERE user_id = ?
        `).bind(DEFAULT_USER_ID).first();
      }
    }

    // Convert boolean fields from SQLite integers
    if (result) {
      const settings = {
        ...result,
        notify_expenses: Boolean(result.notify_expenses),
        notify_income: Boolean(result.notify_income),
        notify_daily_summary: Boolean(result.notify_daily_summary),
        notify_weekly_summary: Boolean(result.notify_weekly_summary),
        notify_monthly_summary: Boolean(result.notify_monthly_summary)
      };
      return c.json(settings);
    }

    return c.json({ error: 'Failed to load notification settings' }, 500);
  } catch (error) {
    console.error('Error loading notification settings:', error);
    return c.json({ 
      error: 'Failed to load notification settings',
      details: error instanceof Error ? error.message : String(error)
    }, 500);
  }
});

app.put('/api/notification-settings', async (c) => {
  try {
    const body = await c.req.json();
    const validatedData = UpdateNotificationSettingsSchema.parse(body);
    
    // First, ensure the user has notification settings
    const existing = await c.env.DB.prepare(`
      SELECT id FROM notification_settings WHERE user_id = ?
    `).bind(DEFAULT_USER_ID).first();

    let success = false;

    if (existing) {
      // Update existing settings
      const updateResult = await c.env.DB.prepare(`
        UPDATE notification_settings SET 
          telegram_user_id = ?,
          notify_expenses = ?,
          notify_income = ?,
          notify_daily_summary = ?,
          notify_weekly_summary = ?,
          notify_monthly_summary = ?
        WHERE user_id = ?
      `).bind(
        validatedData.telegram_user_id || null,
        validatedData.notify_expenses ? 1 : 0,
        validatedData.notify_income ? 1 : 0,
        validatedData.notify_daily_summary ? 1 : 0,
        validatedData.notify_weekly_summary ? 1 : 0,
        validatedData.notify_monthly_summary ? 1 : 0,
        DEFAULT_USER_ID
      ).run();

      success = updateResult.success;
    } else {
      // Create new settings
      const insertResult = await c.env.DB.prepare(`
        INSERT INTO notification_settings (
          user_id,
          telegram_user_id,
          notify_expenses,
          notify_income,
          notify_daily_summary,
          notify_weekly_summary,
          notify_monthly_summary
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        DEFAULT_USER_ID,
        validatedData.telegram_user_id || null,
        validatedData.notify_expenses ? 1 : 0,
        validatedData.notify_income ? 1 : 0,
        validatedData.notify_daily_summary ? 1 : 0,
        validatedData.notify_weekly_summary ? 1 : 0,
        validatedData.notify_monthly_summary ? 1 : 0
      ).run();

      success = insertResult.success;
    }

    if (success) {
      const updated = await c.env.DB.prepare(`
        SELECT * FROM notification_settings WHERE user_id = ?
      `).bind(DEFAULT_USER_ID).first();

      if (updated) {
        const settings = {
          ...updated,
          notify_expenses: Boolean(updated.notify_expenses),
          notify_income: Boolean(updated.notify_income),
          notify_daily_summary: Boolean(updated.notify_daily_summary),
          notify_weekly_summary: Boolean(updated.notify_weekly_summary),
          notify_monthly_summary: Boolean(updated.notify_monthly_summary)
        };
        return c.json(settings);
      }
    }

    return c.json({ error: 'Failed to update notification settings' }, 500);
  } catch (error) {
    console.error('Error updating notification settings:', error);
    return c.json({ error: 'Invalid notification settings data' }, 400);
  }
});

// Telegram webhook route
app.post('/api/telegram/webhook', async (c) => {
  try {
    const body = await c.req.json();
    
    // Handle /start command
    if (body.message?.text === '/start') {
      const chatId = body.message.chat.id;
      const userId = body.message.from.id;
      const userName = body.message.from.first_name || body.message.from.username || 'Usuário';
      
      console.log('Telegram /start command received from chat:', chatId, 'user:', userId);
      
      // Update notification settings with Telegram user ID
      const { error: dbError } = await c.env.DB.prepare(`
        UPDATE notification_settings 
        SET telegram_user_id = ? 
        WHERE user_id = ?
      `).bind(String(userId), DEFAULT_USER_ID).run();
      
      if (dbError) {
        console.error('Error updating telegram_user_id:', dbError);
      }
      
      // Send welcome message with user ID
      await sendTelegramMessage(
        c.env,
        chatId,
        `✅ *Bem-vindo ao FinanceFlow, ${userName}\\!*\n\n` +
        `Seu ID do Telegram foi configurado automaticamente\\.\n` +
        `Agora você receberá notificações sobre suas movimentações financeiras\\.\n\n` +
        `📋 *Seu ID do Telegram:*\n\`${userId}\`\n\n` +
        `💡 *Dica:* Você pode copiar este ID e colar nas configurações do app se necessário\\.\n\n` +
        `_Configure suas preferências de notificação no app\\._`,
        'MarkdownV2'
      );
    }
    
    // Handle /id command - show user ID
    if (body.message?.text === '/id') {
      const chatId = body.message.chat.id;
      const userId = body.message.from.id;
      
      await sendTelegramMessage(
        c.env,
        chatId,
        `🆔 *Seu ID do Telegram:*\n\`${userId}\`\n\n` +
        `Copie este ID e cole nas configurações do app para receber notificações\\.`,
        'MarkdownV2'
      );
    }
    
    return c.json({ ok: true });
  } catch (error) {
    console.error('Telegram webhook error:', error);
    return c.json({ error: 'Webhook processing failed' }, 500);
  }
});

// Telegram notification function
async function sendTelegramNotification(env: Bindings, userId: string, transaction: any) {
  try {
    // Get user's notification settings
    const settings = await env.DB.prepare(`
      SELECT * FROM notification_settings WHERE user_id = ?
    `).bind(userId).first() as any;

    if (!settings || !settings.telegram_user_id) {
      console.log('No Telegram User ID configured for user:', userId);
      return; // No Telegram User ID configured
    }

    // Check if user wants notifications for this type
    const shouldNotify = transaction.type === 'receita' 
      ? Boolean(settings.notify_income)
      : Boolean(settings.notify_expenses);

    if (!shouldNotify) {
      console.log('User has disabled notifications for this type:', transaction.type);
      return; // User doesn't want this type of notification
    }

    // Format the message
    const emoji = transaction.type === 'receita' ? '💰' : '💸';
    const typeText = transaction.type === 'receita' ? 'Receita' : 'Despesa';
    const amount = `R$ ${transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
    
    let message = `${emoji} *${typeText} registrada*\n\n`;
    message += `📝 ${transaction.description}\n`;
    message += `💵 ${amount}\n`;
    
    if (transaction.category) {
      message += `🏷️ ${transaction.category}\n`;
    }
    
    message += `📅 ${new Date(transaction.transaction_date).toLocaleDateString('pt-BR')}\n`;
    
    if (transaction.is_recurring) {
      message += `🔄 Recorrente (${transaction.recurring_frequency})\n`;
    }
    
    message += `\n_Via FinanceFlow_`;

    console.log('Sending Telegram notification to:', settings.telegram_user_id);
    await sendTelegramMessage(env, settings.telegram_user_id, message, 'Markdown');
  } catch (error) {
    console.error('Error sending Telegram notification:', error);
  }
}

// Helper function to send Telegram messages
async function sendTelegramMessage(env: Bindings, chatId: string | number, text: string, parseMode: string = 'Markdown') {
  try {
    console.log('Sending Telegram message to chat:', chatId);
    const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: parseMode
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to send Telegram message:', errorText);
      console.error('Response status:', response.status);
    } else {
      console.log('Telegram message sent successfully');
    }
  } catch (error) {
    console.error('Error sending Telegram message:', error);
  }
}

// Catch-all route for debugging - should be last
app.all('*', async (c) => {
  console.log('=== CATCH-ALL ROUTE ===');
  console.log('Method:', c.req.method);
  console.log('Path:', c.req.path);
  console.log('URL:', c.req.url);
  console.log('Esta rota não foi capturada por nenhuma rota anterior');
  
  // If it's an API route that wasn't caught, return 404
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'Route not found', path: c.req.path }, 404);
  }
  
  // For non-API routes, let the SPA handle it
  return c.text('Not found', 404);
});

export default app;
