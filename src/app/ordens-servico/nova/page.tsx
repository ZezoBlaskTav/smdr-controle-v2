"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * Interfaces para garantir a integridade dos dados vindos do banco de dados físico.
 */
interface ProdutorRural {
  id: number;
  nome: string;
  localidade: string;
  bairro: string;
  coordenadas: string;
  distrito: string;
}

interface MaquinaEquipamento {
  id: number;
  nome: string;
}

interface TipoDeServico {
  id: number;
  nome_servico: string;
}

/**
 * COMPONENTE: PaginaAberturaOrdemServico
 * DESCRIÇÃO: Formulário operacional para registro de Ordens de Serviço (O.S.).
 */
export default function PaginaAberturaOrdemServico() {
  // --- ESTADOS DE CONTROLE DE INTERFACE ---
  const [estaMontado, setEstaMontado] = useState(false);
  const [estaEnviando, setEstaEnviando] = useState(false);

  // --- ESTADOS PARA ARMAZENAR DADOS DO SERVIDOR LOCAL ---
  const [listaDeProdutores, setListaDeProdutores] = useState<ProdutorRural[]>(
    [],
  );
  const [listaDeMaquinas, setListaDeMaquinas] = useState<MaquinaEquipamento[]>(
    [],
  );
  const [listaDeServicos, setListaDeServicos] = useState<TipoDeServico[]>([]);

  // --- ESTADOS DOS CAMPOS DO FORMULÁRIO ---
  const [produtorSelecionadoId, setProdutorSelecionadoId] = useState("");
  const [maquinaSelecionadaId, setMaquinaSelecionadaId] = useState("");
  const [servicoSelecionadoId, setServicoSelecionadoId] = useState("");
  const [observacoesDetalhadas, setObservacoesDetalhadas] = useState("");

  // --- ESTADOS DA LÓGICA DO PROTOCOLO IPM ---
  const [possuiProtocoloIpm, setPossuiProtocoloIpm] = useState<boolean | null>(
    null,
  );
  const [arquivoPdfProtocolo, setArquivoPdfProtocolo] = useState<File | null>(
    null,
  );

  /**
   * EFEITO DE INICIALIZAÇÃO: Carrega as listas do banco de dados físico ao abrir a página.
   */
  useEffect(() => {
    setEstaMontado(true);
    async function carregarDadosIniciaisDoBanco() {
      try {
        const [respostaProdutores, respostaMaquinas, respostaServicos] =
          await Promise.all([
            fetch("/api/produtores"),
            fetch("/api/maquinas"),
            fetch("/api/tipos-servico"),
          ]);

        if (respostaProdutores.ok) {
          const dadosProdutores = await respostaProdutores.json();
          setListaDeProdutores(
            Array.isArray(dadosProdutores) ? dadosProdutores : [],
          );
        }

        if (respostaMaquinas.ok) {
          const dadosMaquinas = await respostaMaquinas.json();
          setListaDeMaquinas(Array.isArray(dadosMaquinas) ? dadosMaquinas : []);
        }

        if (respostaServicos.ok) {
          const dadosServicos = await respostaServicos.json();
          setListaDeServicos(Array.isArray(dadosServicos) ? dadosServicos : []);
        }
      } catch (erroDeConexao) {
        console.error("ERRO AO CONECTAR COM AS APIs LOCAIS:", erroDeConexao);
      }
    }
    carregarDadosIniciaisDoBanco();
  }, []);

  /**
   * FUNÇÃO: manipularEnvioDoFormulario
   * DESCRIÇÃO: Processa a gravação da O.S. no servidor físico PostgreSQL.
   */
  async function manipularEnvioDoFormulario(evento: React.FormEvent) {
    evento.preventDefault();

    if (possuiProtocoloIpm === null) {
      alert(
        "POR FAVOR, INFORME SE O PRODUTOR POSSUI PROTOCOLO NO SISTEMA IPM.",
      );
      return;
    }

    setEstaEnviando(true);

    try {
      // Localiza os objetos completos para extrair os nomes (Strings) que o banco exige
      const produtorObj = listaDeProdutores.find(
        (p) => p.id === Number(produtorSelecionadoId),
      );
      const maquinaObj = listaDeMaquinas.find(
        (m) => m.id === Number(maquinaSelecionadaId),
      );
      const servicoObj = listaDeServicos.find(
        (s) => s.id === Number(servicoSelecionadoId),
      );

      // Limpeza de coordenadas para evitar erro de JSON no sinal de menos "-"
      const gpsLimpo =
        produtorObj?.coordenadas && produtorObj.coordenadas.trim() !== "-"
          ? produtorObj.coordenadas.trim()
          : null;

      const dadosParaEnviar = {
        produtor_id: produtorObj?.id,
        nome_produtor: produtorObj?.nome || "PRODUTOR NÃO IDENTIFICADO",
        localidade_produtor: produtorObj?.localidade || null,
        bairro_produtor: produtorObj?.bairro || null,
        distrito: produtorObj?.distrito || null,
        coordenadas_produtor: gpsLimpo,
        maquina_id: maquinaObj?.id,
        nome_maquina: maquinaObj?.nome || "EQUIPAMENTO NÃO IDENTIFICADO",
        servico_id: servicoObj?.id,
        nome_da_atividade: servicoObj?.nome_servico || "SERVIÇO GERAL",
        descricao: observacoesDetalhadas.toUpperCase(),
        possui_ipm: possuiProtocoloIpm,
        caminho_anexo_pdf: null, // Implementação de upload de arquivo via base64 ou URL se necessário
      };

      const respostaDoServidor = await fetch("/api/ordens-servico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosParaEnviar),
      });

      if (respostaDoServidor.ok) {
        alert("ORDEM DE SERVIÇO REGISTRADA COM SUCESSO!");
        window.location.href = "/";
      } else {
        const erroJson = await respostaDoServidor.json();
        console.error("ERRO NO SERVIDOR:", erroJson);
        alert(
          `FALHA AO GRAVAR: ${erroJson.detalhes || "Verifique os dados informados."}`,
        );
      }
    } catch (falhaTecnica) {
      console.error("ERRO CRÍTICO NO ENVIO:", falhaTecnica);
      alert("FALHA DE COMUNICAÇÃO: O SERVIDOR LOCAL NÃO RESPONDEU.");
    } finally {
      setEstaEnviando(false);
    }
  }

  if (!estaMontado) return null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-4 md:p-12 text-slate-900">
      <div className="max-w-4xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <Link
              href="/"
              className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] hover:opacity-70 transition-all"
            >
              ← VOLTAR AO PAINEL INICIAL
            </Link>
            <h1 className="text-5xl font-black text-slate-900 tracking-tighter mt-2 leading-none">
              Abertura de O.S<span className="text-emerald-500">.</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-3">
              Secretaria Municipal de Desenvolvimento Rural - Camaquã/RS
            </p>
          </div>
          <div className="hidden md:block w-16 h-16 relative">
            <Image
              src="/brasao_agricultura.png"
              alt="Logotipo Agricultura"
              fill
              sizes="64px"
              className="object-contain"
              priority
            />
          </div>
        </header>

        <form onSubmit={manipularEnvioDoFormulario} className="space-y-6">
          <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 grid grid-cols-1 gap-8">
            <div className="flex flex-col">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
                Produtor Rural Solicitante
              </label>
              <select
                required
                value={produtorSelecionadoId}
                onChange={(e) => setProdutorSelecionadoId(e.target.value)}
                className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none font-bold text-sm uppercase transition-all"
              >
                <option value="">Selecione o Produtor...</option>
                {listaDeProdutores.map((produtor) => (
                  <option key={produtor.id} value={produtor.id}>
                    {produtor.nome} - {produtor.localidade}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
                  Máquina Designada
                </label>
                <select
                  required
                  value={maquinaSelecionadaId}
                  onChange={(e) => setMaquinaSelecionadaId(e.target.value)}
                  className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none font-bold text-sm uppercase transition-all"
                >
                  <option value="">Selecione o Equipamento...</option>
                  {listaDeMaquinas.map((maquina) => (
                    <option key={maquina.id} value={maquina.id}>
                      {maquina.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
                  Tipo de Atividade / Serviço
                </label>
                <select
                  required
                  value={servicoSelecionadoId}
                  onChange={(e) => setServicoSelecionadoId(e.target.value)}
                  className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none font-bold text-sm uppercase transition-all"
                >
                  <option value="">Selecione o Serviço...</option>
                  {listaDeServicos.map((servico) => (
                    <option key={servico.id} value={servico.id}>
                      {servico.nome_servico}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[3rem] shadow-sm border-2 border-emerald-100">
            <h2 className="text-xs font-black text-emerald-600 uppercase tracking-[0.2em] mb-6 border-l-4 border-emerald-500 pl-4">
              Integração Sistema IPM
            </h2>
            <p className="text-[11px] font-black text-slate-600 uppercase mb-5 text-center">
              O produtor rural possui protocolo de pedidos registrado no sistema
              IPM?
            </p>
            <div className="flex gap-4 mb-8">
              <button
                type="button"
                onClick={() => setPossuiProtocoloIpm(true)}
                className={`flex-1 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${possuiProtocoloIpm === true ? "bg-emerald-600 text-white shadow-xl shadow-emerald-200" : "bg-slate-50 text-slate-400 hover:bg-slate-100"}`}
              >
                Sim, Possui
              </button>
              <button
                type="button"
                onClick={() => {
                  setPossuiProtocoloIpm(false);
                  setArquivoPdfProtocolo(null);
                }}
                className={`flex-1 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${possuiProtocoloIpm === false ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "bg-slate-50 text-slate-400 hover:bg-slate-100"}`}
              >
                Não Possui
              </button>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block ml-2">
              Observações Adicionais (Opcional)
            </label>
            <textarea
              rows={4}
              value={observacoesDetalhadas}
              onChange={(e) => setObservacoesDetalhadas(e.target.value)}
              placeholder="DETALHES COMPLEMENTARES SOBRE A EXECUÇÃO..."
              className="w-full p-8 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-[2rem] outline-none font-bold text-sm uppercase transition-all resize-none"
            />
            <button
              type="submit"
              disabled={estaEnviando}
              className={`w-full mt-8 py-7 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-[0.4em] shadow-2xl transition-all active:scale-95 ${estaEnviando ? "opacity-50 cursor-not-allowed" : "hover:bg-emerald-600"}`}
            >
              {estaEnviando
                ? "Processando Registro..."
                : "Gerar Ordem de Serviço"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
