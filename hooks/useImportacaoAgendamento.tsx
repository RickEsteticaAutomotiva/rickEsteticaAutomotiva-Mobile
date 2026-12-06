import * as ImagePicker from 'expo-image-picker';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { importacaoAgendamentoService } from '../services/ImportacaoAgendamentoService';
import { ordemServicoService } from '../services/OrdemServicoService';
import { pessoaGestaoService } from '../services/PessoaGestaoService';
import { servicosService } from '../services/ServicosService';
import { veiculoService } from '../services/VeiculoService';
import type { DadosImportacaoAgendamento, OrdemServico, Pessoa, Servico, Veiculo } from '../types';
import { normalizarImportacaoAgendamento, normalizarOrdensServico, normalizarPessoas, normalizarServicos, normalizarVeiculos } from '../utils/normalizacao';

type ImagemCapturada = { uri: string; base64: string; mimeType: string };

type Selecao = {
  clienteId: string | number | null;
  veiculoId: string | number | null;
  servicosIds: (string | number)[];
  data: string;
  hora: string;
  valor: string;
  valoresServicos: string[];
  observacoes: string;
};

const SELECAO_VAZIA: Selecao = {
  clienteId: null,
  veiculoId: null,
  servicosIds: [],
  data: '',
  hora: '',
  valor: '',
  valoresServicos: [],
  observacoes: '',
};

function dataIsoParaBr(dataIso: string | null): string {
  if (!dataIso) return '';
  const [ano, mes, dia] = dataIso.split('-');
  if (!ano || !mes || !dia) return '';
  return `${dia}/${mes}/${ano}`;
}

function horarioParaHhMm(horario: string | null): string {
  if (!horario) return '';
  return horario.slice(0, 5);
}

function converterPreco(texto: string): number | null {
  const limpo = texto.trim().replace(/[^\d,.-]/g, '');
  if (!limpo) return null;
  const normalizado = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo;
  const valor = Number(normalizado);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}

function useImportacaoAgendamentoState() {
  const [imagem, setImagem] = useState<ImagemCapturada | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erroProcessamento, setErroProcessamento] = useState<string | null>(null);
  const [dados, setDados] = useState<DadosImportacaoAgendamento | null>(null);

  const [selecao, setSelecao] = useState<Selecao>(SELECAO_VAZIA);

  const [candidatosPessoaExtras, setCandidatosPessoaExtras] = useState<Pessoa[]>([]);
  const [candidatosVeiculoExtras, setCandidatosVeiculoExtras] = useState<Veiculo[]>([]);
  const [candidatosServicoExtras, setCandidatosServicoExtras] = useState<Servico[]>([]);
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [buscandoVeiculo, setBuscandoVeiculo] = useState(false);
  const [buscandoServico, setBuscandoServico] = useState(false);
  const [mensagemBuscaServico, setMensagemBuscaServico] = useState<string | null>(null);

  const [criando, setCriando] = useState(false);
  const [erroCriar, setErroCriar] = useState<string | null>(null);
  const [ordemCriada, setOrdemCriada] = useState<OrdemServico | null>(null);

  function resetar() {
    setImagem(null);
    setProcessando(false);
    setErroProcessamento(null);
    setDados(null);
    setSelecao(SELECAO_VAZIA);
    setCandidatosPessoaExtras([]);
    setCandidatosVeiculoExtras([]);
    setCandidatosServicoExtras([]);
    setMensagemBuscaServico(null);
    setErroCriar(null);
    setOrdemCriada(null);
  }

  async function capturarImagem(origem: 'camera' | 'galeria'): Promise<boolean> {
    const permissao =
      origem === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissao.granted) {
      setErroProcessamento(
        origem === 'camera'
          ? 'É necessário conceder acesso à câmera para tirar a foto.'
          : 'É necessário conceder acesso às fotos para selecionar uma imagem.'
      );
      return false;
    }

    const opcoes: ImagePicker.ImagePickerOptions = {
      mediaTypes: 'images',
      base64: true,
      quality: 0.6,
      allowsEditing: false,
    };

    const resultado =
      origem === 'camera' ? await ImagePicker.launchCameraAsync(opcoes) : await ImagePicker.launchImageLibraryAsync(opcoes);

    if (resultado.canceled || !resultado.assets || resultado.assets.length === 0) {
      return false;
    }

    const asset = resultado.assets[0];
    if (!asset.base64) {
      setErroProcessamento('Não foi possível ler a imagem selecionada. Tente novamente.');
      return false;
    }

    resetar();
    setImagem({ uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType || 'image/jpeg' });
    return true;
  }

  async function processarImagem(): Promise<boolean> {
    if (!imagem || processando) return false;

    setProcessando(true);
    setErroProcessamento(null);

    try {
      const resposta = await importacaoAgendamentoService.extrair(imagem.base64, imagem.mimeType);
      const dadosNormalizados = normalizarImportacaoAgendamento(resposta);
      setDados(dadosNormalizados);
      setSelecao({
        ...SELECAO_VAZIA,
        data: dataIsoParaBr(dadosNormalizados.data.valor),
        hora: horarioParaHhMm(dadosNormalizados.horario.valor),
        valor: dadosNormalizados.valor.valor !== null ? String(dadosNormalizados.valor.valor) : '',
        valoresServicos: dadosNormalizados.servicos.map((linha) =>
          linha.valor.valor !== null ? String(linha.valor.valor) : ''
        ),
        observacoes: dadosNormalizados.observacoesLivres || '',
      });
      return true;
    } catch (error) {
      setErroProcessamento(error instanceof Error ? error.message : 'Não foi possível processar a imagem agora.');
      return false;
    } finally {
      setProcessando(false);
    }
  }

  async function buscarClientes(termo: string) {
    const consulta = termo.trim();
    if (!consulta) return;
    setBuscandoCliente(true);
    try {
      const termos = [...new Set([consulta, ...consulta.split(/[\s,.;:/()\-]+/).filter((parte) => parte.length >= 2)])];
      let encontrados = (await Promise.all(termos.map((parte) => pessoaGestaoService.buscarPorFiltro(parte))))
        .flatMap((resposta) => normalizarPessoas(resposta));
      if (encontrados.length === 0) {
        const variantes = consulta.split(/[\s,.;:/()\-]+/).flatMap((palavra) => {
          const letras = palavra.split('');
          return letras.slice(0, 8).flatMap((letra, index) => {
            if (index >= letras.length - 1) return [];
            const trocadas = [...letras];
            trocadas[index] = letras[index + 1];
            trocadas[index + 1] = letra;
            return [trocadas.join('')];
          });
        }).slice(0, 8);
        const respostasVariantes = await Promise.all(variantes.map((parte) => pessoaGestaoService.buscarPorFiltro(parte)));
        encontrados = respostasVariantes.flatMap((resposta) => normalizarPessoas(resposta));
      }
      const unicos = encontrados.filter((pessoa, index) => encontrados.findIndex((item) => String(item.id) === String(pessoa.id)) === index);
      const palavrasBusca = consulta.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length >= 2);
      const pontuar = (nome: string) => {
        const palavrasNome = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length >= 2);
        return palavrasBusca.reduce((soma, palavra) => soma + (palavrasNome.some((nomeParte) => nomeParte === palavra) ? 2
          : palavrasNome.some((nomeParte) => nomeParte.startsWith(palavra) || palavra.startsWith(nomeParte)) ? 1 : 0), 0);
      };
      setCandidatosPessoaExtras(unicos.sort((a, b) => pontuar(b.nome) - pontuar(a.nome)));
    } catch {
      // busca manual é best-effort; falha silenciosa não deve travar a revisão
    } finally {
      setBuscandoCliente(false);
    }
  }

  async function buscarVeiculos(termo: string) {
    if (!termo.trim()) return;
    setBuscandoVeiculo(true);
    try {
      const resposta = await veiculoService.buscarTodos({ filtro: termo, pagina: 0, tamanho: 20 });
      setCandidatosVeiculoExtras(normalizarVeiculos(resposta));
    } catch {
      // idem
    } finally {
      setBuscandoVeiculo(false);
    }
  }

  async function buscarVeiculosDoCliente(clienteId: string | number) {
    setBuscandoVeiculo(true);
    try {
      const resposta = await veiculoService.buscarVeiculosPorUsuario(clienteId);
      setCandidatosVeiculoExtras(normalizarVeiculos(resposta));
    } catch {
      // idem
    } finally {
      setBuscandoVeiculo(false);
    }
  }

  async function buscarServicosCatalogo(termo: string) {
    const consulta = termo.trim();
    if (!consulta) {
      setMensagemBuscaServico('Digite o nome ou uma parte do serviço para buscar.');
      return;
    }
    setBuscandoServico(true);
    setMensagemBuscaServico(null);
    try {
      const palavras = consulta.split(/[\s,.;:/()\-]+/).filter((parte) =>
        parte.length >= 3 && !['para', 'com', 'das', 'dos'].includes(parte.toLowerCase())
      );
      const termos = [...new Set([
        consulta,
        ...(palavras.length > 0 ? [palavras[0], ...(palavras[0].length >= 6 ? [palavras[0].slice(0, 5)] : [])] : []),
        ...palavras.slice(1),
      ])].slice(0, 5);
      let novos: Servico[] = [];
      for (const parte of termos) {
        novos = normalizarServicos(await servicosService.pesquisar(parte));
        if (novos.length > 0) break;
      }
      setCandidatosServicoExtras(novos);
      if (novos.length > 0) {
        const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const termosBusca = normalizar(consulta).split(/[^a-z0-9]+/).filter((parte) => parte.length >= 3);
        setDados((atual) => {
          if (!atual?.servicos.length) return atual;
          let melhorIndice = -1;
          let melhorPontuacao = 0;
          atual.servicos.forEach((linha, index) => {
            const descricao = normalizar(linha.descricao.valor ?? '').split(/[^a-z0-9]+/).filter((parte) => parte.length >= 3);
            const pontuacao = termosBusca.filter((termo) => descricao.some((palavra) => palavra.includes(termo) || termo.includes(palavra))).length;
            if (pontuacao > melhorPontuacao) {
              melhorIndice = index;
              melhorPontuacao = pontuacao;
            }
          });
          if (melhorIndice < 0) return atual;
          return {
            ...atual,
            servicos: atual.servicos.map((linha, index) => index !== melhorIndice ? linha : {
              ...linha,
              candidatos: novos,
            }),
          };
        });
      }
      setMensagemBuscaServico(novos.length
        ? `${novos.length} serviço(s) encontrado(s). Confira e selecione o correspondente.`
        : 'Nenhum resultado. Tente outra palavra do serviço.');
    } catch (error) {
      setMensagemBuscaServico(error instanceof Error ? error.message : 'Não foi possível buscar serviços agora.');
    } finally {
      setBuscandoServico(false);
    }
  }

  function selecionarCliente(clienteId: string | number | null) {
    setSelecao((atual) => ({ ...atual, clienteId }));
  }

  function selecionarVeiculo(veiculoId: string | number | null) {
    setSelecao((atual) => ({ ...atual, veiculoId }));
  }

  function alternarServico(servicoId: string | number, indiceLinha?: number) {
    setSelecao((atual) => {
      const jaSelecionado = atual.servicosIds.some((id) => String(id) === String(servicoId));
      const idsDaLinha = indiceLinha === undefined
        ? []
        : (dados?.servicos[indiceLinha]?.candidatos ?? []).map((servico) => String(servico.id));
      const foraDaLinha = atual.servicosIds.filter((id) =>
        !idsDaLinha.includes(String(id)) && String(id) !== String(servicoId)
      );
      return {
        ...atual,
        servicosIds: jaSelecionado
          ? foraDaLinha
          : [...foraDaLinha, servicoId],
      };
    });
  }

  function atualizarCampo(campo: 'data' | 'hora' | 'valor' | 'observacoes', texto: string) {
    setSelecao((atual) => ({ ...atual, [campo]: texto }));
  }

  function atualizarValorServico(indice: number, texto: string) {
    setSelecao((atual) => ({
      ...atual,
      valoresServicos: atual.valoresServicos.map((valor, index) => index === indice ? texto : valor),
    }));
  }

  function validar(): Record<string, string> {
    const erros: Record<string, string> = {};
    if (selecao.veiculoId === null) erros.veiculo = 'Selecione o veículo do agendamento';
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(selecao.data)) erros.data = 'Informe uma data válida (DD/MM/AAAA)';
    if (!/^\d{2}:\d{2}$/.test(selecao.hora)) erros.hora = 'Informe um horário válido (HH:MM)';
    if (selecao.servicosIds.length === 0) erros.servicos = 'Selecione ao menos um serviço do catálogo';
    if (selecao.valoresServicos.some((valor) => valor.trim() && converterPreco(valor) === null)) {
      erros.servicos = 'Confira os valores informados nos serviços.';
    }
    if (!dados?.servicos.length && selecao.valor.trim() && selecao.servicosIds.length !== 1) {
      erros.servicos = 'Para aplicar o valor único da imagem, selecione apenas um serviço.';
    }
    return erros;
  }

  const todosServicosCandidatos: Servico[] = [...(dados?.candidatosServico ?? []), ...candidatosServicoExtras].filter(
    (servico, index, lista) => lista.findIndex((s) => s.id === servico.id) === index
  );

  async function confirmarCriacaoOS(): Promise<{ sucesso: boolean; erros?: Record<string, string> }> {
    const erros = validar();
    if (Object.keys(erros).length > 0) {
      return { sucesso: false, erros };
    }

    if (criando) return { sucesso: false };

    setCriando(true);
    setErroCriar(null);

    try {
      const [dia, mes, ano] = selecao.data.split('/').map(Number);
      const [horaNum, minuto] = selecao.hora.split(':').map(Number);
      const d = new Date(ano, (mes || 1) - 1, dia, horaNum, minuto, 0);
      const pad = (n: number) => String(n).padStart(2, '0');
      const dataAgendamento = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

      const servicosSelecionados = todosServicosCandidatos.filter((servico) => selecao.servicosIds.some((id) => String(id) === String(servico.id)));
      const valoresExtraidosBrutos = (dados?.servicos ?? []).flatMap((linha, index) => {
        const textoValor = selecao.valoresServicos[index]?.trim() ?? '';
        if (!textoValor) return [];
        const valor = converterPreco(textoValor);
        if (valor === null) return [];
        return linha.candidatos
          .filter((candidato) => selecao.servicosIds.some((id) => String(id) === String(candidato.id)))
          .map((candidato) => ({ idServico: Number(candidato.id), valorAplicado: valor }));
      });
      const valoresExtraidos = [...new Map<number, (typeof valoresExtraidosBrutos)[number]>(
        valoresExtraidosBrutos.map((item) => [item.idServico, item] as const)
      ).values()];
      const valorImagem = dados?.servicos?.length
        ? null
        : selecao.valor.trim() ? Number(selecao.valor.replace(',', '.')) : null;
      const servicosAplicados = valoresExtraidos.length > 0
        ? valoresExtraidos
        : valorImagem !== null && selecao.servicosIds.length === 1
          ? [{ idServico: Number(selecao.servicosIds[0]), valorAplicado: valorImagem }]
          : [];
      const precoMinimo = servicosAplicados.length > 0
        ? servicosSelecionados.reduce((soma, servico) => {
            const aplicado = servicosAplicados.find((item) => item.idServico === Number(servico.id));
            return soma + (aplicado?.valorAplicado ?? Number(servico.preco) ?? 0);
          }, 0)
        : (valorImagem ?? servicosSelecionados.reduce((soma, servico) => soma + (Number(servico.preco) || 0), 0));

      const criada = await ordemServicoService.criarOrdemServicoGestao({
        dataAgendamento,
        veiculo: selecao.veiculoId,
        servicos: selecao.servicosIds,
        precoMinimo,
        ...(servicosAplicados.length ? { servicosAplicados } : {}),
        observacoes: selecao.observacoes.trim() || undefined,
        origem: 'IMPORTACAO_IA',
      });

      const ordemNormalizada = normalizarOrdensServico({ content: [criada] })[0] ?? null;
      setOrdemCriada(ordemNormalizada);
      return { sucesso: true };
    } catch (error) {
      setErroCriar(error instanceof Error ? error.message : 'Não foi possível criar a ordem de serviço.');
      return { sucesso: false };
    } finally {
      setCriando(false);
    }
  }

  return {
    imagem,
    processando,
    erroProcessamento,
    dados,
    selecao,
    candidatosPessoaExtras,
    candidatosVeiculoExtras,
    candidatosServicoExtras: todosServicosCandidatos,
    buscandoCliente,
    buscandoVeiculo,
    buscandoServico,
    mensagemBuscaServico,
    criando,
    erroCriar,
    ordemCriada,
    resetar,
    capturarImagem,
    processarImagem,
    buscarClientes,
    buscarVeiculos,
    buscarVeiculosDoCliente,
    buscarServicosCatalogo,
    selecionarCliente,
    selecionarVeiculo,
    alternarServico,
    atualizarCampo,
    atualizarValorServico,
    confirmarCriacaoOS,
  };
}

export type ImportacaoAgendamentoState = ReturnType<typeof useImportacaoAgendamentoState>;

const ImportacaoAgendamentoContext = createContext<ImportacaoAgendamentoState | null>(null);

export function ImportacaoAgendamentoProvider({ children }: { children: ReactNode }) {
  const state = useImportacaoAgendamentoState();
  return <ImportacaoAgendamentoContext.Provider value={state}>{children}</ImportacaoAgendamentoContext.Provider>;
}

export function useImportacaoAgendamento(): ImportacaoAgendamentoState {
  const context = useContext(ImportacaoAgendamentoContext);
  if (!context) {
    throw new Error('useImportacaoAgendamento deve ser usado dentro de ImportacaoAgendamentoProvider');
  }
  return context;
}
