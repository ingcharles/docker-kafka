package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/** Solo los correos configurados reciben el token de super admin; el resto, 403. */
class TokenSuperAdminServiceTest {

    private final UUID usuarioId = UUID.randomUUID();

    private TokenSuperAdminService crear(String correoDelUsuario, String configurados) {
        Usuario usuario = new Usuario();
        usuario.setId(usuarioId);
        usuario.setEmail(correoDelUsuario);
        UsuarioRepository repositorio = (UsuarioRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] { UsuarioRepository.class }, (proxy, metodo, args) -> Uni.createFrom().item(usuario));
        EmisorTokens emisor = new EmisorTokens() {
            @Override
            public String generarTokenSesion(UUID id, String email) {
                return null;
            }

            @Override
            public String generarTokenSuperAdmin(UUID id, String jti, Instant expiracion) {
                return "super-" + id;
            }

            @Override
            public String generarApiKey(UUID id, String ruc, Rol rol, String establecimiento, String puntoEmision,
                    String jti, Instant expiracion) {
                return null;
            }

            @Override
            public String generarTokenWeb(UUID id, String ruc, Rol rol, String establecimiento, String puntoEmision,
                    Set<String> permisos, String jti, Instant expiracion) {
                return null;
            }
        };
        return new TokenSuperAdminService(repositorio, emisor, Optional.ofNullable(configurados), 30);
    }

    @Test
    void testDeberiaEmitirElTokenAUnCorreoConfiguradoSinImportarMayusculasNiEspacios() {
        TokenSuperAdminService servicio = crear("Admin@Plataforma.com", " otro@x.com , admin@plataforma.com ");

        var respuesta = servicio.emitir(usuarioId).await().atMost(Duration.ofSeconds(5));

        assertEquals("super-" + usuarioId, respuesta.getToken());
        assertNotNull(respuesta.getExpiraEn());
        assertTrue(respuesta.getExpiraEn().isAfter(Instant.now()));
    }

    @Test
    void testDeberiaRechazarUnCorreoQueNoEstaConfigurado() {
        TokenSuperAdminService servicio = crear("operador@x.com", "admin@plataforma.com");

        SinPermisoException falla = assertThrows(SinPermisoException.class,
            () -> servicio.emitir(usuarioId).await().atMost(Duration.ofSeconds(5)));

        assertEquals(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO, falla.getError());
    }

    @Test
    void testDeberiaRechazarATodosSiNoHayCorreosConfigurados() {
        TokenSuperAdminService servicio = crear("admin@plataforma.com", null);

        assertThrows(Exception.class, () -> servicio.emitir(usuarioId).await().atMost(Duration.ofSeconds(5)));
    }
}
