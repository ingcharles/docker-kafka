package com.facturacion.firma.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

import com.facturacion.firma.domain.model.enums.AmbienteSri;

/**
 * Contribuyente (persona natural o jurídica) que emite comprobantes electrónicos.
 * Es la raíz del modelo multi-tenant: cada comprobante, en {@code comprobantes-service},
 * pertenece a exactamente una empresa identificado por {@link #id}.
 */
public class Empresa {

    /** Anexo 21: número de resolución de agente de retención, sin ceros a la izquierda (máximo 8 dígitos). */
    public static final String PATRON_AGENTE_RETENCION = "[1-9]\\d{0,7}";
    /** Anexo 22: régimen RIMPE de la empresa. */
    public static final String PATRON_REGIMEN_RIMPE = "RIMPE|NEGOCIO_POPULAR";

    private UUID id;
    private String ruc;
    private String razonSocial;
    private String nombreComercial;
    private String direccionMatriz;
    private boolean obligadoContabilidad;
    private boolean contribuyenteEspecial;
    private String numeroContribuyenteEspecial;
    private boolean esGranContribuyente;
    private String numeroResolucionGranContribuyente;
    /** Anexo 21; null si no es agente de retención. */
    private String agenteRetencion;
    /** Anexo 22: RIMPE o NEGOCIO_POPULAR; null si no es RIMPE. */
    private String regimenRimpe;
    private AmbienteSri ambiente;
    private String establecimientoDefecto;
    private String puntoEmisionDefecto;
    private boolean activo;
    private Instant creadoEn;
    private Instant actualizadoEn;
    /** Logo para el RIDE (PNG o JPEG) y su tipo MIME; null si la empresa no subió uno. */
    private byte[] logo;
    private String logoTipo;

    public Empresa() {
    }

    public Empresa(UUID id, String ruc, String razonSocial, String nombreComercial, String direccionMatriz,
            boolean obligadoContabilidad, boolean contribuyenteEspecial, String numeroContribuyenteEspecial,
            boolean esGranContribuyente, String numeroResolucionGranContribuyente,
            AmbienteSri ambiente, String establecimientoDefecto,
            String puntoEmisionDefecto, boolean activo, Instant creadoEn, Instant actualizadoEn) {
        this.id = id;
        this.ruc = ruc;
        this.razonSocial = razonSocial;
        this.nombreComercial = nombreComercial;
        this.direccionMatriz = direccionMatriz;
        this.obligadoContabilidad = obligadoContabilidad;
        this.contribuyenteEspecial = contribuyenteEspecial;
        this.numeroContribuyenteEspecial = numeroContribuyenteEspecial;
        this.esGranContribuyente = esGranContribuyente;
        this.numeroResolucionGranContribuyente = numeroResolucionGranContribuyente;
        this.ambiente = ambiente;
        this.establecimientoDefecto = establecimientoDefecto;
        this.puntoEmisionDefecto = puntoEmisionDefecto;
        this.activo = activo;
        this.creadoEn = creadoEn;
        this.actualizadoEn = actualizadoEn;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public String getRazonSocial() {
        return razonSocial;
    }

    public void setRazonSocial(String razonSocial) {
        this.razonSocial = razonSocial;
    }

    public String getNombreComercial() {
        return nombreComercial;
    }

    public void setNombreComercial(String nombreComercial) {
        this.nombreComercial = nombreComercial;
    }

    public String getDireccionMatriz() {
        return direccionMatriz;
    }

    public void setDireccionMatriz(String direccionMatriz) {
        this.direccionMatriz = direccionMatriz;
    }

    public boolean isObligadoContabilidad() {
        return obligadoContabilidad;
    }

    public void setObligadoContabilidad(boolean obligadoContabilidad) {
        this.obligadoContabilidad = obligadoContabilidad;
    }

    public boolean isContribuyenteEspecial() {
        return contribuyenteEspecial;
    }

    public void setContribuyenteEspecial(boolean contribuyenteEspecial) {
        this.contribuyenteEspecial = contribuyenteEspecial;
    }

    public String getNumeroContribuyenteEspecial() {
        return numeroContribuyenteEspecial;
    }

    public void setNumeroContribuyenteEspecial(String numeroContribuyenteEspecial) {
        this.numeroContribuyenteEspecial = numeroContribuyenteEspecial;
    }

    public boolean isEsGranContribuyente() {
        return esGranContribuyente;
    }

    public void setEsGranContribuyente(boolean esGranContribuyente) {
        this.esGranContribuyente = esGranContribuyente;
    }

    public String getNumeroResolucionGranContribuyente() {
        return numeroResolucionGranContribuyente;
    }

    public void setNumeroResolucionGranContribuyente(String numeroResolucionGranContribuyente) {
        this.numeroResolucionGranContribuyente = numeroResolucionGranContribuyente;
    }

    public String getAgenteRetencion() {
        return agenteRetencion;
    }

    public void setAgenteRetencion(String agenteRetencion) {
        this.agenteRetencion = agenteRetencion;
    }

    public String getRegimenRimpe() {
        return regimenRimpe;
    }

    public void setRegimenRimpe(String regimenRimpe) {
        this.regimenRimpe = regimenRimpe;
    }

    public AmbienteSri getAmbiente() {
        return ambiente;
    }

    public void setAmbiente(AmbienteSri ambiente) {
        this.ambiente = ambiente;
    }

    public String getEstablecimientoDefecto() {
        return establecimientoDefecto;
    }

    public void setEstablecimientoDefecto(String establecimientoDefecto) {
        this.establecimientoDefecto = establecimientoDefecto;
    }

    public String getPuntoEmisionDefecto() {
        return puntoEmisionDefecto;
    }

    public void setPuntoEmisionDefecto(String puntoEmisionDefecto) {
        this.puntoEmisionDefecto = puntoEmisionDefecto;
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

    public byte[] getLogo() {
        return logo;
    }

    public void setLogo(byte[] logo) {
        this.logo = logo;
    }

    public String getLogoTipo() {
        return logoTipo;
    }

    public void setLogoTipo(String logoTipo) {
        this.logoTipo = logoTipo;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
