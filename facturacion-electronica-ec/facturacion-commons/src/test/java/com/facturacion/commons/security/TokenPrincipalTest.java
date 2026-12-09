package com.facturacion.commons.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.SinPermisoException;

class TokenPrincipalTest {

    private static TokenPrincipal con(String ruc, String rol) {
        TokenPrincipal principal = new TokenPrincipal();
        principal.setRuc(ruc);
        principal.setRol(rol);
        return principal;
    }

    @Test
    void testDeberiaPertenecerSoloALaEmpresaCuyoRucCoincide() {
        TokenPrincipal principal = con("1790000000001", "ADMIN");
        assertTrue(principal.esDeLaEmpresa("1790000000001"));
        assertFalse(principal.esDeLaEmpresa("1791111111001"));
        assertFalse(principal.esDeLaEmpresa(null));
    }

    @Test
    void testDeberiaNoPertenecerANingunaEmpresaSiElTokenNoTraeRuc() {
        assertFalse(con(null, "ADMIN").esDeLaEmpresa("1790000000001"));
        assertFalse(con(null, "ADMIN").esDeLaEmpresa(null));
    }

    @Test
    void testDeberiaPermitirEscribirAAdminYOperador() {
        assertDoesNotThrow(() -> con("1790000000001", "ADMIN").exigirEscritura());
        assertDoesNotThrow(() -> con("1790000000001", "OPERADOR").exigirEscritura());
    }

    @Test
    void testDeberiaNegarEscrituraALecturaYSinRol() {
        assertThrows(SinPermisoException.class, () -> con("1790000000001", "LECTURA").exigirEscritura());
        assertThrows(SinPermisoException.class, () -> con("1790000000001", null).exigirEscritura());
    }

    @Test
    void testDeberiaAceptarLaExigenciaDeAdminSoloParaAdmin() {
        assertDoesNotThrow(() -> con("1790000000001", "ADMIN").exigirAdmin());
        assertThrows(SinPermisoException.class, () -> con("1790000000001", "OPERADOR").exigirAdmin());
        assertThrows(SinPermisoException.class, () -> con("1790000000001", "LECTURA").exigirAdmin());
        assertThrows(SinPermisoException.class, () -> con("1790000000001", null).exigirAdmin());
    }
    @Test
    void testDeberiaNoExigirPermisosAUnaApiKeyQueNoLosTrae() {
        assertDoesNotThrow(() -> con("1790000000001", "OPERADOR").exigirPermiso("plantillas-correo:write"));
    }

    @Test
    void testDeberiaExigirElPermisoAUnTokenWebConSusPermisos() {
        TokenPrincipal principal = con("1790000000001", "OPERADOR");
        principal.setPermisos(Set.of("emision-comprobantes:write"));

        assertDoesNotThrow(() -> principal.exigirPermiso("emision-comprobantes:write"));
        assertThrows(SinPermisoException.class, () -> principal.exigirPermiso("inventario:write"));
    }
}
