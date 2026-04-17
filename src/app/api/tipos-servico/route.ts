import { NextResponse } from "next/server";
import { Pool } from "pg";

const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // substitua pela senha do seu pgAdmin 4
  port: 5432,
});

/**
 * BUSCAR SERVIÇOS
 */
export async function GET() {
  try {
    const consultaSql = "SELECT * FROM tipos_servico ORDER BY nome_servico ASC";
    const resultado = await poolDeConexaoComPostgresLocal.query(consultaSql);
    return NextResponse.json(resultado.rows);
  } catch (erro: any) {
    return NextResponse.json({ erro: erro.message }, { status: 500 });
  }
}

/**
 * CADASTRAR NOVO SERVIÇO
 */
export async function POST(requisicao: Request) {
  try {
    const dados = await requisicao.json();
    const { nome_servico, unidade_medida, valor_hora } = dados;

    const instrucaoSql = `
      INSERT INTO tipos_servico (nome_servico, unidade_medida, valor_hora, ativo)
      VALUES ($1, $2, $3, 1)
      RETURNING id
    `;

    const valores = [nome_servico, unidade_medida, valor_hora];
    const resultado = await poolDeConexaoComPostgresLocal.query(
      instrucaoSql,
      valores,
    );

    return NextResponse.json(
      { sucesso: true, id: resultado.rows[0].id },
      { status: 201 },
    );
  } catch (erro: any) {
    return NextResponse.json({ erro: erro.message }, { status: 500 });
  }
}

/**
 * ATUALIZAR SERVIÇO (Resolve o erro 405 do PUT)
 */
export async function PUT(requisicao: Request) {
  try {
    const url = new URL(requisicao.url);
    const id = url.searchParams.get("id");
    const dados = await requisicao.json();
    const { nome_servico, unidade_medida, valor_hora } = dados;

    const instrucaoSql = `
      UPDATE tipos_servico 
      SET nome_servico = $1, unidade_medida = $2, valor_hora = $3
      WHERE id = $4
    `;

    await poolDeConexaoComPostgresLocal.query(instrucaoSql, [
      nome_servico,
      unidade_medida,
      valor_hora,
      id,
    ]);

    return NextResponse.json({ sucesso: true });
  } catch (erro: any) {
    return NextResponse.json({ erro: erro.message }, { status: 500 });
  }
}

/**
 * EXCLUIR SERVIÇO (Resolve o erro 405 do DELETE)
 */
export async function DELETE(requisicao: Request) {
  try {
    const url = new URL(requisicao.url);
    const id = url.searchParams.get("id");

    await poolDeConexaoComPostgresLocal.query(
      "DELETE FROM tipos_servico WHERE id = $1",
      [id],
    );

    return NextResponse.json({ sucesso: true });
  } catch (erro: any) {
    // Se o serviço estiver em uso em uma OS, o banco bloqueia
    if (erro.code === "23503") {
      return NextResponse.json(
        {
          erro: "Este serviço não pode ser excluído pois está em uso em uma O.S.",
        },
        { status: 400 },
      );
    }
    return NextResponse.json({ erro: erro.message }, { status: 500 });
  }
}
