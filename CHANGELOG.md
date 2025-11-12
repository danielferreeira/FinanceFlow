# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

## [1.0.0] - 2025-01-XX

### Adicionado
- Sistema completo de gestão de transações financeiras (receitas e despesas)
- Categorias personalizadas com cores
- Transações recorrentes (semanal, mensal, anual)
- Dashboard interativo com estatísticas
- Gráficos de receitas vs despesas (pizza)
- Gráfico de top 5 despesas por categoria (barras)
- Resumos por período (este mês, este ano)
- Sistema de filtros avançados (tipo, categoria, período, busca)
- Edição de transações
- Confirmação de exclusão com modal
- Notificações via Telegram
- Validação de formulários em tempo real
- Formatação automática de valores monetários
- Notificações toast para feedback do usuário
- Interface responsiva e moderna

### Removido
- Sistema de autenticação (temporariamente removido para focar no core)
- Integração com Google OAuth (temporariamente removida)

### Melhorado
- UX geral do aplicativo
- Performance com uso de useMemo para filtros
- Organização do código
- Tratamento de erros

### Técnico
- Migrado para React 19
- TypeScript configurado
- ESLint configurado
- Build otimizado com Vite
- Cloudflare Workers + D1 para backend

