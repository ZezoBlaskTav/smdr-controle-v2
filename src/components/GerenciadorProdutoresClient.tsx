import { turso } from "@/lib/turso";
import Link from "next/link";

/**
 * Página Principal do Sistema SDR-Controle-Servicos.
 * Esta página busca e exibe a lista de Ordens de Serviço (OS) vinculadas aos produtores rurais.
 */
export default async function Home() {
  let ordensServico: any[] = [];

  try {
    /**
     * Realiza um JOIN entre as tabelas para obter o nome do produtor e sua localização.
     * Corrigido: Substituímos 'p.localidade' por 'p.rua_localidade' e 'p.distrito' 
     * para alinhar com a estrutura real da sua tabela 'produtores'.
     */
    const resultado = await turso.execute(`
      SELECT 
        os.id, 
        os.tipo_servico, 
        os.status, 
        os.data_solicitacao,
        p.nome as nome_produtor, 
        p.rua_localidade,
        p.distrito
      FROM ordens_servico os
      JOIN produtores p ON os.produtor_id = p.id
      ORDER BY os.data_solicitacao DESC
    `);
    
    ordensServico = resultado.rows;
  } catch (error) {
    // Exibe o erro no terminal do VS Code/Codespaces para facilitar o diagnóstico
    console.error("Erro ao carregar as Ordens de Serviço do banco Turso:", error);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12 text-slate-900">
      <div className="max-w-7xl mx-auto">
        
        {/* Cabeçalho da Página com Navegação */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black text-slate-800 tracking-tighter">
              SDR Controle
            </h1>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-1">
              Secretaria Municipal de Desenvolvimento Rural - Camaquã/RS
            </p>
          </div>

          <nav className="flex gap-4">
            <Link 
              href="/cadastro/produtores"
              className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            >
              Gerenciar Produtores
            </Link>
            <button className="px-6 py-3 bg-green-700 text-white rounded-2xl font-bold hover:bg-green-800 transition-all shadow-lg shadow-green-900/20 active:scale-95">
              Nova Ordem de Serviço
            </button>
          </nav>
        </header>

        {/* Seção da Tabela de Dados */}
        <section className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-10 py-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-lg font-black text-slate-800">Serviços em Andamento</h2>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Total de Registros: {ordensServico.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50/30">
                <tr>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocolo</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Produtor</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo de Serviço</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Localização</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {ordensServico.length > 0 ? (
                  ordensServico.map((ordem) => (
                    <tr key={String(ordem.id)} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5 text-sm font-mono text-slate-400">
                        #{String(ordem.id).padStart(4, '0')}
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-slate-800">
                        {String(ordem.nome_produtor)}
                      </td>
                      <td className="px-8 py-5 text-sm text-slate-600 italic">
                        {String(ordem.tipo_servico)}
                      </td>
                      <td className="px-8 py-5 text-sm text-slate-500">
                        {String(ordem.rua_localidade)} - {String(ordem.distrito)}
                      </td>
                      <td className="px-8 py-5">
                        <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                          String(ordem.status) === 'Concluído' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {String(ordem.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-8 py-24 text-center">
                      <p className="text-slate-400 font-medium text-sm">
                        Nenhum registro de serviço encontrado no banco de dados.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}