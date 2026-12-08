package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Pattern;

/** Pide el token web de una empresa; el establecimiento y el punto de emisión son opcionales y nunca pueden salirse del alcance del miembro. */
public class EmitirTokenWebRequest {

    @Pattern(regexp = "\\d{3}", message = "el establecimiento debe tener 3 dígitos")
    private String establecimiento;

    @Pattern(regexp = "\\d{3}", message = "el punto de emisión debe tener 3 dígitos")
    private String puntoEmision;

    public String getEstablecimiento() {
        return establecimiento;
    }

    public void setEstablecimiento(String establecimiento) {
        this.establecimiento = establecimiento;
    }

    public String getPuntoEmision() {
        return puntoEmision;
    }

    public void setPuntoEmision(String puntoEmision) {
        this.puntoEmision = puntoEmision;
    }
}
