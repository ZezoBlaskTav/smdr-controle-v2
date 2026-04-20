"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Tesseract from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";
import {
  Loader2,
  CheckCircle2,
  Calculator,
  UploadCloud,
  FileType,
  ArrowLeft,
} from "lucide-react";

// Configuração obrigatória do worker do PDF.js para ambiente Next.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

/**
 * COMPONENTE: PaginaConclusaoComOcr
 * DESCRIÇÃO: Conclui o serviço lendo dados de Fotos ou PDFs da ficha de O.S.
 */
export default function PaginaConclusaoComOcr() {
  const { id } = useParams();
  const router = useRouter();

  const [estaProcessando, setEstaProcessando] = useState(false);
  const [osOriginal, setOsOriginal] = useState<any>(null);

  // Dados extraídos da ficha
  const [dadosLancamento, setDadosLancamento] = useState({
    horimetro_inicial: "",
    horimetro_final: "",
    total_horas: "0.0",
    observacoes: "",
  });

  // Carrega dados da O.S. para validação
  useEffect(() => {
    async function carregarOs() {
      const resposta = await fetch(`/api/ordens-servico`);
      const lista = await resposta.json();
      const item = lista.find((x: any) => x.id === Number(id));
      setOsOriginal(item);
    }
    carregarOs();
  }, [id]);

  /**
   * FUNÇÃO: converterPdfParaImagem
   * Converte a primeira página do PDF num formato que o OCR entenda.
   */
  const lerPdfEExtrairTexto = async (arquivo: File) => {
    const arrayBuffer = await arquivo.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pagina = await pdf.getPage(1); // Focamos na primeira página da ficha

    const viewport = pagina.getViewport({ scale: 2.0 });
    const canvas = document.createElement("canvas");
    const contexto = canvas.getContext("2d");
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    if (contexto) {
      await pagina.render({ canvasContext: contexto, viewport: viewport })
        .promise;
      return canvas.toDataURL("image/png");
    }
    return null;
  };

  /**
   * FUNÇÃO: tratarUpload
   * Identifica se é foto ou PDF e inicia a leitura.
   */
  const tratarUpload = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;

    setEstaProcessando(true);
    let imagemParaOcr: any = arquivo;

    try {
      // Se for PDF, converte para imagem primeiro
      if (arquivo.type === "application/pdf") {
        imagemParaOcr = await lerPdfEExtrairTexto(arquivo);
      }

      // Executa o Reconhecimento de Caracteres (OCR)
      const {
        data: { text },
      } = await Tesseract.recognize(imagemParaOcr, "por");

      // Procura por números na ficha (Horímetros)
      const numeros = text.match(/\d+([.,]\d+)?/g) || [];

      if (numeros.length >= 2) {
        const inicial = parseFloat(numeros[0].replace(",", "."));
        const final = parseFloat(numeros[1].replace(",", "."));

        setDadosLancamento({
          ...dadosLancamento,
          horimetro_inicial: inicial.toString(),
          horimetro_final: final.toString(),
          total_horas: (final - inicial).toFixed(1),
        });
      }
    } catch (erro) {
      console.error("ERRO NO PROCESSAMENTO:", erro);
      alert("Falha ao ler o ficheiro. Tente preencher manualmente.");
    } finally {
      setEstaProcessando(false);
    }
  };

  /**
   * FUNÇÃO: finalizarServico
   * Salva os dados processados no banco de dados.
   */
  const finalizarServico = async () => {
    const confirmacao = confirm(
      "Deseja concluir esta O.S. e arquivar o serviço?",
    );
    if (!confirmacao) return;

    const resposta = await fetch(`/api/ordens-servico/concluir`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: id,
        horas_executadas: dadosLancamento.total_horas,
        horimetro_final: dadosLancamento.horimetro_final,
        status: "CONCLUÍDO",
      }),
    });

    if (resposta.ok) {
      router.push("/");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-12">
          <button
            onClick={() => router.back()}
            className="flex items-center text-slate-400 hover:text-slate-800 font-black uppercase text-[10px]"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Voltar ao Início
          </button>
          <div className="text-right">
            <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">
              Baixa Operacional de O.S.
            </h1>
            <p className="text-emerald-600 font-bold text-xs uppercase tracking-widest">
              Digitalização de Fichas de Campo
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* PAINEL DE UPLOAD (FOTO OU PDF) */}
          <div className="bg-white p-12 rounded-[3.5rem] shadow-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center relative overflow-hidden">
            {estaProcessando ? (
              <div className="space-y-4">
                <Loader2 className="w-16 h-16 text-orange-500 animate-spin mx-auto" />
                <p className="font-black text-slate-700 uppercase text-xs animate-pulse">
                  O sistema está a ler a sua ficha...
                </p>
              </div>
            ) : (
              <>
                <div className="bg-blue-50 p-8 rounded-full mb-6 text-blue-600">
                  <FileType className="w-12 h-12" />
                </div>
                <h2 className="font-black text-slate-800 uppercase text-sm mb-2">
                  Importar Documento Assinado
                </h2>
                <p className="text-slate-400 text-[10px] uppercase font-bold mb-8 px-10">
                  Arraste ou selecione a foto da ficha ou o arquivo PDF gerado
                  pelo scanner
                </p>
                <label className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-black text-[10px] uppercase cursor-pointer hover:bg-emerald-700 transition-all shadow-lg active:scale-95">
                  Selecionar Foto ou PDF
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={tratarUpload}
                  />
                </label>
              </>
            )}
          </div>

          {/* PAINEL DE RESULTADOS E EDIÇÃO */}
          <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl border-t-8 border-emerald-600">
            <h3 className="font-black text-slate-800 uppercase text-xs mb-8 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-600" /> Dados
              Processados para o Histórico
            </h3>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-1">
                    Horímetro Inicial (Leitura)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 p-5 rounded-2xl border-none ring-1 ring-slate-100 font-black text-slate-700"
                    value={dadosLancamento.horimetro_inicial}
                    onChange={(e) =>
                      setDadosLancamento({
                        ...dadosLancamento,
                        horimetro_inicial: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-1">
                    Horímetro Final (Leitura)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 p-5 rounded-2xl border-none ring-1 ring-slate-100 font-black text-emerald-600"
                    value={dadosLancamento.horimetro_final}
                    onChange={(e) =>
                      setDadosLancamento({
                        ...dadosLancamento,
                        horimetro_final: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100 flex flex-col items-center">
                <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-2">
                  Cálculo de Horas Executadas
                </span>
                <div className="text-5xl font-black text-emerald-900 tracking-tighter">
                  {dadosLancamento.total_horas}{" "}
                  <span className="text-xl">horas</span>
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={finalizarServico}
                  className="w-full bg-emerald-700 text-white p-6 rounded-3xl font-black uppercase text-xs shadow-xl hover:bg-emerald-800 transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                  <CheckCircle2 className="w-6 h-6" /> Concluir e Arquivar no
                  Histórico
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
