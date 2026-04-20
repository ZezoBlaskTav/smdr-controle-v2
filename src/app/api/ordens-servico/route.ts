import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * CONFIGURAÇÃO DA CONEXÃO COM O BANCO DE DADOS POSTGRESQL - SMDR CAMAQUÃ
 */
const poolDeConexaoSdrCamaqua = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Certifique-se de usar a senha real do seu pgAdmin
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * 1. FUNÇÃO GET: Recupera a lista de O.S. vinculando os dados cadastrais do produtor.
 * Ajustada para puxar RG, CPF, Talão e Telefone para o Contrato Jurídico.
 */
export async function GET() {
  try {
    const instrucaoSqlDeBusca = `
      SELECT 
        os.*, 
        p.rg, 
        p.cpf, 
        p.talao_produtor, 
        p.telefone,
        p.distrito as distrito_produtor,
        m.operador as nome_operador,
        COALESCE(p.rua_localidade, os.localidade_produtor) as localidade_produtor,
        COALESCE(p.bairro, os.bairro_produtor) as bairro_produtor,
        COALESCE(p.coordenadas, os.coordenadas_produtor) as coordenadas_produtor
      FROM ordens_servico os
      LEFT JOIN produtores p ON os.produtor_id = p.id
      LEFT JOIN maquinas m ON (os.maquina_id = m.id OR os.nome_maquina = m.nome)
      ORDER BY 
        CASE 
          WHEN TRIM(UPPER(os.status)) = 'EM ANDAMENTO' THEN 1 
          ELSE 2 
        END, 
        os.data_abertura DESC, 
        os.id DESC
    `;

    const resultadoDaConsultaNoBanco = await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeBusca);
    return NextResponse.json(resultadoDaConsultaNoBanco.rows);
  } catch (erroDeLeituraNoBanco: any) {
    console.error("ERRO AO BUSCAR DADOS NO POSTGRESQL:", erroDeLeituraNoBanco.message);
    return NextResponse.json(
      { erro: "Falha técnica ao carregar dados para o contrato ou dashboard." },
      { status: 500 }
    );
  }
}

/**
 * 2. FUNÇÃO POST: Grava a nova O.S. no banco de dados físico.
 */
export async function POST(requisicaoDeDados: Request) {
  try {
    const dadosRecebidosParaOs = await requisicaoDeDados.json();

    const {
      produtor_id,
      nome_produtor,
      localidade_produtor,
      coordenadas_produtor,
      distrito,
      maquina_id,
      nome_maquina,
      servico_id,
      nome_da_atividade,
      descricao,
      horas_contratadas,
      possui_ipm,
    } = dadosRecebidosParaOs;

    const instrucaoSqlDeInsercao = `
      INSERT INTO ordens_servico (
        produtor_id, 
        nome_produtor, 
        localidade_produtor, 
        coordenadas_produtor, 
        distrito, 
        maquina_id, 
        nome_maquina, 
        servico_id, 
        nome_da_atividade, 
        descricao, 
        horas_contratadas,
        status, 
        data_abertura, 
        possui_ipm
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'EM ANDAMENTO', NOW(), $12) 
      RETURNING id
    `;

    const valoresParaGravarNoBanco = [
      produtor_id,
      String(nome_produtor || "").trim().toUpperCase(),
      localidade_produtor ? String(localidade_produtor).trim().toUpperCase() : null,
      coordenadas_produtor,
      distrito,
      maquina_id,
      String(nome_maquina || "").trim().toUpperCase(),
      servico_id,
      String(nome_da_atividade || "").trim().toUpperCase(),
      descricao ? descricao.toUpperCase() : null,
      horas_contratadas || 0,
      possui_ipm || false,
    ];

    const resultadoDaOperacaoNoBanco = await poolDeConexaoSdrCamaqua.query(
      instrucaoSqlDeInsercao,
      valoresParaGravarNoBanco
    );

    return NextResponse.json(
      { sucesso: true, identificador: resultadoDaOperacaoNoBanco.rows[0].id },
      { status: 201 }
    );
  } catch (erroDeGravacaoNoBanco: any) {
    console.error("ERRO AO SALVAR O.S.:", erroDeGravacaoNoBanco.message);
    return NextResponse.json(
      { erro: "Falha ao registrar a Ordem de Serviço no servidor." },
      { status: 500 }
    );
  }
}

/**
 * 3. FUNÇÃO PUT: Permite atualizar os dados de uma O.S. existente.
 */
export async function PUT(requisicaoDeDados: Request) {
  try {
    const dadosParaAtualizar = await requisicaoDeDados.json();
    const {
      id,
      maquina_id,
      nome_maquina,
      servico_id,
      nome_da_atividade,
      descricao,
      horas_contratadas,
    } = dadosParaAtualizar;

    if (!id) {
      return NextResponse.json({ erro: "ID da O.S. não informado." }, { status: 400 });
    }

    const instrucaoSqlDeAtualizacao = `
      UPDATE ordens_servico 
      SET 
        maquina_id = $1,
        nome_maquina = $2,
        servico_id = $3,
        nome_da_atividade = $4,
        descricao = $5,
        horas_contratadas = $6
      WHERE id = $7
    `;

    const valoresParaAtualizar = [
      maquina_id,
      String(nome_maquina || "").trim().toUpperCase(),
      servico_id,
      String(nome_da_atividade || "").trim().toUpperCase(),
      descricao ? String(descricao).trim().toUpperCase() : null,
      horas_contratadas || 0,
      id
    ];

    await poolDeConexaoSdrCamaqua.query(instrucaoSqlDeAtualizacao, valoresParaAtualizar);

    return NextResponse.json({ 
      sucesso: true, 
      mensagem: "ORDEM DE SERVIÇO ATUALIZADA COM SUCESSO NO POSTGRESQL!" 
    });
  } catch (erroDeAtualizacao: any) {
    console.error("ERRO AO ATUALIZAR O.S.:", erroDeAtualizacao.message);
    return NextResponse.json(
      { erro: "Falha técnica ao atualizar a Ordem de Serviço no servidor." },
      { status: 500 }
    );
  }
}

/**
 * 4. FUNÇÃO DELETE: Remove permanentemente uma O.S. do sistema.
 */
export async function DELETE(requisicaoDeExclusao: Request) {
  try {
    const { searchParams } = new URL(requisicaoDeExclusao.url);
    const identificadorParaExcluir = searchParams.get("id");

    if (!identificadorParaExcluir) {
      return NextResponse.json({ erro: "ID não fornecido." }, { status: 400 });
    }

    await poolDeConexaoSdrCamaqua.query(
      "DELETE FROM ordens_servico WHERE id = $1",
      [identificadorParaExcluir]
    );

    return NextResponse.json({ sucesso: true });
  } catch (erroDeExclusaoNoBanco: any) {
    return NextResponse.json(
      { erro: "Erro ao excluir registro no PostgreSQL." },
      { status: 500 }
    );
  }
}