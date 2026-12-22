export type Role = 'ADMIN' | 'OPERADOR';
export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE';
export type StatusInventario = 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO';

export interface Empresa {
  id: string;
  nome: string;
  cnpj?: string | null;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  role: Role;
  empresaId: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
  empresa: Empresa;
}

export interface Produto {
  id: string;
  empresaId: string;
  codigoBarras: string | null;
  nome: string;
  categoria: string | null;
  unidadeMedida: string;
  estoqueAtual: number;
  estoqueMinimo: number;
  precoCusto: number | null;
  precoVenda: number | null;
  ativo: boolean;
  atualizadoEm: string;
}

export interface Movimentacao {
  id: string;
  empresaId: string;
  produtoId: string;
  usuarioId: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo: string;
  observacao: string | null;
  dataHora: string;
  produto: {
    id: string;
    nome: string;
    codigoBarras?: string | null;
    unidadeMedida: string;
  };
  usuario: {
    id: string;
    nome: string;
    role?: Role;
  };
}

export interface DashboardAlerta {
  id: string;
  nome: string;
  codigoBarras: string | null;
  unidadeMedida: string;
  estoqueAtual: number;
  estoqueMinimo: number;
}

export interface DashboardResumo {
  totalProdutos: number;
  valorTotalEstoque: number | null;
  totalEstoqueBaixo: number;
  alertasEstoqueBaixo: DashboardAlerta[];
  ultimasMovimentacoes: Movimentacao[];
}

export interface ImportResult {
  criados: number;
  atualizados: number;
  erros: Array<{ linha: number; nome: string; erro: string }>;
}

export interface InventarioItem {
  id: string;
  inventarioId: string;
  produtoId: string;
  estoqueSistema: number;
  quantidadeContada: number;
  diferenca: number;
  produto: {
    id: string;
    nome: string;
    codigoBarras: string | null;
    unidadeMedida: string;
    estoqueAtual: number;
  };
}

export interface Inventario {
  id: string;
  empresaId: string;
  usuarioId: string;
  status: StatusInventario;
  observacao: string | null;
  criadoEm: string;
  concluidoEm: string | null;
  usuario?: { id: string; nome: string };
  _count?: { itens: number };
  itens?: InventarioItem[];
}
