import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * Configuração da conexão com o banco de dados físico PostgreSQL.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // substitua pela sua senha do pgAdmin 4
  port: 5432,
});

/**
 * FUNÇÃO GET: Lista todos os produtores cadastrados.
 */
export async function GET() {
  try {
    const consultaSql = "SELECT * FROM produtores ORDER BY nome ASC";
    const resultado = await poolDeConexaoComPostgresLocal.query(consultaSql);
    return NextResponse.json(resultado.rows);
  } catch (erro: any) {
    return NextResponse.json(
      { erro: "Falha ao buscar produtores." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO POST: Cadastra um novo produtor.
 * TRATAMENTO: Verifica se o CPF já existe para evitar erro de sistema.
 */
export async function POST(requisicao: Request) {
  try {
    const dados = await requisicao.json();
    const { nome, cpf, rua_localidade, bairro, distrito, coordenadas } = dados;

    const instrucaoSql = `
      INSERT INTO produtores (nome, cpf, rua_localidade, bairro, distrito, coordenadas)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `;

    const valores = [
      nome.toUpperCase(),
      cpf,
      rua_localidade.toUpperCase(),
      bairro.toUpperCase(),
      distrito,
      coordenadas,
    ];

    const resultado = await poolDeConexaoComPostgresLocal.query(
      instrucaoSql,
      valores,
    );
    return NextResponse.json(
      { sucesso: true, id: resultado.rows[0].id },
      { status: 201 },
    );
  } catch (erro: any) {
    // TRATAMENTO DO ERRO DE CPF DUPLICADO (CÓDIGO 23505 DO POSTGRES)
    if (erro.code === "23505") {
      return NextResponse.json(
        { erro: "ATENÇÃO: JÁ EXISTE UM PRODUTOR CADASTRADO COM ESTE CPF." },
        { status: 400 },
      );
    }

    console.error("ERRO AO CADASTRAR PRODUTOR:", erro.message);
    return NextResponse.json(
      { erro: "Erro interno no banco de dados." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO PUT: Atualiza os dados de um produtor existente.
 */
export async function PUT(requisicao: Request) {
  try {
    const url = new URL(requisicao.url);
    const id = url.searchParams.get("id");
    const dados = await requisicao.json();
    const { nome, cpf, rua_localidade, bairro, distrito, coordenadas } = dados;

    if (!id)
      return NextResponse.json({ erro: "ID não fornecido." }, { status: 400 });

    const instrucaoSql = `
      UPDATE produtores 
      SET nome = $1, cpf = $2, rua_localidade = $3, bairro = $4, distrito = $5, coordenadas = $6
      WHERE id = $7
    `;

    const valores = [
      nome.toUpperCase(),
      cpf,
      rua_localidade.toUpperCase(),
      bairro.toUpperCase(),
      distrito,
      coordenadas,
      id,
    ];

    await poolDeConexaoComPostgresLocal.query(instrucaoSql, valores);
    return NextResponse.json({
      sucesso: true,
      mensagem: "Dados atualizados com sucesso!",
    });
  } catch (erro: any) {
    // TRATAMENTO DO ERRO DE CPF DUPLICADO NA ATUALIZAÇÃO
    if (erro.code === "23505") {
      return NextResponse.json(
        { erro: "ESTE CPF JÁ PERTENCE A OUTRO PRODUTOR NO BANCO DE DADOS." },
        { status: 400 },
      );
    }

    console.error("ERRO AO ATUALIZAR PRODUTOR:", erro.message);
    return NextResponse.json(
      { erro: "Falha na atualização do registro." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO DELETE: Remove um produtor.
 */
export async function DELETE(requisicao: Request) {
  try {
    const url = new URL(requisicao.url);
    const id = url.searchParams.get("id");

    if (!id)
      return NextResponse.json({ erro: "ID não fornecido." }, { status: 400 });

    await poolDeConexaoComPostgresLocal.query(
      "DELETE FROM produtores WHERE id = $1",
      [id],
    );
    return NextResponse.json({ sucesso: true, mensagem: "Produtor removido." });
  } catch (erro: any) {
    return NextResponse.json(
      {
        erro: "Erro ao excluir: verifique se este produtor possui O.S. vinculada.",
      },
      { status: 500 },
    );
  }
}
