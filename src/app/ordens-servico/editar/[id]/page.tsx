"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

/**
 * INTERFACES PARA GARANTIR A INTEGRIDADE DOS DADOS
 */
interface Maquina {
  id: number;
  nome: string;
}

interface Servico {
  id: number;
  nome_servico: string;
}

/**
 * COMPONENTE: PaginaEditarOrdemServico
 * DESCRIÇÃO: Interface para editar máquinas ou serviços de uma O.S. em andamento.
 */
export default function PaginaEditarOrdemServico() {
  const { id } = useParams();
  const router = useRouter();

  // --- ESTADOS DE CONTROLE ---
  const [estaCarregando, setEstaCarregando] = useState(true);
  const [estaEnviando, setEstaEnviando] = useState(false);

  // --- LISTAS PARA OS SELETORES ---
  const [listaDeMaquinas, setListaDeMaquinas] = useState<Maquina[]>([]);
  const [listaDeServicos, setListaDeServicos] = useState<Servico[]>([]);

  // --- ESTADO DO FORMULÁRIO ---
  const [formData, setFormData] = useState({
    nome_produtor: "",
    maquina_id: "",
    servico_id: "",
    descricao: "",
    horas_contratadas: 0,
  });

  /**
   * EFEITO INICIAL: Carrega as opções do banco e os dados atuais da O.S.
   */
  useEffect(() => {
    async function carregarDadosNecessarios() {
      try {
        setEstaCarregando(true);

        // Busca máquinas, serviços e ordens simultaneamente
        const [resMaquinas, resServicos, resOrdens] = await Promise.all([
          fetch("/api/maquinas"),
          fetch("/api/tipos-servico"),
          fetch("/api/ordens-servico"),
        ]);

        const maquinas = await resMaquinas.json();
        const servicos = await resServicos.json();
        const ordens = await resOrdens.json();

        setListaDeMaquinas(Array.isArray(maquinas) ? maquinas : []);
        setListaDeServicos(Array.isArray(servicos) ? servicos : []);

        // Localiza a O.S. específica para preencher o formulário
        const osEncontrada = ordens.find((o: any) => o.id === Number(id));

        if (osEncontrada) {
          setFormData({
            nome_produtor: osEncontrada.nome_produtor,
            maquina_id: osEncontrada.maquina_id.toString(),
            servico_id: osEncontrada.servico_id.toString(),
            descricao: osEncontrada.descricao || "",
            horas_contratadas: osEncontrada.horas_contratadas || 0,
          });
        }
      } catch (erro) {
        console.error("ERRO AO BUSCAR DADOS PARA EDIÇÃO:", erro);
      } finally {
        setEstaCarregando(false);
      }
    }

    if (id) carregarDadosNecessarios();
  }, [id]);

  /**
   * FUNÇÃO: manipularEnvio
   * DESCRIÇÃO: Salva as alterações via método PUT na API.
   */
  async function manipularEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    setEstaEnviando(true);

    try {
      const maquinaEscolhida = listaDeMaquinas.find(
        (m) => m.id === Number(formData.maquina_id)
      );
      const servicoEscolhido = listaDeServicos.find(
        (s) => s.id === Number(formData.servico_id)
      );

      const dadosParaAtualizar = {
        id: Number(id),
        maquina_id: Number(formData.maquina_id),
        nome_maquina: maquinaEscolhida?.nome || "",
        servico_id: Number(formData.servico_id),
        nome_da_atividade: servicoEscolhido?.nome_servico || "",
        descricao: formData.descricao.toUpperCase(),
        horas_contratadas: Number(formData.horas_contratadas),
      };

      const resposta = await fetch("/api/ordens-servico", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosParaAtualizar),
      });

      if (resposta.ok) {
        alert("ORDEM DE SERVIÇO ATUALIZADA COM SUCESSO!");
        router.push("/");
        router.refresh();
      } else {
        alert("ERRO AO TENTAR SALVAR AS ALTERAÇÕES NO BANCO.");
      }
    } catch (falha) {
      console.error("FALHA NA CONEXÃO COM O SERVIDOR:", falha);
      alert("ERRO TÉCNICO: O SERVIDOR LOCAL NÃO RESPONDEU.");
    } finally {
      setEstaEnviando(false);
    }
  }

  if (estaCarregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-400 font-black uppercase tracking-widest animate-pulse">
        Carregando dados da O.S. #{id}...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-4 md:p-12 text-slate-900 font-sans">
      <div className="max-w-2xl mx-auto">
        <header className="mb-10">
          <Link
            href="/"
            className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:opacity-70 transition-all"
          >
            ← VOLTAR AO PAINEL
          </Link>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter mt-4 uppercase">
            Editar O.S. <span className="text-emerald-500">#{id}</span>
          </h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            PRODUTOR: {formData.nome_produtor}
          </p>
        </header>

        <form
          onSubmit={manipularEnvio}
          className="bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-100 space-y-8"
        >
          {/* SELEÇÃO DE MÁQUINA */}
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
              Máquina Designada
            </label>
            <select
              required
              value={formData.maquina_id}
              onChange={(e) =>
                setFormData({ ...formData, maquina_id: e.target.value })
              }
              className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none transition-all"
            >
              <option value="">Selecione a Máquina...</option>
              {listaDeMaquinas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </div>

          {/* SELEÇÃO DE SERVIÇO */}
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
              Tipo de Atividade / Serviço
            </label>
            <select
              required
              value={formData.servico_id}
              onChange={(e) =>
                setFormData({ ...formData, servico_id: e.target.value })
              }
              className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm uppercase outline-none transition-all"
            >
              <option value="">Selecione o Serviço...</option>
              {listaDeServicos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome_servico}
                </option>
              ))}
            </select>
          </div>

          {/* HORAS CONTRATADAS */}
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3 ml-2">
              Horas Contratadas (Carga Horária)
            </label>
            <input
              type="number"
              min="0"
              required
              value={formData.horas_contratadas}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  horas_contratadas: Number(e.target.value),
                })
              }
              className="w-full px-6 py-5 bg-emerald-50 border-2 border-emerald-100 focus:border-emerald-500 rounded-2xl font-black text-sm uppercase outline-none transition-all"
            />
          </div>

          {/* OBSERVAÇÕES */}
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-2">
              Observações Adicionais
            </label>
            <textarea
              rows={4}
              value={formData.descricao}
              onChange={(e) =>
                setFormData({ ...formData, descricao: e.target.value })
              }
              placeholder="DESCREVA O MOTIVO DA ALTERAÇÃO..."
              className="w-full p-8 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-[2rem] font-bold text-sm uppercase outline-none transition-all resize-none"
            />
          </div>

          {/* BOTÃO SALVAR */}
          <button
            type="submit"
            disabled={estaEnviando}
            className={`w-full py-7 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-[0.4em] shadow-xl transition-all active:scale-95 ${
              estaEnviando ? "opacity-50 cursor-not-allowed" : "hover:bg-emerald-600"
            }`}
          >
            {estaEnviando ? "Processando..." : "Salvar Alterações"}
          </button>
        </form>
      </div>
    </main>
  );
}