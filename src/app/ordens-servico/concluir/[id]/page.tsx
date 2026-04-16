"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

/**
 * INTERFACE: DadosDaOrdemServico
 * DESCRIÇÃO: Define a estrutura da O.S. que será carregada para conclusão.
 */
interface DadosDaOrdemServico {
  id: number;
  nome_produtor: string;
  nome_maquina: string;
  nome_da_atividade: string;
  localidade_produtor: string;
}

/**
 * COMPONENTE: PaginaConcluirOrdemServico
 * DESCRIÇÃO: Formulário técnico para encerramento de atendimentos da Secretaria.
 */
export default function PaginaConcluirOrdemServico() {
  const roteador = useRouter();
  const parametros = useParams();
  const identificadorOs = parametros.id;

  // --- ESTADOS DE DADOS ---
  const [detalhesDaOs, setDetalhesDaOs] = useState<DadosDaOrdemServico | null>(
    null,
  );
  const [estaCarregando, setEstaCarregando] = useState(true);
  const [estaEnviando, setEstaEnviando] = useState(false);

  // --- ESTADOS DO FORMULÁRIO DE ENCERRAMENTO ---
  const [dataExecucaoReal, setDataExecucaoReal] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [valorHorimetroInicial, setValorHorimetroInicial] = useState<
    number | ""
  >("");
  const [valorHorimetroFinal, setValorHorimetroFinal] = useState<number | "">(
    "",
  );
  const [arquivoFichaSelecionado, setArquivoFichaSelecionado] =
    useState<File | null>(null);

  /**
   * EFEITO: Busca os detalhes da O.S. ao carregar a página.
   */
  useEffect(() => {
    async function buscarInformacoesDaOs() {
      try {
        const resposta = await fetch("/api/ordens-servico");
        if (resposta.ok) {
          const listaDeOrdens = await resposta.json();
          const ordemEncontrada = listaDeOrdens.find(
            (item: any) => item.id === Number(identificadorOs),
          );
          if (ordemEncontrada) {
            setDetalhesDaOs(ordemEncontrada);
          }
        }
      } catch (erroDeConexao) {
        console.error("ERRO AO BUSCAR DADOS DA ORDEM:", erroDeConexao);
      } finally {
        setEstaCarregando(false);
      }
    }
    if (identificadorOs) buscarInformacoesDaOs();
  }, [identificadorOs]);

  /**
   * LÓGICA: Cálculo automático do total de horas trabalhadas.
   */
  const calculoTotalDeHoras = useMemo(() => {
    if (
      typeof valorHorimetroInicial === "number" &&
      typeof valorHorimetroFinal === "number"
    ) {
      const diferenca = valorHorimetroFinal - valorHorimetroInicial;
      return diferenca > 0 ? diferenca.toFixed(2) : "0.00";
    }
    return "0.00";
  }, [valorHorimetroInicial, valorHorimetroFinal]);

  /**
   * FUNÇÃO: processarEncerramentoDaOrdem
   * DESCRIÇÃO: Realiza o upload da ficha e atualiza o status no PostgreSQL.
   */
  async function processarEncerramentoDaOrdem(evento: React.FormEvent) {
    evento.preventDefault();

    if (
      !valorHorimetroInicial ||
      !valorHorimetroFinal ||
      !arquivoFichaSelecionado
    ) {
      alert(
        "POR FAVOR, PREENCHA TODOS OS HORÍMETROS E ANEXE A FICHA ASSINADA.",
      );
      return;
    }

    setEstaEnviando(true);

    try {
      // 1. Preparação para Upload do Arquivo
      const dadosParaEnvio = new FormData();
      dadosParaEnvio.append("id", String(identificadorOs));
      dadosParaEnvio.append("data_conclusao", dataExecucaoReal);
      dadosParaEnvio.append("horimetro_inicial", String(valorHorimetroInicial));
      dadosParaEnvio.append("horimetro_final", String(valorHorimetroFinal));
      dadosParaEnvio.append("total_horas", calculoTotalDeHoras);
      dadosParaEnvio.append("arquivo_ficha", arquivoFichaSelecionado);

      // 2. Chamada para a API especializada em conclusão
      const respostaConclusao = await fetch("/api/ordens-servico/concluir", {
        method: "POST",
        body: dadosParaEnvio,
      });

      if (respostaConclusao.ok) {
        alert("SERVIÇO FINALIZADO E ARQUIVADO COM SUCESSO!");
        roteador.push("/historico");
      } else {
        alert("ERRO AO TENTAR FINALIZAR O SERVIÇO NO SERVIDOR.");
      }
    } catch (erroNoProcesso) {
      console.error("FALHA CRÍTICA NO ENCERRAMENTO:", erroNoProcesso);
      alert("OCORREU UM ERRO INESPERADO AO TENTAR CONCLUIR.");
    } finally {
      setEstaEnviando(false);
    }
  }

  if (estaCarregando)
    return (
      <div className="p-20 text-center font-black uppercase text-slate-400">
        Carregando Dados...
      </div>
    );
  if (!detalhesDaOs)
    return (
      <div className="p-20 text-center font-black uppercase text-red-500">
        Ordem de Serviço não localizada.
      </div>
    );

  return (
    <main className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      {/* CABEÇALHO INSTITUCIONAL */}
      <header className="bg-white border-b-4 border-green-700 p-6 shadow-md flex justify-between items-center">
        <div className="flex items-center gap-5">
          <Image
            src="/brasao_agricultura.png"
            alt="SDR"
            width={64}
            height={64}
          />
          <div>
            <h1 className="text-xl font-black uppercase text-slate-900 tracking-tighter">
              Encerramento de Atendimento
            </h1>
            <p className="text-[10px] font-bold text-green-700 uppercase tracking-widest">
              Secretaria Municipal de Desenvolvimento Rural
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="bg-slate-200 text-slate-700 px-6 py-3 rounded-xl font-black uppercase text-[10px]"
        >
          Cancelar
        </Link>
      </header>

      <div className="max-w-4xl mx-auto mt-10 px-6">
        <form
          onSubmit={processarEncerramentoDaOrdem}
          className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-200"
        >
          {/* RESUMO DA ORDEM */}
          <div className="bg-slate-900 p-10 text-white">
            <span className="bg-green-600 px-4 py-1 rounded-full text-[10px] font-black uppercase">
              Ordem de Serviço #{detalhesDaOs.id}
            </span>
            <h2 className="text-3xl font-black uppercase mt-4 tracking-tighter">
              {detalhesDaOs.nome_produtor}
            </h2>
            <p className="text-slate-400 font-bold uppercase text-xs mt-2">
              {detalhesDaOs.nome_da_atividade} •{" "}
              {detalhesDaOs.localidade_produtor}
            </p>
          </div>

          <div className="p-10 space-y-8">
            {/* CAMPO DE DATA DA EXECUÇÃO (NOVIDADE) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Data Real da Execução
                </label>
                <input
                  type="date"
                  required
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-slate-700"
                  value={dataExecucaoReal}
                  onChange={(e) => setDataExecucaoReal(e.target.value)}
                />
              </div>
            </div>

            {/* CAMPOS DE HORÍMETRO */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Horímetro Inicial
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xl text-blue-900"
                  value={valorHorimetroInicial}
                  onChange={(e) =>
                    setValorHorimetroInicial(Number(e.target.value))
                  }
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Horímetro Final
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xl text-blue-900"
                  value={valorHorimetroFinal}
                  onChange={(e) =>
                    setValorHorimetroFinal(Number(e.target.value))
                  }
                />
              </div>

              <div className="bg-green-50 p-5 rounded-2xl border-2 border-green-100 flex flex-col justify-center items-center">
                <span className="text-[9px] font-black text-green-700 uppercase tracking-widest mb-1">
                  Total de Horas
                </span>
                <span className="text-3xl font-black text-green-900">
                  {calculoTotalDeHoras}
                </span>
              </div>
            </div>

            {/* ANEXO DA FICHA DIGITALIZADA */}
            <div className="flex flex-col gap-2 p-8 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center mb-2">
                Digitalização da Ficha Assinada (Obrigatório)
              </label>
              <input
                type="file"
                accept="image/*,application/pdf"
                required
                className="mx-auto text-xs font-bold text-slate-400"
                onChange={(e) =>
                  setArquivoFichaSelecionado(e.target.files?.[0] || null)
                }
              />
              <p className="text-center text-[9px] text-slate-400 mt-2 font-bold italic">
                Selecione uma foto da ficha ou o arquivo PDF assinado.
              </p>
            </div>

            {/* BOTÃO DE FINALIZAÇÃO */}
            <button
              type="submit"
              disabled={estaEnviando}
              className={`w-full p-6 rounded-2xl font-black uppercase tracking-[0.3em] text-white transition-all shadow-xl ${estaEnviando ? "bg-slate-400" : "bg-green-700 hover:bg-green-800 active:scale-95"}`}
            >
              {estaEnviando
                ? "Processando Encerramento..."
                : "Confirmar e Arquivar Serviço"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

/**
 * HOOK AUXILIAR: useMemo (importado do react)
 */
import { useMemo } from "react";
