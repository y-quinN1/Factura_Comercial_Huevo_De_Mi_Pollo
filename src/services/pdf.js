import { Capacitor } from "@capacitor/core";

const ANCHO_PAGINA = 210; // A4 en mm
const ALTO_PAGINA = 297;
const MARGEN = 10;

// Genera el PDF de la factura.
// - Navegador: descarga el archivo.
// - Android: lo guarda en la caché de la app y abre el menú "Compartir"
//   (WhatsApp, correo, Drive, guardar en archivos, imprimir...).
export async function generarPDF(elemento, numeroFactura) {
  if (!elemento) {
    throw new Error("No se encontró el elemento de la factura.");
  }

  // Las librerías se cargan solo cuando se necesitan
  // para que la app abra más rápido.
  const [modulojsPDF, moduloHtml2canvas] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
  ]);

  const JsPDF = modulojsPDF.jsPDF ?? modulojsPDF.default;
  const html2canvas = moduloHtml2canvas.default;

  const canvas = await html2canvas(elemento, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    // Captura con diseño de escritorio aunque se esté en un teléfono,
    // así la tabla no queda cortada ni comprimida.
    windowWidth: 1024,
  });

  const imagen = canvas.toDataURL("image/jpeg", 0.95);

  const pdf = new JsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const anchoDisponible = ANCHO_PAGINA - MARGEN * 2;
  const altoDisponible = ALTO_PAGINA - MARGEN * 2;
  const altoImagen = anchoDisponible * (canvas.height / canvas.width);

  // Si la factura es más larga que una página, se reparte en varias.
  let desplazamiento = 0;

  do {
    if (desplazamiento > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      imagen,
      "JPEG",
      MARGEN,
      MARGEN - desplazamiento,
      anchoDisponible,
      altoImagen
    );

    desplazamiento += altoDisponible;
  } while (desplazamiento < altoImagen);

  const nombreArchivo = `Factura-${numeroFactura}.pdf`;

  if (!Capacitor.isNativePlatform()) {
    pdf.save(nombreArchivo);
    return;
  }

  await compartirEnAndroid(pdf, nombreArchivo, numeroFactura);
}

async function compartirEnAndroid(pdf, nombreArchivo, numeroFactura) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);

  const base64 = pdf.output("datauristring").split(",")[1];

  const archivo = await Filesystem.writeFile({
    path: nombreArchivo,
    data: base64,
    directory: Directory.Cache,
  });

  try {
    await Share.share({
      title: nombreArchivo,
      text: `Factura Nº ${numeroFactura}`,
      url: archivo.uri,
      dialogTitle: "Compartir factura",
    });
  } catch (error) {
    // Cerrar el menú de compartir no es un error.
    if (/cancel/i.test(String(error?.message ?? error))) {
      return;
    }

    throw error;
  }
}
