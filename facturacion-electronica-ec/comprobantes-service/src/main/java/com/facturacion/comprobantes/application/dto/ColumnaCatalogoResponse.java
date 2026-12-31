package com.facturacion.comprobantes.application.dto;

public class ColumnaCatalogoResponse {

    private String nombre;
    private String tipo;
    private boolean clave;
    private boolean requerido;
    private int maxLong;
    private String valorPorDefecto;
    private ReferenciaCatalogoResponse referencia;

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public boolean isClave() {
        return clave;
    }

    public void setClave(boolean clave) {
        this.clave = clave;
    }

    public boolean isRequerido() {
        return requerido;
    }

    public void setRequerido(boolean requerido) {
        this.requerido = requerido;
    }

    public int getMaxLong() {
        return maxLong;
    }

    public void setMaxLong(int maxLong) {
        this.maxLong = maxLong;
    }

    public String getValorPorDefecto() {
        return valorPorDefecto;
    }

    public void setValorPorDefecto(String valorPorDefecto) {
        this.valorPorDefecto = valorPorDefecto;
    }

    public ReferenciaCatalogoResponse getReferencia() {
        return referencia;
    }

    public void setReferencia(ReferenciaCatalogoResponse referencia) {
        this.referencia = referencia;
    }
}
