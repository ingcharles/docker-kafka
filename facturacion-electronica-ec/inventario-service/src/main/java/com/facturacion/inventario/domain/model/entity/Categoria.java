package com.facturacion.inventario.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

public class Categoria {

    private UUID id;
    /** RUC de la empresa dueña de la categoría. */
    private String ruc;
    private String nombre;
    /** Categoría de la que esta cuelga (árbol: Bebidas > Gaseosas); null si es de primer nivel. */
    private UUID categoriaPadreId;
    private String descripcion;
    private boolean activa;
    private Instant creadoEn;

    public Categoria() {
    }

    public Categoria(UUID id, String ruc, String nombre, UUID categoriaPadreId, String descripcion, boolean activa,
            Instant creadoEn) {
        this.id = id;
        this.ruc = ruc;
        this.nombre = nombre;
        this.categoriaPadreId = categoriaPadreId;
        this.descripcion = descripcion;
        this.activa = activa;
        this.creadoEn = creadoEn;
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
