import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * Configuração da conexão com o banco de dados físico PostgreSQL da Secretaria.
 * O Pool gerencia o limite de conexões simultâneas para manter a estabilidade do sistema local.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de inserir a senha do seu pgAdmin 4 aqui
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * 1. FUNÇÃO GET: Recupera a lista completa de Ordens de Serviço.
 * ALTERAÇÃO: Realiza um JOIN com a tabela de produtores para trazer as coordenadas
 * e localizações atualizadas em tempo real, corrigindo dados antigos.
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
        os.caminho_anexo_pdf, 
        os.possui_ipm,
        -- COALESCE prioriza o dado atualizado do cadastro (tabela produtores)
        -- Caso o produtor tenha sido excluído ou não tenha dado, mantém o que foi gravado na O.S.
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
      await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeBusca);

    // Retorna os dados para o Dashboard processar
    return NextResponse.json(resultadoDaConsultaNoBanco.rows);
  } catch (erroDeLeituraNoBanco: any) {
    console.error(
      "ERRO AO BUSCAR ORDENS DE SERVIÇO NO POSTGRES:",
      erroDeLeituraNoBanco.message,
    );

    return NextResponse.json(
      {
        erro: "Falha ao carregar a lista de serviços do banco físico.",
        detalhes: erroDeLeituraNoBanco.message,
      },
      { status: 500 },
    );
  }
}

/**
 * 2. FUNÇÃO POST: Registra uma nova Ordem de Serviço (O.S.) no banco de dados.
 */
export async function POST(requisicao: Request) {
  try {
    const dadosRecebidosDoFormulario = await requisicao.json();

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
    } = dadosRecebidosDoFormulario;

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

    // Tratamento para evitar o erro "No number after minus sign" no GPS
    const gpsTratado =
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
      gpsTratado,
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

    const resultadoDaOperacaoNoBanco =
      await poolDeConexaoComPostgresLocal.query(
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
      "ERRO AO SALVAR O.S. NO POSTGRES:",
      erroDeGravacaoNoBanco.message,
    );

    return NextResponse.json(
      {
        erro: "Falha ao registrar Ordem de Serviço no servidor local.",
        detalhes: erroDeGravacaoNoBanco.message,
      },
      { status: 500 },
    );
  }
}

/**
 * 3. FUNÇÃO PATCH: Atualiza o status de uma Ordem de Serviço para 'CONCLUÍDO'.
 */
export async function PATCH(requisicao: Request) {
  try {
    const dadosParaAtualizacao = await requisicao.json();
    const { id } = dadosParaAtualizacao;

    if (!id) {
      return NextResponse.json(
        { erro: "O identificador da O.S. não foi fornecido." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeConclusao = `
      UPDATE ordens_servico 
      SET status = 'CONCLUÍDO' 
      WHERE id = $1
    `;

    await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeConclusao, [id]);

    return NextResponse.json({
      sucesso: true,
      mensagem: "Serviço finalizado com sucesso no banco de dados!",
    });
  } catch (erroDeAtualizacaoNoBanco: any) {
    console.error("ERRO AO FINALIZAR O.S.:", erroDeAtualizacaoNoBanco.message);

    return NextResponse.json(
      { erro: "Falha ao atualizar o status do serviço." },
      { status: 500 },
    );
  }
}

/**
 * 4. FUNÇÃO DELETE: Remove permanentemente uma Ordem de Serviço.
 */
export async function DELETE(requisicao: Request) {
  try {
    const { searchParams } = new URL(requisicao.url);
    const identificadorParaExclusao = searchParams.get("id");

    if (!identificadorParaExclusao) {
      return NextResponse.json(
        { erro: "ID não fornecido para exclusão." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeExclusao = "DELETE FROM ordens_servico WHERE id = $1";

    await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeExclusao, [
      identificadorParaExclusao,
    ]);

    return NextResponse.json({
      sucesso: true,
      mensagem: "Removido com sucesso.",
    });
  } catch (erroDeExclusaoNoBanco: any) {
    console.error("ERRO AO EXCLUIR O.S.:", erroDeExclusaoNoBanco.message);

    return NextResponse.json(
      { erro: "Falha técnica ao excluir o registro do servidor local." },
      { status: 500 },
    );
  }
}
