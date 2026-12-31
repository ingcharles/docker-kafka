package com.facturacion.comprobantes.application.dto;

import java.util.Map;

public class ReferenciaCatalogoResponse {

    private String catalogo;
    private String columnaValor;
    private String columnaTexto;
    private Map<String, String> filtro;

    public String getCatalogo() {
        return catalogo;
    }

    public void setCatalogo(String catalogo) {
        this.catalogo = catalogo;
    }

    public String getColumnaValor() {
        return columnaValor;
    }

    public void setColumnaValor(String columnaValor) {
        this.columnaValor = columnaValor;
    }

    public String getColumnaTexto() {
        return columnaTexto;
    }

    public void setColumnaTexto(String columnaTexto) {
        this.columnaTexto = columnaTexto;
    }

    public Map<String, String> getFiltro() {
        return filtro;
    }

    public void setFiltro(Map<String, String> filtro) {
        this.filtro = filtro;
    }
}
