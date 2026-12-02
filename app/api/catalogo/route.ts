import { NextResponse } from "next/server";
import { agregarItem, eliminarItem, obtenerCatalogo } from "@/lib/catalogo";

export const dynamic = "force-dynamic";
const TIPOS = ["gerencia", "superintendencia", "eecc", "contrato"] as const;

export async function GET() {
  return NextResponse.json(await obtenerCatalogo(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const tipo = b?.tipo as (typeof TIPOS)[number];
  const valor = String(b?.valor ?? "").trim();
  if (!TIPOS.includes(tipo) || !valor || valor.length > 300) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const txt = (k: string) => String(b?.[k] ?? "").slice(0, 300);
  await agregarItem({ tipo, valor, gerencia: txt("gerencia"), superintendencia: txt("superintendencia"), empresa: txt("empresa"), servicio: txt("servicio") });
  return NextResponse.json(await obtenerCatalogo());
}

export async function DELETE(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  await eliminarItem(id);
  return NextResponse.json(await obtenerCatalogo());
}
