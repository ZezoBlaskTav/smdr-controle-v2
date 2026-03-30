"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

/**
 * Interface completa que define a estrutura de uma Ordem de Serviço (O.S.).
 * Contempla dados do produtor, localização geográfica e anexos.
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
 * COMPONENTE: PaginaInicialDashboard
 * DESCRIÇÃO: Painel administrativo da Secretaria Municipal de Desenvolvimento Rural de Camaquã/RS.
 */
export default function PaginaInicialDashboard() {
  // --- ESTADOS DE DADOS ---
  const [indicadores, setIndicadores] = useState({
    totalProdutores: 0,
    maquinasAtivas: 0,
    servicosAtivos: 0,
  });

  const [listaDeServicos, setListaDeServicos] = useState<OrdemServico[]>([]);
  const [estaCarregando, setEstaCarregando] = useState(true);

  // Carrega as informações do banco de dados físico ao iniciar a aplicação
  useEffect(() => {
    carregarDadosGlobaisDoSistema();
  }, []);

  /**
   * FUNÇÃO: carregarDadosGlobaisDoSistema
   * DESCRIÇÃO: Sincroniza o dashboard com os dados reais do PostgreSQL local.
   */
  async function carregarDadosGlobaisDoSistema() {
    try {
      setEstaCarregando(true);

      const [respostaResumo, respostaOrdens] = await Promise.all([
        fetch("/api/dashboard/resumo"),
        fetch("/api/ordens-servico"),
      ]);

      if (respostaResumo.ok) {
        const dadosResumo = await respostaResumo.json();
        setIndicadores(dadosResumo);
      }

      if (respostaOrdens.ok) {
        const dadosOrdens = await respostaOrdens.json();
        console.log("SDR DEBUG - DADOS RECEBIDOS:", dadosOrdens);
        setListaDeServicos(Array.isArray(dadosOrdens) ? dadosOrdens : []);
      }
    } catch (erroDeComunicacao) {
      console.error(
        "FALHA AO CONECTAR COM O BANCO DE DADOS:",
        erroDeComunicacao,
      );
    } finally {
      setEstaCarregando(false);
    }
  }

  // --- FUNÇÕES DE GESTÃO OPERACIONAL ---

  /**
   * Finaliza uma O.S., movendo o registro para a coluna de finalizados.
   */
  async function acaoConcluirServico(id: number) {
    if (
      !confirm(
        "DESEJA REALMENTE MARCAR ESTE SERVIÇO COMO CONCLUÍDO NO SISTEMA?",
      )
    )
      return;

    try {
      const resposta = await fetch("/api/ordens-servico", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (resposta.ok) {
        carregarDadosGlobaisDoSistema();
      }
    } catch (erro) {
      alert("ERRO AO TENTAR ATUALIZAR STATUS.");
    }
  }

  /**
   * Remove permanentemente a Ordem de Serviço do banco de dados local.
   */
  async function acaoExcluirServico(id: number) {
    if (
      !confirm(
        "⚠️ ATENÇÃO: ESTA AÇÃO IRÁ APAGAR PERMANENTEMENTE A O.S. DO REGISTRO. CONFIRMA?",
      )
    )
      return;

    try {
      const resposta = await fetch(`/api/ordens-servico?id=${id}`, {
        method: "DELETE",
      });

      if (resposta.ok) {
        alert("ORDEM DE SERVIÇO EXCLUÍDA COM SUCESSO.");
        carregarDadosGlobaisDoSistema();
      }
    } catch (erro) {
      alert("ERRO AO TENTAR EXCLUIR REGISTRO.");
    }
  }

  // --- LÓGICA DE FILTRAGEM AJUSTADA ---

  // Coluna Esquerda: Mostra TUDO que NÃO estiver marcado como concluído ou finalizado
  const servicosEmAndamento = listaDeServicos.filter((os) => {
    const statusNormalizado = (os.status || "").toString().trim().toUpperCase();
    return (
      statusNormalizado !== "CONCLUÍDO" &&
      statusNormalizado !== "FINALIZADO" &&
      statusNormalizado !== "CONCLUIDO"
    );
  });

  // Coluna Direita: Mostra apenas o que está explicitamente concluído
  const servicosConcluidos = listaDeServicos.filter((os) => {
    const statusNormalizado = (os.status || "").toString().trim().toUpperCase();
    return (
      statusNormalizado === "CONCLUÍDO" ||
      statusNormalizado === "FINALIZADO" ||
      statusNormalizado === "CONCLUIDO"
    );
  });

  return (
    <div className="w-full h-screen flex flex-col bg-white overflow-hidden font-sans text-slate-900">
      {/* 1. CABEÇALHO INSTITUCIONAL - CORREÇÃO DO BRASÃO E ASPECTO */}
      <header className="w-full bg-white border-b-2 border-green-700 shadow-sm z-50">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center justify-center">
            <Image
              src="/brasao_municipio.png"
              alt="Prefeitura de Camaquã"
              width={80}
              height={80}
              style={{ width: "auto", height: "auto" }}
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
              alt="SMDR"
              width={56}
              height={56}
              style={{ width: "auto", height: "auto" }}
              priority
            />
          </div>
        </div>
      </header>

      <main className="flex-grow flex flex-col bg-gray-50 overflow-y-auto">
        {/* 2. BARRA SUPERIOR DE GERENCIAMENTO */}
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
          {/* 3. CARDS DE INDICADORES */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-orange-500 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Serviços Ativos
              </span>
              <span className="text-5xl font-black text-slate-900 tracking-tighter">
                {String(indicadores.servicosAtivos).padStart(2, "0")}
              </span>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-blue-500 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Maquinário na Lida
              </span>
              <span className="text-5xl font-black text-slate-900 tracking-tighter">
                {String(indicadores.maquinasAtivas).padStart(2, "0")}
              </span>
            </div>
            <div className="bg-green-700 p-6 rounded-3xl shadow-xl border-l-8 border-green-950 flex items-center justify-between">
              <span className="text-[10px] font-black text-green-100 uppercase tracking-widest">
                Produtores Atendidos
              </span>
              <span className="text-5xl font-black text-white tracking-tighter">
                {indicadores.totalProdutores}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* COLUNA ESQUERDA: MONITORAMENTO OPERACIONAL */}
            <div className="bg-white rounded-[3.5rem] shadow-sm border border-slate-200 flex flex-col h-[750px]">
              <div className="bg-orange-50 px-10 py-6 border-b border-orange-100 flex justify-between items-center rounded-t-[3.5rem]">
                <h2 className="text-orange-800 font-black text-xs uppercase tracking-widest flex items-center gap-3">
                  <span className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></span>
                  Monitoramento Operacional
                </h2>
                <span className="bg-orange-500 text-white text-[9px] px-4 py-1.5 rounded-full font-black uppercase">
                  Fila Ativa
                </span>
              </div>

              <div className="p-6 flex-grow overflow-y-auto space-y-6 bg-slate-50/30">
                {estaCarregando ? (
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
                        <div>
                          <span className="text-[10px] font-black text-orange-600 uppercase bg-orange-50 px-3 py-1 rounded-lg border border-orange-100">
                            OS #{servico.id}
                          </span>
                          <h3 className="mt-4 font-black text-slate-950 uppercase text-sm leading-tight">
                            {servico.nome_produtor}
                          </h3>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                          {new Date(servico.data_abertura).toLocaleDateString(
                            "pt-BR",
                          )}
                        </span>
                      </div>

                      <div className="mb-6 space-y-3">
                        <p className="text-[10px] font-black text-emerald-700 uppercase flex items-center gap-2">
                          📍 {servico.localidade_produtor || "NÃO INFORMADA"}
                          {servico.bairro_produtor &&
                            ` • ${servico.bairro_produtor}`}
                        </p>

                        {/* FUNCIONALIDADE DO GOOGLE MAPS REATIVADA */}
                        {servico.coordenadas_produtor &&
                          servico.coordenadas_produtor.trim() !== "-" && (
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(servico.coordenadas_produtor.trim())}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-[10px] font-black text-blue-600 bg-blue-50 px-4 py-2 rounded-xl border border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                            >
                              🌐 LOCALIZAR NO GPS:{" "}
                              {servico.coordenadas_produtor}
                            </a>
                          )}
                      </div>

                      <div className="bg-slate-50 p-5 rounded-2xl mb-6 border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-600 uppercase leading-relaxed">
                          <span className="text-slate-400 font-black">
                            ATIVIDADE:
                          </span>{" "}
                          {servico.nome_da_atividade}
                          <br />
                          <span className="text-slate-400 font-black">
                            EQUIPAMENTO:
                          </span>{" "}
                          <span className="text-green-700 font-black">
                            {servico.nome_maquina}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => acaoConcluirServico(servico.id)}
                          className="flex-1 min-w-[140px] bg-orange-600 text-white py-3.5 rounded-2xl text-[10px] font-black uppercase hover:bg-green-700 transition-all shadow-lg active:scale-95"
                        >
                          Concluir Serviço
                        </button>

                        <Link
                          href={`/ordens-servico/imprimir/${servico.id}`}
                          className="px-5 py-3.5 bg-blue-600 text-white border-2 border-blue-600 rounded-2xl text-[10px] font-black uppercase hover:bg-blue-800 transition-all shadow-md"
                        >
                          📄 Ficha O.S.
                        </Link>

                        <button
                          onClick={() => acaoExcluirServico(servico.id)}
                          className="px-5 py-3.5 bg-white text-red-400 border-2 border-red-50 rounded-2xl text-[10px] font-black uppercase hover:bg-red-600 hover:text-white transition-all"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUNA DIREITA: HISTÓRICO DE FINALIZADOS */}
            <div className="bg-white rounded-[3.5rem] shadow-sm border border-slate-200 flex flex-col h-[750px]">
              <div className="bg-green-50 px-10 py-6 border-b border-green-100 flex justify-between items-center rounded-t-[3.5rem]">
                <h2 className="text-green-800 font-black text-xs uppercase tracking-widest flex items-center gap-3">
                  <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                  Histórico de Finalizados
                </h2>
                <span className="bg-green-600 text-white text-[9px] px-4 py-1.5 rounded-full font-black uppercase">
                  Arquivo
                </span>
              </div>
              <div className="p-6 flex-grow overflow-y-auto space-y-4 bg-slate-50/30">
                {servicosConcluidos.length === 0 ? (
                  <div className="p-10 text-center flex flex-col items-center justify-center h-full opacity-20 italic">
                    <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                      Nenhum serviço arquivado no banco.
                    </p>
                  </div>
                ) : (
                  servicosConcluidos.map((os) => (
                    <div
                      key={os.id}
                      className="p-6 bg-white border border-green-100 rounded-[2rem] opacity-60"
                    >
                      <h3 className="font-black text-slate-800 uppercase text-[11px] mb-1">
                        {os.nome_produtor}
                      </h3>
                      <p className="text-[9px] font-bold text-green-700 uppercase">
                        {os.nome_da_atividade} • {os.nome_maquina}
                      </p>
                      <p className="text-[8px] font-black text-slate-400 mt-2 uppercase tracking-tighter">
                        REGISTRO ARQUIVADO
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full bg-green-950 py-4 border-t border-green-900">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[9px] font-black text-white uppercase tracking-[0.4em] opacity-80">
            Secretaria Municipal de Desenvolvimento Rural - Prefeitura de
            Camaquã/RS
          </p>
        </div>
      </footer>
    </div>
  );
}
