package com.facturacion.commons.interceptor;

import java.lang.reflect.Method;

import jakarta.annotation.Priority;
import jakarta.interceptor.AroundInvoke;
import jakarta.interceptor.Interceptor;
import jakarta.interceptor.InvocationContext;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.CodigoLogComun;
import com.facturacion.commons.error.LogCodificado;

/**
 * Registra con código ({@code GEN-402}) la falla de un consumidor de Kafka: el canal, la cadena de clases de la excepción y
 * de sus causas (p. ej. {@code ErrorInternoException ← UnknownHostException}, que dice qué falló sin abrir el log) y los ids
 * del mensaje ({@code eventId}, {@code comprobanteId}, si los tiene). No incluye el contenido del mensaje ni el texto de
 * las excepciones, que pueden llevar datos del comprobante. Deja pasar la falla intacta.
 */
@LogFallosMensajeria
@Interceptor
@Priority(Interceptor.Priority.LIBRARY_BEFORE)
public class LogFallosMensajeriaInterceptor {

    private static final Logger LOG = Logger.getLogger(LogFallosMensajeriaInterceptor.class);

    /** Separador entre una excepción y su causa en el log. */
    private static final String SEPARADOR_DE_CAUSAS = " ← ";

    /** Tope de causas que se recorren: protege de ciclos y evita líneas enormes. */
    private static final int MAXIMO_DE_CAUSAS = 6;

    @AroundInvoke
    public Object registrar(InvocationContext contexto) throws Exception {
        Object resultado;
        try {
            resultado = contexto.proceed();
        } catch (Exception falla) {
            registrarFalla(contexto, falla);
            throw falla;
        }
        if (resultado instanceof Uni<?> uni) {
            return uni.onFailure().invoke(falla -> registrarFalla(contexto, falla));
        }
        return resultado;
    }

    private static void registrarFalla(InvocationContext contexto, Throwable falla) {
        LogCodificado.error(LOG, CodigoLogComun.MENSAJE_FALLIDO, extraerIdsDelMensaje(contexto.getParameters()),
            obtenerCanal(contexto.getMethod()), describirCausas(falla));
    }

    /** Clases de la excepción y de sus causas, de la más externa a la raíz, sin sus textos. */
    static String describirCausas(Throwable falla) {
        StringBuilder cadena = new StringBuilder();
        Throwable actual = falla;
        for (int profundidad = 0; actual != null && profundidad < MAXIMO_DE_CAUSAS; profundidad++) {
            cadena.append(profundidad == 0 ? "" : SEPARADOR_DE_CAUSAS).append(actual.getClass().getSimpleName());
            actual = actual.equals(actual.getCause()) ? null : actual.getCause();
        }
        return cadena.toString();
    }

    static String obtenerCanal(Method metodo) {
        Incoming incoming = metodo == null ? null : metodo.getAnnotation(Incoming.class);
        return incoming == null ? "desconocido" : incoming.value();
    }

    /** {@code eventId=…, comprobanteId=…} del primer parámetro, si es un mensaje que los expone; vacío si no. */
    static String extraerIdsDelMensaje(Object[] parametros) {
        if (parametros == null || parametros.length == 0 || parametros[0] == null) {
            return null;
        }
        StringBuilder identificadores = new StringBuilder();
        for (String nombre : new String[] {"eventId", "comprobanteId"}) {
            try {
                Object valor = parametros[0].getClass().getMethod(nombre).invoke(parametros[0]);
                if (valor != null) {
                    identificadores.append(identificadores.length() == 0 ? "" : ", ").append(nombre).append('=').append(valor);
                }
            } catch (ReflectiveOperationException | RuntimeException excepcion) {
                // El mensaje no expone ese id: se omite.
            }
        }
        return identificadores.length() == 0 ? null : identificadores.toString();
    }
}
