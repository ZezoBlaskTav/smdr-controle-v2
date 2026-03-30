"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * Interface que define a estrutura de um Tipo de Serviço.
 * O campo valor_hora é definido como 'any' para aceitar retornos diversos do banco sem travar a interface.
 */
interface TipoServico {
  id: number;
  nome_servico: string;
  unidade_medida: string;
  valor_hora: any;
  ativo: number;
}

/**
 * COMPONENTE: PaginaGerenciarServicos
 * DESCRIÇÃO: Tela de gerenciamento de atividades rurais da Secretaria Municipal de Desenvolvimento Rural.
 */
export default function PaginaGerenciarServicos() {
  // --- ESTADOS DE DADOS DA LISTAGEM ---
  const [listaDeServicosCadastrados, setListaDeServicosCadastrados] = useState<
    TipoServico[]
  >([]);
  const [estaCarregandoOsDados, setEstaCarregandoOsDados] = useState(true);
  const [servicoSelecionadoParaEdicao, setServicoSelecionadoParaEdicao] =
    useState<TipoServico | null>(null);

  // --- ESTADOS DOS CAMPOS DO FORMULÁRIO ---
  const [nomeDaAtividade, setNomeDaAtividade] = useState("");
  const [unidadeDeMedida, setUnidadeDeMedida] = useState("HORA");
  const [valorFinanceiro, setValorFinanceiro] = useState("");

  // Dispara a busca de dados assim que a página é carregada no navegador
  useEffect(() => {
    buscarDadosNoBancoFisico();
  }, []);

  /**
   * FUNÇÃO: buscarDadosNoBancoFisico
   * DESCRIÇÃO: Consulta a API interna para listar todos os serviços registrados no pgAdmin.
   */
  async function buscarDadosNoBancoFisico() {
    try {
      setEstaCarregandoOsDados(true);
      const respostaDoServidor = await fetch("/api/tipos-servico");

      if (respostaDoServidor.ok) {
        const dadosConvertidosParaJson = await respostaDoServidor.json();
        // Valida se o retorno é uma lista válida antes de atualizar o estado
        setListaDeServicosCadastrados(
          Array.isArray(dadosConvertidosParaJson)
            ? dadosConvertidosParaJson
            : [],
        );
      }
    } catch (erroDeRede) {
      console.error("ERRO AO TENTAR ACESSAR O BANCO LOCAL:", erroDeRede);
    } finally {
      setEstaCarregandoOsDados(false);
    }
  }

  /**
   * FUNÇÃO: processarEnvioDosDados
   * DESCRIÇÃO: Responsável por enviar a criação ou atualização para o servidor.
   * CORREÇÃO APLICADA: Proteção contra erro de 'toUpperCase' em valores indefinidos.
   */
  async function processarEnvioDosDados(eventoDeFormulario: React.FormEvent) {
    eventoDeFormulario.preventDefault();

    // Proteção rigorosa: Garante string vazia se o valor for nulo antes da conversão
    const nomeFormatadoParaBanco = (nomeDaAtividade || "").toUpperCase();
    const unidadeFormatadaParaBanco = (unidadeDeMedida || "HORA").toUpperCase();

    const objetoDeDadosParaEnvio = {
      nome_servico: nomeFormatadoParaBanco,
      unidade_medida: unidadeFormatadaParaBanco,
      valor_hora: parseFloat(valorFinanceiro) || 0,
      ativo: 1,
    };

    try {
      // Define se o método será POST (novo) ou PUT (editar) baseado na seleção atual
      const metodoDeEnvio = servicoSelecionadoParaEdicao ? "PUT" : "POST";
      const rotaDaRequisicao = servicoSelecionadoParaEdicao
        ? `/api/tipos-servico?id=${servicoSelecionadoParaEdicao.id}`
        : "/api/tipos-servico";

      const respostaFinalDoServidor = await fetch(rotaDaRequisicao, {
        method: metodoDeEnvio,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(objetoDeDadosParaEnvio),
      });

      if (respostaFinalDoServidor.ok) {
        alert("DADOS SALVOS COM SUCESSO NO BANCO DA SECRETARIA!");
        limparCamposDoFormulario();
        buscarDadosNoBancoFisico();
      } else {
        alert("FALHA AO GRAVAR NO BANCO LOCAL.");
      }
    } catch (falhaDeProcessamento) {
      alert("ERRO CRÍTICO NA COMUNICAÇÃO COM A API.");
    }
  }

  /**
   * FUNÇÃO: removerRegistroDeAtividade
   * DESCRIÇÃO: Exclui permanentemente o tipo de serviço do banco.
   */
  async function removerRegistroDeAtividade(idParaRemover: number) {
    if (
      !confirm(
        "⚠️ ATENÇÃO: VOCÊ DESEJA REMOVER ESTA ATIVIDADE DO BANCO DE DADOS?",
      )
    )
      return;

    try {
      const respostaDaExclusao = await fetch(
        `/api/tipos-servico?id=${idParaRemover}`,
        {
          method: "DELETE",
        },
      );

      if (respostaDaExclusao.ok) {
        buscarDadosNoBancoFisico();
      }
    } catch (erroNaExclusao) {
      alert("ERRO AO TENTAR EXCLUIR O REGISTRO.");
    }
  }

  /**
   * Prepara o formulário para edição carregando os dados da linha clicada.
   */
  function prepararInterfaceParaAlteracao(servicoObjeto: TipoServico) {
    setServicoSelecionadoParaEdicao(servicoObjeto);
    setNomeDaAtividade(servicoObjeto.nome_servico || "");
    setUnidadeDeMedida(servicoObjeto.unidade_medida || "HORA");
    setValorFinanceiro(String(servicoObjeto.valor_hora || "0"));
  }

  /**
   * Reseta o formulário para o estado inicial de cadastro.
   */
  function limparCamposDoFormulario() {
    setServicoSelecionadoParaEdicao(null);
    setNomeDaAtividade("");
    setUnidadeDeMedida("HORA");
    setValorFinanceiro("");
  }

  return (
    <main className="min-h-screen bg-[#F1F5F9] p-6 md:p-20 text-slate-950 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* CABEÇALHO DA PÁGINA */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-10 mb-20">
          <div className="space-y-4">
            <Link
              href="/"
              className="text-[11px] font-black text-emerald-700 uppercase tracking-[0.4em] hover:text-slate-900 transition-all flex items-center gap-2"
            >
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Painel de Controle
            </Link>
            <h1 className="text-7xl font-black text-slate-900 tracking-tighter leading-[0.8] mb-2">
              Atividades<span className="text-emerald-500">.</span>
            </h1>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-loose">
              Cadastro e Manutenção de Tipos de Serviço - SMDR
            </p>
          </div>
          <div className="w-28 h-28 relative grayscale hover:grayscale-0 transition-all duration-500">
            <Image
              src="/brasao_agricultura.png"
              alt="SMDR Camaquã"
              fill
              className="object-contain"
              priority
            />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          {/* BLOCO ESQUERDO: FORMULÁRIO DE ENTRADA */}
          <div className="lg:col-span-4">
            <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl shadow-slate-200 border border-slate-100 sticky top-10">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
                <h2 className="text-[12px] font-black text-slate-800 uppercase tracking-widest">
                  {servicoSelecionadoParaEdicao
                    ? "Atualizar Dados"
                    : "Adicionar Novo"}
                </h2>
              </div>

              <form onSubmit={processarEnvioDosDados} className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                    Título do Serviço
                  </label>
                  <input
                    required
                    type="text"
                    value={nomeDaAtividade}
                    onChange={(e) => setNomeDaAtividade(e.target.value)}
                    placeholder="EX: LIMPEZA DE AÇUDE"
                    className="w-full px-7 py-6 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-[2rem] outline-none font-black text-xs uppercase transition-all shadow-inner"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-2 block">
                      Unidade
                    </label>
                    <select
                      value={unidadeDeMedida}
                      onChange={(e) => setUnidadeDeMedida(e.target.value)}
                      className="w-full px-6 py-6 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-[2rem] outline-none font-black text-xs uppercase transition-all shadow-inner appearance-none cursor-pointer"
                    >
                      <option value="HORA">HORA</option>
                      <option value="KM">KM</option>
                      <option value="UNIDADE">UNIDADE</option>
                      <option value="CARGA">CARGA</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-2 block">
                      Valor (R$)
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      value={valorFinanceiro}
                      onChange={(e) => setValorFinanceiro(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-7 py-6 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-[2rem] outline-none font-black text-xs transition-all shadow-inner"
                    />
                  </div>
                </div>

                <div className="pt-8 space-y-4">
                  <button
                    type="submit"
                    className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] hover:bg-emerald-600 hover:shadow-2xl hover:shadow-emerald-200 transition-all active:scale-95"
                  >
                    {servicoSelecionadoParaEdicao
                      ? "Confirmar Alteração"
                      : "Salvar no Postgres"}
                  </button>

                  {servicoSelecionadoParaEdicao && (
                    <button
                      type="button"
                      onClick={limparCamposDoFormulario}
                      className="w-full py-6 bg-white text-slate-400 border-2 border-slate-100 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] hover:bg-slate-50 transition-all"
                    >
                      Cancelar Edição
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* BLOCO DIREITO: LISTA DE ATIVIDADES CADASTRADAS */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-[4rem] shadow-xl shadow-slate-200/60 border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-12 py-8 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">
                  Base de Atividades Registradas
                </h3>
                <span className="bg-white px-5 py-2 rounded-full border border-slate-200 text-[10px] font-black text-emerald-600 uppercase">
                  {listaDeServicosCadastrados.length} Itens
                </span>
              </div>

              <div className="p-8 space-y-5 max-h-[800px] overflow-y-auto bg-white">
                {estaCarregandoOsDados ? (
                  <div className="py-32 text-center">
                    <p className="text-slate-300 font-black text-xs uppercase animate-pulse tracking-widest">
                      Sincronizando Banco Local...
                    </p>
                  </div>
                ) : listaDeServicosCadastrados.length === 0 ? (
                  <p className="text-center py-32 text-slate-400 font-bold text-xs uppercase italic tracking-widest">
                    Nenhuma atividade cadastrada no banco físico.
                  </p>
                ) : (
                  listaDeServicosCadastrados.map((servico) => (
                    <div
                      key={servico.id}
                      className="flex flex-col md:flex-row items-center justify-between p-10 bg-slate-50/50 border-2 border-transparent hover:border-emerald-200 hover:bg-white rounded-[3rem] transition-all group"
                    >
                      <div className="flex-1 text-center md:text-left space-y-2 mb-6 md:mb-0">
                        <div className="flex items-center justify-center md:justify-start gap-4">
                          <span className="text-[9px] font-black bg-white border border-slate-200 text-slate-400 px-3 py-1.5 rounded-xl">
                            ID #{servico.id}
                          </span>
                          <h4 className="font-black text-slate-900 uppercase text-lg tracking-tight group-hover:text-emerald-700 transition-colors">
                            {servico.nome_servico}
                          </h4>
                        </div>
                        {/* CORREÇÃO CRÍTICA ABAIXO: Conversão de número e fallback para prevenir crash */}
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                          Métrica:{" "}
                          <span className="text-slate-700 font-black">
                            {servico.unidade_medida}
                          </span>
                          <span className="mx-3 text-slate-200">|</span>
                          Valor:{" "}
                          <span className="text-emerald-600 font-black ml-1">
                            R${" "}
                            {Number(servico.valor_hora || 0).toLocaleString(
                              "pt-BR",
                              { minimumFractionDigits: 2 },
                            )}
                          </span>
                        </p>
                      </div>

                      <div className="flex gap-4">
                        <button
                          onClick={() =>
                            prepararInterfaceParaAlteracao(servico)
                          }
                          className="w-14 h-14 flex items-center justify-center bg-white text-slate-400 hover:text-emerald-600 hover:shadow-lg rounded-2xl border border-slate-100 transition-all"
                          title="Editar"
                        >
                          <svg
                            className="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => removerRegistroDeAtividade(servico.id)}
                          className="w-14 h-14 flex items-center justify-center bg-white text-slate-400 hover:text-red-600 hover:shadow-lg rounded-2xl border border-slate-100 transition-all"
                          title="Excluir"
                        >
                          <svg
                            className="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
