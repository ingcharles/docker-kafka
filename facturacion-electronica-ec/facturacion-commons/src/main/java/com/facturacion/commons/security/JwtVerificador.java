package com.facturacion.commons.security;

import java.security.PublicKey;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import jakarta.enterprise.context.ApplicationScoped;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;

import com.facturacion.commons.error.CodigoLogComun;
import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.exception.TokenInvalidoException;

/**
 * Verifica localmente (sin llamada de red) el JWT que identidad-service emitió como api-key o sesión. La firma es
 * asimétrica (Ed25519 o RSA): este servicio solo tiene la llave pública
 * ({@code identidad.jwt.clave-publica}), así que comprometerlo NO permite fabricar tokens; solo identidad-service,
 * que guarda la privada, puede emitirlos. Solo verifica, nunca firma.
 * <p>
 * Una api-key vale para <b>una única empresa y un único rol</b>: debe traer exactamente un {@code ruc} (13 dígitos) y
 * un {@code rol} (ADMIN, OPERADOR o LECTURA) como texto, un {@code jti} (para poder revocarla) y un vencimiento
 * ({@code exp}); si falta o no tiene esa forma se rechaza, aunque la firma sea válida. Además se exige el emisor
 * ({@code iss}) de identidad-service.
 * <p>
 * El mensaje que recibe el cliente es genérico: el detalle de JJWT (firma, expiración, formato) solo va al log, porque
 * le serviría a un atacante para distinguir un token mal firmado de uno vencido.
 */
@ApplicationScoped
public class JwtVerificador {

    /** Valor del claim {@code iss} con el que identidad-service firma todos sus tokens. */
    public static final String EMISOR = "facturacion-identidad";

    private static final Logger LOG = Logger.getLogger(JwtVerificador.class);

    private static final String CLAIM_TIPO = "tipo";
    private static final String CLAIM_RUC = "ruc";
    private static final String CLAIM_ROL = "rol";
    private static final String CLAIM_ESTABLECIMIENTO = "establecimiento";
    private static final String CLAIM_PUNTO_EMISION = "puntoEmision";
    /** Solo en el token web: lista de permisos efectivos {@code modulo:accion}. Una api-key no lo lleva. */
    public static final String CLAIM_PERMISOS = "perms";
    private static final String TIPO_API_KEY = "api_key";
    private static final String TIPO_SESION = "sesion";
    private static final String TIPO_SUPER_ADMIN = "super_admin";
    private static final Pattern RUC = Pattern.compile("\\d{13}");
    private static final Pattern CODIGO_TRES_DIGITOS = Pattern.compile("\\d{3}");
    private static final Set<String> ROLES = Set.of("ADMIN", "OPERADOR", "LECTURA");

    private final PublicKey clavePublica;
    private final RevocacionApiKeys revocaciones;

    public JwtVerificador(@ConfigProperty(name = "identidad.jwt.clave-publica") String clavePublica,
            RevocacionApiKeys revocaciones) {
        this.clavePublica = ClavesJwt.leerPublica(clavePublica);
        this.revocaciones = revocaciones;
    }

    public TokenPrincipal verificar(String token) {
        Claims claims = parsear(token);
        if (!TIPO_API_KEY.equals(leerTipo(claims))) {
            throw new TokenInvalidoException(ErrorComun.TOKEN_NO_ES_API_KEY);
        }
        return crearPrincipalDeApiKey(claims);
    }

    /** Solo para endpoints {@link SoloSuperAdmin}: exige el token de super admin, que no lleva ruc ni rol. */
    public TokenPrincipal verificarSuperAdmin(String token) {
        Claims claims = parsear(token);
        if (!TIPO_SUPER_ADMIN.equals(leerTipo(claims))) {
            throw new TokenInvalidoException(ErrorComun.TOKEN_NO_ES_SUPER_ADMIN);
        }
        TokenPrincipal principal = new TokenPrincipal();
        principal.setUsuarioId(leerUsuarioId(claims));
        principal.setSuperAdmin(true);
        return principal;
    }

    /**
     * Solo para endpoints {@link PermiteSuperAdmin}: acepta una api-key o el token de super admin (sin ruc ni rol).
     */
    public TokenPrincipal verificarApiKeyOSuperAdmin(String token) {
        Claims claims = parsear(token);
        String tipo = leerTipo(claims);
        if (TIPO_API_KEY.equals(tipo)) {
            return crearPrincipalDeApiKey(claims);
        }
        if (TIPO_SUPER_ADMIN.equals(tipo)) {
            TokenPrincipal principal = new TokenPrincipal();
            principal.setUsuarioId(leerUsuarioId(claims));
            principal.setSuperAdmin(true);
            return principal;
        }
        throw new TokenInvalidoException(ErrorComun.TOKEN_NO_ES_API_KEY_NI_SUPER_ADMIN);
    }

    /**
     * Solo para endpoints {@link PermiteSesion}: acepta también un token de sesión de identidad-service, con
     * {@code ruc}/{@code rol}/{@code establecimiento}/{@code puntoEmision} en {@code null}.
     */
    public TokenPrincipal verificarApiKeyOSesion(String token) {
        Claims claims = parsear(token);
        String tipo = leerTipo(claims);
        if (TIPO_API_KEY.equals(tipo)) {
            return crearPrincipalDeApiKey(claims);
        }
        if (TIPO_SESION.equals(tipo)) {
            TokenPrincipal principal = new TokenPrincipal();
            principal.setUsuarioId(leerUsuarioId(claims));
            return principal;
        }
        throw new TokenInvalidoException(ErrorComun.TOKEN_NO_ES_API_KEY_NI_SESION);
    }

    private TokenPrincipal crearPrincipalDeApiKey(Claims claims) {
        String ruc = leerTexto(claims, CLAIM_RUC);
        String rol = leerTexto(claims, CLAIM_ROL);
        String establecimiento = leerTexto(claims, CLAIM_ESTABLECIMIENTO);
        String puntoEmision = leerTexto(claims, CLAIM_PUNTO_EMISION);
        if (ruc == null || !RUC.matcher(ruc).matches()) {
            throw crearRechazo("la api-key no trae exactamente un ruc de 13 dígitos");
        }
        if (rol == null || !ROLES.contains(rol)) {
            throw crearRechazo("la api-key no trae exactamente un rol válido");
        }
        if (claims.getId() == null || claims.getId().isBlank()) {
            throw crearRechazo("la api-key no trae jti (no se podría revocar)");
        }
        if (claims.getExpiration() == null) {
            throw crearRechazo("la api-key no vence");
        }
        if (establecimiento != null && !CODIGO_TRES_DIGITOS.matcher(establecimiento).matches()) {
            throw crearRechazo("establecimiento con formato inválido");
        }
        if (puntoEmision != null && (establecimiento == null || !CODIGO_TRES_DIGITOS.matcher(puntoEmision).matches())) {
            throw crearRechazo("puntoEmision sin establecimiento o con formato inválido");
        }
        TokenPrincipal principal = new TokenPrincipal();
        principal.setUsuarioId(leerUsuarioId(claims));
        principal.setRuc(ruc);
        principal.setRol(rol);
        // null en tokens sin acotar — sin restricción.
        principal.setEstablecimiento(establecimiento);
        principal.setPuntoEmision(puntoEmision);
        principal.setPermisos(leerPermisos(claims));
        return principal;
    }

    /** {@code null} si el token no trae permisos (api-key); si los trae, deben ser una lista de textos. */
    private Set<String> leerPermisos(Claims claims) {
        Object valor = claims.get(CLAIM_PERMISOS);
        if (valor == null) {
            return null;
        }
        if (!(valor instanceof Collection<?> lista)) {
            throw crearRechazo("el claim " + CLAIM_PERMISOS + " debe ser una lista");
        }
        Set<String> permisos = new HashSet<>();
        for (Object permiso : lista) {
            if (!(permiso instanceof String texto)) {
                throw crearRechazo("el claim " + CLAIM_PERMISOS + " debe tener solo textos");
            }
            permisos.add(texto);
        }
        return Set.copyOf(permisos);
    }

    private Claims parsear(String token) {
        Claims claims;
        try {
            claims = Jwts.parser().verifyWith(clavePublica).requireIssuer(EMISOR).build().parseSignedClaims(token)
                .getPayload();
        } catch (JwtException | IllegalArgumentException excepcion) {
            LogCodificado.debug(LOG, CodigoLogComun.TOKEN_RECHAZADO, null, excepcion.getMessage());
            throw new TokenInvalidoException(excepcion, ErrorComun.TOKEN_EXPIRADO_O_INVALIDO);
        }
        // La firma, el emisor y el vencimiento ya son válidos; falta saber si identidad-service la revocó antes de que venza.
        if (revocaciones.esRevocada(claims.getId())) {
            throw new TokenInvalidoException(ErrorComun.API_KEY_REVOCADA);
        }
        return claims;
    }

    private String leerTipo(Claims claims) {
        return leerTexto(claims, CLAIM_TIPO);
    }

    private UUID leerUsuarioId(Claims claims) {
        try {
            return UUID.fromString(claims.getSubject());
        } catch (IllegalArgumentException | NullPointerException excepcion) {
            throw crearRechazo("el subject no es un usuario válido");
        }
    }

    /** El claim como texto; {@code null} si no existe. Si existe pero no es texto (p. ej. una lista) se rechaza. */
    private String leerTexto(Claims claims, String nombre) {
        Object valor = claims.get(nombre);
        if (valor == null) {
            return null;
        }
        if (!(valor instanceof String texto)) {
            throw crearRechazo("el claim " + nombre + " debe ser un único texto");
        }
        return texto;
    }

    private TokenInvalidoException crearRechazo(String motivo) {
        LogCodificado.debug(LOG, CodigoLogComun.TOKEN_RECHAZADO, null, motivo);
        return new TokenInvalidoException(ErrorComun.TOKEN_EXPIRADO_O_INVALIDO);
    }
}
