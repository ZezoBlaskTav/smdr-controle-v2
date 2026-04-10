import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * CONFIGURAÇÃO DA CONEXÃO COM O BANCO DE DADOS POSTGRESQL
 * O Pool de conexões é utilizado para garantir a estabilidade do servidor físico da Secretaria.
 */
const poolDeConexaoSdrCamaqua = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Substitua pela senha configurada no seu pgAdmin 4
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * 1. FUNÇÃO GET: Recupera a lista completa de Ordens de Serviço (O.S.).
 * Realiza um JOIN com a tabela de produtores para garantir que as coordenadas
 * e localizações estejam sempre atualizadas conforme o cadastro mais recente.
 */
export async function GET() {
  try {
    const instrucaoSqlDeBusca = `
      SELECT 
        os.id, 
        os.nome_produtor, 
        os.nome_maquina, 
        os.nome_da_atividade, 
        os.status, 
        os.data_abertura, 
        os.data_conclusao,
        os.caminho_anexo_pdf, 
        os.caminho_ficha_assinada,
        os.horimetro_inicial,
        os.horimetro_final,
        os.total_horas,
        os.possui_ipm,
        -- O COALESCE garante que se o produtor tiver dados novos no cadastro, estes prevaleçam
        COALESCE(p.rua_localidade, os.localidade_produtor) as localidade_produtor,
        COALESCE(p.bairro, os.bairro_produtor) as bairro_produtor,
        COALESCE(p.coordenadas, os.coordenadas_produtor) as coordenadas_produtor
      FROM ordens_servico os
      LEFT JOIN produtores p ON os.produtor_id = p.id
      ORDER BY 
        CASE 
          WHEN TRIM(UPPER(os.status)) = 'EM ANDAMENTO' THEN 1 
          ELSE 2 
        END, 
        os.data_abertura DESC, 
        os.id DESC
    `;

    const resultadoDaConsultaNoBanco =
      await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeBusca);

    // Retorna os registros encontrados para o Dashboard e para o Histórico
    return NextResponse.json(resultadoDaConsultaNoBanco.rows);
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
 * 2. FUNÇÃO POST: Registra uma Nova Ordem de Serviço (O.S.) no sistema.
 * Esta função é responsável por receber os dados do formulário de abertura e gravar no banco físico.
 */
export async function POST(requisicaoDeDados: Request) {
  try {
    const dadosRecebidosParaNovaOs = await requisicaoDeDados.json();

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
    } = dadosRecebidosParaOs;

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

    // Tratamento para evitar falhas de formatação nas coordenadas de GPS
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

    const resultadoDaOperacaoNoBanco = await poolDeConexaoSdrCamaqua.query(
      instrucaoSqlDeInsercao,
      valoresParaGravarNoBanco,
    );

    return NextResponse.json(
      {
        sucesso: true,
        identificador: resultadoDaOperacaoNoBanco.rows[0].id,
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
 * 3. FUNÇÃO DELETE: Remove permanentemente uma Ordem de Serviço do banco de dados.
 */
export async function DELETE(requisicaoDeExclusao: Request) {
  try {
    const { searchParams } = new URL(requisicaoDeExclusao.url);
    const identificadorParaExcluir = searchParams.get("id");

    if (!identificadorParaExcluir) {
      return NextResponse.json(
        { erro: "O identificador (ID) não foi fornecido para a exclusão." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeExclusao = "DELETE FROM ordens_servico WHERE id = $1";

    await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeExclusao, [
      identificadorParaExcluir,
    ]);

    return NextResponse.json({
      sucesso: true,
      mensagem: "O registro foi removido com sucesso do banco de dados físico.",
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
