package com.facturacion.identidad.application.dto;

import java.util.List;

/** El menú de un usuario (en una empresa, si se indicó) y los permisos con que trabaja. */
public class MenuResponse {

    private String ruc;
    private List<String> permisos;
    private List<OpcionMenuResponse> opciones;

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

    public List<OpcionMenuResponse> getOpciones() {
        return opciones;
    }

    public void setOpciones(List<OpcionMenuResponse> opciones) {
        this.opciones = opciones;
    }
}
