package com.facturacion.identidad.application.dto;

import java.util.List;

/** El menú de una persona (en una empresa, si se indicó) y los permisos con que trabaja. */
public class MenuResponse {

    private String ruc;
    private List<String> permisos;
    private List<ModuloMenuResponse> modulos;

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public List<String> getPermisos() {
        return permisos;
    }

    public void setPermisos(List<String> permisos) {
        this.permisos = permisos;
    }

    public List<ModuloMenuResponse> getModulos() {
        return modulos;
    }

    public void setModulos(List<ModuloMenuResponse> modulos) {
        this.modulos = modulos;
    }
}
