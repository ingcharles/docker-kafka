package com.facturacion.identidad.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.eclipse.microprofile.openapi.annotations.media.Schema;

import com.facturacion.identidad.domain.model.enums.Rol;

/**
 * Un ADMIN del ruc da acceso a un usuario (por su correo) con el rol indicado. Si el correo no tiene cuenta, se crea con
 * esos nombres y la persona su contraseña inicial es el correo y recibe un enlace para cambiarla.
 */
public class AgregarMiembroRequest {

    @NotBlank
    @Email
    private String email;

    /** Solo se usan al crear la cuenta; con una cuenta existente se ignoran. */
    @Size(max = 100)
    private String nombres;

    @Size(max = 100)
    private String apellidos;

    @NotBlank
    @Pattern(regexp = "ADMIN|OPERADOR|LECTURA", message = "el rol debe ser ADMIN, OPERADOR o LECTURA")
    @Schema(implementation = Rol.class)
    private String rol;

    @Pattern(regexp = "\\d{3}", message = "el establecimiento debe tener 3 dígitos")
    private String establecimiento;

    @Pattern(regexp = "\\d{3}", message = "el punto de emisión debe tener 3 dígitos")
    private String puntoEmision;

    public String getNombres() {
        return nombres;
    }

    public void setNombres(String nombres) {
        this.nombres = nombres;
    }

    public String getApellidos() {
        return apellidos;
    }

    public void setApellidos(String apellidos) {
        this.apellidos = apellidos;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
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

    public String getRol() {
        return rol;
    }

    public void setRol(String rol) {
        this.rol = rol;
    }
}
