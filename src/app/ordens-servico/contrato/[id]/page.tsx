"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";

/**
 * COMPONENTE: PaginaContratoPatrulhaAgricola
 * DESCRIÇÃO: Emissão do Contrato de Prestação de Serviço oficial da SMDR Camaquã.
 * AJUSTES: Linha manual para horas no Item II da Cláusula V e nome dinâmico do arquivo.
 */
export default function PaginaContratoPatrulhaAgricola() {
  const { id } = useParams();
  const [dadosOs, setDadosOs] = useState<any>(null);
  const [estaCarregando, setEstaCarregando] = useState(true);

  // Busca os dados da O.S. e configura o título do documento para o nome do arquivo PDF
  useEffect(() => {
    async function buscarDadosDoContrato() {
      try {
        setEstaCarregando(true);
        const resposta = await fetch("/api/ordens-servico");
        if (resposta.ok) {
          const listaDeOrdens = await resposta.json();
          const osEncontrada = listaDeOrdens.find(
            (item: any) => item.id === Number(id),
          );
          setDadosOs(osEncontrada);

          // Configura o nome do arquivo para a geração do PDF/Impressão [cite: 4019, 4032]
          if (osEncontrada) {
            document.title = `Contrato n ${osEncontrada.id}-2026, sr. ${osEncontrada.nome_produtor.toUpperCase()}`;
          }
        }
      } catch (erro) {
        console.error("FALHA AO BUSCAR DADOS DO CONTRATO NO SERVIDOR:", erro);
      } finally {
        setEstaCarregando(false);
      }
    }
    if (id) buscarDadosDoContrato();
  }, [id]);

  /**
   * FUNÇÃO: escreverValorPorExtenso
   * Converte o valor numérico em texto para a Cláusula Quarta[cite: 4045, 4046].
   */
  function escreverValorPorExtenso(valor: number): string {
    if (valor === 0) return "zero reais";
    const unidades = [
      "",
      "um",
      "dois",
      "três",
      "quatro",
      "cinco",
      "seis",
      "sete",
      "oito",
      "nove",
    ];
    const dezena1 = [
      "dez",
      "onze",
      "doze",
      "treze",
      "quatorze",
      "quinze",
      "dezesseis",
      "dezessete",
      "dezoito",
      "dezenove",
    ];
    const dezenas = [
      "",
      "",
      "vinte",
      "trinta",
      "quarenta",
      "cinquenta",
      "sessenta",
      "setenta",
      "oitenta",
      "noventa",
    ];
    const centenas = [
      "",
      "cento",
      "duzentos",
      "trezentos",
      "quatrocentos",
      "quinhentos",
      "seiscentos",
      "setecentos",
      "oitocentos",
      "novecentos",
    ];

    const converterParte = (num: number) => {
      if (num === 100) return "cem";
      let resultado = "";
      if (num >= 100) {
        resultado += centenas[Math.floor(num / 100)];
        num %= 100;
        if (num > 0) resultado += " e ";
      }
      if (num >= 10 && num <= 19) {
        resultado += dezena1[num - 10];
      } else {
        if (num >= 20) {
          resultado += dezenas[Math.floor(num / 10)];
          num %= 10;
          if (num > 0) resultado += " e ";
        }
        if (num > 0) resultado += unidades[num];
      }
      return resultado;
    };

    let parteInteira = Math.floor(valor);
    let centavos = Math.round((valor - parteInteira) * 100);
    let extensoFinal = "";

    if (parteInteira >= 1000) {
      let mil = Math.floor(parteInteira / 1000);
      extensoFinal += (mil === 1 ? "" : converterParte(mil)) + " mil";
      parteInteira %= 1000;
      if (parteInteira > 0)
        extensoFinal +=
          parteInteira <= 100 || parteInteira % 100 === 0 ? " e " : ", ";
    }
    if (parteInteira > 0 || extensoFinal === "") {
      extensoFinal += converterParte(parteInteira);
    }
    extensoFinal += Math.floor(valor) === 1 ? " real" : " reais";
    if (centavos > 0) {
      extensoFinal +=
        " e " +
        converterParte(centavos) +
        (centavos === 1 ? " centavo" : " centavos");
    }
    return extensoFinal.toUpperCase();
  }

  /**
   * LÓGICA DE VALORES: Identifica a máquina e define o preço da hora.
   */
  const obterInfoMaquina = () => {
    const atividade = (dadosOs?.nome_da_atividade || "").toUpperCase();
    const maquina = (dadosOs?.nome_maquina || "").toUpperCase();

    if (
      atividade.includes("ESCAVADEIRA HIDRÁULICA") ||
      maquina.includes("ESCAVADEIRA HIDRÁULICA")
    ) {
      return {
        valor: 212.1,
        desc: "hora/máquina serviço de escavadeira hidráulica",
        extenso: "Duzentos e doze reais e dez centavos",
      };
    }
    if (
      atividade.includes("RETROESCAVADEIRA") ||
      maquina.includes("RETROESCAVADEIRA")
    ) {
      return {
        valor: 126.3,
        desc: "hora/máquina serviço de retroescavadeira",
        extenso: "Cento e vinte e seis reais e trinta centavos",
      };
    }
    return {
      valor: 100.82,
      desc: "hora/máquina de Trator acima de 90 CV",
      extenso: "Cem reais e oitenta e dois centavos",
    };
  };

  const info = obterInfoMaquina();
  const totalNumerico = (dadosOs?.horas_contratadas || 0) * info.valor;
  const totalExtenso = escreverValorPorExtenso(totalNumerico);

  if (estaCarregando || !dadosOs) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white uppercase font-black text-xs animate-pulse">
        Gerando Contrato Jurídico SMDR Camaquã...
      </div>
    );
  }

  return (
    <main
      className="bg-white min-h-screen p-10 text-black font-serif text-[12px] leading-snug selection:bg-transparent"
      id="contrato-print"
    >
      {/* CABEÇALHO OFICIAL */}
      <header className="flex items-center justify-between mb-4 border-b border-black pb-2">
        <div className="w-16 h-16 relative">
          <Image
            src="/brasao_municipio.png"
            alt="Camaquã"
            fill
            className="object-contain grayscale"
            priority
          />
        </div>
        <div className="text-center flex-1 mx-4">
          <h1 className="text-[14px] font-bold uppercase">
            Prefeitura Municipal de Camaquã
          </h1>
          <h2 className="text-[12px] font-bold uppercase text-slate-800">
            Secretaria Municipal de Desenvolvimento Rural
          </h2>
          <p className="text-[9px] uppercase tracking-tighter">
            Av. Cônego Luíz Walter Hanquet, 151 - Camaquã/RS | (51) 3692-1623
          </p>
        </div>
        <div className="w-14 h-14 relative opacity-40">
          <Image
            src="/brasao_agricultura.png"
            alt="SMDR"
            fill
            className="object-contain grayscale"
            priority
          />
        </div>
      </header>

      {/* TÍTULO DO CONTRATO */}
      <h3 className="text-center font-black text-[13px] underline mb-4 uppercase">
        CONTRATO DE PRESTAÇÃO DE SERVIÇO Nº {dadosOs.id}/2026 - PATRULHA
        AGRÍCOLA
      </h3>

      {/* PREÂMBULO (RG E TALÃO REMOVIDOS) [cite: 4251, 4258] */}
      <section className="text-justify mb-4">
        <p>
          O Município de Camaquã/RS inscrito no CNPJ nº 88.696.810/0001-75, por
          intermédio da Secretaria Municipal de Desenvolvimento Rural, situada
          na Av. Cônego Luíz Walter Hanquet, 151, neste ato representada por seu
          titular <strong>Sr. ROGÉRIO BILHALVA DUARTE</strong> - Secretário
          Municipal de Desenvolvimento Rural doravante denominado representante
          da <strong>SECRETARIA MUNICIPAL DE DESENVOLVIMENTO RURAL</strong> de
          outro lado, <strong>{dadosOs.nome_produtor}</strong>, produtor(a)
          rural, brasileiro(a), CPF nº{" "}
          <strong>{dadosOs.cpf || "____________________"}</strong>, Telefone nº{" "}
          <strong>{dadosOs.telefone || "____________________"}</strong>,
          residente na localidade denominada{" "}
          <strong>
            {dadosOs.localidade_produtor || "____________________"}
          </strong>
          , em Camaquã-RS, doravante denominado <strong>PRODUTOR(A)</strong>,
          tem justo e contratado, nos termos do Decreto Nº 4245/2002, do Decreto
          Nº 16.737/2013 e de Lei Nº 972/2006 o quanto segue:
        </p>
      </section>

      {/* CLÁUSULAS DO INSTRUMENTO */}
      <div className="space-y-3 text-justify">
        <p>
          <strong>CLÁUSULA PRIMEIRA – DO OBJETO:</strong>
          <br /> Realização de serviços da “Patrulha Agrícola” através da
          Secretaria Municipal de Desenvolvimento Rural, para os (as)
          produtores(as) rurais.
        </p>

        <div>
          <strong>CLÁUSULA SEGUNDA – DOS CRITÉRIOS:</strong>
          <p>
            I - O produtor declara neste ato, estar ciente da obrigação de
            praticar algum manejo de conservação e recuperação do solo.
          </p>
          <p>
            II - Os serviços de açudagem e outros que exijam Licenciamento
            Ambiental, somente serão efetuados após a apresentação, pelo
            PRODUTOR, da licença expedida pelo órgão ambiental competente.
          </p>
        </div>

        <div>
          <strong>CLÁUSULA TERCEIRA – DA REALIZAÇÃO DO SERVIÇO:</strong>
          <p>
            I - O serviço será realizado conforme vistoria e orientação do
            Assessor Técnico da Secretaria Municipal de Desenvolvimento Rural;
          </p>
          <p>
            II - O serviço será executado pelo operador de máquinas da
            Secretaria Municipal de Desenvolvimento Rural, que irá preencher em
            formulário próprio o controle da Horas/Maquina, que deverá ser
            vistoriado pelo contratante/ produtor no início do trabalho;
          </p>
          <p>
            III - Fica vedado o uso dos equipamentos e maquinários para serviços
            estranhos ao contratado, bem como operadores não autorizados pela
            Secretaria Municipal de Desenvolvimento Rural.
          </p>
        </div>

        <p>
          <strong>CLÁUSULA QUARTA – DO VALOR DO CONTRATO:</strong>
          <br />O contrato ora firmado tem o valor certo e ajustado em R${" "}
          {info.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (
          {info.extenso}) a {info.desc}. O serviço ora contratado, que
          corresponde ao(s) serviço(s) de{" "}
          <strong>{dadosOs.nome_da_atividade}</strong> no valor de R${" "}
          {info.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} por{" "}
          <strong>{dadosOs.horas_contratadas || "___"}</strong> horas/máquina,
          num total de{" "}
          <strong>
            R${" "}
            {totalNumerico.toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
            })}{" "}
            ({totalExtenso})
          </strong>
          , guia essa emitida neste ato de assinatura do contrato, que deverá
          ser paga preferencialmente na Secretaria da Fazenda ou lotérica e
          anexada a cópia no presente contrato.
        </p>

        <div>
          <strong>CLÁUSULA QUINTA – DA FORMA DE PAGAMENTO:</strong>
          <p>
            I - Nenhum pagamento deverá ser efetuado pelos PRODUTORES aos
            funcionários da Secretaria Municipal de Desenvolvimento Rural.
          </p>
          <p>
            II - O produtor deverá retirar o Documento para Pagamento – GUIA com
            código de barra na Secretaria após a realização do serviço referente
            ao saldo devedor se houver, no prazo de 30 dias conforme planilha de
            controle do operador, referentes a <strong>__________</strong>{" "}
            horas, totalizando o valor total de{" "}
            <strong>
              R$ ____________________
              (____________________________________________________________)
            </strong>
            .
          </p>
          <p>
            III - Após o vencimento será aplicado as devidas correções (mora,
            multa e juros) e acarretará o lançamento em dívida ativa junto a
            Secretaria da Fazenda do Município conforme disposto no Artigo 142
            da CNT.
          </p>
          <p>
            IV - Fica notificado o contratante que o NÃO pagamento no prazo de
            30 dias conforme o especificado acarretará em dividida ativa
            conforme dispõe o artigo 2º da LEF para posterior cobrança Judicial
            conforme a LEF (6.830/1980).
          </p>
        </div>

        <p>
          <strong>CLÁUSULA SEXTA – DO FORO:</strong>
          <br /> As partes elegem o Foro desta Comarca para dirimir quaisquer
          litígios oriundos do presente contrato por mais privilegiado que o
          outro possa ser. E, por estarem certas e ajustadas as partes ratificam
          o presente instrumento em 2 (duas) vias de igual forma e teor para que
          surta seus efeitos jurídicos e legais.
        </p>
      </div>

      {/* ASSINATURAS (TESTEMUNHAS REMOVIDAS CONFORME SOLICITADO) [cite: 4260, 4265] */}
      <footer className="mt-12">
        <p className="text-right font-bold mb-12">
          Camaquã, {new Date().getDate()} de{" "}
          {new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(
            new Date(),
          )}{" "}
          de {new Date().getFullYear()}.
        </p>

        <div className="flex justify-between gap-16 mt-4 px-10">
          <div className="flex-1 text-center border-t border-black pt-1 uppercase font-bold text-[10px]">
            {dadosOs.nome_produtor}
            <br />
            Contratante / Produtor
          </div>
          <div className="flex-1 text-center border-t border-black pt-1 uppercase font-bold text-[10px]">
            Secretaria Municipal de Desenvolvimento Rural
            <br />
            Contratada / SMDR
          </div>
        </div>
      </footer>

      {/* COMANDOS DE INTERFACE */}
      <div className="fixed bottom-6 right-6 print:hidden flex gap-3">
        <button
          onClick={() => window.history.back()}
          className="bg-slate-800 text-white px-5 py-3 rounded-xl font-bold uppercase text-[10px] shadow-lg"
        >
          Voltar
        </button>
        <button
          onClick={() => window.print()}
          className="bg-emerald-700 text-white px-6 py-3 rounded-xl font-black uppercase text-[10px] shadow-2xl hover:bg-emerald-800 transition-all active:scale-95"
        >
          🖨️ Imprimir Contrato
        </button>
      </div>

      {/* ESTILOS DE IMPRESSÃO */}
      <style jsx global>{`
        @media print {
          @page {
            size: portrait;
            margin: 0.8cm;
          }
          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
          }
          .print\:hidden {
            display: none !important;
          }
          #contrato-print {
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
        }
      `}</style>
    </main>
  );
}
