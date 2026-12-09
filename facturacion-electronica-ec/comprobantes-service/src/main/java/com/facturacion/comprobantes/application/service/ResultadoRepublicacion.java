package com.facturacion.comprobantes.application.service;

/** Qué pasó con un comando {@code REPUBLICAR_CONTABLE}, para registrarlo sin tener que adivinarlo. */
public enum ResultadoRepublicacion {
    /** Se volvieron a dejar en el outbox los eventos de los comprobantes pedidos (con {@code eventId} nuevo). */
    PUBLICADA,
    /** El rango o los ids no tenían ningún comprobante contable de la empresa: no se publicó nada. */
    SIN_COMPROBANTES,
    /** El comando está incompleto, no es de este tipo o pide más comprobantes de los permitidos: no se publicó nada. */
    RECHAZADA
}
