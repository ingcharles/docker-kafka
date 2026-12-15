package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ApiException;
import com.facturacion.inventario.application.dto.ActualizarBodegaRequest;
import com.facturacion.inventario.application.dto.BodegaResponse;
import com.facturacion.inventario.application.dto.CrearBodegaRequest;
import com.facturacion.inventario.application.mapper.BodegaResponseMapperImpl;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.shared.constant.ConstantesBodega;

/** Reglas de las bodegas: la primera es la principal, el código no se repite y la principal no se desactiva. */
class BodegaServiceTest {

    private static final String RUC = "1722039953001";
    private static final String RUC_AJENO = "1790011674001";

    private final List<Bodega> guardadas = new ArrayList<>();
    private final BodegaService servicio = new BodegaService(crearRepositorio(), new BodegaResponseMapperImpl());

    @Test
    void testDeberiaCrearLaPrimeraBodegaComoPrincipal() {
        BodegaResponse respuesta = servicio.crear(RUC, solicitud("002", "Matriz")).await().indefinitely();

        assertTrue(respuesta.isEsPrincipal());
        assertTrue(respuesta.isActiva());
        assertEquals("002", respuesta.getCodigo());
    }

    @Test
    void testDeberiaCrearLasSiguientesBodegasComoSecundarias() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();

        BodegaResponse segunda = servicio.crear(RUC, solicitud("002", "Sucursal")).await().indefinitely();

        assertFalse(segunda.isEsPrincipal());
    }

    @Test
    void testDeberiaRechazarUnCodigoRepetidoEnLaMismaEmpresa() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();

        assertThrows(ApiException.class, () -> servicio.crear(RUC, solicitud("001", "Otra")).await().indefinitely());
    }

    @Test
    void testDeberiaPermitirElMismoCodigoEnOtraEmpresa() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();

        BodegaResponse ajena = servicio.crear(RUC_AJENO, solicitud("001", "Matriz")).await().indefinitely();

        assertTrue(ajena.isEsPrincipal());
    }

    @Test
    void testDeberiaRechazarDesactivarLaBodegaPrincipal() {
        BodegaResponse principal = servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();

        assertThrows(ApiException.class,
            () -> servicio.actualizar(principal.getId(), cambios("Matriz", false, false)).await().indefinitely());
    }

    @Test
    void testDeberiaCambiarLaBodegaPrincipalYQuitarLaAnterior() {
        BodegaResponse primera = servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();
        BodegaResponse segunda = servicio.crear(RUC, solicitud("002", "Sucursal")).await().indefinitely();

        servicio.actualizar(segunda.getId(), cambios("Sucursal", true, true)).await().indefinitely();

        assertFalse(buscar(primera.getId()).isEsPrincipal());
        assertTrue(buscar(segunda.getId()).isEsPrincipal());
    }

    @Test
    void testDeberiaDesactivarUnaBodegaSecundaria() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();
        BodegaResponse segunda = servicio.crear(RUC, solicitud("002", "Sucursal")).await().indefinitely();

        BodegaResponse respuesta = servicio.actualizar(segunda.getId(), cambios("Sucursal", false, false))
            .await().indefinitely();

        assertFalse(respuesta.isActiva());
    }

    @Test
    void testDeberiaCrearLaBodegaPrincipalAlResolverSiLaEmpresaNoTieneNinguna() {
        Bodega bodega = servicio.resolver(RUC, null).await().indefinitely();

        assertTrue(bodega.isEsPrincipal());
        assertEquals(ConstantesBodega.CODIGO_PRINCIPAL, bodega.getCodigo());
        assertEquals(1, guardadas.size());
    }

    @Test
    void testDeberiaResolverLaPrincipalExistenteSinCrearOtra() {
        BodegaResponse principal = servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();

        Bodega bodega = servicio.resolver(RUC, null).await().indefinitely();

        assertEquals(principal.getId(), bodega.getId());
        assertEquals(1, guardadas.size());
    }

    @Test
    void testDeberiaRechazarResolverUnaBodegaDeOtraEmpresa() {
        BodegaResponse ajena = servicio.crear(RUC_AJENO, solicitud("001", "Matriz")).await().indefinitely();

        assertThrows(ApiException.class, () -> servicio.resolver(RUC, ajena.getId()).await().indefinitely());
    }

    @Test
    void testDeberiaRechazarResolverUnaBodegaInactiva() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();
        BodegaResponse segunda = servicio.crear(RUC, solicitud("002", "Sucursal")).await().indefinitely();
        servicio.actualizar(segunda.getId(), cambios("Sucursal", false, false)).await().indefinitely();

        assertThrows(ApiException.class, () -> servicio.resolver(RUC, segunda.getId()).await().indefinitely());
    }

    @Test
    void testDeberiaResolverLaBodegaIndicadaCuandoEsDeLaEmpresaYEstaActiva() {
        servicio.crear(RUC, solicitud("001", "Matriz")).await().indefinitely();
        BodegaResponse segunda = servicio.crear(RUC, solicitud("002", "Sucursal")).await().indefinitely();

        Bodega bodega = servicio.resolver(RUC, segunda.getId()).await().indefinitely();

        assertNotNull(bodega);
        assertEquals(segunda.getId(), bodega.getId());
    }

    private Bodega buscar(UUID id) {
        return guardadas.stream().filter(bodega -> bodega.getId().equals(id)).findFirst().orElseThrow();
    }

    private static CrearBodegaRequest solicitud(String codigo, String nombre) {
        CrearBodegaRequest request = new CrearBodegaRequest();
        request.setCodigo(codigo);
        request.setNombre(nombre);
        return request;
    }

    private static ActualizarBodegaRequest cambios(String nombre, boolean activa, boolean principal) {
        ActualizarBodegaRequest request = new ActualizarBodegaRequest();
        request.setNombre(nombre);
        request.setActiva(activa);
        request.setEsPrincipal(principal);
        return request;
    }

    private BodegaRepository crearRepositorio() {
        return (BodegaRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {BodegaRepository.class}, (proxy, metodo, argumentos) -> {
                switch (metodo.getName()) {
                    case "persist":
                        guardadas.add((Bodega) argumentos[0]);
                        return Uni.createFrom().item(argumentos[0]);
                    case "update":
                        Bodega cambio = (Bodega) argumentos[0];
                        guardadas.replaceAll(bodega -> bodega.getId().equals(cambio.getId()) ? cambio : bodega);
                        return Uni.createFrom().item(cambio);
                    case "findById":
                        return Uni.createFrom().item(guardadas.stream()
                            .filter(bodega -> bodega.getId().equals(argumentos[0])).findFirst().orElse(null));
                    case "findPrincipalByRuc":
                        return Uni.createFrom().item(guardadas.stream().filter(bodega -> bodega.isEsPrincipal()
                            && bodega.getRuc().equals(argumentos[0])).findFirst().orElse(null));
                    case "existePorRucYCodigo":
                        return Uni.createFrom().item(guardadas.stream().anyMatch(bodega ->
                            bodega.getRuc().equals(argumentos[0]) && bodega.getCodigo().equals(argumentos[1])));
                    case "quitarPrincipalExcepto":
                        guardadas.replaceAll(bodega -> bodega.getRuc().equals(argumentos[0])
                            && !bodega.getId().equals(argumentos[1]) && bodega.isEsPrincipal()
                            ? new Bodega(bodega.getId(), bodega.getRuc(), bodega.getCodigo(), bodega.getNombre(),
                                bodega.getDireccion(), false, bodega.isActiva(), bodega.getCreadoEn(), Instant.now())
                            : bodega);
                        return Uni.createFrom().item(1);
                    default:
                        throw new UnsupportedOperationException(metodo.getName());
                }
            });
    }
}
