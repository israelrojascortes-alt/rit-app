import { NextResponse } from "next/server";
import { importarPlanilla, obtenerCatalogo } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("archivo");
  if (!(file instanceof File)) return NextResponse.json({ error: "Adjunte una planilla .xlsx" }, { status: 400 });
  if (file.size > 15_000_000) return NextResponse.json({ error: "La planilla supera 15 MB" }, { status: 413 });
  try {
    const r = await importarPlanilla(await file.arrayBuffer());
    return NextResponse.json({ ...r, catalogo: await obtenerCatalogo() });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo leer la planilla" }, { status: 422 });
  }
}
