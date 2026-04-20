"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";

/**
 * COMPONENTE: FichaOrdemServico
 * DESCRIÇÃO: Versão Técnica Definitiva - SMDR Camaquã com Horas Contratadas.
 */
export default function FichaOrdemServico() {
  const { id } = useParams();
  const [ordemDeServico, setOrdemDeServico] = useState<any>(null);
  const [estaCarregando, setEstaCarregando] = useState(true);

  useEffect(() => {
    async function buscarDadosDaOrdem() {
      try {
        setEstaCarregando(true);
        const resposta = await fetch("/api/ordens-servico");
        if (resposta.ok) {
          const listaDeOrdens = await resposta.json();
          const osEncontrada = listaDeOrdens.find(
            (item: any) => item.id === Number(id)
          );
          setOrdemDeServico(osEncontrada);
        }
      } catch (erro) {
        console.error("ERRO AO CARREGAR DADOS:", erro);
      } finally {
        setEstaCarregando(false);
      }
    }
    if (id) buscarDadosDaOrdem();
  }, [id]);

  if (estaCarregando || !ordemDeServico) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <p className="font-bold text-black uppercase tracking-widest animate-pulse">
          Sincronizando Ficha com o Servidor Local...
        </p>
      </div>
    );
  }

  return (
    <main
      className="bg-white min-h-screen p-6 text-black font-sans selection:bg-transparent"
      id="ficha-print"
    >
      {/* 1. CABEÇALHO INSTITUCIONAL */}
      <header className="flex items-center justify-between mb-2 border-b border-gray-200 pb-2">
        <div className="w-16 h-16 relative">
          <Image
            src="/brasao_municipio.png"
            alt="Camaquã"
            fill
            sizes="64px"
            className="object-contain grayscale"
            priority
          />
        </div>
        <div className="text-center flex-1 mx-4">
          <h1 className="text-lg font-bold uppercase leading-tight text-black">
            Prefeitura Municipal de Camaquã
          </h1>
          <h2 className="text-sm font-bold uppercase text-black">
            Secretaria Municipal de Desenvolvimento Rural
          </h2>
          <p className="text-[8px] uppercase text-black font-bold text-center leading-tight mt-1">
            Av. Cônego Luíz Walter Hanquet, 151 - Bairro Jardim, Camaquã - RS
            <br />
            Fone: (51) 3692-1623 | agricultura@camaqua.rs.gov.br
          </p>
        </div>
        <div className="w-14 h-14 relative grayscale opacity-30">
          <Image
            src="/brasao_agricultura.png"
            alt="SDR"
            fill
            sizes="56px"
            className="object-contain"
            priority
          />
        </div>
      </header>

      {/* TÍTULO E PROTOCOLO */}
      <div className="flex justify-between items-center border-b border-gray-200 mb-3 pb-1 text-black font-black">
        <h3 className="text-md uppercase tracking-[0.1em] italic text-black">
          ORDEM DE SERVIÇO Nº {ordemDeServico.id}
        </h3>
        <div className="text-right text-[11px] font-bold text-black">
          <span>
            EMISSÃO:{" "}
            {new Date(ordemDeServico.data_abertura).toLocaleDateString("pt-BR")}
          </span>
        </div>
      </div>

      {/* I. IDENTIFICAÇÃO DO BENEFICIÁRIO */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center">
          <h4 className="font-bold text-[10px] uppercase text-black">
            I. Identificação do Beneficiário e Localização
          </h4>
        </div>
        <div className="border-x border-b border-gray-300 text-[11px] text-black">
          <div className="flex border-b border-gray-200">
            <div className="p-1.5 border-r border-gray-200 flex-1">
              <span className="font-bold uppercase text-[8px] mr-2">
                Produtor:
              </span>
              <span className="font-black uppercase">
                {ordemDeServico.nome_produtor}
              </span>
            </div>
            <div className="p-1.5 w-48">
              <span className="font-bold uppercase text-[8px] mr-2">
                Distrito:
              </span>
              <span className="font-bold uppercase">
                {ordemDeServico.distrito || "---"}
              </span>
            </div>
          </div>
          <div className="flex">
            <div className="p-1.5 border-r border-gray-200 flex-1">
              <span className="font-bold uppercase text-[8px] mr-2">
                Referência:
              </span>
              <span className="font-bold uppercase">
                {ordemDeServico.localidade_produtor}
              </span>
            </div>
            <div className="p-1.5 border-r border-gray-200 w-60">
              <span className="font-bold uppercase text-[8px] mr-2">GPS:</span>
              <span className="font-mono text-[10px]">
                {ordemDeServico.coordenadas_produtor || "---"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* II. CONTROLE DO OPERADOR E LOGÍSTICA */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center">
          <h4 className="font-bold text-[10px] uppercase text-black">
            II. Controle do Operador e Logística
          </h4>
        </div>
        <div className="border-x border-b border-gray-300 text-[10px] text-black">
          <div className="grid grid-cols-3 border-b border-gray-200">
            <div className="p-1.5 border-r border-gray-200">
              <span className="font-bold uppercase text-[7px] block">
                Data:
              </span>
              <span className="font-bold pt-1 block">____ / ____ / 2026</span>
            </div>
            <div className="p-1.5 border-r border-gray-200">
              <span className="font-bold uppercase text-[7px] block">
                Máquina:
              </span>
              <span className="font-black uppercase pt-1 block">
                {ordemDeServico.nome_maquina}
              </span>
            </div>
            <div className="p-1.5">
              <span className="font-bold uppercase text-[7px] block">
                Operador:
              </span>
              <span className="font-black uppercase pt-1 block">
                {ordemDeServico.nome_operador || "_______________________"}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3">
            <div className="p-1.5 border-r border-gray-200 flex items-center">
              <span className="font-bold uppercase text-[7px] mr-3">
                Horímetro saída/deslocamento
              </span>
              <span className="flex-1 text-center font-medium text-lg text-black">
                {" "}
                {" "}
              </span>
            </div>
            <div className="p-1.5 border-r border-gray-200 flex items-center">
              <span className="font-bold uppercase text-[7px] mr-3 text-black">
                Hora Saída SMDR:
              </span>
              <span className="flex-1 text-center font-medium text-lg text-black">
                {" "}
                :{" "}
              </span>
            </div>
            <div className="p-1.5 flex items-center">
              <span className="font-bold uppercase text-[7px] mr-3 text-black">
                Hora Chegada SMDR:
              </span>
              <span className="flex-1 text-center font-medium text-lg text-black">
                {" "}
                :{" "}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* III. DETALHES DA ATIVIDADE */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center">
          <h4 className="font-bold text-[10px] uppercase text-black">
            III. Detalhes da Atividade
          </h4>
        </div>
        <div className="border-x border-b border-gray-300 text-black">
          <div className="grid grid-cols-4 border-b border-gray-200">
            <div className="col-span-3 p-1.5 border-r border-gray-200 flex flex-col justify-center">
              <span className="font-bold uppercase text-[8px]">
                Serviço Solicitado:
              </span>
              <span className="block font-bold text-xs uppercase pt-0.5">
                {ordemDeServico.nome_da_atividade}
              </span>
            </div>
            <div className="p-1.5 text-center bg-gray-50 flex flex-col justify-center">
              <span className="font-bold uppercase text-[8px]">
                Horas Contratadas:
              </span>
              <span className="block text-lg font-black underline decoration-1 text-black">
                {ordemDeServico.horas_contratadas || "0"} H
              </span>
            </div>
          </div>
          <div className="p-1.5">
            <span className="font-bold uppercase text-[8px] block mb-0.5">
              Observações / Croqui de Campo:
            </span>
            <p className="text-[10px] uppercase italic min-h-[30px] leading-tight text-black">
              {ordemDeServico.descricao ||
                "Nenhuma instrução adicional registrada."}
            </p>
          </div>
        </div>
      </section>

      {/* IV. BOLETIM DE MEDIÇÃO */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center text-black font-bold uppercase text-[10px]">
          IV. Boletim de Medição de Turnos Diários
        </div>
        <table className="w-full border-collapse border border-gray-300 text-[10px] text-center text-black">
          <thead className="bg-gray-50 font-bold border-b border-gray-300">
            <tr className="h-6 text-[9px]">
              <th className="border-r border-gray-200 uppercase w-28 text-black">
                Ass. Operador
              </th>
              <th
                className="border-r border-gray-200 uppercase text-black"
                colSpan={2}
              >
                Turno Manhã
              </th>
              <th
                className="border-r border-gray-200 uppercase text-black"
                colSpan={2}
              >
                Turno Tarde
              </th>
              <th className="border-r border-gray-200 uppercase w-20 text-black">
                Total H
              </th>
              <th className="uppercase w-28 text-black">Ass. Produtor</th>
            </tr>
          </thead>
          <tbody>
            {[...Array(6)].map((_, i) => (
              <tr key={i} className="h-7 border-b border-gray-200">
                <td className="border-r border-gray-200"></td>
                <td className="border-r border-gray-200"></td>
                <td className="border-r border-gray-200"></td>
                <td className="border-r border-gray-200"></td>
                <td className="border-r border-gray-200"></td>
                <td className="border-r border-gray-200 bg-gray-50/20"></td>
                <td></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* V. DECLARAÇÃO DE SERVIÇO PRESTADO - AJUSTE SOLICITADO */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center">
          <h4 className="font-bold text-[10px] uppercase text-black text-center">
            V- Declaração de Serviço prestado
          </h4>
        </div>
        <div className="border-x border-b border-gray-300 p-3 text-black">
          <div className="flex items-start gap-6">
            <div className="flex-[3]">
              <p className="font-bold uppercase text-[9px] leading-tight text-left">
                DECLARO QUE O SERVIÇO REALIZADO PELA PREFEITURA MUNICIPAL DE
                CAMAQUÃ-SMDR FOI DE ACORDO COM O
                CONTRATADO.
              </p>
              <div className="flex gap-8 mt-4 text-[10px]">
                <div className="flex-1">
                  <span className="font-bold uppercase text-[8px]">
                    Data encerramento serviço:
                  </span>
                  <span className="ml-1 text-black">____ / ____ / 2026</span>
                </div>
                <div className="flex-1">
                  <span className="font-bold uppercase text-[8px]">
                    Horímetro da Máquina:
                  </span>
                  <span className="ml-1 font-bold text-black">
                    ______________________
                  </span>
                </div>
              </div>
            </div>
            <div className="flex-1 flex flex-col items-center justify-end pt-4">
              <div className="border-b border-black w-full mb-1"></div>
              <span className="font-bold uppercase text-[8px] text-center">
                Assinatura do Produtor
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* VI. ENCERRAMENTO - COM HORAS CONTRATADAS PREENCHIDAS */}
      <section className="mb-3">
        <div className="bg-gray-100 border border-gray-300 px-3 py-0.5 text-center">
          <h4 className="font-bold text-[10px] uppercase text-black text-center">
            VI- Encerramento dos Serviços Prestados
          </h4>
        </div>
        <div className="border-x border-b border-gray-300 p-3 text-black">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-bold uppercase text-[9px]">
                TOTAL DE HORAS DE TRABALHO PRESTADO:
              </span>
              <span className="font-black text-lg text-black">
                _________________________________
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="flex items-center gap-3">
                <span className="font-bold uppercase text-[8px]">
                  NÚMERO DE HORAS/CONTRATADAS:
                </span>
                <span className="font-black text-sm border-b border-black min-w-[80px] text-center">
                  {ordemDeServico.horas_contratadas || "0"} H
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold uppercase text-[8px]">
                  HORA EXCEDIDA Á SER PAGA:
                </span>
                <span className="font-bold text-black">
                  ______________________
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-center">
            <div className="w-1/2 text-center text-black">
              <div className="border-b border-black w-full mb-0.5"></div>
              <span className="font-bold uppercase text-[9px]">
                RESPONSÁVEL / SMDR
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ DO SISTEMA */}
      <footer className="mt-2 pt-1 border-t border-gray-100 text-[7px] flex justify-between font-bold text-black uppercase tracking-widest">
        <span>AgroControl SDR v12.8 • Camaquã RS</span>
        <span>{new Date().toLocaleString("pt-BR")}</span>
      </footer>

      {/* BOTÕES DE ACÇÃO (OCULTOS NA IMPRESSÃO) */}
      <div className="fixed bottom-6 right-6 print:hidden flex gap-4">
        <button
          onClick={() => window.history.back()}
          className="bg-gray-800 text-white px-6 py-3 rounded-lg font-bold uppercase text-xs shadow-xl"
        >
          Voltar
        </button>
        <button
          onClick={() => window.print()}
          className="bg-emerald-700 text-white px-8 py-3 rounded-lg font-bold uppercase text-xs shadow-xl hover:bg-emerald-800 scale-105 transition-all"
        >
          🖨️ Imprimir OS
        </button>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: portrait;
            margin: 0.5cm;
          }
          body {
            background: white !important;
            color: black !important;
          }
          .print\:hidden {
            display: none !important;
          }
          #ficha-print {
            padding: 0 !important;
          }
          * {
            border-color: #d1d5db !important;
            color: black !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .bg-gray-100 {
            background-color: #f3f4f6 !important;
          }
          .bg-gray-50 {
            background-color: #f9fafb !important;
          }
        }
      `}</style>
    </main>
  );
}