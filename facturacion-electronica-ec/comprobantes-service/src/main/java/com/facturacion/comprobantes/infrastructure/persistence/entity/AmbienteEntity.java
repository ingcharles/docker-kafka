package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Ambiente del SRI (PRUEBAS, PRODUCCION): código y nombre; los datos de la empresa guardan el código. */
@Entity
@Table(name = "ambiente")
public class AmbienteEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column
    public boolean predeterminado;
}
