package com.facturacion.comprobantes.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

/** Cliente (comprador) de la libreta de una empresa. La identificación es única por empresa. */
public class Cliente {

    private UUID id;
    private String empresaRuc;
    private String tipoIdentificacion;
    private String identificacion;
    private String razonSocial;
    private String correo;
    private String direccion;
    private String telefono;
    private boolean activo;
    private Instant creadoEn;
    private Instant actualizadoEn;

    public Cliente() {
    }

    public Cliente(UUID id, String empresaRuc, String tipoIdentificacion, String identificacion, String razonSocial,
            String correo, String direccion, String telefono, boolean activo, Instant creadoEn, Instant actualizadoEn) {
        this.id = id;
        this.empresaRuc = empresaRuc;
        this.tipoIdentificacion = tipoIdentificacion;
        this.identificacion = identificacion;
        this.razonSocial = razonSocial;
        this.correo = correo;
        this.direccion = direccion;
        this.telefono = telefono;
        this.activo = activo;
        this.creadoEn = creadoEn;
        this.actualizadoEn = actualizadoEn;
    }

    /** Cambia los datos editables; la empresa y la identificación no se tocan (son la identidad del cliente). */
    public void actualizarDatos(String tipoIdentificacionNuevo, String razonSocialNueva, String correoNuevo,
            String direccionNueva, String telefonoNuevo, Instant ahora) {
        this.tipoIdentificacion = tipoIdentificacionNuevo;
        this.razonSocial = razonSocialNueva;
        this.correo = correoNuevo;
        this.direccion = direccionNueva;
        this.telefono = telefonoNuevo;
        this.actualizadoEn = ahora;
    }

    public void cambiarEstado(boolean nuevoActivo, Instant ahora) {
        this.activo = nuevoActivo;
        this.actualizadoEn = ahora;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getEmpresaRuc() {
        return empresaRuc;
    }

    public void setEmpresaRuc(String empresaRuc) {
        this.empresaRuc = empresaRuc;
    }

    public String getTipoIdentificacion() {
        return tipoIdentificacion;
    }

    public void setTipoIdentificacion(String tipoIdentificacion) {
        this.tipoIdentificacion = tipoIdentificacion;
    }

    public String getIdentificacion() {
        return identificacion;
    }

    public void setIdentificacion(String identificacion) {
        this.identificacion = identificacion;
    }

    public String getRazonSocial() {
        return razonSocial;
    }

    public void setRazonSocial(String razonSocial) {
        this.razonSocial = razonSocial;
    }

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = correo;
    }

    public String getDireccion() {
        return direccion;
    }

    public void setDireccion(String direccion) {
        this.direccion = direccion;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        this.telefono = telefono;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
