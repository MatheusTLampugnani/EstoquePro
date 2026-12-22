# EstoquePro — Sistema de Gestão de Estoque (SaaS Multi-tenant)

Protótipo funcional de um **Sistema de Gestão de Estoque para Pequenas Empresas**, estruturado como **Monólito Modular** (API REST em Node.js/Express + PWA em React/Vite) com isolamento multi-tenant via `empresaId`.

---

## Estrutura do Projeto

```text
gestao-estoque/
├── backend/                 # API Node.js + Express + TypeScript + Prisma (PostgreSQL)
│   ├── prisma/
│   │   └── schema.prisma    # Modelos: Empresa, Usuario, Produto, Movimentacao
│   └── src/
│       ├── config/          # env.ts e prisma.ts
│       ├── middlewares/     # auth.middleware.ts (JWT + RBAC) e error.middleware.ts
│       ├── modules/
│       │   ├── auth/        # Registro de empresa + ADMIN, login, /me e gestão de usuários
│       │   ├── produtos/    # CRUD completo e busca por nome/categoria/código de barras
│       │   ├── movimentacoes/ # ENTRADA, SAIDA e AJUSTE com prisma.$transaction()
│       │   └── dashboard/   # Totais, valor em estoque (ADMIN) e alertas de estoque baixo
│       ├── routes.ts
│       └── server.ts
└── frontend/                # React + Vite + TypeScript + Tailwind CSS + PWA
    └── src/
        ├── components/      # Layout, Modal, ScannerQR (html5-qrcode), ProtectedRoute
        ├── contexts/        # AuthContext (usuário, empresa, token JWT)
        ├── pages/           # Login, RegisterEmpresa, Dashboard, Produtos, Movimentacoes, Historico
        ├── services/        # api.ts (Axios com interceptor JWT)
        └── App.tsx
```

---

## Pré-requisitos

- **Node.js** v18+ (recomendado v20 ou v22)
- **PostgreSQL** (local, [Supabase](https://supabase.com/) ou [Neon](https://neon.tech/))

---

## 1. Configurando e rodando o Backend

1. Acesse a pasta `backend`:
   ```bash
   cd backend
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Crie o arquivo `.env` a partir do exemplo:
   ```bash
   cp .env.example .env
   ```
   Edite `backend/.env` e preencha `DATABASE_URL` com a string de conexão do seu PostgreSQL e defina um `JWT_SECRET` seguro.

4. Gere o cliente do Prisma e execute as migrations:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

5. Inicie o servidor em modo de desenvolvimento:
   ```bash
   npm run dev
   ```
   A API ficará disponível em `http://localhost:3333/api` (healthcheck em `GET /api/health`).

---

## 2. Configurando e rodando o Frontend (PWA)

1. Em outro terminal, acesse a pasta `frontend`:
   ```bash
   cd frontend
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. (Opcional) Crie o arquivo `.env` se a API estiver em outro endereço:
   ```bash
   cp .env.example .env
   ```

4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:5173` no navegador.

> **Dica para testar o leitor de código de barras no celular:** Navegadores mobile exigem **HTTPS** (ou `localhost`) para liberar acesso à câmera. Para testar em um aparelho físico na rede local, utilize um túnel HTTPS ou publique o frontend com HTTPS.

---

## Regras de Negócio e Segurança Implementadas

- **Isolamento Multi-tenant:** Todo endpoint autenticado extrai `empresaId` exclusivamente do token JWT (`req.auth`), impedindo acesso cruzado entre empresas.
- **Kardex Atômico:** Todas as movimentações (`ENTRADA`, `SAIDA`, `AJUSTE`) atualizam o saldo do produto e gravam o histórico dentro de `prisma.$transaction()`.
- **Validação de Saldo:** Tentativas de `SAIDA` acima do `estoqueAtual` são bloqueadas com HTTP `400`.
- **Controle de Acesso (`Role`):**
  - `ADMIN`: acesso total, incluindo valor total em estoque no Dashboard, edição de `precoCusto` e exclusão/desativação de produtos.
  - `OPERADOR`: consulta produtos, registra movimentações e visualiza histórico, sendo bloqueado de editar `precoCusto` ou excluir produtos.

---

## 3. Deploy em Instância Única (Render Free)

O projeto está configurado para rodar **Frontend (PWA) + Backend (API)** em um único serviço Node.js no Render:

1. Suba o repositório `gestao-estoque/` para o GitHub.
2. No [Render](https://render.com/), crie um **Blueprint** (usando o [render.yaml](render.yaml)) ou um **Web Service** apontando para a raiz do repositório:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
3. Nas variáveis de ambiente do serviço, preencha:
   - `DATABASE_URL`: string de conexão PostgreSQL do Supabase (preferencialmente Session Pooler).
   - `JWT_SECRET`: chave secreta aleatória (gerada automaticamente via Blueprint).
4. Após o deploy, acesse a URL HTTPS gerada pelo Render para testar no computador e no celular (câmera e instalação PWA habilitadas).
