package com.facturacion.inventario.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

/** Bodega o almacén de una empresa: el lugar donde se guarda la existencia de los ítems. Cada empresa tiene una principal. */
public class Bodega {

    private UUID id;

    /** RUC de la empresa dueña. */
    private String ruc;

    private String codigo;

    private String nombre;

    private String direccion;

    private boolean esPrincipal;

    private boolean activa;

    private Instant creadoEn;

    private Instant actualizadoEn;

    public Bodega() {
    }

    public Bodega(UUID id, String ruc, String codigo, String nombre, String direccion, boolean esPrincipal, boolean activa, Instant creadoEn, Instant actualizadoEn) {
        this.id = id;
        this.ruc = ruc;
        this.codigo = codigo;
        this.nombre = nombre;
        this.direccion = direccion;
        this.esPrincipal = esPrincipal;
        this.activa = activa;
        this.creadoEn = creadoEn;
        this.actualizadoEn = actualizadoEn;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getDireccion() {
        return direccion;
    }

    public void setDireccion(String direccion) {
        this.direccion = direccion;
    }

    public boolean isEsPrincipal() {
        return esPrincipal;
    }

    public void setEsPrincipal(boolean esPrincipal) {
        this.esPrincipal = esPrincipal;
    }

    public boolean isActiva() {
        return activa;
    }

    public void setActiva(boolean activa) {
        this.activa = activa;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
