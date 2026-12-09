const COLORS = {
  dark: [0, 34, 51],
  primary: [0, 54, 74],
  accent: [0, 230, 153],
  text: [0, 34, 51],
  muted: [103, 131, 146],
  zebra: [238, 246, 250],
  border: [195, 218, 229],
  white: [255, 255, 255],
};

const PAGE_W = 297;
const PAGE_H = 210;
const MARGIN = 15;
const CONTENT_W = PAGE_W - MARGIN * 2;

export async function downloadPaymentsPdf({ pagos }) {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const fill = (color) => doc.setFillColor(...color);
  const ink = (color) => doc.setTextColor(...color);
  const stroke = (color) => doc.setDrawColor(...color);

  const now = new Date();

  const formatCurrency = (value) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);

  const formatDate = (value) => {
    if (!value) return "No registrada";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleDateString("es-CO");
  };

  const columns = [
    { title: "ID", key: "id", width: 10 },
    { title: "PEDIDO", key: "pedido", width: 16 },
    { title: "CLIENTE", key: "cliente", width: 40 },
    { title: "TIPO DE PAGO", key: "tipo", width: 27 },
    { title: "FECHA", key: "fecha", width: 25 },
    { title: "VALOR", key: "valor", width: 28 },
    { title: "ESTADO", key: "estado", width: 20 },
    { title: "USUARIO", key: "usuario", width: 31 },
    { title: "NOTAS", key: "notas", width: 35 },
    { title: "ANULACIÓN", key: "anulacion", width: 35 },
  ];

  const drawPageHeader = () => {
    fill(COLORS.dark);
    doc.rect(0, 0, PAGE_W, 32, "F");

    fill(COLORS.accent);
    doc.rect(0, 32, PAGE_W, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(21);
    ink(COLORS.white);

    doc.text("FILUM", MARGIN, 19);

    const filumWidth = doc.getTextWidth("FILUM");
    ink(COLORS.accent);
    doc.text("COAT", MARGIN + filumWidth, 19);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    ink([123, 154, 172]);

    doc.text("Inventario, pedidos y servicios", MARGIN, 25);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    ink(COLORS.white);

    doc.text("LISTADO DE PAGOS", PAGE_W - MARGIN, 17, {
      align: "right",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    ink([123, 154, 172]);

    doc.text(
      now.toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
      PAGE_W - MARGIN,
      24,
      { align: "right" },
    );
  };

  let y = 42;

  const drawTableHeader = () => {
    fill(COLORS.primary);
    doc.roundedRect(MARGIN, y, CONTENT_W, 9, 1.5, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    ink(COLORS.white);

    let x = MARGIN;

    columns.forEach((column) => {
      doc.text(column.title, x + 2, y + 6);
      x += column.width;
    });

    y += 12;
  };

  const drawNewPage = () => {
    doc.addPage();
    drawPageHeader();
    y = 42;
    drawTableHeader();
  };

  drawPageHeader();

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  ink(COLORS.muted);
  doc.text(`Total de pagos: ${pagos.length}`, MARGIN, y);

  y += 7;
  drawTableHeader();

  pagos.forEach((pago, index) => {
    const motivoAnulacion = pago.pag_motivo_anulacion ? `Motivo: ${pago.pag_motivo_anulacion} | Fecha: ${formatDate(pago.pag_fecha_anulacion)}` : "No aplica";

    const values = {
      id: String(pago.pag_id_pago),
      pedido: String(pago.pag_id_pedido),
      cliente: pago.cli_nombre || "No registrado",
      tipo: pago.tpag_nombre || "No especificado",
      fecha: formatDate(pago.pag_fecha_pago),
      valor: formatCurrency(pago.pag_monto),
      estado: pago.pag_estado || "No especificado",
      usuario: pago.usu_nombre || "No registrado",
      notas: pago.pag_notas || "Sin notas",
      anulacion: motivoAnulacion,
    };

    const cellLines = columns.map((column) => doc.splitTextToSize(String(values[column.key]), column.width - 4));

    const maxLines = Math.max(...cellLines.map((lines) => lines.length));

    const rowHeight = Math.max(9, maxLines * 4 + 5);

    if (y + rowHeight > PAGE_H - 20) {
      drawNewPage();
    }

    if (index % 2 === 0) {
      fill(COLORS.zebra);
      doc.rect(MARGIN, y - 2, CONTENT_W, rowHeight, "F");
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    ink(COLORS.text);

    let x = MARGIN;

    columns.forEach((column, columnIndex) => {
      doc.text(cellLines[columnIndex], x + 2, y + 3.5);
      x += column.width;
    });

    y += rowHeight;

    stroke(COLORS.border);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);

    y += 1;
  });

  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);

    stroke(COLORS.border);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    ink(COLORS.muted);

    doc.text("Listado de pagos - FILUMCOAT", MARGIN, PAGE_H - 8);

    doc.text(`Página ${page} de ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 8, { align: "right" });
  }

  doc.save(`pagos-filumcoat-${now.toISOString().slice(0, 10)}.pdf`);
}
