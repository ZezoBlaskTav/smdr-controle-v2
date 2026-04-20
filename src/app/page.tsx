"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * INTERFACE: OrdemServico
 * DESCRIÇÃO: Define a estrutura de dados para as Ordens de Serviço (O.S.) do sistema.
 */
interface OrdemServico {
  id: number;
  nome_produtor: string;
  bairro_produtor: string;
  localidade_produtor: string;
  coordenadas_produtor: string;
  nome_maquina: string;
  nome_da_atividade: string;
  status: string;
  data_abertura: string;
  caminho_anexo_pdf: string | null;
  possui_ipm: boolean;
}

/**
 * COMPONENTE PRINCIPAL: PaginaInicialDashboard
 * DESCRIÇÃO: Painel de controle da Secretaria Municipal de Desenvolvimento Rural de Camaquã/RS.
 */
export default function PaginaInicialDashboard() {
  const router = useRouter();

  // --- ESTADOS DE DADOS ---
  const [indicadoresSdr, setIndicadoresSdr] = useState({
    totalProdutores: 0,
    maquinasAtivas: 0,
    servicosAtivos: 0,
  });

  const [listaDeOrdensDeServico, setListaDeOrdensDeServico] = useState<
    OrdemServico[]
  >([]);
  const [estaCarregandoDados, setEstaCarregandoDados] = useState(true);

  // Efeito para carregar os dados assim que o dashboard for montado
  useEffect(() => {
    sincronizarDadosDoPainel();
  }, []);

  /**
   * FUNÇÃO: sincronizarDadosDoPainel
   * DESCRIÇÃO: Busca as informações em tempo real no banco de dados físico PostgreSQL.
   */
  async function sincronizarDadosDoPainel() {
    try {
      setEstaCarregandoDados(true);

      const [respostaDoResumo, respostaDasOrdens] = await Promise.all([
        fetch("/api/dashboard/resumo"),
        fetch("/api/ordens-servico"),
      ]);

      if (respostaDoResumo.ok) {
        const dadosDoResumo = await respostaDoResumo.json();
        setIndicadoresSdr(dadosDoResumo);
      }

      if (respostaDasOrdens.ok) {
        const dadosDasOrdens = await respostaDasOrdens.json();
        setListaDeOrdensDeServico(
          Array.isArray(dadosDasOrdens) ? dadosDasOrdens : [],
        );
      }
    } catch (erroDeComunicacao) {
      console.error(
        "FALHA CRÍTICA DE CONEXÃO COM O SERVIDOR LOCAL:",
        erroDeComunicacao,
      );
    } finally {
      setEstaCarregandoDados(false);
    }
  }

  /**
   * FUNÇÃO: acaoExcluirOrdemServico
   * DESCRIÇÃO: Remove permanentemente um registro do banco de dados local.
   */
  async function acaoExcluirOrdemServico(idParaExcluir: number) {
    if (
      !confirm(
        "⚠️ ATENÇÃO: ESTA AÇÃO IRÁ APAGAR PERMANENTEMENTE A O.S. DO REGISTRO. CONFIRMA?",
      )
    ) {
      return;
    }

    try {
      const respostaExclusao = await fetch(
        `/api/ordens-servico?id=${idParaExcluir}`,
        {
          method: "DELETE",
        },
      );

      if (respostaExclusao.ok) {
        alert("ORDEM DE SERVIÇO EXCLUÍDA COM SUCESSO.");
        sincronizarDadosDoPainel();
      }
    } catch (erroDuranteExclusao) {
      alert("ERRO AO TENTAR EXCLUIR REGISTRO NO BANCO FÍSICO.");
    }
  }

  // --- LÓGICA DE FILTRAGEM DE SERVIÇOS ---

  const servicosEmAndamento = listaDeOrdensDeServico.filter((ordem) => {
    const statusLimpo = (ordem.status || "").toString().trim().toUpperCase();
    return (
      statusLimpo !== "CONCLUÍDO" &&
      statusLimpo !== "FINALIZADO" &&
      statusLimpo !== "CONCLUIDO" &&
      statusLimpo !== "ARQUIVADO"
    );
  });

  const servicosConcluidosParaHistorico = listaDeOrdensDeServico.filter(
    (ordem) => {
      const statusLimpo = (ordem.status || "").toString().trim().toUpperCase();
      return (
        statusLimpo === "CONCLUÍDO" ||
        statusLimpo === "FINALIZADO" ||
        statusLimpo === "CONCLUIDO" ||
        statusLimpo === "ARQUIVADO"
      );
    },
  );

  return (
    <div className="w-full h-screen flex flex-col bg-white overflow-hidden font-sans text-slate-900">
      {/* 1. CABEÇALHO INSTITUCIONAL */}
      <header className="w-full bg-white border-b-2 border-green-700 shadow-sm z-50">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center justify-center">
            <Image
              src="/brasao_municipio.png"
              alt="Prefeitura de Camaquã"
              width={80}
              height={80}
              priority
            />
          </div>
          <div className="text-center">
            <h1 className="text-2xl md:text-3xl font-black text-green-950 uppercase tracking-tighter leading-none">
              Secretaria Municipal de
              <br />
              <span className="text-green-700">Desenvolvimento Rural</span>
            </h1>
          </div>
          <div className="flex items-center justify-center">
            <Image
              src="/brasao_agricultura.png"
              alt="SMDR Camaquã"
              width={56}
              height={56}
              priority
            />
          </div>
        </div>
      </header>

      <main className="flex-grow flex flex-col bg-gray-50 overflow-y-auto">
        {/* 2. BARRA DE NAVEGAÇÃO */}
        <div className="w-full bg-white border-b border-gray-200 py-6 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 flex flex-wrap justify-center gap-4">
            <Link
              href="/cadastro/produtores"
              className="px-6 py-4 bg-white text-green-900 font-black text-[10px] rounded-2xl border-2 border-green-100 shadow-sm uppercase tracking-widest hover:bg-green-50 transition-all active:scale-95"
            >
              👤 Gerenciar Produtores
            </Link>
            <Link
              href="/cadastro/maquinas"
              className="px-6 py-4 bg-white text-green-900 font-black text-[10px] rounded-2xl border-2 border-green-100 shadow-sm uppercase tracking-widest hover:bg-green-50 transition-all active:scale-95"
            >
              🚜 Gerenciar Máquinas
            </Link>
            <Link
              href="/cadastro/servico"
              className="px-6 py-4 bg-white text-green-900 font-black text-[10px] rounded-2xl border-2 border-green-100 shadow-sm uppercase tracking-widest hover:bg-green-50 transition-all active:scale-95"
            >
              🛠️ Tipos de Serviços
            </Link>
            <Link
              href="/ordens-servico/nova"
              className="px-8 py-4 bg-green-700 text-white font-black text-[10px] rounded-2xl shadow-xl uppercase tracking-[0.2em] hover:bg-green-800 transition-all active:scale-95 border-2 border-transparent"
            >
              + Abrir Nova Ordem de Serviço
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 w-full py-10">
          {/* 3. PAINEL DE INDICADORES */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-orange-500 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Serviços em Aberto
              </span>
              <span className="text-5xl font-black text-slate-900 tracking-tighter">
                {String(indicadoresSdr.servicosAtivos).padStart(2, "0")}
              </span>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-blue-500 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Máquinas em Campo
              </span>
              <span className="text-5xl font-black text-slate-900 tracking-tighter">
                {String(indicadoresSdr.maquinasAtivas).padStart(2, "0")}
              </span>
            </div>
            <div className="bg-green-700 p-6 rounded-3xl shadow-xl border-l-8 border-green-950 flex items-center justify-between">
              <span className="text-[10px] font-black text-green-100 uppercase tracking-widest">
                Produtores Atendidos
              </span>
              <span className="text-5xl font-black text-white tracking-tighter">
                {indicadoresSdr.totalProdutores}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* MONITORAMENTO OPERACIONAL */}
            <div className="bg-white rounded-[3.5rem] shadow-sm border border-slate-200 flex flex-col h-[750px]">
              <div className="bg-orange-50 px-10 py-6 border-b border-orange-100 flex justify-between items-center rounded-t-[3.5rem]">
                <div className="flex items-center gap-4">
                  <h2 className="text-orange-800 font-black text-xs uppercase tracking-widest flex items-center gap-3">
                    <span className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></span>
                    Monitoramento Operacional
                  </h2>
                  {/* NOVO BOTÃO: MONITORAR FILA OPERACIONAL */}
                  <Link
                    href="/ordens-servico/monitoramento"
                    className="bg-white text-orange-600 border border-orange-200 px-4 py-1.5 rounded-full font-black text-[9px] uppercase hover:bg-orange-600 hover:text-white transition-all shadow-sm flex items-center gap-2"
                  >
                    📊 Monitorar
                  </Link>
                </div>
                <span className="bg-orange-500 text-white text-[9px] px-4 py-1.5 rounded-full font-black uppercase">
                  Fila Ativa
                </span>
              </div>

              <div className="p-6 flex-grow overflow-y-auto space-y-6 bg-slate-50/30">
                {estaCarregandoDados ? (
                  <p className="text-center py-20 text-slate-300 font-black text-xs uppercase animate-pulse">
                    Sincronizando Banco Local...
                  </p>
                ) : servicosEmAndamento.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full opacity-30 italic">
                    <p className="font-bold text-slate-400 uppercase text-xs">
                      Nenhuma atividade pendente.
                    </p>
                  </div>
                ) : (
                  servicosEmAndamento.map((servico) => (
                    <div
                      key={servico.id}
                      className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-sm hover:border-orange-300 transition-all"
                    >
                      <div className="flex justify-between items-start mb-5">
                        <div className="flex flex-col gap-2">
                          <span className="w-fit text-[10px] font-black text-orange-600 uppercase bg-orange-50 px-3 py-1 rounded-lg border border-orange-100">
                            OS #{servico.id}
                          </span>
                          <h3 className="font-black text-slate-950 uppercase text-sm leading-tight">
                            {servico.nome_produtor}
                          </h3>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          {new Date(servico.data_abertura).toLocaleDateString(
                            "pt-BR",
                          )}
                        </span>
                      </div>

                      <div className="mb-6 space-y-3 font-bold text-[10px] text-slate-600 uppercase">
                        <p className="text-emerald-700">
                          📍 {servico.localidade_produtor}{" "}
                          {servico.bairro_produtor &&
                            `• ${servico.bairro_produtor}`}
                        </p>
                        <p>🚜 {servico.nome_maquina}</p>
                        <p>🛠️ {servico.nome_da_atividade}</p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/ordens-servico/concluir/${servico.id}`}
                          className="flex-1 bg-orange-600 text-white py-3.5 rounded-2xl text-[10px] font-black uppercase text-center hover:bg-green-700 transition-all shadow-lg active:scale-95"
                        >
                          Concluir Serviço
                        </Link>

                        <Link
                          href={`/ordens-servico/editar/${servico.id}`}
                          className="px-4 py-3.5 bg-slate-800 text-white border-2 border-slate-800 rounded-2xl text-[10px] font-black uppercase hover:bg-slate-950 transition-all shadow-md"
                        >
                          ✏️ Editar
                        </Link>

                        <Link
                          href={`/ordens-servico/contrato/${servico.id}`}
                          className="px-4 py-3.5 bg-emerald-700 text-white border-2 border-emerald-700 rounded-2xl text-[10px] font-black uppercase hover:bg-emerald-800 transition-all shadow-md"
                        >
                          🤝 Contrato
                        </Link>

                        <Link
                          href={`/ordens-servico/imprimir/${servico.id}`}
                          className="px-4 py-3.5 bg-blue-600 text-white border-2 border-blue-600 rounded-2xl text-[10px] font-black uppercase hover:bg-blue-800 transition-all shadow-md"
                        >
                          📄 Ficha O.S.
                        </Link>

                        <button
                          onClick={() => acaoExcluirOrdemServico(servico.id)}
                          className="px-4 py-3.5 bg-white text-red-400 border-2 border-red-50 rounded-2xl text-[10px] font-black uppercase hover:bg-red-600 hover:text-white transition-all"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* HISTÓRICO DE FINALIZADOS */}
            <div className="bg-white rounded-[3.5rem] shadow-sm border border-slate-200 flex flex-col h-[750px]">
              <div className="bg-green-50 px-10 py-6 border-b border-green-100 flex justify-between items-center rounded-t-[3.5rem]">
                <h2 className="text-green-800 font-black text-xs uppercase tracking-widest flex items-center gap-3">
                  <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                  Histórico de Finalizados
                </h2>
                <Link
                  href="/historico"
                  className="bg-green-600 hover:bg-green-700 text-white text-[9px] px-4 py-1.5 rounded-full font-black uppercase transition-all shadow-sm"
                >
                  Abrir Arquivo Completo
                </Link>
              </div>

              <div className="p-6 flex-grow overflow-y-auto space-y-4 bg-slate-50/30">
                {servicosConcluidosParaHistorico.length === 0 ? (
                  <div className="p-10 text-center flex flex-col items-center justify-center h-full opacity-20 italic">
                    <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                      Nenhum serviço arquivado no banco físico.
                    </p>
                  </div>
                ) : (
                  servicosConcluidosParaHistorico.map((os) => (
                    <div
                      key={os.id}
                      className="group p-6 bg-white border border-green-100 rounded-[2.5rem] hover:shadow-xl hover:border-green-300 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-black text-slate-800 uppercase text-sm mb-1">
                            {os.nome_produtor}
                          </h3>
                          <p className="text-[10px] font-bold text-green-700 uppercase">
                            {os.nome_da_atividade} • {os.nome_maquina}
                          </p>
                          <p className="text-[8px] font-black text-slate-300 mt-4 uppercase tracking-widest">
                            Registro Arquivado
                          </p>
                        </div>
                        <Link
                          href="/historico"
                          className="bg-white text-slate-900 border-2 border-slate-100 p-4 rounded-2xl group-hover:bg-green-600 group-hover:text-white group-hover:border-green-600 transition-all shadow-sm flex items-center"
                        >
                          <span className="text-[9px] font-black uppercase tracking-widest">
                            Acessar Detalhes
                          </span>
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full bg-green-950 py-4 border-t border-green-900 text-center">
        <p className="text-[9px] font-black text-white uppercase tracking-[0.4em] opacity-80">
          Secretaria Municipal de Desenvolvimento Rural - Prefeitura de
          Camaquã/RS
        </p>
      </footer>
    </div>
  );
}
