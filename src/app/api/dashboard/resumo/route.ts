import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * Configuração da conexão com o banco de dados físico PostgreSQL.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Use a sua senha do pgAdmin
  port: 5432,
});

export async function GET() {
  try {
    // 1. Conta o total de produtores
    const consultaProdutores = await poolDeConexaoComPostgresLocal.query(
      "SELECT COUNT(*) as total FROM produtores",
    );

    // 2. Conta máquinas (exemplo: as que não estão em manutenção)
    const consultaMaquinas = await poolDeConexaoComPostgresLocal.query(
      "SELECT COUNT(*) as total FROM maquinas WHERE status = 'ATIVO'",
    );

    // 3. Conta ordens de serviço ativas (se a tabela existir)
    const consultaServicos = await poolDeConexaoComPostgresLocal.query(
      "SELECT COUNT(*) as total FROM ordens_servico WHERE status = 'EM ANDAMENTO'",
    );

    return NextResponse.json({
      totalProdutores: consultaProdutores.rows[0].total,
      maquinasAtivas: consultaMaquinas.rows[0].total,
      servicosAtivos: consultaServicos.rows[0].total,
    });
  } catch (erro: any) {
    console.error("ERRO AO GERAR RESUMO DO DASHBOARD:", erro.message);
    return NextResponse.json({
      totalProdutores: 0,
      maquinasAtivas: 0,
      servicosAtivos: 0,
    });
  }
}
