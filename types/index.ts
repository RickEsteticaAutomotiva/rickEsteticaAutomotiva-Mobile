export type Categoria = {
  id: string | number;
  nome: string;
  imagem?: string;
};

export type Servico = {
  id: string | number;
  nome: string;
  descricao: string;
  preco: number | string;
  imagem?: string;
  categoriaId?: string | number;
  duracaoMinutos?: number;
};

export type ItemCarrinho = {
  idCarrinho: string | number;
  idServico: string | number;
  nome: string;
  descricao: string;
  preco: number | string;
  imagem?: string;
};

export type Veiculo = {
  id: string | number;
  idPessoa?: string | number;
  placa: string;
  modelo: string;
  marca: string;
  porte?: string;
  cor: string;
  ano: string;
};

export type HorarioDisponivel = {
  inicio: string;
  fim: string;
};

export type Favorito = {
  id: string | number;
  idServico: string | number;
};

export type FavoritoServico = {
  idFavorito: string | number;
  idServico: string | number;
  nome: string;
  descricao: string;
  preco: number | string;
  imagem?: string;
};

export type Perfil = {
  id: string | number;
  nome?: string;
  email?: string;
  telefone?: string;
  cpf?: string;
  dataNascimento?: string;
  roles?: string[];
};

export type ItemOrdemServico = {
  id: string | number;
  nome: string;
  preco: number | string;
};

export type StatusOrdemServico = {
  id: number | null;
  nome: string;
};

export type ClienteOrdemServico = {
  id: string | number;
  nome: string;
  telefone?: string;
};

export type OrdemServico = {
  id: string | number;
  dataAgendamento?: string;
  dataConclusao?: string;
  status: StatusOrdemServico;
  cliente: ClienteOrdemServico | null;
  veiculo: Veiculo | null;
  servicos: ItemOrdemServico[];
  precoTotal: number;
  observacoes?: string;
  motivoCancelamento?: string;
  origem?: string;
};

export type Pessoa = {
  id: string | number;
  nome: string;
  cpf?: string;
  email?: string;
  telefone?: string;
};

export type CampoExtraido<T> = {
  valor: T | null;
  confianca: number | null;
};

export type DadosImportacaoAgendamento = {
  nomeCliente: CampoExtraido<string>;
  telefoneCliente: CampoExtraido<string>;
  placaVeiculo: CampoExtraido<string>;
  modeloVeiculo: CampoExtraido<string>;
  marcaVeiculo: CampoExtraido<string>;
  anoVeiculo: CampoExtraido<string>;
  descricaoServico: CampoExtraido<string>;
  servicos: { descricao: CampoExtraido<string>; valor: CampoExtraido<number>; candidatos: Servico[] }[];
  data: CampoExtraido<string>;
  horario: CampoExtraido<string>;
  valor: CampoExtraido<number>;
  observacoesLivres?: string;
  candidatosPessoa: Pessoa[];
  candidatosVeiculo: Veiculo[];
  candidatosServico: Servico[];
};
