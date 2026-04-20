"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * Interface Maquina: Representa a estrutura de dados da tabela no PostgreSQL local.
 */
interface Maquina {
  id: number;
  nome: string;
  tipo: string;
  placa_prefixo: string;
  horimetro_inicial: number;
  status: string;
  operador: string; // Campo Operador Integrado
}

export default function PaginaCadastroMaquinas() {
  // --- CONTROLE DE ESTADO E MONTAGEM ---
  const [estaMontado, setEstaMontado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [listaMaquinas, setListaMaquinas] = useState<Maquina[]>([]);
  const [filtroBusca, setFiltroBusca] = useState("");

  // --- ESTADOS DOS MODAIS ---
  const [modalCadastroAberto, setModalCadastroAberto] = useState(false);
  const [modalDetalhesAberto, setModalDetalhesAberto] = useState(false);
  const [maquinaSelecionada, setMaquinaSelecionada] = useState<Maquina | null>(
    null,
  );

  // --- ESTADOS DO FORMULÁRIO (CADASTRO E EDIÇÃO) ---
  const [idEdicao, setIdEdicao] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("");
  const [placa_prefixo, setPlacaPrefixo] = useState("");
  const [horimetro_inicial, setHorimetroInicial] = useState("");
  const [status, setStatus] = useState("ATIVO");
  const [operador, setOperador] = useState(""); // Estado do Operador

  useEffect(() => {
    setEstaMontado(true);
    buscarMaquinas();
  }, []);

  /**
   * Busca a lista de máquinas do PostgreSQL local através da API.
   */
  async function buscarMaquinas() {
    setCarregando(true);
    try {
      const resposta = await fetch("/api/maquinas");
      if (resposta.ok) {
        const dados = await resposta.json();
        setListaMaquinas(Array.isArray(dados) ? dados : []);
      }
    } catch (erro) {
      console.error("Erro ao carregar máquinas:", erro);
    } finally {
      setCarregando(false);
    }
  }

  /**
   * Resumo Estatístico do Topo da Página.
   */
  const estatisticas = useMemo(() => {
    return {
      total: listaMaquinas.length,
      ativos: listaMaquinas.filter((m) => m.status === "ATIVO").length,
      manutencao: listaMaquinas.filter((m) => m.status === "EM MANUTENÇÃO")
        .length,
      outros: listaMaquinas.filter(
        (m) => !["ATIVO", "EM MANUTENÇÃO"].includes(m.status),
      ).length,
    };
  }, [listaMaquinas]);

  function obterCorStatus(statusRecebido: string) {
    const statusLimpo = (statusRecebido || "").toUpperCase().trim();
    switch (statusLimpo) {
      case "ATIVO":
        return "bg-emerald-50 text-emerald-600";
      case "EM MANUTENÇÃO":
        return "bg-amber-100 text-amber-700";
      case "AGUARDANDO OPERADOR":
        return "bg-blue-50 text-blue-600";
      case "CEDIDO":
        return "bg-purple-50 text-purple-600";
      case "INATIVO":
        return "bg-red-50 text-red-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  function abrirDetalhes(maquina: Maquina) {
    setMaquinaSelecionada(maquina);
    setModalDetalhesAberto(true);
  }

  function prepararEdicao() {
    if (!maquinaSelecionada) return;
    setIdEdicao(maquinaSelecionada.id);
    setNome(maquinaSelecionada.nome);
    setTipo(maquinaSelecionada.tipo);
    setPlacaPrefixo(maquinaSelecionada.placa_prefixo);
    setHorimetroInicial(String(maquinaSelecionada.horimetro_inicial));
    setStatus(maquinaSelecionada.status);
    setOperador(maquinaSelecionada.operador || "");
    setModalDetalhesAberto(false);
    setModalCadastroAberto(true);
  }

  async function lidarComSalvar(evento: React.FormEvent) {
    evento.preventDefault();
    const horimetroFormatado =
      Math.floor(parseFloat(horimetro_inicial.replace(",", "."))) || 0;

    const dadosParaEnviar = {
      id: idEdicao,
      nome: nome.trim().toUpperCase(),
      tipo: tipo.trim().toUpperCase(),
      placa_prefixo: placa_prefixo.trim().toUpperCase(),
      horimetro_inicial: horimetroFormatado,
      status: status.trim().toUpperCase(),
      operador: operador.trim().toUpperCase(),
    };

    const metodo = idEdicao ? "PUT" : "POST";

    try {
      const resposta = await fetch("/api/maquinas", {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosParaEnviar),
      });

      if (resposta.ok) {
        fecharModaisELimpar();
        await buscarMaquinas();
      } else {
        const erroJson = await resposta.json();
        alert("Erro: " + (erroJson.erro || "Falha na operação."));
      }
    } catch (erro) {
      alert("Falha técnica de conexão.");
    }
  }

  async function lidarComExcluir() {
    if (!maquinaSelecionada) return;
    if (
      !confirm(
        `Deseja excluir permanentemente a máquina ${maquinaSelecionada.nome}?`,
      )
    )
      return;

    try {
      const resposta = await fetch(
        `/api/maquinas?id=${maquinaSelecionada.id}`,
        { method: "DELETE" },
      );
      if (resposta.ok) {
        setModalDetalhesAberto(false);
        await buscarMaquinas();
      }
    } catch (erro) {
      alert("Erro ao tentar excluir.");
    }
  }

  function fecharModaisELimpar() {
    setModalCadastroAberto(false);
    setModalDetalhesAberto(false);
    setIdEdicao(null);
    setNome("");
    setTipo("");
    setPlacaPrefixo("");
    setHorimetroInicial("");
    setStatus("ATIVO");
    setOperador("");
    setMaquinaSelecionada(null);
  }

  const maquinasFiltradas = useMemo(() => {
    const termoBusca = filtroBusca.toLowerCase();
    return listaMaquinas.filter(
      (m) =>
        m.nome.toLowerCase().includes(termoBusca) ||
        m.placa_prefixo.toLowerCase().includes(termoBusca) ||
        (m.operador && m.operador.toLowerCase().includes(termoBusca)),
    );
  }, [filtroBusca, listaMaquinas]);

  if (!estaMontado) return null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-6 md:p-12 text-slate-900 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* CABEÇALHO */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
          <div>
            <Link
              href="/"
              className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline"
            >
              ← VOLTAR AO PAINEL
            </Link>
            <h1 className="text-5xl font-black tracking-tighter uppercase mt-2">
              Maquinário<span className="text-emerald-500">.</span>
            </h1>
          </div>
          <button
            onClick={() => {
              fecharModaisELimpar();
              setModalCadastroAberto(true);
            }}
            className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-emerald-600 transition-all active:scale-95"
          >
            Nova Máquina
          </button>
        </header>

        {/* ESTATÍSTICAS */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              Total Frota
            </p>
            <p className="text-2xl font-black text-slate-800">
              {estatisticas.total}
            </p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-emerald-600">
            <p className="text-[9px] font-black uppercase tracking-widest">
              Ativos
            </p>
            <p className="text-2xl font-black">{estatisticas.ativos}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-amber-600">
            <p className="text-[9px] font-black uppercase tracking-widest">
              Manutenção
            </p>
            <p className="text-2xl font-black">{estatisticas.manutencao}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-slate-400">
            <p className="text-[9px] font-black uppercase tracking-widest">
              Outros
            </p>
            <p className="text-2xl font-black">{estatisticas.outros}</p>
          </div>
        </section>

        {/* BUSCA */}
        <div className="mb-12">
          <input
            type="text"
            placeholder="PESQUISAR POR MODELO, PREFIXO OU OPERADOR..."
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
            className="w-full p-6 rounded-3xl border border-slate-200 outline-none focus:border-emerald-500 shadow-sm font-bold uppercase text-xs tracking-wider bg-white"
          />
        </div>

        {/* LISTAGEM EM GRADE */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {carregando ? (
            <p className="col-span-full text-center py-20 font-black text-slate-300 uppercase tracking-widest animate-pulse">
              Sincronizando...
            </p>
          ) : (
            maquinasFiltradas.map((maquina) => (
              <div
                key={maquina.id}
                onClick={() => abrirDetalhes(maquina)}
                className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group cursor-pointer"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="text-4xl group-hover:scale-110 transition-transform">
                    🚜
                  </div>
                  <span
                    className={`${obterCorStatus(maquina.status)} px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest`}
                  >
                    {maquina.status}
                  </span>
                </div>
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">
                  {maquina.tipo}
                </p>
                <h3 className="text-2xl font-black uppercase tracking-tight text-slate-800 mb-2">
                  {maquina.nome}
                </h3>

                {/* DESTAQUE DO OPERADOR NO CARD */}
                <div className="mb-6 flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  <p className="text-[10px] font-black text-emerald-700 uppercase tracking-tight">
                    OPERADOR: {maquina.operador || "NÃO DEFINIDO"}
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-50 flex justify-between items-center text-slate-700">
                  <div className="text-left">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Prefixo
                    </p>
                    <p className="font-bold">{maquina.placa_prefixo}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Horímetro
                    </p>
                    <p className="font-bold">{maquina.horimetro_inicial} h</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* MODAL DETALHES */}
        {modalDetalhesAberto && maquinaSelecionada && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <div className="bg-white w-full max-w-md rounded-[3.5rem] p-12 shadow-2xl relative text-center">
              <p className="text-emerald-500 font-black text-[10px] tracking-[0.2em] mb-4 uppercase">
                Ficha Cadastral
              </p>
              <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tighter mb-8">
                {maquinaSelecionada.nome.split(" ")[0]}
                <span className="text-emerald-500">.</span>
              </h2>
              <div className="grid grid-cols-2 gap-8 mb-8 text-left">
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Situação
                  </p>
                  <p
                    className={`font-bold uppercase ${obterCorStatus(maquinaSelecionada.status).split(" ")[1]}`}
                  >
                    {maquinaSelecionada.status}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Operador
                  </p>
                  <p className="font-bold text-slate-700 uppercase">
                    {maquinaSelecionada.operador || "PENDENTE"}
                  </p>
                </div>
              </div>
              <div className="bg-slate-50 rounded-3xl p-6 mb-10 text-center border border-slate-100">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Horímetro no Sistema
                </p>
                <p className="text-2xl font-black text-slate-800">
                  {maquinaSelecionada.horimetro_inicial} HORAS
                </p>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={prepararEdicao}
                  className="flex-1 bg-slate-900 text-white p-5 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-emerald-600 transition-all"
                >
                  Editar
                </button>
                <button
                  onClick={lidarComExcluir}
                  className="flex-1 bg-red-50 text-red-500 p-5 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all"
                >
                  Excluir
                </button>
              </div>
              <button
                onClick={fecharModaisELimpar}
                className="mt-8 text-slate-300 font-black text-[9px] uppercase tracking-[0.3em] hover:text-slate-500 transition-colors"
              >
                Fechar Janela
              </button>
            </div>
          </div>
        )}

        {/* MODAL CADASTRO/EDIÇÃO */}
        {modalCadastroAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] p-12 shadow-2xl overflow-y-auto max-h-[90vh]">
              <h2 className="text-3xl font-black text-center uppercase tracking-tighter mb-8 text-slate-800">
                {idEdicao ? "Editar Máquina" : "Novo Equipamento"}
              </h2>
              <form onSubmit={lidarComSalvar} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 ml-4">
                    Nome do Modelo
                  </label>
                  <input
                    required
                    className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold uppercase transition-all"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 ml-4">
                      Tipo de Máquina
                    </label>
                    <input
                      className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold uppercase transition-all"
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value)}
                      placeholder="EX: RETRO"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 ml-4">
                      Prefixo / Placa
                    </label>
                    <input
                      required
                      className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold uppercase transition-all"
                      value={placa_prefixo}
                      onChange={(e) => setPlacaPrefixo(e.target.value)}
                    />
                  </div>
                </div>

                {/* CAMPO OPERADOR NO FORMULÁRIO */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-emerald-600 ml-4">
                    Nome do Operador Responsável
                  </label>
                  <input
                    required
                    placeholder="DIGITE O NOME COMPLETO"
                    className="w-full p-5 bg-emerald-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold uppercase text-emerald-950 placeholder-emerald-200 transition-all"
                    value={operador}
                    onChange={(e) => setOperador(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 ml-4">
                    Situação Operacional
                  </label>
                  <select
                    className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold uppercase cursor-pointer transition-all"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="ATIVO">✅ ATIVO</option>
                    <option value="EM MANUTENÇÃO">🔧 EM MANUTENÇÃO</option>
                    <option value="AGUARDANDO OPERADOR">
                      👤 AGUARDANDO OPERADOR
                    </option>
                    <option value="CEDIDO">🚜 CEDIDO / OUTRA SECRETARIA</option>
                    <option value="INATIVO">❌ INATIVO / BAIXADO</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 ml-4">
                    Horímetro Inicial
                  </label>
                  <input
                    required
                    className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none font-bold text-slate-900 transition-all"
                    value={horimetro_inicial}
                    onChange={(e) => setHorimetroInicial(e.target.value)}
                    placeholder="0"
                  />
                </div>

                <div className="pt-8 space-y-3">
                  <button
                    type="submit"
                    className="w-full bg-emerald-500 text-white p-6 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg hover:bg-slate-900 transition-all"
                  >
                    {idEdicao ? "Salvar Alterações" : "Cadastrar na Frota"}
                  </button>
                  <button
                    type="button"
                    onClick={fecharModaisELimpar}
                    className="w-full text-slate-400 font-bold uppercase text-[9px] tracking-widest py-2"
                  >
                    Voltar sem Salvar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
