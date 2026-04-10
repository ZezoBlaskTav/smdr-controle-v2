import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * CONFIGURAÇÃO DE CONEXÃO COM O BANCO DE DADOS POSTGRESQL
 * Utiliza o driver 'pg' para conectar ao banco de dados físico local.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de manter sua senha configurada corretamente
  port: 5432,
});

/**
 * FUNÇÃO GET: Recupera a lista de todos os produtores rurais.
 * Retorna os registros ordenados alfabeticamente pelo nome.
 */
export async function GET() {
  try {
    const consultaSqlParaListagem =
      "SELECT * FROM produtores ORDER BY nome ASC";
    const resultadoDaConsulta = await poolDeConexaoComPostgresLocal.query(
      consultaSqlParaListagem,
    );

    return NextResponse.json(resultadoDaConsulta.rows);
  } catch (erroDuranteLeitura) {
    console.error(
      "Erro ao buscar produtores no banco físico:",
      erroDuranteLeitura,
    );
    return NextResponse.json(
      { erro: "Falha ao sincronizar lista de produtores." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO POST: Realiza o cadastro de um novo produtor rural.
 * Inclui o tratamento para evitar CPFs duplicados.
 */
export async function POST(requisicaoDeCadastro: Request) {
  try {
    const dadosRecebidosNoCorpo = await requisicaoDeCadastro.json();
    const {
      nome,
      cpf,
      rua_localidade,
      bairro,
      distrito,
      coordenadas,
      telefone,
    } = dadosRecebidosNoCorpo;

    const comandoSqlInserir = `
      INSERT INTO produtores (nome, cpf, rua_localidade, bairro, distrito, coordenadas, telefone)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;

    const valoresParaInsercao = [
      nome.toUpperCase(),
      cpf,
      rua_localidade.toUpperCase(),
      bairro.toUpperCase(),
      distrito.toUpperCase(),
      coordenadas,
      telefone,
    ];

    const resultadoInsercao = await poolDeConexaoComPostgresLocal.query(
      comandoSqlInserir,
      valoresParaInsercao,
    );

    return NextResponse.json(
      { sucesso: true, id: resultadoInsercao.rows[0].id },
      { status: 201 },
    );
  } catch (erroNoCadastro: any) {
    // Código de erro 23505 indica violação de chave única (CPF já existente)
    if (erroNoCadastro.code === "23505") {
      return NextResponse.json(
        { erro: "ESTE CPF JÁ ESTÁ VINCULADO A OUTRO PRODUTOR NO SISTEMA." },
        { status: 400 },
      );
    }

    console.error("Erro interno ao inserir produtor:", erroNoCadastro.message);
    return NextResponse.json(
      { erro: "Falha ao gravar os dados no banco de dados físico." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO PUT: Atualiza os dados de um produtor rural existente.
 * Realiza a limpeza do ID recebido via URL para garantir integridade.
 */
export async function PUT(requisicaoDeAtualizacao: Request) {
  try {
    const objetoUrl = new URL(requisicaoDeAtualizacao.url);
    const idBruto = objetoUrl.searchParams.get("id");

    if (!idBruto) {
      return NextResponse.json(
        { erro: "O identificador (ID) não foi localizado." },
        { status: 400 },
      );
    }

    // Limpeza de segurança: Remove qualquer caractere que não seja número (ex: remove o ":1")
    const idIdentificadoLimpo = idBruto.replace(/\D/g, "");

    const dadosParaAtualizar = await requisicaoDeAtualizacao.json();
    const {
      nome,
      cpf,
      rua_localidade,
      bairro,
      distrito,
      coordenadas,
      telefone,
    } = dadosParaAtualizar;

    const comandoSqlAtualizar = `
      UPDATE produtores 
      SET nome = $1, cpf = $2, rua_localidade = $3, bairro = $4, distrito = $5, coordenadas = $6, telefone = $7
      WHERE id = $8
    `;

    const valoresParaAtualizacao = [
      nome.toUpperCase(),
      cpf,
      rua_localidade.toUpperCase(),
      bairro.toUpperCase(),
      distrito.toUpperCase(),
      coordenadas,
      telefone,
      idIdentificadoLimpo,
    ];

    await poolDeConexaoComPostgresLocal.query(
      comandoSqlAtualizar,
      valoresParaAtualizacao,
    );

    return NextResponse.json({
      sucesso: true,
      mensagem: "O cadastro foi atualizado com sucesso!",
    });
  } catch (erroNaAtualizacao: any) {
    if (erroNaAtualizacao.code === "23505") {
      return NextResponse.json(
        { erro: "CONFLITO: O CPF INFORMADO JÁ PERTENCE A OUTRO CADASTRO." },
        { status: 400 },
      );
    }

    console.error(
      "Erro crítico na atualização de produtor:",
      erroNaAtualizacao.message,
    );
    return NextResponse.json(
      { erro: "Erro ao processar a atualização no servidor local." },
      { status: 500 },
    );
  }
}

/**
 * FUNÇÃO DELETE: Remove o registro de um produtor do banco de dados.
 */
export async function DELETE(requisicaoDeRemocao: Request) {
  try {
    const objetoUrlDeRemocao = new URL(requisicaoDeRemocao.url);
    const idParaRemover = objetoUrlDeRemocao.searchParams.get("id");

    if (!idParaRemover) {
      return NextResponse.json(
        { erro: "ID para exclusão não foi informado." },
        { status: 400 },
      );
    }

    // Limpeza de segurança no ID de exclusão
    const idParaRemoverLimpo = idParaRemover.replace(/\D/g, "");

    await poolDeConexaoComPostgresLocal.query(
      "DELETE FROM produtores WHERE id = $1",
      [idParaRemoverLimpo],
    );

    return NextResponse.json({
      sucesso: true,
      mensagem: "Registro removido do sistema.",
    });
  } catch (erroNaExclusao: any) {
    console.error("Erro ao excluir produtor:", erroNaExclusao.message);
    return NextResponse.json(
      {
        erro: "Não foi possível excluir: Verifique se existem ordens de serviço vinculadas a este produtor.",
      },
      { status: 500 },
    );
  }
}
