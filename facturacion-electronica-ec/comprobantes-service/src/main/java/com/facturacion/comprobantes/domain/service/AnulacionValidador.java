package com.facturacion.comprobantes.domain.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Set;

import com.facturacion.commons.error.Mensajes;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoIdentificacionSri;
import com.facturacion.comprobantes.domain.model.vo.CondicionAnulacion;
import com.facturacion.comprobantes.domain.model.vo.ReglaAnulacion;
import com.facturacion.comprobantes.shared.error.CodigoError;

/** Limitaciones del SRI para anular (Resoluciones NAC-DGERCGC25-00000014 y 00000017). */
public final class AnulacionValidador {

    private AnulacionValidador() {
    }

    public static boolean esDeConsumidorFinal(Comprobante comprobante) {
        return TipoIdentificacionSri.CONSUMIDOR_FINAL.codigo().equals(comprobante.getCompradorTipoIdentificacion());
    }

    public static CondicionAnulacion evaluar(Comprobante comprobante, ReglaAnulacion regla) {
        if (esDeConsumidorFinal(comprobante)) {
            return new CondicionAnulacion(false, Mensajes.obtenerTexto(CodigoError.ANULACION_CONSUMIDOR_FINAL), null, false);
        }
        return new CondicionAnulacion(true, null, calcularFechaLimite(comprobante, regla),
            regla.requiereAceptacion() && !esReceptorDelExterior(comprobante));
    }

    /**
     * @param diaAnulacion        cuándo se anuló en el portal del SRI
     * @param aceptadaPorReceptor confirmación de que el receptor aceptó; solo cuenta si la regla la pide
     */
    public static void validar(Comprobante comprobante, ReglaAnulacion regla, LocalDate diaAnulacion,
            boolean aceptadaPorReceptor) {
        if (esDeConsumidorFinal(comprobante)) {
            throw new ErrorNegocioException(CodigoError.ANULACION_CONSUMIDOR_FINAL);
        }
        LocalDate emision = FechasSri.convertirAFecha(comprobante.getFechaEmision());
        if (diaAnulacion.isBefore(emision)) {
            throw new ErrorNegocioException(CodigoError.ANULACION_ANTES_DE_EMITIR, diaAnulacion, emision);
        }
        CondicionAnulacion condicion = evaluar(comprobante, regla);
        if (condicion.fechaLimite() != null && diaAnulacion.isAfter(condicion.fechaLimite())) {
            throw new ErrorNegocioException(CodigoError.ANULACION_FUERA_DE_PLAZO, condicion.fechaLimite());
        }
        if (condicion.requiereAceptacion() && !aceptadaPorReceptor) {
            throw new ErrorNegocioException(CodigoError.ANULACION_SIN_ACEPTACION);
        }
    }

    public static LocalDate calcularFechaLimite(Comprobante comprobante, ReglaAnulacion regla) {
        if (regla.diaLimite() == null) {
            return null;
        }
        LocalDate limite = FechasSri.convertirAFecha(comprobante.getFechaEmision()).plusMonths(1)
            .withDayOfMonth(regla.diaLimite());
        while (esNoLaborable(limite, regla.feriados())) {
            limite = limite.plusDays(1);
        }
        return limite;
    }

    private static boolean esNoLaborable(LocalDate dia, Set<LocalDate> feriados) {
        return DayOfWeek.SATURDAY.equals(dia.getDayOfWeek()) || DayOfWeek.SUNDAY.equals(dia.getDayOfWeek())
            || feriados.contains(dia);
    }

    private static boolean esReceptorDelExterior(Comprobante comprobante) {
        String tipo = comprobante.getCompradorTipoIdentificacion();
        return TipoIdentificacionSri.PASAPORTE.codigo().equals(tipo)
            || TipoIdentificacionSri.IDENTIFICACION_EXTERIOR.codigo().equals(tipo);
    }
}
