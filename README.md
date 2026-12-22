# EstoquePro

Sistema de Gestão de Estoque multi-tenant para pequenas e médias empresas, estruturado como monólito modular com API REST em Node.js/TypeScript e Progressive Web App (PWA) em React.

---

## Visão Geral

O **EstoquePro** permite controlar o catálogo de produtos, registrar movimentações de entrada/saída via leitura de código de barras ou QR Code pela câmera, gerar etiquetas em PDF, importar/exportar planilhas e executar sessões de inventário físico com ajuste automático de saldo.

### Principais Funcionalidades

- **Multi-tenant Isolado:** Cada empresa possui seus próprios usuários, produtos, movimentações e inventários isolados pelo `empresaId` extraído exclusivamente do token JWT.
- **Controle de Acesso (`ADMIN` e `OPERADOR`):**
  - `ADMIN`: acesso completo (indicadores financeiros, edição de preço de custo, exclusão de produtos, importação em lote, gestão de equipe e finalização de inventário).
  - `OPERADOR`: consulta produtos, registra movimentações, gera etiquetas, realiza contagens físicas e acompanha o histórico.
- **Kardex Atômico:** Todas as movimentações (`ENTRADA`, `SAIDA`, `AJUSTE`) atualizam o saldo do produto e gravam o registro de auditoria dentro de `prisma.$transaction()`, bloqueando saídas acima do saldo disponível.
- **Leitor de Código de Barras e QR Code:** Leitura integrada via câmera (`html5-qrcode`) para cadastro de SKU, busca rápida, movimentação e contagem de inventário.
- **Etiquetas com QR Code (PDF):** Seleção múltipla de produtos, controle de cópias e geração de PDF em **Grade A4 (3×8)** ou **Etiqueta Térmica (50×30 mm)**.
- **Importação e Exportação Excel/CSV:** Download de planilha modelo (`.xlsx`), upload com pré-visualização e validação de erros por linha, processamento em lote e exportação do catálogo filtrado.
- **Inventário / Contagem Física:** Sessões de contagem com suporte a modo **Contagem Cega**, conferência de divergências (*Sistema vs. Contado vs. Diferença*) e aplicação automática de ajustes no estoque.
- **PWA e Modo Escuro:** Interface responsiva (Desktop + Mobile-First com barra inferior e modais em *Bottom Sheet*) com alternância entre tema claro e escuro.

---

## Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend (PWA)** | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, Axios, Lucide Icons, `html5-qrcode`, `qrcode`, `jsPDF`, SheetJS (`xlsx`), `vite-plugin-pwa` |
| **Backend (API)** | Node.js, Express, TypeScript, Prisma ORM, Zod, JSON Web Token (`jsonwebtoken`), `bcryptjs`, CORS |
| **Banco de Dados** | PostgreSQL (compatível com Supabase, Neon ou instância local) |

---

## Estrutura do Projeto

```text
gestao-estoque/
├── package.json                  # Scripts unificados (build e start em instância única)
├── render.yaml                   # Blueprint de deploy para o Render
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma         # Empresa, Usuario, Produto, Movimentacao, Inventario, InventarioItem
│   │   └── migrations/
│   └── src/
│       ├── config/               # Validação de ambiente (env.ts) e instância Prisma
│       ├── middlewares/          # Autenticação JWT/RBAC e tratamento centralizado de erros
│       ├── modules/
│       │   ├── auth/             # Cadastro de empresa, login, perfil e gestão de equipe
│       │   ├── dashboard/        # Indicadores, valor em estoque e alertas de estoque mínimo
│       │   ├── produtos/         # CRUD, busca por SKU/código e importação em lote
│       │   ├── movimentacoes/    # Entradas, saídas e ajustes atômicos (Kardex)
│       │   └── inventario/       # Sessões de contagem física e ajuste automático
│       ├── routes.ts
│       └── server.ts             # API + servidor de arquivos estáticos do frontend em produção
└── frontend/
    ├── public/                   # Ícones e logo do PWA
    └── src/
        ├── components/           # Layout, BottomNav, Modal, ScannerQR, EtiquetasModal, ImportarModal
        ├── contexts/             # AuthContext, ThemeContext, ToastContext
        ├── pages/                # Login, RegisterEmpresa, Dashboard, Produtos, Movimentacoes, Inventario, Historico, Perfil
        ├── services/             # Cliente Axios com interceptors JWT
        └── utils/                # Utilitário de feedback háptico
```

---

## Principais Endpoints da API

Base URL local: `http://localhost:3333/api`

| Método | Rota | Descrição | Permissão |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Status da API | Pública |
| `POST` | `/auth/register` | Cadastra empresa + primeiro usuário `ADMIN` | Pública |
| `POST` | `/auth/login` | Autentica usuário e retorna JWT | Pública |
| `GET` / `PUT` | `/auth/me` | Consulta ou atualiza dados e senha do usuário logado | Autenticado |
| `GET` / `POST` | `/auth/usuarios` | Lista ou cria usuários da empresa | `ADMIN` |
| `GET` | `/dashboard` | Totais, alertas de estoque baixo e últimas movimentações | Autenticado |
| `GET` / `POST` | `/produtos` | Lista (com filtros) ou cadastra produto | Autenticado |
| `POST` | `/produtos/importar` | Importação em lote via planilha | `ADMIN` |
| `GET` | `/produtos/codigo/:codigoBarras` | Busca produto por código de barras/SKU | Autenticado |
| `PUT` | `/produtos/:id` | Atualiza produto (`precoCusto` restrito a `ADMIN`) | Autenticado |
| `DELETE` | `/produtos/:id` | Exclui ou desativa produto com histórico | `ADMIN` |
| `GET` / `POST` | `/movimentacoes` | Lista histórico ou registra `ENTRADA`, `SAIDA` ou `AJUSTE` | Autenticado |
| `GET` / `POST` | `/inventarios` | Lista sessões ou inicia nova contagem física | Autenticado |
| `POST` | `/inventarios/:id/contar` | Registra quantidade contada para um produto | Autenticado |
| `POST` | `/inventarios/:id/finalizar` | Conclui inventário e gera ajustes automáticos | `ADMIN` |

---

## Executando Localmente

### Pré-requisitos
- **Node.js** 18+ (recomendado 20 ou 22)
- **PostgreSQL** (local, Supabase ou Neon)

### 1. Configurar e iniciar o Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edite `backend/.env` definindo `DATABASE_URL` e `JWT_SECRET`, e em seguida execute:
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```
API disponível em `http://localhost:3333/api`.

### 2. Configurar e iniciar o Frontend
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
Aplicação disponível em `http://localhost:5173/`.

> **Nota sobre câmera no celular:** Navegadores mobile exigem **HTTPS** (ou `localhost`) para liberar o acesso à câmera do dispositivo no leitor de código de barras.

---

## Deploy em Instância Única (Render)

O projeto está preparado para rodar **Frontend + Backend** no mesmo serviço Node.js:

1. Envie o repositório para o GitHub (os arquivos `.gitignore` já protegem `.env`, `node_modules/` e `dist/`).
2. No [Render](https://render.com/), crie um **Blueprint** usando [render.yaml](render.yaml) (ou um **Web Service** na raiz com `Build Command: npm run build` e `Start Command: npm start`).
3. Configure as variáveis de ambiente:
   - `DATABASE_URL`: string de conexão PostgreSQL do Supabase (recomendado utilizar o **Session Pooler**).
   - `JWT_SECRET`: chave secreta aleatória (gerada automaticamente pelo Blueprint).
   - `NODE_ENV`: `production`.
4. Após o deploy, acesse a URL HTTPS gerada para utilizar o sistema no desktop e instalar o PWA no celular.
