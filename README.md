# FinanceFlow 💰

Aplicativo de controle financeiro pessoal com notificações via Telegram, desenvolvido com React, TypeScript, Cloudflare Workers e D1.

## 🚀 Funcionalidades

### Gestão Financeira
- ✅ **Receitas e Despesas**: Registre todas suas movimentações financeiras
- ✅ **Categorias Personalizadas**: Organize suas transações por categorias
- ✅ **Transações Recorrentes**: Configure despesas/receitas que se repetem
- ✅ **Edição e Exclusão**: Edite ou exclua transações facilmente

### Visualizações e Análises
- ✅ **Dashboard Interativo**: Veja suas finanças em tempo real
- ✅ **Gráficos**: Visualize receitas vs despesas e top categorias
- ✅ **Resumos por Período**: Acompanhe seus gastos mensais e anuais
- ✅ **Filtros Avançados**: Filtre por tipo, categoria, período e busque por descrição

### Notificações
- ✅ **Telegram**: Receba notificações automáticas no Telegram
- ✅ **Configurável**: Escolha quais eventos deseja ser notificado

### Interface
- ✅ **Design Moderno**: Interface limpa e intuitiva
- ✅ **Responsivo**: Funciona perfeitamente em desktop e mobile
- ✅ **Validação em Tempo Real**: Feedback imediato ao preencher formulários
- ✅ **Notificações Toast**: Feedback visual para todas as ações

## 📋 Pré-requisitos

- Node.js 18+ e npm
- Conta no Cloudflare (para deploy)
- Bot do Telegram (opcional, para notificações)

## 🛠️ Instalação

### 1. Clone o repositório

```bash
git clone <seu-repositorio>
cd FinanceFlow
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo `.dev.vars.example` para `.dev.vars`:

```bash
cp .dev.vars.example .dev.vars
```

Edite o arquivo `.dev.vars` e adicione suas credenciais:

```env
TELEGRAM_BOT_TOKEN=seu_token_do_bot_aqui
```

**Como obter o token do Telegram:**
1. Abra o Telegram e procure por `@BotFather`
2. Envie o comando `/newbot`
3. Siga as instruções para criar seu bot
4. Copie o token fornecido e cole no arquivo `.dev.vars`

### 4. Configure o banco de dados

O banco de dados D1 será criado automaticamente. Para aplicar as migrações localmente:

```bash
npx wrangler d1 migrations apply <database-name> --local
```

Para obter o nome do banco, verifique o arquivo `wrangler.json`.

### 5. Gere os tipos do Wrangler (opcional)

```bash
npm run cf-typegen
```

## 🚀 Executando o Projeto

### Modo Desenvolvimento

```bash
npm run dev
```

O aplicativo estará disponível em `http://localhost:5174`

### Build para Produção

```bash
npm run build
```

## 📱 Como Usar

### 1. Adicionar Transação

1. Clique em "Nova Movimentação"
2. Selecione o tipo (Receita ou Despesa)
3. Preencha a descrição e valor (formatação automática)
4. Selecione uma categoria ou crie uma nova
5. Defina a data e se é recorrente
6. Salve

### 2. Editar Transação

1. Clique no ícone de editar (lápis) na transação
2. Modifique os campos desejados
3. Salve as alterações

### 3. Filtrar Transações

1. Clique no ícone de filtro
2. Use a busca para encontrar por descrição/categoria
3. Selecione filtros de tipo, categoria e período
4. Veja os resultados filtrados

### 4. Configurar Notificações Telegram

1. Clique no ícone de configurações (engrenagem)
2. Obtenha seu Telegram User ID:
   - Envie `/start` para seu bot no Telegram
   - Ou use `@userinfobot` para obter seu ID
3. Cole o ID no campo "Telegram User ID"
4. Configure quais notificações deseja receber
5. Salve

## 🏗️ Estrutura do Projeto

```
FinanceFlow/
├── src/
│   ├── react-app/          # Frontend React
│   │   ├── components/     # Componentes React
│   │   ├── pages/          # Páginas
│   │   └── ...
│   ├── worker/             # Backend Cloudflare Worker
│   │   └── index.ts        # API routes
│   └── shared/             # Código compartilhado
│       └── types.ts        # Tipos TypeScript/Zod
├── migrations/             # Migrações do banco de dados
├── wrangler.json           # Configuração do Wrangler
└── package.json            # Dependências
```

## 🛠️ Tecnologias Utilizadas

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **Backend**: Cloudflare Workers (Hono)
- **Banco de Dados**: Cloudflare D1 (SQLite)
- **Gráficos**: Recharts
- **Notificações**: react-hot-toast
- **Validação**: Zod

## 📝 Scripts Disponíveis

- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Build para produção
- `npm run cf-typegen` - Gera tipos TypeScript do Wrangler
- `npm run lint` - Executa o linter

## 🔒 Segurança

- ⚠️ **NUNCA** commite o arquivo `.dev.vars` no Git
- ⚠️ Mantenha suas credenciais seguras
- ⚠️ Use variáveis de ambiente em produção

## 📄 Licença

Este projeto é de código aberto e está disponível sob a licença MIT.

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou pull requests.

## 📧 Suporte

Para dúvidas ou problemas, abra uma issue no repositório.

---

Desenvolvido com ❤️ usando React, TypeScript e Cloudflare Workers
