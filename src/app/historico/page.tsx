"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * INTERFACE: ServicoArquivadoSdr
 * DESCRIÇÃO: Define a estrutura de dados para os atendimentos concluídos que constam no arquivo.
 */
interface ServicoArquivadoSdr {
  id: number;
  nome_produtor: string;
  nome_da_atividade: string;
  nome_maquina: string;
  data_conclusao: string;
  horimetro_inicial: number | string | null;
  horimetro_final: number | string | null;
  total_horas: number | string | null;
  status: string;
  caminho_ficha_assinada: string | null;
}

/**
 * COMPONENTE: PaginaDeHistoricoSdr
 * DESCRIÇÃO: Arquivo Digital de Atendimentos da Secretaria Municipal de Desenvolvimento Rural.
 */
export default function PaginaDeHistoricoSdr() {
  // --- ESTADOS DE CONTROLE ---
  const [estaMontadoNoNavegador, setEstaMontadoNoNavegador] = useState(false);
  const [estaCarregandoRegistros, setEstaCarregandoRegistros] = useState(true);
  const [listaDeRegistrosArquivados, setListaDeRegistrosArquivados] = useState<
    ServicoArquivadoSdr[]
  >([]);
  const [termoDePesquisaGlobal, setTermoDePesquisaGlobal] = useState("");

  /**
   * EFEITO INICIAL: Sincroniza a montagem do componente e busca os dados no PostgreSQL local.
   */
  useEffect(() => {
    setEstaMontadoNoNavegador(true);
    sincronizarRegistrosDoHistorico();
  }, []);

  /**
   * FUNÇÃO: sincronizarRegistrosDoHistorico
   * DESCRIÇÃO: Busca todas as ordens de serviço e filtra apenas as que possuem status de conclusão.
   */
  async function sincronizarRegistrosDoHistorico() {
    setEstaCarregandoRegistros(true);
    try {
      const respostaDoServidor = await fetch("/api/ordens-servico");
      if (respostaDoServidor.ok) {
        const todosOsDados = await respostaDoServidor.json();

        // Filtramos os serviços para garantir que apenas os finalizados apareçam no histórico
        const apenasServicosConcluidos = todosOsDados.filter((item: any) => {
          const statusNormalizado = String(item.status || "")
            .toUpperCase()
            .trim();
          return (
            statusNormalizado === "CONCLUÍDO" ||
            statusNormalizado === "CONCLUIDO" ||
            statusNormalizado === "FINALIZADO"
          );
        });

        setListaDeRegistrosArquivados(apenasServicosConcluidos);
      }
    } catch (erroDeComunicacao) {
      console.error(
        "ERRO AO TENTAR RECUPERAR O HISTÓRICO NO BANCO FÍSICO:",
        erroDeComunicacao,
      );
    } finally {
      setEstaCarregandoRegistros(false);
    }
  }

  /**
   * LÓGICA DE FILTRAGEM: Permite localizar produtores ou serviços específicos na lista.
   */
  const registrosFiltradosPelaBusca = useMemo(() => {
    const textoBusca = termoDePesquisaGlobal.toLowerCase().trim();
    if (!textoBusca) return listaDeRegistrosArquivados;

    return listaDeRegistrosArquivados.filter(
      (registro) =>
        registro.nome_produtor?.toLowerCase().includes(textoBusca) ||
        registro.nome_da_atividade?.toLowerCase().includes(textoBusca),
    );
  }, [termoDePesquisaGlobal, listaDeRegistrosArquivados]);

  if (!estaMontadoNoNavegador) return null;

  return (
    <main className="min-h-screen bg-[#F1F5F9] pb-20 font-sans text-slate-900">
      {/* CABEÇALHO INSTITUCIONAL SDR */}
      <header className="bg-white border-b-4 border-green-700 p-6 shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-5">
          <Image
            src="/brasao_agricultura.png"
            alt="Brasão Secretaria de Desenvolvimento Rural"
            width={64}
            height={64}
          />
          <div>
            <h1 className="text-xl font-black uppercase text-slate-900 leading-tight tracking-tighter">
              Arquivo Digital de Atendimentos
            </h1>
            <p className="text-[10px] font-bold text-green-700 uppercase tracking-[0.2em]">
              Secretaria Municipal de Desenvolvimento Rural
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="bg-blue-950 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg active:scale-95"
        >
          Retornar ao Painel
        </Link>
      </header>

      <div className="max-w-6xl mx-auto mt-10 px-6">
        {/* BARRA DE PESQUISA NO ARQUIVO */}
        <div className="bg-white p-2 rounded-[2.5rem] shadow-sm border border-slate-200 mb-10">
          <input
            type="text"
            placeholder="LOCALIZAR NO HISTÓRICO POR NOME DO PRODUTOR OU TIPO DE SERVIÇO..."
            className="w-full p-5 bg-transparent outline-none font-bold text-slate-700 uppercase text-xs"
            value={termoDePesquisaGlobal}
            onChange={(e) => setTermoDePesquisaGlobal(e.target.value)}
          />
        </div>

        {/* ÁREA DE EXIBIÇÃO DOS CARDS */}
        {estaCarregandoRegistros ? (
          <div className="text-center py-24">
            <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.4em] animate-pulse">
              Consultando Arquivo Digital no Servidor Local...
            </p>
          </div>
        ) : registrosFiltradosPelaBusca.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[3.5rem] border-2 border-dashed border-slate-200">
            <p className="text-slate-400 font-black uppercase text-xs tracking-widest">
              Nenhum registro de serviço finalizado foi localizado.
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {registrosFiltradosPelaBusca.map((item) => (
              <div
                key={item.id}
                className="bg-white border-l-[15px] border-green-600 rounded-[3rem] p-8 shadow-xl flex flex-col md:flex-row justify-between items-center transition-all hover:scale-[1.01]"
              >
                <div className="flex-1 w-full">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                      ID REGISTRO #{item.id}
                    </span>
                    {item.caminho_ficha_assinada && (
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                        FICHA DIGITALIZADA
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-black text-blue-950 uppercase tracking-tighter mb-4">
                    {item.nome_produtor}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-slate-50">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      <span className="text-slate-400">Atividade:</span>{" "}
                      {item.nome_da_atividade}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      <span className="text-slate-400">Equipamento:</span>{" "}
                      {item.nome_maquina}
                    </p>
                    <p className="text-[11px] font-bold text-slate-700 uppercase">
                      <span className="text-slate-400">Total Horas:</span>{" "}
                      {item.total_horas || "0"} Horas
                    </p>
                  </div>
                </div>

                <div className="mt-8 md:mt-0 flex flex-col md:flex-row items-center gap-8">
                  <div className="text-center md:text-right border-slate-100 md:pr-8 md:border-r-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase">
                      Concluído em
                    </p>
                    <p className="text-lg font-black text-blue-900 leading-none">
                      {item.data_conclusao
                        ? new Date(item.data_conclusao).toLocaleDateString(
                            "pt-BR",
                          )
                        : "--/--/----"}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 min-w-[180px]">
                    {/* VISUALIZAÇÃO DA FICHA ANEXADA NO ENCERRAMENTO */}
                    {item.caminho_ficha_assinada ? (
                      <a
                        href={item.caminho_ficha_assinada}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-green-600 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all text-center shadow-lg"
                      >
                        Visualizar Ficha
                      </a>
                    ) : (
                      <div className="bg-slate-100 text-slate-300 px-6 py-4 rounded-2xl font-black text-[10px] uppercase text-center border border-slate-200 cursor-not-allowed">
                        Sem Ficha Anexa
                      </div>
                    )}

                    {/* BOTÃO PARA GERAÇÃO DO PDF INSTITUCIONAL */}
                    <button
                      onClick={() =>
                        alert(
                          "Função de geração de PDF Institucional da SDR será implementada a seguir.",
                        )
                      }
                      className="bg-white text-slate-900 border-2 border-slate-200 px-6 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:border-blue-900 hover:text-blue-900 transition-all shadow-sm"
                    >
                      Gerar Documento PDF
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
