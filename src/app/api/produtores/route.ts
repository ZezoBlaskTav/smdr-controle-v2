import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * CONFIGURAÇÃO DE CONEXÃO COM O BANCO DE DADOS POSTGRESQL
 * Utiliza o driver 'pg' para conectar ao banco de dados físico local da SMDR.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de manter sua senha configurada corretamente
  port: 5432,
});

/**
 * 1. FUNÇÃO GET: Recupera a lista de todos os produtores rurais.
 * Retorna todos os campos (incluindo os novos RG e Talão) ordenados pelo nome.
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
 * 2. FUNÇÃO POST: Realiza o cadastro de um novo produtor rural.
 * Agora inclui RG e Talão do Produtor para viabilizar a emissão de contratos.
 */
export async function POST(requisicaoDeCadastro: Request) {
  try {
    const dadosRecebidosNoCorpo = await requisicaoDeCadastro.json();
    const {
      nome,
      cpf,
      rg, // Novo campo
      talao_produtor, // Novo campo
      rua_localidade,
      bairro,
      distrito,
      coordenadas,
      telefone,
    } = dadosRecebidosNoCorpo;

    const comandoSqlInserir = `
      INSERT INTO produtores (
        nome, 
        cpf, 
        rg, 
        talao_produtor, 
        rua_localidade, 
        bairro, 
        distrito, 
        coordenadas, 
        telefone
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `;

    const valoresParaInsercao = [
      nome ? nome.toUpperCase() : "",
      cpf,
      rg,
      talao_produtor ? talao_produtor.toUpperCase() : "",
      rua_localidade ? rua_localidade.toUpperCase() : "",
      bairro ? bairro.toUpperCase() : "",
      distrito ? distrito.toUpperCase() : "",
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
    // Código de erro 23505 indica que o CPF já existe no banco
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
 * 3. FUNÇÃO PUT: Atualiza os dados de um produtor rural existente.
 * Permite corrigir ou adicionar RG e Talão em cadastros antigos.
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

    // Limpeza de segurança para garantir que o ID seja apenas números
    const idIdentificadoLimpo = idBruto.replace(/\D/g, "");

    const dadosParaAtualizar = await requisicaoDeAtualizacao.json();
    const {
      nome,
      cpf,
      rg, // Novo campo
      talao_produtor, // Novo campo
      rua_localidade,
      bairro,
      distrito,
      coordenadas,
      telefone,
    } = dadosParaAtualizar;

    const comandoSqlAtualizar = `
      UPDATE produtores 
      SET 
        nome = $1, 
        cpf = $2, 
        rg = $3, 
        talao_produtor = $4, 
        rua_localidade = $5, 
        bairro = $6, 
        distrito = $7, 
        coordenadas = $8, 
        telefone = $9
      WHERE id = $10
    `;

    const valoresParaAtualizacao = [
      nome ? nome.toUpperCase() : "",
      cpf,
      rg,
      talao_produtor ? talao_produtor.toUpperCase() : "",
      rua_localidade ? rua_localidade.toUpperCase() : "",
      bairro ? bairro.toUpperCase() : "",
      distrito ? distrito.toUpperCase() : "",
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
 * 4. FUNÇÃO DELETE: Remove o registro de um produtor do banco de dados.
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