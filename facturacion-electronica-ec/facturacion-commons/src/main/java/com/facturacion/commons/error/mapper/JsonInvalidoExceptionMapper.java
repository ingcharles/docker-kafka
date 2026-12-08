package com.facturacion.commons.error.mapper;

import jakarta.json.bind.JsonbException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import com.facturacion.commons.error.ApiErrorResponse;
import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.error.Mensajes;

/**
 * Un cuerpo que no es JSON o que trae un valor del tipo equivocado (un enum que no existe, un texto donde va un número)
 * es un error del cliente: 400. No se devuelve el mensaje de JSON-B porque expone nombres internos de clases.
 */
@Provider
public class JsonInvalidoExceptionMapper implements ExceptionMapper<JsonbException> {

    private static final String ERROR_HTTP = "Bad Request";

    @Override
    public Response toResponse(JsonbException exception) {
        return Response.status(Response.Status.BAD_REQUEST).entity(construirCuerpo()).type(MediaType.APPLICATION_JSON).build();
    }

    static ApiErrorResponse construirCuerpo() {
        return new ApiErrorResponse(400, ERROR_HTTP, Mensajes.obtenerTexto(ErrorComun.JSON_INVALIDO), null,
            ErrorComun.JSON_INVALIDO.codigo());
    }
}
