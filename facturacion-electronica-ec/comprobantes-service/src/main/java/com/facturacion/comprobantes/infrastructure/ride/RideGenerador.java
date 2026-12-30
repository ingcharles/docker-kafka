package com.facturacion.comprobantes.infrastructure.ride;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

import jakarta.enterprise.context.ApplicationScoped;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import com.google.zxing.oned.Code128Writer;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.domain.port.GeneradorRide;
import com.facturacion.comprobantes.domain.service.TotalesComprobante;
import com.facturacion.comprobantes.infrastructure.ticket.TicketGenerador;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * RIDE (Representación Impresa de Documento Electrónico) en PDF — Anexo 2 de la ficha técnica del SRI. Se genera una
 * sola vez, cuando el comprobante pasa a AUTORIZADO, a partir de los datos ya autorizados: el RIDE debe mostrar el
 * número y la fecha de autorización reales.
 * <p>
 * Formato (A4 vertical): arriba, a la izquierda, el recuadro del emisor (razón social y datos tributarios) y debajo el
 * del comprador; a la derecha, el recuadro del documento (RUC, tipo, número, autorización, ambiente, emisión y la clave
 * de acceso con su código de barras Code 128). Después, la tabla del detalle con bordes; abajo, "Información
 * Adicional" a la izquierda y los totales por tarifa a la derecha. Si el detalle no cabe en la página, continúa en la
 * siguiente repitiendo el encabezado de la tabla.
 * <p>
 * {@code colorRide} (opcional, por empresa, ver {@code configuracion_empresa}) es el color del número del documento;
 * por defecto, rojo.
 */
@ApplicationScoped
public class RideGenerador implements GeneradorRide {

    private static final float ANCHO_PAGINA = PDRectangle.A4.getWidth();
    static final float ALTO_PAGINA = PDRectangle.A4.getHeight();
    static final float MARGEN = 28f;
    private static final float ANCHO_UTIL = ANCHO_PAGINA - 2 * MARGEN;
    private static final float ANCHO_COLUMNA_IZQUIERDA = 286f;
    private static final float SEPARACION = 10f;
    static final float SEPARACION_CAJAS = 4f;
    private static final float ANCHO_COLUMNA_DERECHA = ANCHO_UTIL - ANCHO_COLUMNA_IZQUIERDA - SEPARACION;
    static final float ALTO_CAJA_EMISOR = 202f;
    private static final float ALTO_MINIMO_CAJA_COMPRADOR = 66f;
    private static final float TAMANO_COMPRADOR = 8f;
    private static final float MARGEN_SUPERIOR_COMPRADOR = 17f;
    private static final float INTERLINEA_ADICIONAL = 2.5f;
    private static final float SEPARACION_FILAS = 2f;
    private static final float ALTO_MINIMO_CAJA_DOCUMENTO = 272f;
    private static final float RADIO_ESQUINA = 9f;
    private static final float ALTO_CODIGO_BARRAS = 38f;
    private static final float ANCHO_ETIQUETA_EMISOR = 118f;

    private static final float[] ANCHOS_COLUMNAS = {62f, 42f, 150f, 110f, 60f, 55f, 60f};
    private static final String[] TITULOS_COLUMNAS =
        {"Cod. Principal", "Cant", "Descripción", "Detalles Adicionales", "Precio Unit.", "Descuento", "Precio Total"};
    private static final float ALTO_ENCABEZADO_TABLA = 24f;
    private static final float TAMANO_TABLA = 7.5f;
    private static final float INTERLINEA_TABLA = 9f;

    private static final float ANCHO_INFO_ADICIONAL = 330f;
    private static final float ANCHO_ETIQUETA_INFO = 105f;
    private static final float ANCHO_TOTALES = 197f;
    private static final float ANCHO_ETIQUETA_TOTAL = 130f;
    private static final float ALTO_FILA_TOTAL = 14f;

    private static final float[] COLOR_NUMERO_POR_DEFECTO = {67 / 255f, 56 / 255f, 202 / 255f}; // #4338ca, el de la plataforma

    private final PDFont fuenteNormal = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    private final PDFont fuenteNegrita = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

    /** Página en curso: el contenido se escribe de arriba hacia abajo y, al agotarse, abre otra. */
    private static final class Lienzo implements AutoCloseable {
        private final PDDocument documento;
        private PDPageContentStream flujo;
        private float posicionVertical;

        Lienzo(PDDocument documento) throws IOException {
            this.documento = documento;
            abrirPagina();
        }

        void abrirPagina() throws IOException {
            if (flujo != null) {
                flujo.close();
            }
            PDPage pagina = new PDPage(PDRectangle.A4);
            documento.addPage(pagina);
            flujo = new PDPageContentStream(documento, pagina);
            posicionVertical = ALTO_PAGINA - MARGEN;
        }

        @Override
        public void close() throws IOException {
            if (flujo != null) {
                flujo.close();
            }
        }
    }

    /** Una fila de "etiqueta: valor". */
    private record Fila(String etiqueta, String valor) {
    }

    /**
     * @param colorRide hex RGB opcional (ej. "#1A73E8", con o sin '#') para el número del documento; si es
     *                  {@code null} o no es un hex válido se usa el rojo por defecto.
     */
    @Override
    public byte[] generar(Comprobante comprobante, String colorRide, byte[] logo, CatalogosSriAFecha catalogos) {
        try (PDDocument documento = new PDDocument()) {
            try (Lienzo lienzo = new Lienzo(documento)) {
                dibujarEncabezado(lienzo, comprobante, interpretarColor(colorRide), logo);
                if (comprobante.getDetalles() != null && !comprobante.getDetalles().isEmpty()) {
                    dibujarTablaDetalle(lienzo, comprobante);
                    dibujarInformacionYTotales(lienzo, comprobante, catalogos);
                }
                if (EstadoComprobante.NO_AUTORIZADO.equals(comprobante.getEstado()) && comprobante.getMotivoRechazo() != null) {
                    asegurarEspacio(lienzo, 30f);
                    escribirTexto(lienzo.flujo, fuenteNegrita, 9, MARGEN, lienzo.posicionVertical - 12,
                        "NO AUTORIZADO: " + comprobante.getMotivoRechazo());
                }
            }
            ByteArrayOutputStream salida = new ByteArrayOutputStream();
            documento.save(salida);
            return salida.toByteArray();
        } catch (IOException excepcion) {
            throw new ErrorInternoException(excepcion, CodigoError.RIDE_NO_GENERADO, comprobante.getId());
        }
    }

    // ---------------------------------------------------------------------------------------------------------------
    // Encabezado: recuadro del emisor, recuadro del comprador y recuadro del documento
    // ---------------------------------------------------------------------------------------------------------------

    private void dibujarEncabezado(Lienzo lienzo, Comprobante comprobante, float[] colorNumero, byte[] logo) throws IOException {
        PDPageContentStream flujoDeContenido = lienzo.flujo;
        float arriba = lienzo.posicionVertical;
        float xIzquierda = MARGEN;
        float xDerecha = MARGEN + ANCHO_COLUMNA_IZQUIERDA + SEPARACION;

        List<Fila> filasComprador = construirFilasComprador(comprobante);
        // Etiquetas cortas (Fecha Emisión, Cédula/RUC, Razón Social) dejan más ancho al valor; las de una nota de crédito/débito son largas.
        float anchoEtiquetaComprador = comprobante.getDocModificadoNumero() == null ? 88f : ANCHO_ETIQUETA_EMISOR;
        float anchoValorComprador = ANCHO_COLUMNA_IZQUIERDA - 16 - anchoEtiquetaComprador;
        List<List<String>> lineasComprador = new ArrayList<>();
        for (Fila fila : filasComprador) {
            lineasComprador.add(ajustar(fila.valor(), fuenteNormal, TAMANO_COMPRADOR, anchoValorComprador));
        }
        float altoComprador = calcularAltoCajaComprador(lineasComprador);
        float altoIzquierda = ALTO_CAJA_EMISOR + SEPARACION_CAJAS + altoComprador;
        float altoDocumento = Math.max(ALTO_MINIMO_CAJA_DOCUMENTO, altoIzquierda);

        dibujarCajaEmisor(lienzo, comprobante, xIzquierda, arriba, logo);

        float yComprador = arriba - ALTO_CAJA_EMISOR - SEPARACION_CAJAS;
        dibujarCajaRedondeada(flujoDeContenido, xIzquierda, yComprador - altoComprador, ANCHO_COLUMNA_IZQUIERDA, altoComprador);
        float posicionVertical = yComprador - MARGEN_SUPERIOR_COMPRADOR;
        for (int indice = 0; indice < filasComprador.size(); indice++) {
            posicionVertical = dibujarFilaLineas(flujoDeContenido, xIzquierda + 8, posicionVertical, anchoEtiquetaComprador, filasComprador.get(indice).etiqueta(),
                lineasComprador.get(indice), TAMANO_COMPRADOR);
        }

        dibujarCajaRedondeada(flujoDeContenido, xDerecha, arriba - altoDocumento, ANCHO_COLUMNA_DERECHA, altoDocumento);
        dibujarCajaDocumento(flujoDeContenido, comprobante, colorNumero, xDerecha, arriba);

        lienzo.posicionVertical = arriba - altoDocumento - 12;
    }

    private void dibujarCajaEmisor(Lienzo lienzo, Comprobante comprobante, float posicionHorizontal, float arriba, byte[] logo) throws IOException {
        PDPageContentStream flujoDeContenido = lienzo.flujo;
        dibujarCajaRedondeada(flujoDeContenido, posicionHorizontal, arriba - ALTO_CAJA_EMISOR, ANCHO_COLUMNA_IZQUIERDA, ALTO_CAJA_EMISOR);
        float centro = posicionHorizontal + ANCHO_COLUMNA_IZQUIERDA / 2;
        float posicionVertical = arriba - 36;
        PDImageXObject imagen = cargarLogo(lienzo.documento, logo);
        if (imagen != null) {
            dibujarLogo(flujoDeContenido, imagen, posicionHorizontal, arriba);
        } else if (comprobante.getEmpresaNombreComercial() != null && !comprobante.getEmpresaNombreComercial().isBlank()) {
            // Sin logo: el nombre comercial ocupa el espacio de la marca.
            for (String linea : ajustar(comprobante.getEmpresaNombreComercial(), fuenteNegrita, 15, ANCHO_COLUMNA_IZQUIERDA - 24)) {
                escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 15, centro, posicionVertical, linea);
                posicionVertical -= 18;
            }
        }
        // Con logo, la razón social empieza debajo de la imagen (que llega hasta arriba - 96).
        posicionVertical = Math.min(posicionVertical, imagen != null ? arriba - 112 : arriba - 100);
        for (String linea : ajustar(comprobante.getEmpresaRazonSocial(), fuenteNegrita, 10.5f, ANCHO_COLUMNA_IZQUIERDA - 20)) {
            escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 10.5f, centro, posicionVertical, linea);
            posicionVertical -= 13;
        }
        posicionVertical -= 8;
        List<Fila> datos = new ArrayList<>();
        datos.add(new Fila("Dirección Matriz:", comprobante.getEmpresaDireccionMatriz()));
        if (comprobante.getDireccionEstablecimiento() != null && !comprobante.getDireccionEstablecimiento().isBlank()) {
            datos.add(new Fila("Dirección Sucursal:", comprobante.getDireccionEstablecimiento()));
        }
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            datos.add(new Fila("Contribuyente Especial Nro:", comprobante.getEmpresaNumeroContribuyenteEspecial()));
        }
        datos.add(new Fila("Obligado A Llevar Contabilidad:", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO"));
        // Anexo 21 y Anexo 22: la leyenda va completa en negrita, sin valor aparte.
        if (comprobante.getEmpresaAgenteRetencion() != null && !comprobante.getEmpresaAgenteRetencion().isBlank()) {
            datos.add(new Fila("Agente de Retención Resolución No. " + comprobante.getEmpresaAgenteRetencion(), ""));
        }
        if (comprobante.getEmpresaLeyendaRimpe() != null) {
            datos.add(new Fila(comprobante.getEmpresaLeyendaRimpe(), ""));
        }
        for (Fila dato : datos) {
            List<String> lineas = ajustar(dato.valor(), fuenteNormal, 7, ANCHO_COLUMNA_IZQUIERDA - 16 - ANCHO_ETIQUETA_EMISOR);
            posicionVertical = dibujarFilaLineas(flujoDeContenido, posicionHorizontal + 8, posicionVertical, ANCHO_ETIQUETA_EMISOR, dato.etiqueta(), lineas.isEmpty() ? List.of("") : lineas, 7);
        }
    }

    /** El logo de la empresa; {@code null} si no hay o no es una imagen que se pueda leer (el RIDE sale sin él). */
    private PDImageXObject cargarLogo(PDDocument documento, byte[] logo) {
        if (logo == null || logo.length == 0) {
            return null;
        }
        try {
            return PDImageXObject.createFromByteArray(documento, logo, "logo");
        } catch (IOException | RuntimeException excepcion) {
            return null;
        }
    }

    /** Centrado en la parte alta del recuadro del emisor, a escala: nunca deformado y sin pasar de 2x su tamaño. */
    private void dibujarLogo(PDPageContentStream flujoDeContenido, PDImageXObject imagen, float posicionHorizontal, float arriba) throws IOException {
        float anchoMaximo = ANCHO_COLUMNA_IZQUIERDA - 28;
        float altoMaximo = 84f;
        float escala = Math.min(2f, Math.min(anchoMaximo / imagen.getWidth(), altoMaximo / imagen.getHeight()));
        float ancho = imagen.getWidth() * escala;
        float alto = imagen.getHeight() * escala;
        flujoDeContenido.drawImage(imagen, posicionHorizontal + (ANCHO_COLUMNA_IZQUIERDA - ancho) / 2, arriba - 12 - alto, ancho, alto);
    }

    private void dibujarCajaDocumento(PDPageContentStream flujoDeContenido, Comprobante comprobante, float[] colorNumero, float posicionHorizontal,
            float arriba) throws IOException {
        float centro = posicionHorizontal + ANCHO_COLUMNA_DERECHA / 2;
        float posicionVertical = arriba - 30;
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 15, centro, posicionVertical, "R.U.C.:  " + comprobante.getEmpresaRuc());
        posicionVertical -= 32;
        String tipo = obtenerEtiquetaTipo(comprobante);
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, calcularTamanoQueCabe(fuenteNegrita, tipo, 24, ANCHO_COLUMNA_DERECHA - 20), centro, posicionVertical, tipo);
        posicionVertical -= 28;
        flujoDeContenido.setNonStrokingColor(colorNumero[0], colorNumero[1], colorNumero[2]);
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 15, centro, posicionVertical,
            "No. " + comprobante.getEstablecimiento() + "-" + comprobante.getPuntoEmision() + "-" + comprobante.getSecuencial());
        flujoDeContenido.setNonStrokingColor(0f, 0f, 0f);
        posicionVertical -= 28;
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 10, centro, posicionVertical, "NÚMERO DE AUTORIZACIÓN");
        posicionVertical -= 13;
        if (comprobante.getNumeroAutorizacion() != null) {
            escribirTextoCentrado(flujoDeContenido, fuenteNormal, 7.5f, centro, posicionVertical, comprobante.getNumeroAutorizacion());
        }
        posicionVertical -= 24;
        float xValor = posicionHorizontal + 128;
        escribirTexto(flujoDeContenido, fuenteNegrita, 8.5f, posicionHorizontal + 10, posicionVertical, "FECHA Y HORA DE");
        escribirTexto(flujoDeContenido, fuenteNegrita, 8.5f, posicionHorizontal + 10, posicionVertical - 10, "AUTORIZACIÓN:");
        if (comprobante.getFechaAutorizacion() != null) {
            escribirTexto(flujoDeContenido, fuenteNormal, 9, xValor, posicionVertical - 5,
                FechasSri.formatearFechaHora(comprobante.getFechaAutorizacion()));
        }
        posicionVertical -= 26;
        escribirTexto(flujoDeContenido, fuenteNegrita, 8.5f, posicionHorizontal + 10, posicionVertical, "AMBIENTE:");
        escribirTexto(flujoDeContenido, fuenteNormal, 9, xValor, posicionVertical, AmbienteSri.PRUEBAS.equals(comprobante.getAmbiente()) ? "PRUEBAS" : "PRODUCCION");
        posicionVertical -= 13;
        escribirTexto(flujoDeContenido, fuenteNegrita, 8.5f, posicionHorizontal + 10, posicionVertical, "EMISIÓN:");
        escribirTexto(flujoDeContenido, fuenteNormal, 9, xValor, posicionVertical, "NORMAL");
        posicionVertical -= 22;
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 10, centro, posicionVertical, "CLAVE DE ACCESO");
        posicionVertical -= 6;
        dibujarCodigoBarras(flujoDeContenido, comprobante.getClaveAcceso(), posicionHorizontal + 12, posicionVertical, ANCHO_COLUMNA_DERECHA - 24, ALTO_CODIGO_BARRAS);
        posicionVertical -= ALTO_CODIGO_BARRAS + 10;
        escribirTextoCentrado(flujoDeContenido, fuenteNormal, 7.5f, centro, posicionVertical, comprobante.getClaveAcceso());
    }

    private List<Fila> construirFilasComprador(Comprobante comprobante) {
        List<Fila> filas = new ArrayList<>();
        filas.add(new Fila("Fecha Emisión:", FechasSri.formatearFecha(comprobante.getFechaEmision())));
        if (comprobante.getCompradorIdentificacion() != null) {
            filas.add(new Fila("Cédula/RUC:", comprobante.getCompradorIdentificacion()));
        }
        if (comprobante.getCompradorRazonSocial() != null) {
            filas.add(new Fila("Razón Social:", comprobante.getCompradorRazonSocial()));
        }
        if (comprobante.getDocModificadoNumero() != null) {
            filas.add(new Fila("Comprobante que se modifica:",
                obtenerNombreTipoDocumento(comprobante.getDocModificadoTipo()) + " " + comprobante.getDocModificadoNumero()));
            if (comprobante.getDocModificadoFecha() != null) {
                filas.add(new Fila("Fecha Emisión (a modificar):",
                    FechasSri.formatearFecha(comprobante.getDocModificadoFecha())));
            }
            if (comprobante.getMotivo() != null && !comprobante.getMotivo().isBlank()) {
                filas.add(new Fila("Razón de Modificación:", comprobante.getMotivo()));
            }
        }
        return filas;
    }

    private String obtenerNombreTipoDocumento(String codigo) {
        if (codigo == null) {
            return "";
        }
        return TipoComprobante.buscarPorCodigo(codigo).map(TipoComprobante::nombre).orElse(codigo);
    }

    private String obtenerEtiquetaTipo(Comprobante comprobante) {
        return comprobante.getTipoComprobante().nombre();
    }

    /** Code 128 (el código de barras de la clave de acceso): cada módulo encendido es una barra negra. */
    private void dibujarCodigoBarras(PDPageContentStream flujoDeContenido, String clave, float posicionHorizontal, float arriba, float ancho,
            float alto) throws IOException {
        if (clave == null || clave.isBlank()) {
            return;
        }
        boolean[] modulos = new Code128Writer().encode(clave);
        float modulo = ancho / modulos.length;
        flujoDeContenido.setNonStrokingColor(0f, 0f, 0f);
        int indice = 0;
        while (indice < modulos.length) {
            if (!modulos[indice]) {
                indice++;
                continue;
            }
            int inicio = indice;
            while (indice < modulos.length && modulos[indice]) {
                indice++;
            }
            flujoDeContenido.addRect(posicionHorizontal + inicio * modulo, arriba - alto, (indice - inicio) * modulo, alto);
        }
        flujoDeContenido.fill();
    }

    // ---------------------------------------------------------------------------------------------------------------
    // Tabla del detalle
    // ---------------------------------------------------------------------------------------------------------------

    private void dibujarTablaDetalle(Lienzo lienzo, Comprobante comprobante) throws IOException {
        dibujarEncabezadoTabla(lienzo);
        for (DetalleComprobante detalle : comprobante.getDetalles()) {
            String[] celdas = {
                reemplazarNuloPorVacio(detalle.getCodigoPrincipal()),
                TicketGenerador.formatearCantidad(detalle.getCantidad()),
                reemplazarNuloPorVacio(detalle.getDescripcion()),
                armarDetalleAdicional(detalle),
                formatearNumero(detalle.getPrecioUnitario(), 4),
                formatearDinero(detalle.getDescuento()),
                formatearDinero(detalle.calcularPrecioTotalSinImpuesto())
            };
            List<List<String>> lineasPorCelda = new ArrayList<>();
            int maximoLineas = 1;
            for (int indice = 0; indice < celdas.length; indice++) {
                List<String> lineas = ajustar(celdas[indice], fuenteNormal, TAMANO_TABLA, ANCHOS_COLUMNAS[indice] - 8);
                lineasPorCelda.add(lineas);
                maximoLineas = Math.max(maximoLineas, lineas.size());
            }
            float alto = maximoLineas * INTERLINEA_TABLA + 6;
            if (lienzo.posicionVertical - alto < MARGEN + 10) {
                lienzo.abrirPagina();
                dibujarEncabezadoTabla(lienzo);
            }
            dibujarFilaTabla(lienzo, lineasPorCelda, alto);
        }
    }

    private void dibujarEncabezadoTabla(Lienzo lienzo) throws IOException {
        PDPageContentStream flujoDeContenido = lienzo.flujo;
        float posicionHorizontal = MARGEN;
        flujoDeContenido.setLineWidth(0.8f);
        for (int indice = 0; indice < TITULOS_COLUMNAS.length; indice++) {
            flujoDeContenido.addRect(posicionHorizontal, lienzo.posicionVertical - ALTO_ENCABEZADO_TABLA, ANCHOS_COLUMNAS[indice], ALTO_ENCABEZADO_TABLA);
            flujoDeContenido.stroke();
            List<String> lineas = ajustar(TITULOS_COLUMNAS[indice], fuenteNegrita, 8, ANCHOS_COLUMNAS[indice] - 6);
            float yTexto = lienzo.posicionVertical - ALTO_ENCABEZADO_TABLA / 2 - (lineas.size() * 9f) / 2 + 7;
            for (String linea : lineas) {
                escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 8, posicionHorizontal + ANCHOS_COLUMNAS[indice] / 2, yTexto, linea);
                yTexto -= 9f;
            }
            posicionHorizontal += ANCHOS_COLUMNAS[indice];
        }
        lienzo.posicionVertical -= ALTO_ENCABEZADO_TABLA;
    }

    private void dibujarFilaTabla(Lienzo lienzo, List<List<String>> lineasPorCelda, float alto) throws IOException {
        PDPageContentStream flujoDeContenido = lienzo.flujo;
        float posicionHorizontal = MARGEN;
        for (int indice = 0; indice < ANCHOS_COLUMNAS.length; indice++) {
            flujoDeContenido.addRect(posicionHorizontal, lienzo.posicionVertical - alto, ANCHOS_COLUMNAS[indice], alto);
            flujoDeContenido.stroke();
            float yTexto = lienzo.posicionVertical - 9;
            boolean numerica = indice == 1 || indice >= 4;
            for (String linea : lineasPorCelda.get(indice)) {
                if (numerica) {
                    escribirTextoDerecha(flujoDeContenido, fuenteNormal, TAMANO_TABLA, posicionHorizontal + ANCHOS_COLUMNAS[indice] - 4, yTexto, linea);
                } else {
                    escribirTexto(flujoDeContenido, fuenteNormal, TAMANO_TABLA, posicionHorizontal + 4, yTexto, linea);
                }
                yTexto -= INTERLINEA_TABLA;
            }
            posicionHorizontal += ANCHOS_COLUMNAS[indice];
        }
        lienzo.posicionVertical -= alto;
    }

    /** Código auxiliar (si existe) y los detalles adicionales de la línea ("Medida: UN, Centro Logistico: 23"). */
    private String armarDetalleAdicional(DetalleComprobante detalle) {
        List<String> partes = new ArrayList<>();
        if (detalle.getCodigoAuxiliar() != null && !detalle.getCodigoAuxiliar().isBlank()) {
            partes.add("Cod. Auxiliar: " + detalle.getCodigoAuxiliar());
        }
        if (detalle.getDetallesAdicionales() != null) {
            detalle.getDetallesAdicionales().forEach(adicional -> partes.add(adicional.nombre() + ": " + reemplazarNuloPorVacio(adicional.valor())));
        }
        return String.join(", ", partes);
    }

    // ---------------------------------------------------------------------------------------------------------------
    // Información adicional (izquierda) y totales (derecha)
    // ---------------------------------------------------------------------------------------------------------------

    private void dibujarInformacionYTotales(Lienzo lienzo, Comprobante comprobante, CatalogosSriAFecha catalogos) throws IOException {
        List<Fila> info = construirInformacionAdicional(comprobante, catalogos);
        List<String[]> totales = construirTotales(comprobante);

        float altoInfo = 0;
        List<List<String>> lineasInfo = new ArrayList<>();
        for (Fila fila : info) {
            List<String> lineas = ajustar(fila.valor(), fuenteNormal, 8,
                ANCHO_INFO_ADICIONAL - ANCHO_ETIQUETA_INFO - 4);
            lineasInfo.add(lineas);
            altoInfo += lineas.size() * 10.5f + 2;
        }
        if (!info.isEmpty()) {
            altoInfo += 28;
        }
        float altoTotales = totales.size() * ALTO_FILA_TOTAL;
        float alto = Math.max(altoInfo, altoTotales);
        asegurarEspacio(lienzo, alto + 8);

        PDPageContentStream flujoDeContenido = lienzo.flujo;
        float arriba = lienzo.posicionVertical - 6;

        if (!info.isEmpty()) {
            dibujarInformacionAdicional(flujoDeContenido, info, lineasInfo, MARGEN, arriba);
        }

        float xTotales = MARGEN + ANCHO_UTIL - ANCHO_TOTALES;
        flujoDeContenido.setLineWidth(0.8f);
        float posicionVertical = arriba;
        for (String[] fila : totales) {
            flujoDeContenido.addRect(xTotales, posicionVertical - ALTO_FILA_TOTAL, ANCHO_ETIQUETA_TOTAL, ALTO_FILA_TOTAL);
            flujoDeContenido.addRect(xTotales + ANCHO_ETIQUETA_TOTAL, posicionVertical - ALTO_FILA_TOTAL, ANCHO_TOTALES - ANCHO_ETIQUETA_TOTAL,
                ALTO_FILA_TOTAL);
            flujoDeContenido.stroke();
            escribirTexto(flujoDeContenido, fuenteNegrita, 7, xTotales + 4, posicionVertical - 9.5f, fila[0]);
            escribirTextoDerecha(flujoDeContenido, fuenteNormal, 8, xTotales + ANCHO_TOTALES - 4, posicionVertical - 9.5f, fila[1]);
            posicionVertical -= ALTO_FILA_TOTAL;
        }
        lienzo.posicionVertical = arriba - alto;
    }

    private void dibujarInformacionAdicional(PDPageContentStream flujoDeContenido, List<Fila> info, List<List<String>> lineasInfo,
            float posicionHorizontal, float arriba) throws IOException {
        float ancho = ANCHO_INFO_ADICIONAL - 40;
        float posicionVertical = arriba - 14;
        escribirTextoCentrado(flujoDeContenido, fuenteNegrita, 11, posicionHorizontal + ancho / 2, posicionVertical, "Información Adicional");
        flujoDeContenido.setLineWidth(1.2f);
        flujoDeContenido.moveTo(posicionHorizontal, posicionVertical - 6);
        flujoDeContenido.lineTo(posicionHorizontal + ancho, posicionVertical - 6);
        flujoDeContenido.stroke();
        posicionVertical -= 22;
        for (int indice = 0; indice < info.size(); indice++) {
            posicionVertical = dibujarFilaLineas(flujoDeContenido, posicionHorizontal, posicionVertical, ANCHO_ETIQUETA_INFO, info.get(indice).etiqueta(), lineasInfo.get(indice), 8);
            flujoDeContenido.setLineWidth(0.4f);
            flujoDeContenido.setLineDashPattern(new float[] {1f, 1.5f}, 0);
            flujoDeContenido.moveTo(posicionHorizontal, posicionVertical + 8.5f);
            flujoDeContenido.lineTo(posicionHorizontal + ancho, posicionVertical + 8.5f);
            flujoDeContenido.stroke();
            flujoDeContenido.setLineDashPattern(new float[] {}, 0);
            posicionVertical -= 1;
        }
    }

    /** Forma de pago, RUC proveedor (Anexo 26), Gran Contribuyente (Anexo 24) y los campos adicionales del llamador, en ese orden. */
    private List<Fila> construirInformacionAdicional(Comprobante comprobante, CatalogosSriAFecha catalogos) {
        List<Fila> filas = new ArrayList<>();
        if (comprobante.getPagos() != null) {
            boolean primera = true;
            for (var pago : comprobante.getPagos()) {
                filas.add(new Fila(primera ? "Forma de Pago:" : "",
                    catalogos.obtenerDescripcionFormaPago(pago.formaPago()) + " " + formatearDinero(pago.total())));
                primera = false;
            }
        }
        if (comprobante.getProveedorRuc() != null && !comprobante.getProveedorRuc().isBlank()) {
            filas.add(new Fila("RUC Proveedor:", comprobante.getProveedorRuc()));
        }
        if (comprobante.isEmpresaEsGranContribuyente() && comprobante.getEmpresaNumeroResolucionGranContribuyente() != null
                && !comprobante.getEmpresaNumeroResolucionGranContribuyente().isBlank()) {
            filas.add(new Fila("Gran Contribuyente:", comprobante.getEmpresaNumeroResolucionGranContribuyente()));
        }
        if (comprobante.getCamposAdicionales() != null) {
            for (var campo : comprobante.getCamposAdicionales()) {
                filas.add(new Fila(campo.nombre() + ":", reemplazarNuloPorVacio(campo.valor())));
            }
        }
        return filas;
    }

    /** Resumen de totales del RIDE: las filas salen de {@link TotalesComprobante} (compartido con el ticket). */
    private List<String[]> construirTotales(Comprobante comprobante) {
        return TotalesComprobante.calcular(comprobante).stream()
            .map(total -> new String[] {total.etiqueta(), formatearDinero(total.valor())}).toList();
    }

    // ---------------------------------------------------------------------------------------------------------------
    // Dibujo y formato
    // ---------------------------------------------------------------------------------------------------------------

    private void asegurarEspacio(Lienzo lienzo, float alto) throws IOException {
        if (lienzo.posicionVertical - alto < MARGEN) {
            lienzo.abrirPagina();
        }
    }

    private void dibujarCajaRedondeada(PDPageContentStream flujoDeContenido, float posicionHorizontal, float posicionVertical, float ancho, float alto) throws IOException {
        float radioEsquina = RADIO_ESQUINA;
        float factorCurvaBezier = 0.5523f * radioEsquina;
        flujoDeContenido.setLineWidth(0.9f);
        flujoDeContenido.moveTo(posicionHorizontal + radioEsquina, posicionVertical);
        flujoDeContenido.lineTo(posicionHorizontal + ancho - radioEsquina, posicionVertical);
        flujoDeContenido.curveTo(posicionHorizontal + ancho - radioEsquina + factorCurvaBezier, posicionVertical, posicionHorizontal + ancho, posicionVertical + radioEsquina - factorCurvaBezier, posicionHorizontal + ancho, posicionVertical + radioEsquina);
        flujoDeContenido.lineTo(posicionHorizontal + ancho, posicionVertical + alto - radioEsquina);
        flujoDeContenido.curveTo(posicionHorizontal + ancho, posicionVertical + alto - radioEsquina + factorCurvaBezier, posicionHorizontal + ancho - radioEsquina + factorCurvaBezier, posicionVertical + alto, posicionHorizontal + ancho - radioEsquina, posicionVertical + alto);
        flujoDeContenido.lineTo(posicionHorizontal + radioEsquina, posicionVertical + alto);
        flujoDeContenido.curveTo(posicionHorizontal + radioEsquina - factorCurvaBezier, posicionVertical + alto, posicionHorizontal, posicionVertical + alto - radioEsquina + factorCurvaBezier, posicionHorizontal, posicionVertical + alto - radioEsquina);
        flujoDeContenido.lineTo(posicionHorizontal, posicionVertical + radioEsquina);
        flujoDeContenido.curveTo(posicionHorizontal, posicionVertical + radioEsquina - factorCurvaBezier, posicionHorizontal + radioEsquina - factorCurvaBezier, posicionVertical, posicionHorizontal + radioEsquina, posicionVertical);
        flujoDeContenido.closePath();
        flujoDeContenido.stroke();
    }

    /** Etiqueta en negrita y, a su derecha, el valor ya partido en líneas; devuelve la y de la fila siguiente. */
    private float dibujarFilaLineas(PDPageContentStream flujoDeContenido, float posicionHorizontal, float posicionVertical, float anchoEtiqueta, String etiqueta,
            List<String> lineas, float tamano) throws IOException {
        escribirTexto(flujoDeContenido, fuenteNegrita, tamano, posicionHorizontal, posicionVertical, etiqueta);
        float interlinea = tamano + INTERLINEA_ADICIONAL;
        for (String linea : lineas) {
            escribirTexto(flujoDeContenido, fuenteNormal, tamano, posicionHorizontal + anchoEtiqueta, posicionVertical, linea);
            posicionVertical -= interlinea;
        }
        return posicionVertical - SEPARACION_FILAS;
    }

    /** Lo que baja {@link #filaLineas} al dibujar una fila de {@code lineas} líneas: la medida y el dibujo usan la misma cuenta. */
    static float calcularAvanceFila(int lineas, float tamano) {
        return lineas * (tamano + INTERLINEA_ADICIONAL) + SEPARACION_FILAS;
    }

    /** Alto del recuadro del comprador: lo que ocupan sus filas (ya partidas en líneas), con un mínimo. */
    static float calcularAltoCajaComprador(List<List<String>> lineasPorFila) {
        float alto = MARGEN_SUPERIOR_COMPRADOR;
        for (List<String> lineas : lineasPorFila) {
            alto += calcularAvanceFila(lineas.size(), TAMANO_COMPRADOR);
        }
        return Math.max(ALTO_MINIMO_CAJA_COMPRADOR, alto);
    }

    private void escribirTexto(PDPageContentStream flujoDeContenido, PDFont fuente, float tamano, float posicionHorizontal, float posicionVertical, String texto)
            throws IOException {
        flujoDeContenido.setFont(fuente, tamano);
        flujoDeContenido.beginText();
        flujoDeContenido.newLineAtOffset(posicionHorizontal, posicionVertical);
        flujoDeContenido.showText(sanear(texto));
        flujoDeContenido.endText();
    }

    private void escribirTextoCentrado(PDPageContentStream flujoDeContenido, PDFont fuente, float tamano, float centro, float posicionVertical,
            String texto) throws IOException {
        escribirTexto(flujoDeContenido, fuente, tamano, centro - medirAnchoTexto(fuente, tamano, sanear(texto)) / 2, posicionVertical, texto);
    }

    private void escribirTextoDerecha(PDPageContentStream flujoDeContenido, PDFont fuente, float tamano, float derecha, float posicionVertical,
            String texto) throws IOException {
        escribirTexto(flujoDeContenido, fuente, tamano, derecha - medirAnchoTexto(fuente, tamano, sanear(texto)), posicionVertical, texto);
    }

    /** El mayor tamano (hasta {@code maximo}) con el que el texto cabe en {@code ancho}; los nombres largos se achican. */
    private float calcularTamanoQueCabe(PDFont fuente, String texto, float maximo, float ancho) throws IOException {
        float tamano = maximo;
        while (tamano > 8 && medirAnchoTexto(fuente, tamano, sanear(texto)) > ancho) {
            tamano -= 1;
        }
        return tamano;
    }

    private float medirAnchoTexto(PDFont fuente, float tamano, String texto) throws IOException {
        return fuente.getStringWidth(texto) / 1000f * tamano;
    }

    /** Parte el texto en líneas que quepan en {@code ancho}, cortando por palabras (y por letras si una no cabe). */
    private List<String> ajustar(String texto, PDFont fuente, float tamano, float ancho) throws IOException {
        List<String> lineas = new ArrayList<>();
        String limpio = sanear(reemplazarNuloPorVacio(texto)).trim();
        if (limpio.isEmpty()) {
            lineas.add("");
            return lineas;
        }
        StringBuilder actual = new StringBuilder();
        for (String palabra : limpio.split("\\s+")) {
            String candidata = actual.length() == 0 ? palabra : actual + " " + palabra;
            if (medirAnchoTexto(fuente, tamano, candidata) <= ancho) {
                actual = new StringBuilder(candidata);
                continue;
            }
            if (actual.length() > 0) {
                lineas.add(actual.toString());
                actual = new StringBuilder();
            }
            String resto = palabra;
            while (medirAnchoTexto(fuente, tamano, resto) > ancho && resto.length() > 1) {
                int corte = resto.length() - 1;
                while (corte > 1 && medirAnchoTexto(fuente, tamano, resto.substring(0, corte)) > ancho) {
                    corte--;
                }
                lineas.add(resto.substring(0, corte));
                resto = resto.substring(corte);
            }
            actual.append(resto);
        }
        if (actual.length() > 0) {
            lineas.add(actual.toString());
        }
        return lineas;
    }

    /** PDFBox (fuentes estándar WinAnsi) no soporta todo Unicode — se filtra a caracteres representables. */
    private String sanear(String texto) {
        StringBuilder constructorDeTexto = new StringBuilder(texto.length());
        for (char ch : texto.toCharArray()) {
            constructorDeTexto.append(ch >= 32 && ch < 256 ? ch : '?');
        }
        return constructorDeTexto.toString();
    }

    private String reemplazarNuloPorVacio(String valor) {
        return valor == null ? "" : valor;
    }

    private String formatearDinero(BigDecimal valor) {
        return (valor == null ? BigDecimal.ZERO : valor).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    /** Cantidad y precio unitario con al menos 4 decimales (el SRI admite hasta 6). */
    private String formatearNumero(BigDecimal valor, int decimalesMinimos) {
        if (valor == null) {
            return "";
        }
        int escala = Math.min(Math.max(valor.scale(), decimalesMinimos), 6);
        return valor.setScale(escala, RoundingMode.HALF_UP).toPlainString();
    }

    /** Rojo por defecto si {@code hex} es {@code null} o no es un color RGB válido de 6 dígitos (con o sin '#'). */
    private float[] interpretarColor(String colorHexadecimal) {
        if (colorHexadecimal == null) {
            return COLOR_NUMERO_POR_DEFECTO;
        }
        String limpio = colorHexadecimal.startsWith("#") ? colorHexadecimal.substring(1) : colorHexadecimal;
        if (!limpio.matches("[0-9a-fA-F]{6}")) {
            return COLOR_NUMERO_POR_DEFECTO;
        }
        return new float[] {
            Integer.parseInt(limpio.substring(0, 2), 16) / 255f,
            Integer.parseInt(limpio.substring(2, 4), 16) / 255f,
            Integer.parseInt(limpio.substring(4, 6), 16) / 255f};
    }
}
