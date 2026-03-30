"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";

/**
 * Interface que define a estrutura de dados de um Produtor Rural conforme o banco físico.
 */
interface Produtor {
  id: number;
  nome: string;
  cpf: string;
  rua_localidade: string;
  bairro: string;
  distrito: string;
  telefone: string;
  coordenadas: string;
}

export default function PaginaGerenciamentoProdutores() {
  // --- ESTADOS DE CONTROLE DE RENDERIZAÇÃO ---
  const [montado, setMontado] = useState(false);
  const [estaCarregando, setEstaCarregando] = useState(true);

  // --- ESTADOS DE DADOS ---
  const [listaDeProdutores, setListaDeProdutores] = useState<Produtor[]>([]);
  const [termoDePesquisa, setTermoDePesquisa] = useState("");

  // --- ESTADOS DE CONTROLE DE MODAIS ---
  const [modalFormularioAberto, setModalFormularioAberto] = useState(false);
  const [modalVisualizacaoAberto, setModalVisualizacaoAberto] = useState(false);
  const [produtorSelecionado, setProdutorSelecionado] =
    useState<Produtor | null>(null);

  // --- ESTADOS DO FORMULÁRIO (INPUTS) ---
  const [idEmEdicao, setIdEmEdicao] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [ruaLocalidade, setRuaLocalidade] = useState("");
  const [bairro, setBairro] = useState("");
  const [distrito, setDistrito] = useState("");
  const [telefone, setTelefone] = useState("");
  const [coordenadas, setCoordenadas] = useState("");

  /**
   * EFEITO INICIAL: Garante a montagem correta e busca os dados no banco físico.
   */
  useEffect(() => {
    setMontado(true);
    carregarProdutoresDoBanco();
  }, []);

  /**
   * Busca os produtores cadastrados no PostgreSQL local através da rota centralizada.
   */
  async function carregarProdutoresDoBanco() {
    setEstaCarregando(true);
    try {
      const resposta = await fetch("/api/produtores");
      if (resposta.ok) {
        const dados = await resposta.json();
        setListaDeProdutores(Array.isArray(dados) ? dados : []);
      }
    } catch (erro) {
      console.error("Erro ao carregar lista de produtores:", erro);
    } finally {
      setEstaCarregando(false);
    }
  }

  /**
   * LÓGICA DE PESQUISA: Filtra a lista em tempo real por nome ou CPF.
   */
  const produtoresFiltrados = useMemo(() => {
    const buscaLimpa = termoDePesquisa.toLowerCase().trim();
    if (!buscaLimpa) return listaDeProdutores;

    return listaDeProdutores.filter((produtor) => {
      const nomeProdutor = (produtor.nome || "").toLowerCase();
      const cpfProdutor = (produtor.cpf || "").replace(/\D/g, "");
      const termoApenasNumeros = buscaLimpa.replace(/\D/g, "");

      return (
        nomeProdutor.includes(buscaLimpa) ||
        (termoApenasNumeros !== "" && cpfProdutor.includes(termoApenasNumeros))
      );
    });
  }, [termoDePesquisa, listaDeProdutores]);

  // --- FUNÇÕES DE FORMATAÇÃO E INTERAÇÃO ---

  function aplicarMascaraCpf(valorOriginal: string) {
    const apenasNumeros = valorOriginal.replace(/\D/g, "").slice(0, 11);
    return apenasNumeros
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function prepararCadastroNovo() {
    setIdEmEdicao(null);
    setNome("");
    setCpf("");
    setRuaLocalidade("");
    setBairro("");
    setDistrito("");
    setTelefone("");
    setCoordenadas("");
    setModalFormularioAberto(true);
  }

  function prepararEdicaoExistente(produtor: Produtor) {
    setModalVisualizacaoAberto(false);
    setIdEmEdicao(produtor.id);
    setNome(produtor.nome);
    setCpf(produtor.cpf || "");
    setRuaLocalidade(produtor.rua_localidade || "");
    setBairro(produtor.bairro || "");
    setDistrito(produtor.distrito || "");
    setTelefone(produtor.telefone || "");
    setCoordenadas(produtor.coordenadas || "");
    setModalFormularioAberto(true);
  }

  async function excluirRegistroDeProdutor(id: number, nomeDoProdutor: string) {
    if (
      !confirm(`Tem certeza que deseja remover ${nomeDoProdutor} do sistema?`)
    )
      return;

    try {
      const resposta = await fetch(`/api/produtores?id=${id}`, {
        method: "DELETE",
      });
      if (resposta.ok) {
        setModalVisualizacaoAberto(false);
        carregarProdutoresDoBanco();
      }
    } catch (erro) {
      alert("Erro ao excluir registro.");
    }
  }

  async function salvarFormulario(evento: React.FormEvent) {
    evento.preventDefault();

    const dadosProdutor = {
      id: idEmEdicao,
      nome: nome.toUpperCase(),
      cpf,
      rua_localidade: ruaLocalidade.toUpperCase(),
      bairro: bairro.toUpperCase(),
      distrito: distrito.toUpperCase(),
      telefone,
      coordenadas,
    };

    const urlApi = idEmEdicao
      ? `/api/produtores?id=${idEmEdicao}`
      : "/api/produtores";
    const metodoHttp = idEmEdicao ? "PUT" : "POST";

    try {
      const resposta = await fetch(urlApi, {
        method: metodoHttp,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosProdutor),
      });

      if (resposta.ok) {
        setModalFormularioAberto(false);
        carregarProdutoresDoBanco();
      } else {
        alert("Erro ao salvar os dados.");
      }
    } catch (erro) {
      alert("Falha de conexão com o banco de dados.");
    }
  }

  if (!montado) return null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-4 md:p-12 text-slate-900">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <Link
              href="/"
              className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] hover:opacity-70 transition-all"
            >
              ← SISTEMA DE CONTROLE SDR
            </Link>
            <h1 className="text-6xl font-black text-slate-900 tracking-tighter mt-2 leading-none">
              Produtores<span className="text-emerald-500">.</span>
            </h1>
          </div>
          <button
            onClick={prepararCadastroNovo}
            className="px-8 py-5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-xl active:scale-95"
          >
            Novo Cadastro
          </button>
        </header>

        {/* PESQUISA */}
        <div className="relative mb-8">
          <input
            type="text"
            value={termoDePesquisa}
            onChange={(evento) => setTermoDePesquisa(evento.target.value)}
            placeholder="PESQUISAR POR NOME OU CPF..."
            className="w-full px-8 py-6 bg-white border border-slate-200 rounded-[2.5rem] outline-none focus:border-emerald-500 transition-all text-[11px] font-black tracking-widest text-slate-700 shadow-sm uppercase"
          />
        </div>

        {/* LISTAGEM */}
        <section className="grid grid-cols-1 gap-4">
          {estaCarregando ? (
            <div className="text-center py-20 font-black text-slate-300 uppercase text-[10px] tracking-[0.3em] animate-pulse">
              Sincronizando base de dados...
            </div>
          ) : produtoresFiltrados.length > 0 ? (
            produtoresFiltrados.map((produtor) => (
              <div
                key={produtor.id}
                className="group bg-white p-6 rounded-[2.8rem] border border-slate-100 flex items-center justify-between hover:border-emerald-200 hover:shadow-2xl transition-all cursor-pointer"
                onClick={() => {
                  setProdutorSelecionado(produtor);
                  setModalVisualizacaoAberto(true);
                }}
              >
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                    {(produtor.nome || "P").charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-800 uppercase text-md tracking-tight">
                      {produtor.nome}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">
                      {produtor.distrito} •{" "}
                      {produtor.bairro || "LOCALIDADE NÃO INFORMADA"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    prepararEdicaoExistente(produtor);
                  }}
                  className="px-6 py-3 hover:bg-emerald-50 text-emerald-600 rounded-xl transition-colors font-black text-[10px] uppercase tracking-widest"
                >
                  Editar
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-20 bg-slate-50 rounded-[3.5rem] border border-dashed border-slate-200">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Nenhum produtor encontrado.
              </p>
            </div>
          )}
        </section>

        {/* MODAL FORMULÁRIO */}
        {modalFormularioAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-lg overflow-y-auto">
            <div className="bg-white w-full max-w-xl rounded-[3.8rem] shadow-2xl p-12 my-8 animate-in slide-in-from-bottom-12 duration-300">
              <div className="mb-10 text-center">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">
                  {idEmEdicao ? "Atualizar" : "Cadastrar"}
                  <span className="text-emerald-500">.</span>
                </h2>
              </div>

              <form onSubmit={salvarFormulario} className="space-y-4">
                <div className="relative">
                  <input
                    required
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Nome Completo
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={cpf}
                      onChange={(e) =>
                        setCpf(aplicarMascaraCpf(e.target.value))
                      }
                      maxLength={14}
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      CPF
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Telefone
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={distrito}
                      onChange={(e) => setDistrito(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Distrito
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Bairro
                    </label>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={ruaLocalidade}
                    onChange={(e) => setRuaLocalidade(e.target.value)}
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Logradouro / Rua / Localidade
                  </label>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={coordenadas}
                    onChange={(e) => setCoordenadas(e.target.value)}
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Coordenadas Geográficas
                  </label>
                </div>

                <div className="flex flex-col gap-3 mt-8">
                  <button
                    type="submit"
                    className="w-full py-6 bg-emerald-600 text-white rounded-[2.2rem] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl hover:bg-slate-900 transition-all"
                  >
                    {idEmEdicao ? "Confirmar Alterações" : "Finalizar Cadastro"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFormularioAberto(false)}
                    className="w-full py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-red-500 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL VISUALIZAÇÃO */}
        {modalVisualizacaoAberto && produtorSelecionado && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl p-12 animate-in fade-in zoom-in-95 duration-200">
              <div className="mb-10 text-center">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">
                  Ficha Cadastral
                </span>
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mt-2">
                  {(produtorSelecionado.nome || "").split(" ")[0]}
                  <span className="text-emerald-500">.</span>
                </h2>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                      CPF
                    </p>
                    <p className="font-mono text-xs font-bold text-slate-700">
                      {produtorSelecionado.cpf || "---"}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                      Telefone
                    </p>
                    <p className="text-xs font-bold text-slate-700">
                      {produtorSelecionado.telefone || "---"}
                    </p>
                  </div>
                </div>
                <div className="p-6 bg-slate-50 rounded-[2rem]">
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                    Endereço Completo
                  </p>
                  <p className="text-xs font-bold text-slate-800 uppercase">
                    {produtorSelecionado.rua_localidade},{" "}
                    {produtorSelecionado.bairro} -{" "}
                    {produtorSelecionado.distrito}
                  </p>
                </div>
                {produtorSelecionado.coordenadas && (
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <p className="text-[9px] font-black text-emerald-600 uppercase mb-1">
                      Localização (GPS)
                    </p>
                    <p className="text-xs font-mono font-bold text-emerald-800">
                      {produtorSelecionado.coordenadas}
                    </p>
                  </div>
                )}
              </div>
              <div className="flex gap-4 mt-10">
                <button
                  onClick={() => prepararEdicaoExistente(produtorSelecionado)}
                  className="flex-1 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all"
                >
                  Editar
                </button>
                <button
                  onClick={() =>
                    excluirRegistroDeProdutor(
                      produtorSelecionado.id,
                      produtorSelecionado.nome,
                    )
                  }
                  className="px-8 py-5 bg-red-50 text-red-500 rounded-[2rem] font-black text-[10px] uppercase tracking-widest hover:bg-red-100 transition-all"
                >
                  Excluir
                </button>
              </div>
              <button
                onClick={() => setModalVisualizacaoAberto(false)}
                className="w-full mt-6 text-[10px] font-black text-slate-300 uppercase tracking-widest hover:text-slate-500 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
