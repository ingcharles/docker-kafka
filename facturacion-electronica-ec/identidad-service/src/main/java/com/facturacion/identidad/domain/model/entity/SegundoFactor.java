package com.facturacion.identidad.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

/** Segundo factor de una cuenta: su secreto cifrado y, mientras inicia sesión, el desafío pendiente. */
public class SegundoFactor {

    private UUID id;
    private UUID usuarioId;
    private byte[] secretoCifrado;
    private boolean activo;
    private Long ultimoPaso;
    private String desafioHuella;
    private Instant desafioVenceEn;
    private Instant creadoEn;
    private Instant actualizadoEn;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getUsuarioId() {
        return usuarioId;
    }

    public void setUsuarioId(UUID usuarioId) {
        this.usuarioId = usuarioId;
    }

    public byte[] getSecretoCifrado() {
        return secretoCifrado;
    }

    public void setSecretoCifrado(byte[] secretoCifrado) {
        this.secretoCifrado = secretoCifrado;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }

    public Long getUltimoPaso() {
        return ultimoPaso;
    }

    public void setUltimoPaso(Long ultimoPaso) {
        this.ultimoPaso = ultimoPaso;
    }

    public String getDesafioHuella() {
        return desafioHuella;
    }

    public void setDesafioHuella(String desafioHuella) {
        this.desafioHuella = desafioHuella;
    }

    public Instant getDesafioVenceEn() {
        return desafioVenceEn;
    }

    public void setDesafioVenceEn(Instant desafioVenceEn) {
        this.desafioVenceEn = desafioVenceEn;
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
