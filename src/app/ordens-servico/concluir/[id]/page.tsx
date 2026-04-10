"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

/**
 * PÁGINA: Finalização de Ordem de Serviço
 * OBJETIVO: Registrar horímetros e anexar a ficha física assinada antes da conclusão.
 */
export default function PaginaConcluirServicoSDR() {
  const roteador = useRouter();
  const parametros = useParams();
  const idDaOrdem = parametros.id;

  // --- ESTADOS DE DADOS ---
  const [nomeDoProdutor, setNomeDoProdutor] = useState("");
  const [horimetroInicial, setHorimetroInicial] = useState<number | "">("");
  const [horimetroFinal, setHorimetroFinal] = useState<number | "">("");
  const [arquivoAnexo, setArquivoAnexo] = useState<File | null>(null);
  const [estaEnviando, setEstaEnviando] = useState(false);

  // Carrega os dados básicos da OS para conferência
  useEffect(() => {
    async function buscarDadosDaOrdem() {
      const resposta = await fetch(`/api/ordens-servico?id=${idDaOrdem}`);
      if (resposta.ok) {
        const dados = await resposta.json();
        setNomeDoProdutor(dados.nome_produtor);
      }
    }
    if (idDaOrdem) buscarDadosDaOrdem();
  }, [idDaOrdem]);

  /**
   * FUNÇÃO: calcularTotalDeHoras
   * DESCRIÇÃO: Subtrai o horímetro inicial do final para conferência em tempo real.
   */
  const totalDeHoras =
    (Number(horimetroFinal) || 0) - (Number(horimetroInicial) || 0);

  async function processarEncerramento(evento: React.FormEvent) {
    evento.preventDefault();

    if (totalDeHoras <= 0) {
      alert("ATENÇÃO: O horímetro final deve ser maior que o inicial.");
      return;
    }

    if (!arquivoAnexo) {
      alert("ATENÇÃO: É obrigatório anexar a foto ou PDF da ficha assinada.");
      return;
    }

    setEstaEnviando(true);

    try {
      // 1. Preparar o FormData para envio do arquivo e dos dados
      const dadosParaEnvio = new FormData();
      dadosParaEnvio.append("id", String(idDaOrdem));
      dadosParaEnvio.append("horimetro_inicial", String(horimetroInicial));
      dadosParaEnvio.append("horimetro_final", String(horimetroFinal));
      dadosParaEnvio.append("total_horas", String(totalDeHoras));
      dadosParaEnvio.append("ficha_assinada", arquivoAnexo);

      // 2. Enviar para a API de conclusão
      const resposta = await fetch("/api/ordens-servico/concluir", {
        method: "POST",
        body: dadosParaEnvio,
      });

      if (resposta.ok) {
        alert("SERVIÇO FINALIZADO E ARQUIVADO COM SUCESSO!");
        roteador.push("/historico");
      } else {
        alert("Falha ao salvar os dados de encerramento.");
      }
    } catch (erro) {
      console.error("Erro no encerramento:", erro);
      alert("Erro de conexão com o servidor local.");
    } finally {
      setEstaEnviando(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-3xl mx-auto bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100">
        <header className="bg-orange-600 p-10 text-white text-center">
          <h1 className="text-3xl font-black uppercase tracking-tighter">
            Encerramento de Atendimento
          </h1>
          <p className="text-orange-100 font-bold text-xs uppercase mt-2 tracking-widest">
            Ordem de Serviço #{idDaOrdem} • {nomeDoProdutor}
          </p>
        </header>

        <form onSubmit={processarEncerramento} className="p-10 space-y-8">
          {/* SEÇÃO DE HORÍMETRO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-4">
                Horímetro Inicial (Entrada)
              </label>
              <input
                required
                type="number"
                step="0.1"
                className="w-full bg-slate-50 p-5 rounded-2xl border-2 border-transparent focus:border-orange-500 outline-none font-black text-blue-950"
                value={horimetroInicial}
                onChange={(e) =>
                  setHorimetroInicial(
                    e.target.value === "" ? "" : Number(e.target.value),
                  )
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-4">
                Horímetro Final (Saída)
              </label>
              <input
                required
                type="number"
                step="0.1"
                className="w-full bg-slate-50 p-5 rounded-2xl border-2 border-transparent focus:border-orange-500 outline-none font-black text-blue-950"
                value={horimetroFinal}
                onChange={(e) =>
                  setHorimetroFinal(
                    e.target.value === "" ? "" : Number(e.target.value),
                  )
                }
              />
            </div>
          </div>

          {/* CÁLCULO AUTOMÁTICO */}
          <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 flex justify-between items-center">
            <span className="text-[10px] font-black text-blue-900 uppercase tracking-widest">
              Total de Horas Trabalhadas:
            </span>
            <span className="text-3xl font-black text-blue-900">
              {totalDeHoras.toFixed(1)} h
            </span>
          </div>

          {/* ANEXO DA FICHA */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-4 block">
              Anexar Ficha Assinada (Foto ou PDF)
            </label>
            <div className="relative group cursor-pointer">
              <input
                required
                type="file"
                accept="image/*,.pdf"
                onChange={(e) =>
                  setArquivoAnexo(e.target.files ? e.target.files[0] : null)
                }
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-10 rounded-[2.5rem] text-center group-hover:bg-slate-100 transition-all">
                <p className="text-slate-400 font-bold text-xs uppercase">
                  {arquivoAnexo
                    ? `✅ Arquivo Selecionado: ${arquivoAnexo.name}`
                    : "Clique aqui ou arraste o arquivo da ficha"}
                </p>
              </div>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO */}
          <div className="flex flex-col gap-3 pt-6">
            <button
              type="submit"
              disabled={estaEnviando}
              className={`w-full py-6 rounded-3xl font-black uppercase text-[11px] tracking-[0.2em] shadow-xl transition-all ${
                estaEnviando
                  ? "bg-slate-300"
                  : "bg-orange-600 hover:bg-green-700 text-white"
              }`}
            >
              {estaEnviando
                ? "PROCESSANDO ENCERRAMENTO..."
                : "CONCLUIR E ARQUIVAR SERVIÇO"}
            </button>
            <Link
              href="/"
              className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest py-2"
            >
              Cancelar e Voltar
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
