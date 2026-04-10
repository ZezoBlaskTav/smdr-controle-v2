"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * Interface que define a estrutura de dados de um Produtor Rural.
 * Representa as colunas da tabela 'produtores' no banco de dados físico.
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
  const [estaMontado, setEstaMontado] = useState(false);
  const [estaCarregandoDados, setEstaCarregandoDados] = useState(true);

  // --- ESTADOS DE DADOS ---
  const [listaDeProdutores, setListaDeProdutores] = useState<Produtor[]>([]);
  const [termoDePesquisa, setTermoDePesquisa] = useState("");

  // --- ESTADOS DE CONTROLE DE MODAIS ---
  const [modalFormularioEstaAberto, setModalFormularioEstaAberto] =
    useState(false);
  const [modalVisualizacaoEstaAberto, setModalVisualizacaoEstaAberto] =
    useState(false);
  const [produtorSelecionadoParaVer, setProdutorSelecionadoParaVer] =
    useState<Produtor | null>(null);

  // --- ESTADOS DO FORMULÁRIO (INPUTS) ---
  const [idDoProdutorEmEdicao, setIdDoProdutorEmEdicao] = useState<
    number | null
  >(null);
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [numeroDoCpf, setNumeroDoCpf] = useState("");
  const [ruaOuLocalidade, setRuaOuLocalidade] = useState("");
  const [nomeDoBairro, setNomeDoBairro] = useState("");
  const [nomeDoDistrito, setNomeDoDistrito] = useState("");
  const [numeroDeTelefone, setNumeroDeTelefone] = useState("");
  const [coordenadasGps, setCoordenadasGps] = useState("");

  /**
   * EFEITO INICIAL: Garante que o componente está pronto e busca os dados.
   */
  useEffect(() => {
    setEstaMontado(true);
    buscarProdutoresNoBancoDeDados();
  }, []);

  /**
   * Função para buscar a lista de produtores na API local.
   */
  async function buscarProdutoresNoBancoDeDados() {
    setEstaCarregandoDados(true);
    try {
      const respostaServidor = await fetch("/api/produtores");
      if (respostaServidor.ok) {
        const dadosRecebidos = await respostaServidor.json();
        setListaDeProdutores(
          Array.isArray(dadosRecebidos) ? dadosRecebidos : [],
        );
      }
    } catch (erroDeConexao) {
      console.error("Erro ao buscar produtores:", erroDeConexao);
    } finally {
      setEstaCarregandoDados(false);
    }
  }

  /**
   * LÓGICA DE FILTRO: Filtra produtores por nome ou CPF conforme o usuário digita.
   */
  const produtoresFiltradosPelaBusca = useMemo(() => {
    const textoBusca = termoDePesquisa.toLowerCase().trim();
    if (!textoBusca) return listaDeProdutores;

    return listaDeProdutores.filter((produtor) => {
      const nomeParaComparar = (produtor.nome || "").toLowerCase();
      const cpfParaComparar = (produtor.cpf || "").replace(/\D/g, "");
      const buscaApenasNumeros = textoBusca.replace(/\D/g, "");

      return (
        nomeParaComparar.includes(textoBusca) ||
        (buscaApenasNumeros !== "" &&
          cpfParaComparar.includes(buscaApenasNumeros))
      );
    });
  }, [termoDePesquisa, listaDeProdutores]);

  // --- FUNÇÕES DE AUXÍLIO ---

  function aplicarMascaraDeCpf(valorOriginal: string) {
    const apenasNumeros = valorOriginal.replace(/\D/g, "").slice(0, 11);
    return apenasNumeros
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function prepararParaCadastrarNovo() {
    setIdDoProdutorEmEdicao(null);
    setNomeCompleto("");
    setNumeroDoCpf("");
    setRuaOuLocalidade("");
    setNomeDoBairro("");
    setNomeDoDistrito("");
    setNumeroDeTelefone("");
    setCoordenadasGps("");
    setModalFormularioEstaAberto(true);
  }

  function prepararParaEditarProdutor(produtor: Produtor) {
    setModalVisualizacaoEstaAberto(false);
    setIdDoProdutorEmEdicao(produtor.id);
    setNomeCompleto(produtor.nome);
    setNumeroDoCpf(produtor.cpf || "");
    setRuaOuLocalidade(produtor.rua_localidade || "");
    setNomeDoBairro(produtor.bairro || "");
    setNomeDoDistrito(produtor.distrito || "");
    setNumeroDeTelefone(produtor.telefone || "");
    setCoordenadasGps(produtor.coordenadas || "");
    setModalFormularioEstaAberto(true);
  }

  async function processarExclusaoDeProdutor(
    id: number,
    nomeDoProdutor: string,
  ) {
    if (
      !confirm(`Tem certeza que deseja remover ${nomeDoProdutor} do sistema?`)
    ) {
      return;
    }

    try {
      const respostaExclusao = await fetch(`/api/produtores?id=${id}`, {
        method: "DELETE",
      });
      if (respostaExclusao.ok) {
        setModalVisualizacaoEstaEstaAberto(false);
        buscarProdutoresNoBancoDeDados();
      }
    } catch (erroExclusao) {
      alert("Erro ao tentar excluir o registro.");
    }
  }

  /**
   * FUNÇÃO SALVAR: Envia os dados para o banco físico com limpeza de ID.
   */
  async function salvarDadosNoFormulario(eventoDeSubmissao: React.FormEvent) {
    eventoDeSubmissao.preventDefault();

    // Limpeza rigorosa do ID para evitar erros como "6:1"
    const idLimpoParaEnvio = idDoProdutorEmEdicao
      ? String(idDoProdutorEmEdicao).replace(/\D/g, "")
      : null;

    const objetoDeDadosParaEnviar = {
      nome: nomeCompleto.toUpperCase().trim(),
      cpf: numeroDoCpf.trim(),
      rua_localidade: ruaOuLocalidade.toUpperCase().trim(),
      bairro: nomeDoBairro.toUpperCase().trim(),
      distrito: nomeDoDistrito.toUpperCase().trim(),
      telefone: numeroDeTelefone.trim(),
      coordenadas: coordenadasGps.trim(),
    };

    const enderecoDaApi = idLimpoParaEnvio
      ? `/api/produtores?id=${idLimpoParaEnvio}`
      : "/api/produtores";

    const metodoHttpNecessario = idLimpoParaEnvio ? "PUT" : "POST";

    try {
      const respostaAcao = await fetch(enderecoDaApi, {
        method: metodoHttpNecessario,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(objetoDeDadosParaEnviar),
      });

      if (respostaAcao.ok) {
        alert(
          idLimpoParaEnvio
            ? "Cadastro atualizado com sucesso!"
            : "Produtor cadastrado com sucesso!",
        );
        setModalFormularioEstaAberto(false);
        buscarProdutoresNoBancoDeDados();
      } else {
        const dadosDoErro = await respostaAcao.json();
        alert(
          `Não foi possível salvar: ${dadosDoErro.erro || "Verifique os dados informados."}`,
        );
      }
    } catch (erroDeRede) {
      alert("Falha de conexão com o banco de dados local.");
    }
  }

  if (!estaMontado) return null;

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
            onClick={prepararParaCadastrarNovo}
            className="px-8 py-5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-xl active:scale-95"
          >
            Novo Cadastro
          </button>
        </header>

        {/* BARRA DE PESQUISA */}
        <div className="relative mb-8">
          <input
            type="text"
            value={termoDePesquisa}
            onChange={(eventoInput) =>
              setTermoDePesquisa(eventoInput.target.value)
            }
            placeholder="PESQUISAR POR NOME OU CPF..."
            className="w-full px-8 py-6 bg-white border border-slate-200 rounded-[2.5rem] outline-none focus:border-emerald-500 transition-all text-[11px] font-black tracking-widest text-slate-700 shadow-sm uppercase"
          />
        </div>

        {/* LISTAGEM DE PRODUTORES */}
        <section className="grid grid-cols-1 gap-4">
          {estaCarregandoDados ? (
            <div className="text-center py-20 font-black text-slate-300 uppercase text-[10px] tracking-[0.3em] animate-pulse">
              Sincronizando base de dados física...
            </div>
          ) : produtoresFiltradosPelaBusca.length > 0 ? (
            produtoresFiltradosPelaBusca.map((produtor) => (
              <div
                key={produtor.id}
                className="group bg-white p-6 rounded-[2.8rem] border border-slate-100 flex items-center justify-between hover:border-emerald-200 hover:shadow-2xl transition-all cursor-pointer"
                onClick={() => {
                  setProdutorSelecionadoParaVer(produtor);
                  setModalVisualizacaoEstaAberto(true);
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
                  onClick={(eventoBotao) => {
                    eventoBotao.stopPropagation();
                    prepararParaEditarProdutor(produtor);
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
                Nenhum produtor localizado nesta busca.
              </p>
            </div>
          )}
        </section>

        {/* MODAL PARA FORMULÁRIO DE CADASTRO E EDIÇÃO */}
        {modalFormularioEstaAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-lg overflow-y-auto">
            <div className="bg-white w-full max-w-xl rounded-[3.8rem] shadow-2xl p-12 my-8 animate-in slide-in-from-bottom-12 duration-300">
              <div className="mb-10 text-center">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">
                  {idDoProdutorEmEdicao ? "Atualizar" : "Cadastrar"}
                  <span className="text-emerald-500">.</span>
                </h2>
              </div>

              <form onSubmit={salvarDadosNoFormulario} className="space-y-4">
                <div className="relative">
                  <input
                    required
                    type="text"
                    value={nomeCompleto}
                    onChange={(evento) => setNomeCompleto(evento.target.value)}
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Nome Completo do Produtor
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={numeroDoCpf}
                      onChange={(evento) =>
                        setNumeroDoCpf(aplicarMascaraDeCpf(evento.target.value))
                      }
                      maxLength={14}
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Número do CPF
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={numeroDeTelefone}
                      onChange={(evento) =>
                        setNumeroDeTelefone(evento.target.value)
                      }
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Telefone de Contato
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={nomeDoDistrito}
                      onChange={(evento) =>
                        setNomeDoDistrito(evento.target.value)
                      }
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Distrito Municipal
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={nomeDoBairro}
                      onChange={(evento) =>
                        setNomeDoBairro(evento.target.value)
                      }
                      placeholder=" "
                      className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                    />
                    <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                      Bairro ou Vila
                    </label>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={ruaOuLocalidade}
                    onChange={(evento) =>
                      setRuaOuLocalidade(evento.target.value)
                    }
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold uppercase"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Endereço / Localidade Rural
                  </label>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={coordenadasGps}
                    onChange={(evento) =>
                      setCoordenadasGps(evento.target.value)
                    }
                    placeholder=" "
                    className="peer w-full px-8 pt-8 pb-3 bg-slate-50 rounded-[2rem] outline-none focus:bg-white border-2 border-transparent focus:border-emerald-500 transition-all text-sm font-bold"
                  />
                  <label className="absolute left-8 top-6 text-slate-400 text-[10px] font-black uppercase tracking-widest transition-all peer-focus:top-3 peer-focus:text-emerald-500 pointer-events-none">
                    Coordenadas Geográficas (GPS)
                  </label>
                </div>

                <div className="flex flex-col gap-3 mt-8">
                  <button
                    type="submit"
                    className="w-full py-6 bg-emerald-600 text-white rounded-[2.2rem] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl hover:bg-slate-900 transition-all"
                  >
                    {idDoProdutorEmEdicao
                      ? "Confirmar Alterações"
                      : "Finalizar Cadastro"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFormularioEstaAberto(false)}
                    className="w-full py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-red-500 transition-colors"
                  >
                    Descartar e Fechar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL DE VISUALIZAÇÃO DETALHADA (FICHA CADASTRAL) */}
        {modalVisualizacaoEstaAberto && produtorSelecionadoParaVer && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl p-12 animate-in fade-in zoom-in-95 duration-200">
              <div className="mb-10 text-center">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">
                  Ficha Cadastral Oficial
                </span>
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mt-2">
                  {(produtorSelecionadoParaVer.nome || "").split(" ")[0]}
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
                      {produtorSelecionadoParaVer.cpf || "NÃO INFORMADO"}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                      Telefone
                    </p>
                    <p className="text-xs font-bold text-slate-700">
                      {produtorSelecionadoParaVer.telefone || "NÃO INFORMADO"}
                    </p>
                  </div>
                </div>
                <div className="p-6 bg-slate-50 rounded-[2rem]">
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-1">
                    Endereço Residencial / Rural
                  </p>
                  <p className="text-xs font-bold text-slate-800 uppercase">
                    {produtorSelecionadoParaVer.rua_localidade},{" "}
                    {produtorSelecionadoParaVer.bairro} -{" "}
                    {produtorSelecionadoParaVer.distrito}
                  </p>
                </div>
                {produtorSelecionadoParaVer.coordenadas && (
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <p className="text-[9px] font-black text-emerald-600 uppercase mb-1">
                      Coordenadas de Acesso (GPS)
                    </p>
                    <p className="text-xs font-mono font-bold text-emerald-800">
                      {produtorSelecionadoParaVer.coordenadas}
                    </p>
                  </div>
                )}
              </div>
              <div className="flex gap-4 mt-10">
                <button
                  onClick={() =>
                    prepararParaEditarProdutor(produtorSelecionadoParaVer)
                  }
                  className="flex-1 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all"
                >
                  Editar Dados
                </button>
                <button
                  onClick={() =>
                    processarExclusaoDeProdutor(
                      produtorSelecionadoParaVer.id,
                      produtorSelecionadoParaVer.nome,
                    )
                  }
                  className="px-8 py-5 bg-red-50 text-red-500 rounded-[2rem] font-black text-[10px] uppercase tracking-widest hover:bg-red-100 transition-all"
                >
                  Excluir
                </button>
              </div>
              <button
                onClick={() => setModalVisualizacaoEstaAberto(false)}
                className="w-full mt-6 text-[10px] font-black text-slate-300 uppercase tracking-widest hover:text-slate-500 transition-colors"
              >
                Fechar Ficha
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
