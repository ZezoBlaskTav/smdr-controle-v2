"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * INTERFACE: ServicoArquivadoSdr
 * DESCRIÇÃO: Define a estrutura completa dos dados recuperados para o Histórico,
 * garantindo compatibilidade com os campos técnicos e caminhos de arquivos.
 */
interface ServicoArquivadoSdr {
  id: number;
  nome_produtor: string;
  localidade_produtor: string;
  bairro_produtor: string;
  distrito: string;
  nome_da_atividade: string;
  nome_maquina: string;
  descricao: string;
  data_abertura: string;
  data_conclusao: string; // Representa a data real da execução do serviço em campo
  horimetro_inicial: number | string | null;
  horimetro_final: number | string | null;
  total_horas: number | string | null;
  status: string;
  caminho_ficha_assinada: string | null;
  coordenadas_produtor?: string;
  possui_ipm?: boolean;
}

/**
 * COMPONENTE: PaginaDeHistoricoSdr
 * DESCRIÇÃO: Interface de gerenciamento do Arquivo Digital de Atendimentos da SMDR Camaquã.
 */
export default function PaginaDeHistoricoSdr() {
  // --- ESTADOS DE CONTROLE DE INTERFACE ---
  const [estaMontadoNoCliente, setEstaMontadoNoCliente] = useState(false);
  const [estaCarregandoDados, setEstaCarregandoDados] = useState(true);
  const [listaDeRegistrosArquivados, setListaDeRegistrosArquivados] = useState<
    ServicoArquivadoSdr[]
  >([]);
  const [termoDePesquisaGlobal, setTermoDePesquisaGlobal] = useState("");

  /**
   * EFEITO DE INICIALIZAÇÃO: Prepara o componente para renderização e busca os dados.
   */
  useEffect(() => {
    setEstaMontadoNoCliente(true);
    sincronizarRegistrosDoBancoFisico();
  }, []);

  /**
   * FUNÇÃO: sincronizarRegistrosDoBancoFisico
   * DESCRIÇÃO: Recupera as Ordens de Serviço finalizadas do banco de dados local.
   */
  async function sincronizarRegistrosDoBancoFisico() {
    setEstaCarregandoDados(true);
    try {
      const respostaDaApi = await fetch("/api/ordens-servico");
      if (respostaDaApi.ok) {
        const todosOsDadosBrutos = await respostaDaApi.json();

        // Filtra apenas os serviços que possuem status de conclusão
        const somenteServicosFinalizados = todosOsDadosBrutos.filter(
          (item: any) => {
            const statusNormalizado = String(item.status || "")
              .toUpperCase()
              .trim();
            return (
              statusNormalizado === "CONCLUÍDO" ||
              statusNormalizado === "CONCLUIDO" ||
              statusNormalizado === "FINALIZADO"
            );
          },
        );

        setListaDeRegistrosArquivados(somenteServicosFinalizados);
      }
    } catch (erroDeComunicacao) {
      console.error(
        "ERRO AO RECUPERAR HISTÓRICO NO POSTGRESQL:",
        erroDeComunicacao,
      );
    } finally {
      setEstaCarregandoDados(false);
    }
  }

  /**
   * FUNÇÃO: gerarDocumentoPdfFichaIdentica
   * DESCRIÇÃO: Gera o PDF Institucional com layout 100% fiel à ficha física da Secretaria.
   */
  const gerarDocumentoPdfFichaIdentica = (servico: ServicoArquivadoSdr) => {
    const documentoPdf = new jsPDF();
    const dataEmissaoOriginal = new Date(
      servico.data_abertura,
    ).toLocaleDateString("pt-BR");
    const dataConclusaoReal = new Date(
      servico.data_conclusao,
    ).toLocaleDateString("pt-BR");

    // --- CONFIGURAÇÃO DO TIMBRE (BRASÕES OFICIAIS) ---
    const imagemMunicipio = new window.Image();
    imagemMunicipio.src = "/brasao_municipio.png";
    documentoPdf.addImage(imagemMunicipio, "PNG", 15, 10, 20, 20);

    const imagemAgricultura = new window.Image();
    imagemAgricultura.src = "/brasao_agricultura.png";
    documentoPdf.addImage(imagemAgricultura, "PNG", 175, 10, 20, 20);

    // --- TEXTOS DO CABEÇALHO ---
    documentoPdf.setFontSize(10);
    documentoPdf.setFont("helvetica", "bold");
    documentoPdf.text("PREFEITURA MUNICIPAL DE CAMAQUÃ", 105, 15, {
      align: "center",
    });
    documentoPdf.text("SECRETARIA DE DESENVOLVIMENTO RURAL", 105, 19, {
      align: "center",
    });
    documentoPdf.setFontSize(7);
    documentoPdf.setFont("helvetica", "normal");
    documentoPdf.text(
      "Av. Cônego Luiz Walter Hanquet, 151 - Bairro Jardim, Camaquã - RS",
      105,
      23,
      { align: "center" },
    );
    documentoPdf.text(
      "Fone: (51) 3692-1623 | agricultura@camaqua.rs.gov.br",
      105,
      26,
      { align: "center" },
    );

    // --- TÍTULO E PROTOCOLO ---
    documentoPdf.setFontSize(14);
    documentoPdf.setFont("helvetica", "bold");
    documentoPdf.setDrawColor(0);
    documentoPdf.line(15, 32, 195, 32);
    documentoPdf.text("ORDEM DE SERVIÇO", 15, 40);
    documentoPdf.setFontSize(9);
    documentoPdf.text(`PROTOCOLO Nº: ${servico.id}`, 110, 40);
    documentoPdf.text(`EMISSÃO: ${dataEmissaoOriginal}`, 160, 40);
    documentoPdf.line(15, 43, 195, 43);

    // --- SEÇÃO I: IDENTIFICAÇÃO DO BENEFICIÁRIO ---
    autoTable(documentoPdf, {
      startY: 45,
      margin: { left: 15, right: 15 },
      head: [["I. IDENTIFICAÇÃO DO BENEFICIÁRIO / LOCAL DA OBRA", ""]],
      body: [
        [
          `PRODUTOR: ${servico.nome_produtor.toUpperCase()}`,
          `DISTRITO: ${servico.distrito || "--"}`,
        ],
        [`LOCALIDADE: ${servico.localidade_produtor.toUpperCase()}`, ""],
        [`COORDENADAS GPS: ${servico.coordenadas_produtor || "--"}`, ""],
        [`PROTOCOLO IPM: ${servico.possui_ipm ? "SIM" : "NÃO INFORMADO"}`, ""],
      ],
      theme: "grid",
      headStyles: {
        fillColor: [24, 44, 65],
        textColor: [255, 255, 255],
        fontSize: 8,
      },
      styles: { fontSize: 8, fontStyle: "bold", cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 140 }, 1: { cellWidth: 40 } },
    });

    // --- SEÇÃO II: ESPECIFICAÇÕES DA EXECUÇÃO ---
    autoTable(documentoPdf, {
      startY: (documentoPdf as any).lastAutoTable.finalY + 3,
      margin: { left: 15, right: 15 },
      head: [["II. ESPECIFICAÇÕES DA EXECUÇÃO"]],
      body: [],
      theme: "grid",
      headStyles: {
        fillColor: [24, 44, 65],
        textColor: [255, 255, 255],
        fontSize: 8,
      },
    });

    const finalYSecao2 = (documentoPdf as any).lastAutoTable.finalY;
    documentoPdf.setFontSize(7);
    documentoPdf.setFont("helvetica", "bold");
    documentoPdf.text("ATIVIDADE SOLICITADA", 18, finalYSecao2 + 5);
    documentoPdf.text("MÁQUINA ESCALADA", 110, finalYSecao2 + 5);

    documentoPdf.setFont("helvetica", "normal");
    documentoPdf.rect(15, finalYSecao2 + 7, 90, 10);
    documentoPdf.text(
      servico.nome_da_atividade.toUpperCase(),
      18,
      finalYSecao2 + 13,
    );

    documentoPdf.rect(105, finalYSecao2 + 7, 90, 10);
    documentoPdf.text(
      servico.nome_maquina.toUpperCase(),
      108,
      finalYSecao2 + 13,
    );

    documentoPdf.setFont("helvetica", "bold");
    documentoPdf.text("OBSERVAÇÕES DE CAMPO / CROQUI:", 18, finalYSecao2 + 22);
    documentoPdf.rect(15, finalYSecao2 + 24, 180, 15);
    documentoPdf.setFont("helvetica", "normal");
    documentoPdf.setFontSize(8);
    // Descrição automática: OS, Produtor, Localidade, Serviço
    const textoHistorico = `OS: ${servico.id}, ${servico.nome_produtor}, ${servico.localidade_produtor}, ${servico.nome_da_atividade}`;
    documentoPdf.text(textoHistorico.toUpperCase(), 18, finalYSecao2 + 33);

    // --- SEÇÃO III: BOLETIM DE MEDIÇÃO ---
    autoTable(documentoPdf, {
      startY: finalYSecao2 + 45,
      margin: { left: 15, right: 15 },
      head: [["III. BOLETIM DE MEDIÇÃO (REGISTRO DE EXECUÇÃO)"]],
      body: [],
      theme: "grid",
      headStyles: {
        fillColor: [24, 44, 65],
        textColor: [255, 255, 255],
        fontSize: 8,
      },
    });

    const finalYSecao3 = (documentoPdf as any).lastAutoTable.finalY;
    documentoPdf.rect(15, finalYSecao3, 180, 25);
    documentoPdf.line(75, finalYSecao3, 75, finalYSecao3 + 25);
    documentoPdf.line(135, finalYSecao3, 135, finalYSecao3 + 25);

    documentoPdf.setFont("helvetica", "bold");
    documentoPdf.text("HORÍMETRO INICIAL:", 18, finalYSecao3 + 5);
    documentoPdf.text(
      `${servico.horimetro_inicial || "0.0"} h`,
      25,
      finalYSecao3 + 12,
    );

    documentoPdf.text("HORÍMETRO FINAL:", 78, finalYSecao3 + 5);
    documentoPdf.text(
      `${servico.horimetro_final || "0.0"} h`,
      85,
      finalYSecao3 + 12,
    );

    documentoPdf.text("TOTAL DE HORAS:", 138, finalYSecao3 + 5);
    documentoPdf.text(
      `${servico.total_horas || "0.0"} h`,
      145,
      finalYSecao3 + 12,
    );

    // Visto institucional da Secretaria
    documentoPdf.line(70, finalYSecao3 + 20, 140, finalYSecao3 + 20);
    documentoPdf.setFontSize(7);
    documentoPdf.text("VISTO SMDR CAMAQUÃ", 105, finalYSecao3 + 23, {
      align: "center",
    });

    // Rodapé de segurança com data real da execução
    documentoPdf.setFontSize(6);
    documentoPdf.setTextColor(150);
    documentoPdf.text(
      `EXECUÇÃO REAL EM: ${dataConclusaoReal} | DOCUMENTO EXTRAÍDO EM ${new Date().toLocaleString("pt-BR")}`,
      105,
      285,
      { align: "center" },
    );

    documentoPdf.save(
      `OS_${servico.id}_${servico.nome_produtor.replace(/\s+/g, "_")}.pdf`,
    );
  };

  /**
   * LÓGICA DE FILTRAGEM: Filtra a lista em tempo real conforme o usuário digita.
   */
  const listaFiltradaParaExibicao = useMemo(() => {
    const busca = termoDePesquisaGlobal.toLowerCase().trim();
    if (!busca) return listaDeRegistrosArquivados;

    return listaDeRegistrosArquivados.filter(
      (registro) =>
        registro.nome_produtor?.toLowerCase().includes(busca) ||
        registro.nome_da_atividade?.toLowerCase().includes(busca),
    );
  }, [termoDePesquisaGlobal, listaDeRegistrosArquivados]);

  if (!estaMontadoNoCliente) return null;

  return (
    <main className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      {/* CABEÇALHO DA INTERFACE */}
      <header className="bg-white border-b-4 border-green-700 p-6 shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-5">
          <Image
            src="/brasao_agricultura.png"
            alt="SDR Camaquã"
            width={64}
            height={64}
          />
          <div>
            <h1 className="text-xl font-black uppercase tracking-tighter leading-tight">
              Arquivo Digital de Atendimentos
            </h1>
            <p className="text-[10px] font-bold text-green-700 uppercase tracking-widest">
              Secretaria Municipal de Desenvolvimento Rural
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="bg-blue-950 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg"
        >
          Retornar ao Painel Principal
        </Link>
      </header>

      <div className="max-w-6xl mx-auto mt-10 px-6">
        {/* BUSCA AVANÇADA */}
        <div className="bg-white p-2 rounded-[2.5rem] shadow-sm border border-slate-200 mb-10">
          <input
            type="text"
            placeholder="PESQUISAR NO HISTÓRICO POR PRODUTOR OU SERVIÇO..."
            className="w-full p-5 bg-transparent outline-none font-bold text-slate-700 uppercase text-xs"
            value={termoDePesquisaGlobal}
            onChange={(e) => setTermoDePesquisaGlobal(e.target.value)}
          />
        </div>

        {/* LISTAGEM DE CARDS */}
        {estaCarregandoDados ? (
          <div className="text-center py-24">
            <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.4em] animate-pulse">
              Sincronizando Banco de Dados Local...
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {listaFiltradaParaExibicao.map((item) => (
              <div
                key={item.id}
                className="bg-white border-l-[15px] border-green-600 rounded-[3rem] p-8 shadow-xl flex flex-col md:flex-row justify-between items-center transition-all hover:scale-[1.01]"
              >
                <div className="flex-1 w-full">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                      REGISTRO #{item.id}
                    </span>
                    {item.caminho_ficha_assinada && (
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[9px] font-black uppercase font-bold">
                        FICHA DIGITALIZADA
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-black text-blue-950 uppercase tracking-tighter mb-4">
                    {item.nome_produtor}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      <span className="text-slate-400">Atividade:</span>{" "}
                      {item.nome_da_atividade}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      <span className="text-slate-400">Máquina:</span>{" "}
                      {item.nome_maquina}
                    </p>
                  </div>
                </div>

                <div className="mt-8 md:mt-0 flex flex-col md:flex-row items-center gap-8">
                  <div className="text-center md:text-right border-slate-100 md:pr-8 md:border-r-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                      Execução Real
                    </p>
                    <p className="text-lg font-black text-blue-900 leading-none">
                      {item.data_conclusao
                        ? new Date(item.data_conclusao).toLocaleDateString(
                            "pt-BR",
                          )
                        : "--/--/----"}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 min-w-[190px]">
                    {/* BOTÃO VER FICHA: Exibe o arquivo anexado no momento da conclusão */}
                    {item.caminho_ficha_assinada ? (
                      <a
                        href={item.caminho_ficha_assinada}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-green-600 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all text-center shadow-lg active:scale-95"
                      >
                        Ver Ficha
                      </a>
                    ) : (
                      <div className="bg-slate-100 text-slate-300 px-6 py-4 rounded-2xl font-black text-[10px] uppercase text-center border border-slate-200 cursor-not-allowed">
                        Sem Ficha
                      </div>
                    )}

                    {/* BOTÃO GERAR PDF: Cria o relatório institucional idêntico à ficha física */}
                    <button
                      onClick={() => gerarDocumentoPdfFichaIdentica(item)}
                      className="bg-white text-slate-900 border-2 border-slate-200 px-6 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:border-blue-900 hover:text-blue-900 transition-all shadow-sm active:scale-95"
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
