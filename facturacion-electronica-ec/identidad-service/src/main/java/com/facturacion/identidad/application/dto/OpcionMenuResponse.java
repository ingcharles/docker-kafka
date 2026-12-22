package com.facturacion.identidad.application.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Una opción del menú de un usuario. Si trae {@code ruta} (y {@code modulo}) es una pantalla: se abre en
 * {@code /<modulo>/<ruta>}. Si no, es una carpeta y sus {@code opciones} son lo que contiene, a cualquier profundidad.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class OpcionMenuResponse {

    private String codigo;
    private String etiqueta;
    private String icono;
    private String modulo;
    private String ruta;
    private String permiso;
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

    public String getModulo() {
        return modulo;
    }

    public void setModulo(String modulo) {
        this.modulo = modulo;
    }

    public String getRuta() {
        return ruta;
    }

    public void setRuta(String ruta) {
        this.ruta = ruta;
    }

    public String getPermiso() {
        return permiso;
    }

    public void setPermiso(String permiso) {
        this.permiso = permiso;
    }

    public List<OpcionMenuResponse> getOpciones() {
        return opciones;
    }

    public void setOpciones(List<OpcionMenuResponse> opciones) {
        this.opciones = opciones;
    }
}
