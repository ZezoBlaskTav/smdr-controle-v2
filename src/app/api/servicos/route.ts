import { turso } from "@/lib/turso";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const resultado = await turso.execute(`
      SELECT
        os.id,
        os.tipo_servico,
        os.status,
        os.data_solicitacao,
        p.nome AS nome_produtor,
        p.rua_localidade AS localidade
      FROM ordens_servico os
      JOIN produtores p ON os.produtor_id = p.id
      ORDER BY os.data_solicitacao DESC
    `);

    return NextResponse.json(resultado.rows);
  } catch (error) {
    console.error("Erro ao buscar resumo de serviços:", error);
    return NextResponse.json(
      { error: "Erro ao buscar resumo de serviços." },
      { status: 500 }
    );
  }
}
