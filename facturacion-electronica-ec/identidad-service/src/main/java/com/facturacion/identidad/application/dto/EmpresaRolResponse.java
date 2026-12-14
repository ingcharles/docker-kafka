package com.facturacion.identidad.application.dto;

import org.eclipse.microprofile.openapi.annotations.media.Schema;

import com.facturacion.identidad.domain.model.enums.Rol;

/** Una empresa (ruc) a la que el usuario tiene acceso, con su rol y, si lo tiene, el establecimiento y punto de emisión al que está acotado. */
public class EmpresaRolResponse {

    private String ruc;
    @Schema(implementation = Rol.class)
    private String rol;
    private String establecimiento;
    private String puntoEmision;
    /** Razón social de la empresa, para mostrarla junto al RUC; null si su registro todavía no llegó a identidad. */
    private String razonSocial;

    public EmpresaRolResponse() {
    }

    public EmpresaRolResponse(String ruc, String rol) {
        this.ruc = ruc;
        this.rol = rol;
    }

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public String getRol() {
        return rol;
    }

    public void setRol(String rol) {
        this.rol = rol;
    }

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

    public String getRazonSocial() {
        return razonSocial;
    }

    public void setRazonSocial(String razonSocial) {
        this.razonSocial = razonSocial;
    }
}
