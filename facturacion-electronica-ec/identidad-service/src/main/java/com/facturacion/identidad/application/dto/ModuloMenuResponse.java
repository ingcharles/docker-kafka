package com.facturacion.identidad.application.dto;

import java.util.List;

/** Un módulo del menú con las pantallas que el usuario puede ver. */
public class ModuloMenuResponse {

    private String codigo;
    private String etiqueta;
    private String icono;
    private List<OpcionMenuResponse> opciones;

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public void setEtiqueta(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getIcono() {
        return icono;
    }

    public void setIcono(String icono) {
        this.icono = icono;
    }

    public List<OpcionMenuResponse> getOpciones() {
        return opciones;
    }

    public void setOpciones(List<OpcionMenuResponse> opciones) {
        this.opciones = opciones;
    }
}
