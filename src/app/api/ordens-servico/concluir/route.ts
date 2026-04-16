import { NextResponse } from "next/server";
import { Pool } from "pg";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

/**
 * CONFIGURAÇÃO DA CONEXÃO COM O BANCO DE DADOS POSTGRESQL
 * O Pool de conexões é essencial para manter a estabilidade do servidor físico da Secretaria.
 */
const poolDeConexaoSdrCamaqua = new Pool({
  user: "postgres",
  host: "localhost",
  database: "smdr-db",
  password: "sua_senha_aqui", // Substitua pela sua senha real configurada no pgAdmin 4
  port: 5432,
});

/**
 * FUNÇÃO POST: Realiza o encerramento da Ordem de Serviço (O.S.).
 * Esta função trata o upload da ficha digitalizada, limpa dados corrompidos de GPS
 * e atualiza o status para 'CONCLUÍDO' com a data real da execução.
 */
export async function POST(requisicaoDeDados: Request) {
  try {
    const dadosDoFormulario = await requisicaoDeDados.formData();

    // Captura de todos os campos enviados pelo formulário de encerramento
    const identificadorDaOs = dadosDoFormulario.get("id");
    const dataDaExecucaoReal = dadosDoFormulario.get("data_conclusao");
    const valorHorimetroInicial = dadosDoFormulario.get("horimetro_inicial");
    const valorHorimetroFinal = dadosDoFormulario.get("horimetro_final");
    const calculoTotalDeHoras = dadosDoFormulario.get("total_horas");
    const arquivoFichaDigitalizada = dadosDoFormulario.get(
      "arquivo_ficha",
    ) as File;

    // Validação básica de presença de dados obrigatórios
    if (
      !identificadorDaOs ||
      !arquivoFichaDigitalizada ||
      !dataDaExecucaoReal
    ) {
      return NextResponse.json(
        {
          erro: "Dados obrigatórios ausentes: Identificador, Data de Execução ou Arquivo da Ficha.",
        },
        { status: 400 },
      );
    }

    // --- ETAPA 1: GESTÃO DE ARQUIVOS (UPLOAD) ---
    const bytesDoArquivo = await arquivoFichaDigitalizada.arrayBuffer();
    const bufferParaGravacao = Buffer.from(bytesDoArquivo);

    // Define o caminho físico dentro da estrutura do projeto Next.js
    const diretorioDeUploads = path.join(process.cwd(), "public", "uploads");

    // Certifica-se de que a pasta de destino existe no servidor local
    try {
      await mkdir(diretorioDeUploads, { recursive: true });
    } catch (erroAoCriarDiretorio) {
      // O diretório já existe ou não pode ser criado
    }

    // Gera um nome exclusivo para o arquivo para evitar substituições acidentais
    const nomeUnicoDoArquivo = `${Date.now()}_${arquivoFichaDigitalizada.name.replace(/\s+/g, "_")}`;
    const caminhoCompletoNoDisco = path.join(
      diretorioDeUploads,
      nomeUnicoDoArquivo,
    );
    const caminhoPublicoParaOBanco = `/uploads/${nomeUnicoDoArquivo}`;

    // Escreve o arquivo fisicamente no disco rígido do servidor
    await writeFile(caminhoCompletoNoDisco, bufferParaGravacao);

    // --- ETAPA 2: CORREÇÃO DE DADOS DE GPS (SOLUÇÃO PARA ERRO DE JSON) ---
    // Remove qualquer caractere inválido (como apenas um hífen '-') da coluna de coordenadas
    // que possa estar travando o processamento do PostgreSQL nesta O.S. específica.
    await poolDeConexaoSdrCamaqua.query(
      `
      UPDATE ordens_servico 
      SET coordenadas_produtor = NULL 
      WHERE id = $1 AND (coordenadas_produtor = '-' OR coordenadas_produtor = '' OR coordenadas_produtor = ' ')
    `,
      [identificadorDaOs],
    );

    // --- ETAPA 3: ATUALIZAÇÃO FINAL DO REGISTRO NO BANCO DE DADOS ---
    const instrucaoSqlDeEncerramento = `
      UPDATE ordens_servico 
      SET 
        status = 'CONCLUÍDO',
        data_conclusao = $1,
        horimetro_inicial = $2,
        horimetro_final = $3,
        total_horas = $4,
        caminho_ficha_assinada = $5
      WHERE id = $6
    `;

    const valoresParaPersistencia = [
      dataDaExecucaoReal, // $1: Data informada no formulário (retroativa ou atual)
      valorHorimetroInicial, // $2: Leitura inicial da máquina
      valorHorimetroFinal, // $3: Leitura final da máquina
      calculoTotalDeHoras, // $4: Diferença calculada
      caminhoPublicoParaOBanco, // $5: Link para o arquivo salvo
      identificadorDaOs, // $6: ID da Ordem de Serviço
    ];

    await poolDeConexaoSdrCamaqua.query(
      instrucaoSqlDeEncerramento,
      valoresParaPersistencia,
    );

    // Retorno de sucesso para a interface do usuário
    return NextResponse.json({
      sucesso: true,
      mensagem:
        "O atendimento foi encerrado com sucesso e os dados técnicos foram arquivados.",
    });
  } catch (erroCriticoNoServidor: any) {
    // Log detalhado no terminal para monitoramento do Técnico Agrícola / Desenvolvedor
    console.error(
      "FALHA NO PROCESSAMENTO DA CONCLUSÃO DA O.S.:",
      erroCriticoNoServidor.message,
    );

    return NextResponse.json(
      {
        erro: "Ocorreu uma falha interna ao tentar finalizar a Ordem de Serviço.",
        detalhes: erroCriticoNoServidor.message,
      },
      { status: 500 },
    );
  }
}
