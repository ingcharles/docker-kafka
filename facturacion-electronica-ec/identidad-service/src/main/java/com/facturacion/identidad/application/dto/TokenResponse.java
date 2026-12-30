package com.facturacion.identidad.application.dto;

/**
 * Respuesta de /usuarios/login: el token de sesión (solo sirve para hablar con este servicio) o, si la cuenta necesita
 * el segundo factor, el desafío con el que se completa en /usuarios/login/segundo-factor.
 */
public class TokenResponse {

    private String token;
    private String desafio;
    private Boolean requiereAlta;

    public TokenResponse() {
    }

    public TokenResponse(String token) {
        this.token = token;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getDesafio() {
        return desafio;
    }

    public void setDesafio(String desafio) {
        this.desafio = desafio;
    }

    public Boolean getRequiereAlta() {
        return requiereAlta;
    }

    public void setRequiereAlta(Boolean requiereAlta) {
        this.requiereAlta = requiereAlta;
    }
}
