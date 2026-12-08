package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import org.eclipse.microprofile.openapi.annotations.media.Schema;

import com.facturacion.identidad.domain.model.enums.Rol;

public class CambiarRolMiembroRequest {

    @NotBlank
    @Pattern(regexp = "ADMIN|OPERADOR|LECTURA", message = "el rol debe ser ADMIN, OPERADOR o LECTURA")
    @Schema(implementation = Rol.class)
    private String rol;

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

    public String getRol() {
        return rol;
    }

    public void setRol(String rol) {
        this.rol = rol;
    }
}
