package com.facturacion.inventario.application.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;

public class ActualizarCategoriaRequest {

    @NotBlank
    private String nombre;

    /** Categoría de la que cuelga; opcional (sin ella es de primer nivel). */
    private UUID categoriaPadreId;

    private String descripcion;

    private boolean activa = true;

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
}
