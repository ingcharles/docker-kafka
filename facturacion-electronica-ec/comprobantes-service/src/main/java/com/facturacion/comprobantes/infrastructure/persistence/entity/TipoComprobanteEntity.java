package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 3: tipos de comprobante; {@code clave} es el nombre que usa el código (FACTURA, NOTA_CREDITO...). */
@Entity
@Table(name = "tipo_comprobante")
public class TipoComprobanteEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String clave;

    @Column
    public String descripcion;

    @Column(name = "dia_limite_anulacion")
    public BigDecimal diaLimiteAnulacion;

    @Column(name = "requiere_aceptacion_anulacion")
    public boolean requiereAceptacionAnulacion;

    @Column
    public boolean predeterminado;
}
