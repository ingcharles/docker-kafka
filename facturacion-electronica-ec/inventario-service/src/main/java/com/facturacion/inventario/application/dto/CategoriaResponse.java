package com.facturacion.inventario.application.dto;

import java.time.Instant;
import java.util.UUID;

public class CategoriaResponse {

    private UUID id;
    private String ruc;
    private String nombre;
    private UUID categoriaPadreId;
    private String descripcion;
    private boolean activa;
    private Instant creadoEn;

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

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public UUID getCategoriaPadreId() {
        return categoriaPadreId;
    }

    public void setCategoriaPadreId(UUID categoriaPadreId) {
        this.categoriaPadreId = categoriaPadreId;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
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
}
