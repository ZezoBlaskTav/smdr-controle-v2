"use client";

import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FileDown, ArrowLeft, Search, Loader2 } from "lucide-react";

export default function PaginaMonitoramentoSdr() {
  const [ordens, setOrdens] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const res = await fetch("/api/ordens-servico");
        const dados = await res.json();
        const abertas = dados.filter(
          (os) =>
            os.status.trim().toUpperCase() === "EM ANDAMENTO" ||
            os.status.trim().toUpperCase() === "ABERTO",
        );
        setOrdens(abertas);
      } catch (err) {
        console.error("Erro ao carregar monitoramento:", err);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  /**
   * LÓGICA DE PESQUISA AMPLIADA: Nome, Máquina, Operador, CPF e LOCALIDADE
   */
  const ordensFiltradas = ordens.filter((os) => {
    const termo = busca.toLowerCase();
    return (
      os.nome_produtor?.toLowerCase().includes(termo) ||
      os.localidade_produtor?.toLowerCase().includes(termo) || // Adicionado na busca
      os.nome_maquina?.toLowerCase().includes(termo) ||
      os.nome_operador?.toLowerCase().includes(termo) ||
      os.nome_da_atividade?.toLowerCase().includes(termo) ||
      os.cpf?.includes(termo)
    );
  });

  const carregarImagem = (url: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
    });
  };

  /**
   * GERADOR DE PDF COM LOCALIDADE E CABEÇALHO OFICIAL
   */
  const gerarPdfOperacional = async () => {
    const doc = new jsPDF("l", "mm", "a4");
    const dataHora = new Date().toLocaleString("pt-BR");

    const logoPrefeitura = await carregarImagem("/brasao_municipio.png");
    const logoSmdr = await carregarImagem("/brasao_agricultura.png");

    doc.addImage(logoPrefeitura, "PNG", 14, 10, 22, 22);
    doc.addImage(logoSmdr, "PNG", 260, 10, 20, 20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("PREFEITURA MUNICIPAL DE CAMAQUÃ", 148.5, 18, { align: "center" });

    doc.setFontSize(13);
    doc.text("SECRETARIA MUNICIPAL DE DESENVOLVIMENTO RURAL", 148.5, 26, {
      align: "center",
    });

    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 38, 283, 38);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(
      "RELATÓRIO OPERACIONAL: SERVIÇOS EM ABERTO / FILA DE ESPERA",
      14,
      46,
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      `EMISSÃO: ${dataHora} | TOTAL: ${ordensFiltradas.length} REGISTROS`,
      283,
      46,
      { align: "right" },
    );

    // Colunas atualizadas com LOCALIDADE
    const colunas = [
      "PRODUTOR",
      "LOCALIDADE",
      "DATA FORM.",
      "CONTATO",
      "SERVIÇO",
      "MÁQUINA",
      "OPERADOR",
    ];

    const linhas = ordensFiltradas.map((os) => [
      os.nome_produtor.toUpperCase(),
      os.localidade_produtor?.toUpperCase() || "NÃO INFORMADA",
      new Date(os.data_abertura).toLocaleDateString("pt-BR"),
      os.telefone || "N/A",
      os.nome_da_atividade.toUpperCase(),
      os.nome_maquina.toUpperCase(),
      os.nome_operador?.toUpperCase() || "A DEFINIR",
    ]);

    autoTable(doc, {
      startY: 52,
      head: [colunas],
      body: linhas,
      theme: "grid",
      headStyles: {
        fillColor: [31, 41, 55],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      styles: { fontSize: 8, cellPadding: 3, valign: "middle" },
      columnStyles: {
        0: { cellWidth: 45 }, // Produtor
        1: { cellWidth: 40 }, // Localidade
        2: { halign: "center", cellWidth: 25 },
        6: { fontStyle: "bold" },
      },
    });

    doc.save(`FILA_OPERACIONAL_SMDR.pdf`);
  };

  if (carregando)
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-emerald-800 animate-pulse uppercase text-xs">
        <Loader2 className="animate-spin mr-2" /> Sincronizando Monitoramento...
      </div>
    );

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <button
            onClick={() => window.history.back()}
            className="flex items-center text-slate-400 hover:text-slate-800 text-[10px] font-black mb-2 uppercase tracking-widest"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Painel de Controle
          </button>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">
            Monitoramento Operacional
          </h1>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">
            Fila de espera e localização de máquinas
          </p>
        </div>

        <button
          onClick={gerarPdfOperacional}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-3 shadow-xl transition-all uppercase text-[10px] tracking-widest active:scale-95"
        >
          <FileDown className="w-5 h-5" /> Gerar Relatório PDF
        </button>
      </div>

      {/* BARRA DE PESQUISA */}
      <div className="max-w-7xl mx-auto relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
        <input
          type="text"
          placeholder="PESQUISAR POR PRODUTOR, LOCALIDADE, MÁQUINA OU OPERADOR..."
          className="w-full pl-12 pr-4 py-5 rounded-2xl border-none shadow-lg font-bold text-slate-700 placeholder:text-slate-300 uppercase text-xs focus:ring-2 focus:ring-emerald-500"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {/* TABELA EM TELA */}
      <div className="max-w-7xl mx-auto bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200">
        <table className="w-full text-left">
          <thead className="bg-slate-800 text-white text-[10px] uppercase tracking-[0.2em]">
            <tr>
              <th className="p-6">Produtor / Localidade</th>
              <th className="p-6 text-center">Formalização</th>
              <th className="p-6">Serviço Solicitado</th>
              <th className="p-6">Equipamento / Operador</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ordensFiltradas.length > 0 ? (
              ordensFiltradas.map((os) => (
                <tr key={os.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-6">
                    <div className="font-black text-slate-800 text-sm uppercase leading-tight">
                      {os.nome_produtor}
                    </div>
                    <div className="text-[10px] text-emerald-600 font-bold mt-1 tracking-tighter">
                      📍{" "}
                      {os.localidade_produtor?.toUpperCase() ||
                        "SEM LOCALIDADE"}
                    </div>
                  </td>
                  <td className="p-6 text-xs font-bold text-slate-500 text-center">
                    {new Date(os.data_abertura).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="p-6">
                    <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-black text-[9px] uppercase">
                      {os.nome_da_atividade}
                    </span>
                  </td>
                  <td className="p-6">
                    <div className="font-black text-slate-800 text-xs uppercase">
                      {os.nome_maquina}
                    </div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase mt-1">
                      Op: {os.nome_operador || "A Definir"}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  className="p-20 text-center font-black text-slate-300 uppercase tracking-widest text-xs"
                >
                  Nenhum registro encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
