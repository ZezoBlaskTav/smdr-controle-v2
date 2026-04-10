import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * CONFIGURAÇÃO DA CONEXÃO COM O BANCO DE DADOS POSTGRESQL
 * O Pool gerencia as conexões com o servidor físico da Secretaria Municipal de Desenvolvimento Rural.
 */
const poolDeConexaoSdrCamaqua = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de inserir a senha correta do seu pgAdmin 4
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * 1. FUNÇÃO GET: Recupera a lista completa de Ordens de Serviço para o Dashboard e Histórico.
 * Realiza um JOIN com a tabela de produtores para garantir dados de localização atualizados.
 */
export async function GET() {
  try {
    const instrucaoSqlDeBusca = `
      SELECT 
        ordens_servico.*,
        COALESCE(produtores.rua_localidade, ordens_servico.localidade_produtor) as localidade_produtor,
        COALESCE(produtores.bairro, ordens_servico.bairro_produtor) as bairro_produtor,
        COALESCE(produtores.coordenadas, ordens_servico.coordenadas_produtor) as coordenadas_produtor
      FROM ordens_servico
      LEFT JOIN produtores ON ordens_servico.produtor_id = produtores.id
      ORDER BY 
        CASE 
          WHEN TRIM(UPPER(ordens_servico.status)) = 'EM ANDAMENTO' THEN 1 
          ELSE 2 
        END, 
        ordens_servico.data_abertura DESC
    `;

    const resultadoDaConsulta =
      await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeBusca);

    // Retorna a lista de registros para os componentes da interface
    return NextResponse.json(resultadoDaConsulta.rows);
  } catch (erroDeLeituraNoBanco: any) {
    console.error(
      "ERRO AO BUSCAR ORDENS DE SERVIÇO NO POSTGRESQL:",
      erroDeLeituraNoBanco.message,
    );

    return NextResponse.json(
      {
        erro: "Falha técnica ao carregar a lista de serviços do servidor local.",
        detalhes: erroDeLeituraNoBanco.message,
      },
      { status: 500 },
    );
  }
}

/**
 * 2. FUNÇÃO POST: Registra uma Nova Ordem de Serviço (O.S.) no banco de dados.
 * Esta função corrige o erro 404 ao tentar salvar um novo atendimento.
 */
export async function POST(requisicaoDeDados: Request) {
  try {
    const dadosRecebidosParaNovaOrdem = await requisicaoDeDados.json();

    const {
      produtor_id,
      nome_produtor,
      bairro_produtor,
      localidade_produtor,
      coordenadas_produtor,
      distrito,
      maquina_id,
      nome_maquina,
      servico_id,
      nome_da_atividade,
      descricao,
      caminho_anexo_pdf,
      possui_ipm,
    } = dadosRecebidosParaNovaOrdem;

    const instrucaoSqlDeInsercao = `
      INSERT INTO ordens_servico (
        produtor_id, 
        nome_produtor, 
        bairro_produtor, 
        localidade_produtor, 
        coordenadas_produtor, 
        distrito, 
        maquina_id, 
        nome_maquina, 
        servico_id, 
        nome_da_atividade, 
        descricao, 
        status, 
        data_abertura, 
        caminho_anexo_pdf, 
        possui_ipm
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'EM ANDAMENTO', NOW(), $12, $13) 
      RETURNING id
    `;

    // Limpeza das coordenadas de GPS para evitar erros de formatação
    const coordenadasTratadas =
      coordenadas_produtor && coordenadas_produtor.trim() !== "-"
        ? coordenadas_produtor.trim()
        : null;

    const valoresParaGravarNoBanco = [
      produtor_id,
      String(nome_produtor || "")
        .trim()
        .toUpperCase(),
      bairro_produtor ? String(bairro_produtor).trim().toUpperCase() : null,
      localidade_produtor
        ? String(localidade_produtor).trim().toUpperCase()
        : null,
      coordenadasTratadas,
      distrito,
      maquina_id,
      String(nome_maquina || "")
        .trim()
        .toUpperCase(),
      servico_id,
      String(nome_da_atividade || "")
        .trim()
        .toUpperCase(),
      descricao,
      caminho_anexo_pdf,
      possui_ipm || false,
    ];

    const resultadoDaOperacao = await poolDeConexaoSdrCamaqua.query(
      instrucaoSqlDeInsercao,
      valoresParaGravarNoBanco,
    );

    return NextResponse.json(
      {
        sucesso: true,
        identificador: resultadoDaOperacao.rows[0].id,
      },
      { status: 201 },
    );
  } catch (erroDeGravacaoNoBanco: any) {
    console.error(
      "ERRO AO SALVAR ORDEM DE SERVIÇO NO POSTGRESQL:",
      erroDeGravacaoNoBanco.message,
    );

    return NextResponse.json(
      {
        erro: "Falha ao registrar a Ordem de Serviço no servidor da Secretaria.",
        detalhes: erroDeGravacaoNoBanco.message,
      },
      { status: 500 },
    );
  }
}

/**
 * 3. FUNÇÃO DELETE: Remove permanentemente uma Ordem de Serviço do servidor físico.
 */
export async function DELETE(requisicaoDeExclusao: Request) {
  try {
    const { searchParams } = new URL(requisicaoDeExclusao.url);
    const identificadorParaRemover = searchParams.get("id");

    if (!identificadorParaRemover) {
      return NextResponse.json(
        { erro: "O identificador da O.S. não foi fornecido." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeExclusao = "DELETE FROM ordens_servico WHERE id = $1";

    await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeExclusao, [
      identificadorParaRemover,
    ]);

    return NextResponse.json({
      sucesso: true,
      mensagem: "O registro foi removido com sucesso do banco de dados local.",
    });
  } catch (erroDeExclusaoNoBanco: any) {
    console.error(
      "ERRO AO EXCLUIR ORDEM DE SERVIÇO:",
      erroDeExclusaoNoBanco.message,
    );

    return NextResponse.json(
      { erro: "Falha técnica ao tentar excluir o registro do servidor local." },
      { status: 500 },
    );
  }
}
