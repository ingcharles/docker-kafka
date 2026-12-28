package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Estados del correo de un comprobante (enum EstadoNotificacion de notificación), con el nombre que ve la persona. */
@Entity
@Table(name = "estado_correo")
public class EstadoCorreoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
