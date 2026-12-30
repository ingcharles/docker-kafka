package com.facturacion.identidad.infrastructure.qr;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.identidad.domain.port.GeneradorDeQr;
import com.facturacion.identidad.shared.error.IdentidadError;

/** QR como SVG: se escala sin perder nitidez y no necesita las librerías gráficas de Java. */
@ApplicationScoped
public class GeneradorDeQrSvg implements GeneradorDeQr {

    /** Módulos en blanco alrededor, como pide la norma para que la cámara lo reconozca. */
    private static final int MARGEN = 4;
    private static final String PREFIJO = "data:image/svg+xml;base64,";
    private static final String APERTURA = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 %d %d\" shape-rendering=\"crispEdges\">"
        + "<rect width=\"100%%\" height=\"100%%\" fill=\"#fff\"/><path fill=\"#000\" d=\"";
    private static final String CIERRE = "\"/></svg>";
    private static final String MODULO = "M%d %dh1v1h-1z";

    @Override
    public String generar(String texto) {
        try {
            // Con 0 x 0 la matriz sale con un punto por módulo: el tamaño final lo pone la pantalla.
            BitMatrix matriz = new QRCodeWriter().encode(texto, BarcodeFormat.QR_CODE, 0, 0,
                Map.of(EncodeHintType.MARGIN, MARGEN));
            StringBuilder svg = new StringBuilder(APERTURA.formatted(matriz.getWidth(), matriz.getHeight()));
            for (int fila = 0; fila < matriz.getHeight(); fila++) {
                for (int columna = 0; columna < matriz.getWidth(); columna++) {
                    if (matriz.get(columna, fila)) {
                        svg.append(MODULO.formatted(columna, fila));
                    }
                }
            }
            return PREFIJO + Base64.getEncoder().encodeToString(svg.append(CIERRE).toString().getBytes(StandardCharsets.UTF_8));
        } catch (WriterException excepcion) {
            throw new ErrorInternoException(excepcion, IdentidadError.QR_FALLIDO);
        }
    }
}
