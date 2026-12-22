package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;

import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import com.facturacion.commons.exception.TokenInvalidoException;

class JwtVerificadorTest {

    private static final KeyPair EMISOR = par();
    private static final KeyPair AJENO = par();

    private final RevocacionApiKeys revocaciones = new RevocacionApiKeys();
    private final JwtVerificador verificador = new JwtVerificador(base64(EMISOR.getPublic().getEncoded()), revocaciones);
    private final UUID usuario = UUID.randomUUID();

    private static KeyPair par() {
        try {
            return KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        } catch (Exception excepcion) {
            throw new IllegalStateException(excepcion);
        }
    }

    private static String base64(byte[] der) {
        return Base64.getEncoder().encodeToString(der);
    }

    /** Api-key válida de identidad-service; cada prueba la altera para romper una sola cosa. */
    private JwtBuilder base(Instant expira) {
        return Jwts.builder().issuer(JwtVerificador.EMISOR).id(UUID.randomUUID().toString())
            .subject(usuario.toString()).claim("tipo", "api_key").claim("ruc", "1722039953001")
            .claim("rol", "ADMIN").claim("establecimiento", "001").expiration(Date.from(expira));
    }

    private String apiKey(Instant expira) {
        return base(expira).signWith(EMISOR.getPrivate()).compact();
    }

    private String sesion() {
        return Jwts.builder().issuer(JwtVerificador.EMISOR).subject(usuario.toString()).claim("tipo", "sesion")
            .expiration(Date.from(Instant.now().plusSeconds(60))).signWith(EMISOR.getPrivate()).compact();
    }

    private void rechaza(String token) {
        TokenInvalidoException excepcion = assertThrows(TokenInvalidoException.class, () -> verificador.verificar(token));
        assertEquals("Token inválido o expirado", excepcion.getMessage());
    }

    @Test
    void testDeberiaDevolverElPrincipalConSuUnicaEmpresaYRolParaUnaApiKeyValida() {
        TokenPrincipal principal = verificador.verificar(apiKey(Instant.now().plusSeconds(60)));
        assertEquals(usuario, principal.getUsuarioId());
        assertEquals("1722039953001", principal.getRuc());
        assertEquals("ADMIN", principal.getRol());
        assertEquals("001", principal.getEstablecimiento());
        assertNull(principal.getPuntoEmision());
    }

    @Test
    void testDeberiaRechazarUnTokenFirmadoConOtraLlaveAunqueTodoLoDemasSeaValido() {
        rechaza(base(Instant.now().plusSeconds(60)).signWith(AJENO.getPrivate()).compact());
    }

    @Test
    void testDeberiaRechazarUnTokenFalsificadoConHmacUsandoLaLlavePublicaComoSecreto() {
        // Ataque de confusión de algoritmo: la llave pública es pública, así que sirve de "secreto" HS256 para
        // cualquiera. El verificador debe fijar la llave asimétrica y rechazar el token.
        SecretKey secreto = Keys.hmacShaKeyFor(
            base64(EMISOR.getPublic().getEncoded()).getBytes(StandardCharsets.UTF_8));
        rechaza(base(Instant.now().plusSeconds(60)).signWith(secreto).compact());
    }

    @Test
    void testDeberiaRechazarUnTokenSinFirmaOConAlgoritmoNone() {
        rechaza(base(Instant.now().plusSeconds(60)).compact());
    }

    @Test
    void testDeberiaRechazarUnTokenSinElEmisorDeIdentidad() {
        rechaza(base(Instant.now().plusSeconds(60)).issuer("otro-sistema").signWith(EMISOR.getPrivate()).compact());
    }

    @Test
    void testDeberiaExigirQueLaApiKeyTengaExactamenteUnRucDe13Digitos() {
        Instant vence = Instant.now().plusSeconds(60);
        rechaza(base(vence).claim("ruc", null).signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("ruc", "123").signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("ruc", "17220399530AB").signWith(EMISOR.getPrivate()).compact());
        // Varias empresas en un mismo token: no es "una única empresa".
        rechaza(base(vence).claim("ruc", List.of("1722039953001", "0190072002001")).signWith(EMISOR.getPrivate())
            .compact());
    }

    @Test
    void testDeberiaExigirQueLaApiKeyTengaExactamenteUnRolConocido() {
        Instant vence = Instant.now().plusSeconds(60);
        rechaza(base(vence).claim("rol", null).signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("rol", "SUPERADMIN").signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("rol", List.of("ADMIN", "LECTURA")).signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("rol", "admin").signWith(EMISOR.getPrivate()).compact());
    }

    @Test
    void testDeberiaExigirQueLaApiKeyTengaJtiYVencimiento() {
        Instant vence = Instant.now().plusSeconds(60);
        rechaza(base(vence).id(null).signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).expiration(null).signWith(EMISOR.getPrivate()).compact());
    }

    @Test
    void testDeberiaExigirEstablecimientoYFormatoValidoParaElPuntoDeEmision() {
        Instant vence = Instant.now().plusSeconds(60);
        String conPunto = base(vence).claim("puntoEmision", "002").signWith(EMISOR.getPrivate()).compact();
        assertEquals("002", verificador.verificar(conPunto).getPuntoEmision());

        rechaza(base(vence).claim("establecimiento", null).claim("puntoEmision", "002")
            .signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("establecimiento", "1").signWith(EMISOR.getPrivate()).compact());
    }

    @Test
    void testDeberiaRechazarUnTokenDeSesionUsadoComoApiKey() {
        assertThrows(TokenInvalidoException.class, () -> verificador.verificar(sesion()));
    }

    @Test
    void testDeberiaAceptarUnaSesionSinRucSoloEnLosEndpointsQuePermitenSesion() {
        TokenPrincipal principal = verificador.verificarApiKeyOSesion(sesion());
        assertEquals(usuario, principal.getUsuarioId());
        assertNull(principal.getRuc());
        assertNull(principal.getRol());
    }

    @Test
    void testDeberiaRechazarUnTokenVencidoOManipuladoSinExponerElDetalleDeJjwt() {
        rechaza(apiKey(Instant.now().minusSeconds(60)));

        // Cambia un carácter del medio de la firma (el último puede ser relleno base64 y decodificar igual).
        String valido = apiKey(Instant.now().plusSeconds(60));
        int medio = valido.lastIndexOf('.') + 10;
        char original = valido.charAt(medio);
        rechaza(valido.substring(0, medio) + (original == 'A' ? 'B' : 'A') + valido.substring(medio + 1));
    }

    @Test
    void testDeberiaRechazarUnaApiKeyRevocadaAunqueSigaVigente() {
        Instant vence = Instant.now().plusSeconds(3600);
        String revocada = base(vence).id("jti-revocado").signWith(EMISOR.getPrivate()).compact();
        String otra = base(vence).id("jti-vigente").signWith(EMISOR.getPrivate()).compact();
        verificador.verificar(revocada); // antes de revocar, pasa

        revocaciones.revocar("jti-revocado", vence);

        TokenInvalidoException excepcion = assertThrows(TokenInvalidoException.class, () -> verificador.verificar(revocada));
        assertEquals("La api-key fue revocada", excepcion.getMessage());
        assertEquals(usuario, verificador.verificar(otra).getUsuarioId());
    }

    private String superAdmin() {
        return Jwts.builder().issuer(JwtVerificador.EMISOR).id(UUID.randomUUID().toString()).subject(usuario.toString())
            .claim("tipo", "super_admin").expiration(Date.from(Instant.now().plusSeconds(60)))
            .signWith(EMISOR.getPrivate()).compact();
    }

    @Test
    void testDeberiaAceptarElTokenDeSuperAdminSinRucNiRol() {
        TokenPrincipal principal = verificador.verificarSuperAdmin(superAdmin());

        assertEquals(usuario, principal.getUsuarioId());
        assertEquals(true, principal.isSuperAdmin());
        assertNull(principal.getRuc());
        assertNull(principal.getRol());
    }

    @Test
    void testDeberiaRechazarUnaApiKeyOUnaSesionDondeSeExigeSuperAdmin() {
        assertThrows(TokenInvalidoException.class,
            () -> verificador.verificarSuperAdmin(apiKey(Instant.now().plusSeconds(60))));
        assertThrows(TokenInvalidoException.class, () -> verificador.verificarSuperAdmin(sesion()));
    }

    @Test
    void testDeberiaRechazarElTokenDeSuperAdminDondeSeExigeUnaApiKey() {
        assertThrows(TokenInvalidoException.class, () -> verificador.verificar(superAdmin()));
    }
    @Test
    void testDeberiaAceptarUnaApiKeyOElTokenDeSuperAdminDondeSePermiteSuperAdmin() {
        TokenPrincipal conApiKey = verificador.verificarApiKeyOSuperAdmin(apiKey(Instant.now().plusSeconds(60)));
        TokenPrincipal conSuperAdmin = verificador.verificarApiKeyOSuperAdmin(superAdmin());

        assertEquals("1722039953001", conApiKey.getRuc());
        assertEquals(true, conSuperAdmin.isSuperAdmin());
        assertNull(conSuperAdmin.getRuc());
        assertNull(conSuperAdmin.getRol());
    }

    @Test
    void testDeberiaRechazarUnTokenDeSesionDondeSePermiteApiKeyOSuperAdmin() {
        assertThrows(TokenInvalidoException.class, () -> verificador.verificarApiKeyOSuperAdmin(sesion()));
    }

    @Test
    void testDeberiaDejarSinPermisosAUnaApiKeyParaQueSigaLasReglasDeSuRol() {
        assertNull(verificador.verificar(apiKey(Instant.now().plusSeconds(60))).getPermisos());
    }

    @Test
    void testDeberiaLeerLosPermisosDelTokenWeb() {
        String token = base(Instant.now().plusSeconds(60)).claim("perms", List.of("inventario:read", "inventario:write"))
            .signWith(EMISOR.getPrivate()).compact();

        assertEquals(Set.of("inventario:read", "inventario:write"), verificador.verificar(token).getPermisos());
    }

    @Test
    void testDeberiaRechazarPermisosQueNoSonUnaListaDeTextos() {
        Instant vence = Instant.now().plusSeconds(60);
        rechaza(base(vence).claim("perms", "inventario:write").signWith(EMISOR.getPrivate()).compact());
        rechaza(base(vence).claim("perms", List.of("inventario:write", 5)).signWith(EMISOR.getPrivate()).compact());
    }
}
