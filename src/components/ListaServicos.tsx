"use client";
import { useState } from "react";

export function ListaServicos({ servicos }: { servicos: any[] }) {
  const [produtorSelecionado, setProdutorSelecionado] = useState<any>(null);

  return (
    <>
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">Produtor</th>
            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">Localidade</th>
            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase text-center">Status</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-200">
          {servicos.map((os) => (
            <tr 
              key={os.id} 
              onClick={() => setProdutorSelecionado(os)}
              className="hover:bg-blue-50 cursor-pointer transition-colors"
            >
              <td className="px-6 py-4 font-semibold text-slate-700">{os.nome_produtor}</td>
              <td className="px-6 py-4 text-slate-600">{os.localidade}</td>
              <td className="px-6 py-4 text-center">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">
                  {os.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* CARD DE DETALHES (MODAL) */}
      {produtorSelecionado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <button 
              onClick={() => setProdutorSelecionado(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-slate-800 mb-4">Dados do Produtor</h2>
            <div className="space-y-3">
              <p><strong>Nome:</strong> {produtorSelecionado.nome_produtor}</p>
              <p><strong>Localidade:</strong> {produtorSelecionado.localidade}</p>
              <p><strong>Serviço Atual:</strong> {produtorSelecionado.tipo_servico}</p>
              <p><strong>Data da Solicitação:</strong> {new Date(produtorSelecionado.data_solicitacao).toLocaleDateString('pt-BR')}</p>
            </div>
            <button 
              onClick={() => setProdutorSelecionado(null)}
              className="mt-6 w-full bg-slate-800 text-white py-2 rounded-lg"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}