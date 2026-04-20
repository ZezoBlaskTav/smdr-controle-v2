"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * INTERFACES PARA INTEGRIDADE DOS DADOS
 */
interface ProdutorRural {
  id: number;
  nome: string;
  rua_localidade: string;
  bairro: string;
  distrito: string;
  coordenadas: string;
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
 * DESCRIÇÃO: Formulário oficial para registro de nova O.S. da SMDR Camaquã.
 */
export default function PaginaAberturaOrdemServico() {
  const [estaMontado, setEstaMontado] = useState(false);
  const [estaEnviando, setEstaEnviando] = useState(false);

  // LISTAS VINDAS DO BANCO DE DADOS
  const [listaDeProdutores, setListaDeProdutores] = useState<ProdutorRural[]>([]);
  const [listaDeMaquinas, setListaDeMaquinas] = useState<MaquinaEquipamento[]>([]);
  const [listaDeServicos, setListaDeServicos] = useState<TipoDeServico[]>([]);

  // ESTADOS DOS CAMPOS DO FORMULÁRIO
  const [produtorId, setProdutorId] = useState("");
  const [maquinaId, setMaquinaId] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [horasContratadas, setHorasContratadas] = useState("");
  const [descricao, setDescricao] = useState("");
  const [possuiIpm, setPossuiIpm] = useState<boolean | null>(null);

  // CAMPOS DE CONTROLE OPERACIONAL (OPCIONAIS NESTA ETAPA)
  const [horimetroSaida, setHorimetroSaida] = useState("");
  const [horaSaidaSmdr, setHoraSaidaSmdr] = useState("");
  const [chegadaDestino, setChegadaDestino] = useState("");

  /**
   * CARREGAMENTO: Busca as informações no servidor local ao abrir a página.
   */
  useEffect(() => {
    setEstaMontado(true);
    async function carregarDadosIniciais() {
      try {
        const [resP, resM, resS] = await Promise.all([
          fetch("/api/produtores"),
          fetch("/api/maquinas"),
          fetch("/api/tipos-servico"),
        ]);

        if (resP.ok) setListaDeProdutores(await resP.json());
        if (resM.ok) setListaDeMaquinas(await resM.json());
        if (resS.ok) setListaDeServicos(await resS.json());
      } catch (error) {
        console.error("ERRO AO SINCRONIZAR DADOS:", error);
      }
    }
    carregarDadosIniciais();
  }, []);

  /**
   * FUNÇÃO: salvarNovaOrdemServico
   * DESCRIÇÃO: Envia os dados via POST para a API do PostgreSQL.
   */
  async function salvarNovaOrdemServico(e: React.FormEvent) {
    e.preventDefault();

    if (possuiIpm === null) {
      alert("INFORME SE O PRODUTOR POSSUI PROTOCOLO IPM.");
      return;
    }

    setEstaEnviando(true);

    try {
      const produtor = listaDeProdutores.find((p) => p.id === Number(produtorId));
      const maquina = listaDeMaquinas.find((m) => m.id === Number(maquinaId));
      const servico = listaDeServicos.find((s) => s.id === Number(servicoId));

      const payload = {
        produtor_id: Number(produtorId),
        nome_produtor: produtor?.nome,
        localidade_produtor: produtor?.rua_localidade,
        bairro_produtor: produtor?.bairro,
        distrito: produtor?.distrito,
        coordenadas_produtor: produtor?.coordenadas,
        maquina_id: Number(maquinaId),
        nome_maquina: maquina?.nome,
        servico_id: Number(servicoId),
        nome_da_atividade: servico?.nome_servico,
        horas_contratadas: Number(horasContratadas),
        descricao: descricao.toUpperCase(),
        possui_ipm: possuiIpm,
        // Dados de logística opcionais
        horimetro_saida: horimetroSaida ? Number(horimetroSaida) : null,
        hora_saida_smaa: horaSaidaSmdr || null,
        horario_chegada_destino: chegadaDestino || null,
      };

      const resposta = await fetch("/api/ordens-servico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (resposta.ok) {
        alert("ORDEM DE SERVIÇO ABERTA COM SUCESSO!");
        window.location.href = "/"; // Redireciona para o Dashboard
      } else {
        alert("ERRO AO GRAVAR NO BANCO DE DADOS.");
      }
    } catch (error) {
      alert("FALHA DE COMUNICAÇÃO COM O SERVIDOR.");
    } finally {
      setEstaEnviando(false);
    }
  }

  if (!estaMontado) return null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-4 md:p-12 text-slate-900 font-sans">
      <div className="max-w-3xl mx-auto">
        
        {/* CABEÇALHO INSTITUCIONAL SMDR */}
        <header className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10 border-b-2 border-slate-200 pb-8">
          <div className="flex flex-col">
            <Link href="/" className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:opacity-70 mb-4">
              ← VOLTAR AO PAINEL
            </Link>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">
              Abertura de O.S<span className="text-emerald-500">.</span>
            </h1>
            <p className="text-[9px] font-bold text-slate-400 uppercase mt-2 tracking-widest">
              Secretaria Municipal de Desenvolvimento Rural - Camaquã/RS
              <br />
              Av. Cônego Luiz Walter Hanquet, 151 - (51) 3692-1623
            </p>
          </div>
          <Image src="/brasao_municipio.png" alt="Camaquã" width={80} height={80} priority className="grayscale" />
        </header>

        <form onSubmit={salvarNovaOrdemServico} className="space-y-6">
          
          {/* SEÇÃO I: DADOS DO PRODUTOR E SERVIÇO */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase mb-3 ml-2">Produtor Beneficiário</label>
              <select required value={produtorId} onChange={(e) => setProdutorId(e.target.value)} className="p-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none transition-all">
                <option value="">Selecione o Produtor...</option>
                {listaDeProdutores.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="text-[10px] font-black text-slate-400 uppercase mb-3 ml-2">Máquina</label>
              <select required value={maquinaId} onChange={(e) => setMaquinaId(e.target.value)} className="p-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none">
                <option value="">Selecione a Máquina...</option>
                {listaDeMaquinas.map((m) => (
                  <option key={m.id} value={m.id}>{m.nome}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="text-[10px] font-black text-slate-400 uppercase mb-3 ml-2">Atividade</label>
              <select required value={servicoId} onChange={(e) => setServicoId(e.target.value)} className="p-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none">
                <option value="">Selecione a Atividade...</option>
                {listaDeServicos.map((s) => (
                  <option key={s.id} value={s.id}>{s.nome_servico}</option>
                ))}
              </select>
            </div>
          </div>

          {/* SEÇÃO II: CONTROLE LOGÍSTICO (DESTACADO EM AZUL) */}
          <div className="bg-blue-50 p-8 rounded-[2.5rem] border border-blue-100 space-y-6 shadow-lg">
            <h3 className="text-blue-800 font-black text-[10px] uppercase tracking-widest ml-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
              Logística e Controle de Saída
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col">
                <label className="text-[10px] font-black text-blue-400 uppercase mb-2 ml-2">Horas Contratadas (DAM)</label>
                <input type="number" required value={horasContratadas} onChange={(e) => setHorasContratadas(e.target.value)} placeholder="0" className="p-5 bg-white border-2 border-transparent focus:border-blue-500 rounded-2xl font-black text-lg outline-none transition-all" />
              </div>

              <div className="flex flex-col">
                <label className="text-[10px] font-black text-blue-400 uppercase mb-2 ml-2">Horímetro de Saída (Opcional)</label>
                <input type="number" value={horimetroSaida} onChange={(e) => setHorimetroSaida(e.target.value)} placeholder="0000.0" className="p-5 bg-white border-2 border-transparent focus:border-blue-500 rounded-2xl font-bold outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col">
                <label className="text-[10px] font-black text-blue-400 uppercase mb-2 ml-2">Hora de Saída SMDR</label>
                <input type="time" value={horaSaidaSmdr} onChange={(e) => setHoraSaidaSmdr(e.target.value)} className="p-5 bg-white border-2 border-transparent focus:border-blue-500 rounded-2xl font-bold outline-none" />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-black text-blue-400 uppercase mb-2 ml-2">Previsão Chegada no Local</label>
                <input type="time" value={chegadaDestino} onChange={(e) => setChegadaDestino(e.target.value)} className="p-5 bg-white border-2 border-transparent focus:border-blue-500 rounded-2xl font-bold outline-none" />
              </div>
            </div>
          </div>

          {/* SEÇÃO III: OBSERVAÇÕES E IPM */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 space-y-6">
            <div className="flex flex-col">
              <label className="text-[10px] font-black text-slate-400 uppercase mb-3 ml-2">Descrição / Observações do Local</label>
              <textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="PONTO DE REFERÊNCIA, TIPO DE SOLO, ETC..." className="p-6 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none resize-none" />
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Protocolo IPM Regularizado?</span>
              <div className="flex gap-4">
                <button type="button" onClick={() => setPossuiIpm(true)} className={`px-6 py-2 rounded-xl font-black text-[10px] uppercase transition-all ${possuiIpm === true ? "bg-emerald-600 text-white" : "bg-white text-slate-400 border border-slate-200"}`}>Sim</button>
                <button type="button" onClick={() => setPossuiIpm(false)} className={`px-6 py-2 rounded-xl font-black text-[10px] uppercase transition-all ${possuiIpm === false ? "bg-red-600 text-white" : "bg-white text-slate-400 border border-slate-200"}`}>Não</button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={estaEnviando} className={`w-full py-8 rounded-[2.5rem] font-black text-xs uppercase tracking-[0.4em] shadow-2xl transition-all active:scale-95 ${estaEnviando ? "bg-slate-300 cursor-not-allowed" : "bg-slate-900 text-white hover:bg-emerald-600"}`}>
            {estaEnviando ? "PROCESSANDO REGISTRO..." : "ABRIR ORDEM DE SERVIÇO"}
          </button>
        </form>
      </div>
    </main>
  );
}