package com.facturacion.identidad.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

/** Solicitud de recuperación de contraseña: un token de un solo uso (guardado como hash) con vencimiento. */
public class RecuperacionPassword {

    private final UUID id;
    private final UUID usuarioId;
    private final String tokenHash;
    private final Instant creadoEn;
    private final Instant expiraEn;
    private final Instant usadoEn;

    public RecuperacionPassword(UUID id, UUID usuarioId, String tokenHash, Instant creadoEn, Instant expiraEn,
            Instant usadoEn) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.tokenHash = tokenHash;
        this.creadoEn = creadoEn;
        this.expiraEn = expiraEn;
        this.usadoEn = usadoEn;
    }

    /** Si todavía sirve en {@code ahora}: no se usó ni se invalidó, y no venció. */
    public boolean estaVigente(Instant ahora) {
        return usadoEn == null && expiraEn.isAfter(ahora);
    }

    public UUID getId() {
        return id;
    }

    public UUID getUsuarioId() {
        return usuarioId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getExpiraEn() {
        return expiraEn;
    }

    public Instant getUsadoEn() {
        return usadoEn;
    }
}
