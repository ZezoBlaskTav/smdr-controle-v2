import { NextResponse } from "next/server";
import { Pool } from "pg";

const poolDeConexaoSdrCamaqua = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de que a senha está correta
  port: 5432,
});

export async function GET() {
  try {
    const instrucaoSqlDeBusca = `
      SELECT 
        os.*, 
        m.operador as nome_operador,
        COALESCE(p.rua_localidade, os.localidade_produtor) as localidade_produtor,
        COALESCE(p.bairro, os.bairro_produtor) as bairro_produtor,
        COALESCE(p.coordenadas, os.coordenadas_produtor) as coordenadas_produtor
      FROM ordens_servico os
      LEFT JOIN produtores p ON os.produtor_id = p.id
      -- JOIN MAIS ROBUSTO: Tenta ligar pelo ID ou pelo Nome da Máquina
      LEFT JOIN maquinas m ON (os.maquina_id = m.id OR os.nome_maquina = m.nome)
      ORDER BY os.id DESC
    `;

    const resultado = await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeBusca);
    return NextResponse.json(resultado.rows);
  } catch (error: any) {
    console.error("ERRO SQL:", error.message);
    return NextResponse.json({ erro: error.message }, { status: 500 });
  }
}

// ... manter as funções POST e DELETE como estavam
