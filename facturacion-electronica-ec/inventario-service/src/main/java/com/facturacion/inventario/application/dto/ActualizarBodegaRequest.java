package com.facturacion.inventario.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ActualizarBodegaRequest {

    @NotBlank
    @Size(max = 200)
    private String nombre;

    @Size(max = 300)
    private String direccion;

    private boolean activa;

    /** Pasar `true` hace principal a esta bodega (la principal anterior deja de serlo). */
    private boolean esPrincipal;

    public ActualizarBodegaRequest() {
    }

    public ActualizarBodegaRequest(String nombre, String direccion, boolean activa, boolean esPrincipal) {
        this.nombre = nombre;
        this.direccion = direccion;
        this.activa = activa;
        this.esPrincipal = esPrincipal;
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

    public boolean isActiva() {
        return activa;
    }

    public void setActiva(boolean activa) {
        this.activa = activa;
    }

    public boolean isEsPrincipal() {
        return esPrincipal;
    }

    public void setEsPrincipal(boolean esPrincipal) {
        this.esPrincipal = esPrincipal;
    }
}
