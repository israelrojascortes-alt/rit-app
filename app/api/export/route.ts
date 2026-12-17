import ExcelJS from "exceljs";
import { filasExport, aportesExport, listarRits } from "@/lib/rit-repo";
import { filtrosDe } from "@/lib/filtros";
import { RF_BY_CODE } from "@/lib/rf";
import { fechaHoraCL } from "@/lib/fechas";
import { turnoFDS, type TurnoFDS } from "@/lib/turno-fds";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NARANJO = "FFE4450D", GRAFITO = "FF333333";
const sn = (v: unknown) => (v === "si" || v === true ? "SÍ" : v === "no" || v === false ? "NO" : v === "na" ? "No aplica" : "");
const f10 = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ? String(v).slice(0, 10) : "");

function hoja(wb: ExcelJS.Workbook, nombre: string, cols: { header: string; key: string; width: number }[], rows: Record<string, unknown>[], color = GRAFITO) {
  const ws = wb.addWorksheet(nombre, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols;
  ws.addRows(rows);
  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: color } };
  h.alignment = { vertical: "middle", wrapText: true };
  h.height = 30;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return ws;
}


const GRIS = "FFF3F3F3", LINEA = "FFD9D9D9";
const borde = (): Partial<ExcelJS.Borders> => ({
  top: { style: "thin", color: { argb: LINEA } }, left: { style: "thin", color: { argb: LINEA } },
  bottom: { style: "thin", color: { argb: LINEA } }, right: { style: "thin", color: { argb: LINEA } },
});

/**
 * Hoja lista para el «Turno SSO Fin de Semana» del corporativo: mismas columnas y mismo orden
 * que el bloque 4 de la planilla, para leerla directo o buscar por N.º de contrato.
 */
function hojaTurno(wb: ExcelJS.Workbook, t: TurnoFDS) {
  const ws = wb.addWorksheet("Turno DRT FDS", { views: [{ state: "frozen", xSplit: 5, ySplit: 6 }] });
  ws.columns = [
    { width: 6 }, { width: 14 }, { width: 24 }, { width: 30 }, { width: 14 },
    ...Array.from({ length: 10 }, () => ({ width: 10 })),
  ];

  ws.mergeCells("A1:O1");
  const titulo = ws.getCell("A1");
  titulo.value = "4. RIT POR GERENCIA Y EMPRESA · consolidado por día para el Turno SSO Fin de Semana";
  titulo.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
  titulo.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NARANJO } };
  titulo.alignment = { vertical: "middle" };
  ws.getRow(1).height = 24;

  ws.getCell("A2").value = "Código del turno";
  ws.getCell("B2").value = t.codigo;
  ws.getCell("A3").value = "Días del turno";
  ws.getCell("B3").value = `${t.primerDia} a ${t.ultimoDia}`;
  ws.getCell("A4").value = "Generado desde";
  ws.getCell("B4").value = "Panel GSSO · RIT DRT, según el filtro de fechas. Las columnas en gris no son parte de este turno.";
  for (const c of ["A2", "A3", "A4"]) ws.getCell(c).font = { bold: true };

  // Fila 5: un par de columnas por día. Fila 6: N.º RIT / Personas.
  const enc = ws.getRow(5), sub = ws.getRow(6);
  const fijas = ["N°", "Codelco / EECC", "Gerencia / proceso", "Empresa", "N° contrato"];
  fijas.forEach((v, i) => {
    enc.getCell(i + 1).value = v;
    ws.mergeCells(5, i + 1, 6, i + 1);
  });
  t.dias.forEach((d, i) => {
    const col = 6 + i * 2;
    ws.mergeCells(5, col, 5, col + 1);
    enc.getCell(col).value = d.etiqueta;
    sub.getCell(col).value = "N° RIT";
    sub.getCell(col + 1).value = "Personas";
  });
  for (const fila of [enc, sub]) {
    fila.height = 26;
    fila.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRAFITO } };
      c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      c.border = borde();
    });
  }

  t.filas.forEach((f) => {
    const r = ws.addRow([
      f.n, f.tipo, f.proceso, f.empresa, f.contrato,
      ...f.dias.flatMap((d) => [d.rits, d.personas]),
    ]);
    r.eachCell((c, i) => {
      c.border = borde();
      if (i > 5) c.alignment = { horizontal: "center" };
      if (i > 5 && !t.dias[Math.floor((i - 6) / 2)].aplica) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRIS } };
    });
    if (f.tipo === "Codelco") r.font = { bold: true };
  });

  const tot = ws.addRow(["", "TOTAL DRT", "", "", "", ...t.totales.flatMap((x) => [x.rits, x.personas])]);
  tot.font = { bold: true };
  tot.eachCell((c, i) => {
    c.border = borde();
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRIS } };
    if (i > 5) c.alignment = { horizontal: "center" };
  });
  return ws;
}

export async function GET(req: Request) {
  const f = filtrosDe(new URL(req.url).searchParams);
  const [det, { aportes, recon }, res, turno] = await Promise.all([filasExport(f), aportesExport(f), listarRits(f, 100000), turnoFDS(f)]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "RIT DRT · GSSO";
  wb.created = new Date();

  hoja(wb, "RIT", [
    { header: "ID RIT", key: "id", width: 8 }, { header: "Fecha", key: "fecha", width: 12 }, { header: "Enviada (hora Chile)", key: "enviada", width: 18 }, { header: "Turno", key: "turno", width: 7 }, { header: "Gerencia", key: "gerencia", width: 16 },
    { header: "Área / Frente", key: "area", width: 26 }, { header: "Supervisor", key: "supervisor", width: 24 }, { header: "N.º asistentes", key: "nAsistentes", width: 11 },
    { header: "EECC", key: "eecc", width: 26 }, { header: "N.º contrato", key: "nContrato", width: 14 }, { header: "RF del turno", key: "rfs", width: 34 },
    { header: "Actividades", key: "actividades", width: 11 }, { header: "Act. no preparadas", key: "noPreparadas", width: 13 },
  ], res.map((r) => ({ ...r, enviada: fechaHoraCL(r.creadoEn), rfs: r.rfs.join(", ") })), NARANJO);

  hoja(wb, "Actividades y análisis", [
    { header: "ID RIT", key: "rit_id", width: 8 }, { header: "Fecha", key: "fecha", width: 12 }, { header: "Gerencia", key: "gerencia", width: 14 },
    { header: "Superintendencia", key: "superintendencia", width: 18 }, { header: "Área / Frente", key: "area", width: 24 }, { header: "Supervisor", key: "supervisor", width: 22 },
    { header: "EECC", key: "eecc", width: 24 }, { header: "N.º contrato", key: "n_contrato", width: 13 }, { header: "Turno", key: "turno_rit", width: 7 },
    { header: "Act. N.º", key: "act_n", width: 8 }, { header: "Actividad", key: "descripcion", width: 40 },
    { header: "Instructivos / PTS", key: "instructivos", width: 11 }, { header: "Materiales", key: "materiales", width: 11 }, { header: "Herramientas", key: "herramientas", width: 12 }, { header: "EPP", key: "epp", width: 8 },
    { header: "RF", key: "rf", width: 8 }, { header: "Nombre RF", key: "rf_nombre", width: 28 }, { header: "Riesgo / evento top", key: "riesgo", width: 40 },
    { header: "Consecuencia", key: "consecuencia", width: 30 }, { header: "Controles verificados", key: "controles", width: 40 },
  ], det.map((r) => ({
    ...r, fecha: f10(r.fecha), instructivos: sn(r.instructivos), materiales: sn(r.materiales), herramientas: sn(r.herramientas), epp: sn(r.epp),
    rf_nombre: r.rf ? RF_BY_CODE[String(r.rf)]?.name ?? "" : "",
  })));

  hoja(wb, "Aportes", [
    { header: "ID RIT", key: "rit_id", width: 8 }, { header: "Fecha RIT", key: "fecha", width: 12 }, { header: "Gerencia", key: "gerencia", width: 14 }, { header: "EECC", key: "eecc", width: 24 },
    { header: "Supervisor", key: "supervisor", width: 22 }, { header: "Propuesta", key: "propuesta", width: 60 }, { header: "Responsable", key: "responsable", width: 22 }, { header: "Fecha compromiso", key: "fecha_compromiso", width: 14 },
  ], aportes.map((r) => ({ ...r, fecha: f10(r.fecha), fecha_compromiso: f10(r.fecha_compromiso) })));

  hoja(wb, "Reconocimientos", [
    { header: "ID RIT", key: "rit_id", width: 8 }, { header: "Fecha RIT", key: "fecha", width: 12 }, { header: "Gerencia", key: "gerencia", width: 14 }, { header: "EECC", key: "eecc", width: 24 },
    { header: "Supervisor", key: "supervisor", width: 22 }, { header: "Quién", key: "quien", width: 26 }, { header: "Motivo", key: "motivo", width: 60 },
  ], recon.map((r) => ({ ...r, fecha: f10(r.fecha) })));

  // Va al final, después de Reconocimientos.
  hojaTurno(wb, turno);

  const buf = await wb.xlsx.writeBuffer();
  const nombre = `RIT_DRT_${f.desde ?? "inicio"}_${f.hasta ?? "hoy"}.xlsx`;
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombre}"`,
    },
  });
}
