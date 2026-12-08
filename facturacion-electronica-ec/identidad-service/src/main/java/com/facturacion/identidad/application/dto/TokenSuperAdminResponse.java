package com.facturacion.identidad.application.dto;

import java.time.Instant;

/** Token de super administrador de la plataforma (sin empresa): corto y sin renovación automática. */
public class TokenSuperAdminResponse {

    private String token;
    private Instant expiraEn;

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public Instant getExpiraEn() {
        return expiraEn;
    }

    public void setExpiraEn(Instant expiraEn) {
        this.expiraEn = expiraEn;
    }
}
