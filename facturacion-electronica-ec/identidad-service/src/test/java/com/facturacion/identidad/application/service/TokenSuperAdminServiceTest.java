package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.RolPlataformaRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/** Solo la cuenta que tiene fila de super administrador en la base recibe el token; el resto, 403. */
class TokenSuperAdminServiceTest {

    private final UUID usuarioId = UUID.randomUUID();

    private TokenSuperAdminService crear(boolean tienePermisoEnLaBase) {
        RolPlataformaRepository repositorio = id -> Uni.createFrom()
            .item(tienePermisoEnLaBase && usuarioId.equals(id) ? List.of(TokenSuperAdminService.ROL_SUPER_ADMIN) : List.of("SOPORTE"));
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
        return new TokenSuperAdminService(repositorio, emisor, 30);
    }

    @Test
    void testDeberiaEmitirElTokenAUnaCuentaConPermisoEnLaBase() {
        TokenSuperAdminService servicio = crear(true);

        var respuesta = servicio.emitir(usuarioId).await().atMost(Duration.ofSeconds(5));

        assertEquals("super-" + usuarioId, respuesta.getToken());
        assertNotNull(respuesta.getExpiraEn());
        assertTrue(respuesta.getExpiraEn().isAfter(Instant.now()));
    }

    @Test
    void testDeberiaRechazarUnaCuentaSinPermisoEnLaBase() {
        TokenSuperAdminService servicio = crear(false);

        SinPermisoException falla = assertThrows(SinPermisoException.class,
            () -> servicio.emitir(usuarioId).await().atMost(Duration.ofSeconds(5)));

        assertEquals(IdentidadError.SUPER_ADMIN_NO_AUTORIZADO, falla.getError());
    }

    @Test
    void testDeberiaRechazarOtraCuentaAunqueExistaUnSuperAdmin() {
        TokenSuperAdminService servicio = crear(true);

        assertThrows(SinPermisoException.class,
            () -> servicio.exigirSuperAdmin(UUID.randomUUID()).await().atMost(Duration.ofSeconds(5)));
        assertFalse(servicio.esSuperAdmin(UUID.randomUUID()).await().atMost(Duration.ofSeconds(5)));
    }
}
