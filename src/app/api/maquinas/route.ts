import { NextResponse } from "next/server";
import { Pool } from "pg";

/**
 * Configuração da conexão com o banco de dados físico PostgreSQL da Secretaria.
 */
const poolDeConexaoComPostgresLocal = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Insira sua senha do pgAdmin 4
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * 1. FUNÇÃO PARA BUSCAR MÁQUINAS (GET)
 */
export async function GET() {
  try {
    const instrucaoSqlDeBusca = "SELECT * FROM maquinas ORDER BY nome ASC";
    const resultadoDaConsultaNoBanco =
      await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeBusca);
    return NextResponse.json(resultadoDaConsultaNoBanco.rows);
  } catch (erroDeLeituraNoBanco: any) {
    console.error("ERRO AO BUSCAR NO POSTGRES:", erroDeLeituraNoBanco.message);
    return NextResponse.json(
      { erro: "Erro ao carregar máquinas." },
      { status: 500 },
    );
  }
}

/**
 * 2. FUNÇÃO PARA SALVAR NOVA MÁQUINA (POST)
 */
export async function POST(requisicao: Request) {
  try {
    const dadosRecebidosDoFormulario = await requisicao.json();

    const nomeDaMaquina = String(dadosRecebidosDoFormulario.nome || "")
      .trim()
      .toUpperCase();

    const placaOuPrefixo = String(
      dadosRecebidosDoFormulario.placa_prefixo || "",
    )
      .trim()
      .toUpperCase();

    const nomeDoOperador = String(dadosRecebidosDoFormulario.operador || "")
      .trim()
      .toUpperCase();

    const valorInteiroDoHorimetro =
      Math.floor(
        parseFloat(
          String(dadosRecebidosDoFormulario.horimetro_inicial || "0").replace(
            ",",
            ".",
          ),
        ),
      ) || 0;

    const instrucaoSqlDeInsercao = `
      INSERT INTO maquinas (nome, tipo, placa_prefixo, horimetro_inicial, status, operador) 
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
    `;

    const resultadoDaOperacaoNoBanco =
      await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeInsercao, [
        nomeDaMaquina,
        String(dadosRecebidosDoFormulario.tipo || "EQUIPAMENTO").toUpperCase(),
        placaOuPrefixo,
        valorInteiroDoHorimetro,
        "ATIVO",
        nomeDoOperador,
      ]);

    return NextResponse.json(
      { identificador: resultadoDaOperacaoNoBanco.rows[0].id },
      { status: 201 },
    );
  } catch (erroDeGravacaoNoBanco: any) {
    console.error("ERRO AO SALVAR NO POSTGRES:", erroDeGravacaoNoBanco.message);
    return NextResponse.json(
      { erro: "Erro ao gravar no banco." },
      { status: 500 },
    );
  }
}

/**
 * 3. FUNÇÃO PARA ATUALIZAR MÁQUINA (PUT E PATCH)
 */
async function processarAtualizacaoDeMaquina(requisicao: Request) {
  try {
    const { searchParams } = new URL(requisicao.url);
    let identificadorDaMaquina = searchParams.get("id");

    const dadosParaAtualizarNoBanco = await requisicao.json();

    if (!identificadorDaMaquina && dadosParaAtualizarNoBanco.id) {
      identificadorDaMaquina = String(dadosParaAtualizarNoBanco.id);
    }

    if (!identificadorDaMaquina) {
      return NextResponse.json(
        { erro: "O identificador da máquina não foi fornecido." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeAtualizacao = `
      UPDATE maquinas 
      SET nome = $1, tipo = $2, placa_prefixo = $3, horimetro_inicial = $4, status = $5, operador = $6
      WHERE id = $7
    `;

    const valoresParaAtualizarNoBanco = [
      String(dadosParaAtualizarNoBanco.nome || "")
        .trim()
        .toUpperCase(),
      String(dadosParaAtualizarNoBanco.tipo || "EQUIPAMENTO")
        .trim()
        .toUpperCase(),
      String(dadosParaAtualizarNoBanco.placa_prefixo || "")
        .trim()
        .toUpperCase(),
      Math.floor(
        parseFloat(
          String(dadosParaAtualizarNoBanco.horimetro_inicial || "0").replace(
            ",",
            ".",
          ),
        ),
      ) || 0,
      String(dadosParaAtualizarNoBanco.status || "ATIVO")
        .trim()
        .toUpperCase(),
      String(dadosParaAtualizarNoBanco.operador || "")
        .trim()
        .toUpperCase(),
      identificadorDaMaquina,
    ];

    await poolDeConexaoComPostgresLocal.query(
      instrucaoSqlDeAtualizacao,
      valoresParaAtualizarNoBanco,
    );

    return NextResponse.json({
      mensagem: "Dados atualizados com sucesso no servidor local!",
    });
  } catch (erroDeEdicaoNoBanco: any) {
    console.error(
      "ERRO AO ATUALIZAR NO POSTGRES:",
      erroDeEdicaoNoBanco.message,
    );
    return NextResponse.json(
      { erro: "Falha ao atualizar no banco físico." },
      { status: 500 },
    );
  }
}

export const PUT = processarAtualizacaoDeMaquina;
export const PATCH = processarAtualizacaoDeMaquina;

/**
 * 4. FUNÇÃO PARA EXCLUIR MÁQUINA (DELETE)
 */
export async function DELETE(requisicao: Request) {
  try {
    const { searchParams } = new URL(requisicao.url);
    const identificadorParaExclusao = searchParams.get("id");

    if (!identificadorParaExclusao) {
      return NextResponse.json(
        { erro: "O identificador para exclusão não foi enviado." },
        { status: 400 },
      );
    }

    const instrucaoSqlDeExclusao = "DELETE FROM maquinas WHERE id = $1";
    await poolDeConexaoComPostgresLocal.query(instrucaoSqlDeExclusao, [
      identificadorParaExclusao,
    ]);

    return NextResponse.json({ mensagem: "Máquina removida com sucesso." });
  } catch (erroDeExclusaoNoBanco: any) {
    console.error(
      "ERRO AO EXCLUIR NO POSTGRES:",
      erroDeExclusaoNoBanco.message,
    );
    return NextResponse.json(
      { erro: "Erro ao excluir do servidor local." },
      { status: 500 },
    );
  }
}
