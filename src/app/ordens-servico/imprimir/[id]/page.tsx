"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";

/**
 * COMPONENTE: FichaOrdemServico
 * DESCRIÇÃO: Ficha otimizada para ocupação de página única (A4).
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
            (item: any) => item.id === Number(id),
          );
          setOrdemDeServico(osEncontrada);
        }
      } catch (erro) {
        console.error("ERRO AO BUSCAR DADOS PARA IMPRESSÃO:", erro);
      } finally {
        setEstaCarregando(false);
      }
    }
    if (id) buscarDadosDaOrdem();
  }, [id]);

  if (estaCarregando) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <p className="font-black text-slate-400 uppercase tracking-widest animate-pulse">
          Gerando ficha...
        </p>
      </div>
    );
  }

  if (!ordemDeServico) {
    return (
      <div className="p-20 text-center font-bold text-red-600 uppercase">
        Erro: O.S. não encontrada.
      </div>
    );
  }

  return (
    <main
      className="bg-white min-h-screen p-6 text-black font-sans selection:bg-transparent"
      id="ficha-print"
    >
      {/* 1. CABEÇALHO COMPACTO (Ajustado para ocupar menos espaço vertical) */}
      <div className="border border-black p-3 flex items-center justify-between mb-4">
        <div className="flex items-center justify-center">
          <Image
            src="/brasao_municipio.png"
            alt="Prefeitura"
            width={70}
            height={70}
            style={{ width: "auto", height: "auto" }}
            priority
          />
        </div>

        <div className="text-center flex-1 px-2">
          <h1 className="text-lg font-black uppercase leading-tight">
            Prefeitura Municipal de Camaquã
          </h1>
          <h2 className="text-md font-bold uppercase text-green-800 leading-tight">
            Secretaria de Desenvolvimento Rural
          </h2>
          <p className="text-[9px] leading-tight mt-1">
            Av. Cônego Luíz Walter Hanquet, 151 - Bairro Jardim, Camaquã - RS
            <br />
            Fone: (51) 3692-1623 | agricultura@camaqua.rs.gov.br
          </p>
        </div>

        <div className="flex items-center justify-center">
          <Image
            src="/brasao_agricultura.png"
            alt="SDR"
            width={60}
            height={60}
            style={{ width: "auto", height: "auto" }}
            priority
          />
        </div>
      </div>

      {/* 2. BARRA DE TÍTULO E PROTOCOLO */}
      <div className="flex justify-between items-center border-y-2 border-black py-1 mb-4 bg-gray-50 px-2">
        <h3 className="text-xl font-black uppercase">Ordem de Serviço</h3>
        <div className="text-right">
          <span className="text-sm font-black mr-4">
            PROTOCOLO Nº: {ordemDeServico.id}
          </span>
          <span className="text-sm font-bold">
            EMISSÃO:{" "}
            {new Date(ordemDeServico.data_abertura).toLocaleDateString("pt-BR")}
          </span>
        </div>
      </div>

      {/* 3. SEÇÃO I: BENEFICIÁRIO (Mais densa para poupar espaço) */}
      <section className="mb-4">
        <h4 className="bg-gray-800 text-white px-3 py-1 font-black uppercase text-[10px] mb-2 border border-black tracking-widest">
          I. Identificação do Beneficiário / Local da Obra
        </h4>
        <div className="grid grid-cols-12 gap-x-4 gap-y-2 text-[11px] px-2">
          <div className="col-span-8">
            <span className="font-black">PRODUTOR:</span>{" "}
            {ordemDeServico.nome_produtor}
          </div>
          <div className="col-span-4">
            <span className="font-black">DISTRITO:</span>{" "}
            {ordemDeServico.distrito || "---"}
          </div>
          <div className="col-span-12">
            <span className="font-black">LOCALIDADE:</span>{" "}
            {ordemDeServico.localidade_produtor}{" "}
            {ordemDeServico.bairro_produtor
              ? ` - ${ordemDeServico.bairro_produtor}`
              : ""}
          </div>
          <div className="col-span-12">
            <span className="font-black">COORDENADAS GPS:</span>{" "}
            {ordemDeServico.coordenadas_produtor || "NÃO MAPEADO"}
          </div>
          <div className="col-span-12">
            <span className="font-black">PROTOCOLO IPM:</span>{" "}
            {ordemDeServico.possui_ipm
              ? "SIM (CONFORMIDADE ANEXADA)"
              : "NÃO INFORMADO"}
          </div>
        </div>
      </section>

      {/* 4. SEÇÃO II: ESPECIFICAÇÕES (Caixas mais organizadas) */}
      <section className="mb-4">
        <h4 className="bg-gray-800 text-white px-3 py-1 font-black uppercase text-[10px] mb-2 border border-black tracking-widest">
          II. Especificações da Execução
        </h4>
        <div className="grid grid-cols-2 gap-4 text-[11px] px-2 mb-2">
          <div className="border border-slate-300 p-2 rounded">
            <span className="font-black block text-[9px] text-slate-500 uppercase">
              Atividade Solicitada
            </span>
            <span className="text-sm font-black">
              {ordemDeServico.nome_da_atividade}
            </span>
          </div>
          <div className="border border-slate-300 p-2 rounded">
            <span className="font-black block text-[9px] text-slate-500 uppercase">
              Máquina Escalada
            </span>
            <span className="text-sm font-black">
              {ordemDeServico.nome_maquina}
            </span>
          </div>
        </div>

        <div className="px-2">
          <span className="font-black block text-[9px] text-slate-500 uppercase mb-1">
            Observações de Campo / Croqui:
          </span>
          <div className="border border-black p-3 min-h-[80px] text-[10px] italic bg-gray-50">
            {ordemDeServico.descricao ||
              "Nenhuma instrução adicional registrada."}
          </div>
        </div>
      </section>

      {/* 5. SEÇÃO III: BOLETIM (Reduzido para garantir página única) */}
      <section className="mb-4">
        <h4 className="bg-gray-800 text-white px-3 py-1 font-black uppercase text-[10px] mb-2 border border-black tracking-widest">
          III. Boletim de Medição (Preenchimento pelo Operador)
        </h4>
        <div className="grid grid-cols-3 border border-black h-24">
          <div className="border-r border-black p-2 flex flex-col justify-between">
            <p className="font-black text-[9px]">HORÍMETRO INICIAL:</p>
            <div className="border-t border-black text-center text-[8px] font-black uppercase pt-1">
              Assinatura Operador
            </div>
          </div>
          <div className="border-r border-black p-2 flex flex-col justify-between">
            <p className="font-black text-[9px]">HORÍMETRO FINAL:</p>
            <div className="border-t border-black text-center text-[8px] font-black uppercase pt-1">
              Assinatura Produtor
            </div>
          </div>
          <div className="p-2 flex flex-col justify-between bg-gray-50">
            <p className="font-black text-[9px]">TOTAL DE HORAS:</p>
            <div className="border-t border-black text-center text-[8px] font-black uppercase pt-1">
              Visto SMDR Camaquã
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="text-[8px] text-center uppercase text-slate-400 font-bold mt-2">
        Documento gerado pelo Sistema Rural-SDR em{" "}
        {new Date().toLocaleString("pt-BR")}
      </footer>

      {/* BOTÕES FLUTUANTES (Escondidos na impressão) */}
      <div className="fixed bottom-6 right-6 print:hidden flex gap-4">
        <button
          onClick={() => window.history.back()}
          className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase shadow-xl"
        >
          Sair
        </button>
        <button
          onClick={() => window.print()}
          className="bg-green-700 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase shadow-xl hover:bg-green-800"
        >
          🖨️ Imprimir Ficha
        </button>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: portrait;
            margin: 1cm;
          }
          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
          }
          .print\:hidden {
            display: none !important;
          }
          #ficha-print {
            padding: 0 !important;
          }
        }
      `}</style>
    </main>
  );
}
