package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

class CatalogoAdminServiceTest {

    /** La única tarifa de IVA que el repositorio de la prueba da por vigente. */
    private static final String IVA_VIGENTE = "4";

    private final List<Map<String, Object>> recibidos = new ArrayList<>();
    private final List<Object> gruposSinPredeterminado = new ArrayList<>();

    private CatalogoAdminService crearServicio() {
        CatalogoRepository repositorio = (CatalogoRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {CatalogoRepository.class}, (proxy, metodo, argumentos) -> {
                if ("listar".equals(metodo.getName())) {
                    return Uni.createFrom().item(new ResultadoPagina<>(List.of(Map.<String, Object>of("codigo", "01")), 1L));
                }
                if ("existeVigente".equals(metodo.getName())) {
                    return Uni.createFrom().item(Map.of("impuesto_codigo", "2", "codigo_porcentaje", IVA_VIGENTE).equals(argumentos[1]));
                }
                if ("quitarPredeterminado".equals(metodo.getName())) {
                    gruposSinPredeterminado.add(argumentos[1]);
                    return Uni.createFrom().voidItem();
                }
                recibidos.add(castearMapa(argumentos[1]));
                return Uni.createFrom().item(castearMapa(argumentos[1]));
            });
        return new CatalogoAdminService(repositorio);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> castearMapa(Object valor) {
        return (Map<String, Object>) valor;
    }

    private static CatalogoDef definir(Catalogo catalogo) {
        return CatalogoDef.buscar(catalogo.nombre()).orElseThrow();
    }

    private static Map<String, Object> armarPlan(String codigoIva) {
        return Map.of("codigo", "PYME", "descripcion", "Pyme", "categoria", "Pyme", "periodicidad", "MENSUAL", "precio", "10",
            "iva_codigo_porcentaje", codigoIva);
    }

    @Test
    void testDeberiaGuardarUnPlanConUnaTarifaDeIvaVigente() {
        crearServicio().crear(definir(Catalogo.PLAN), armarPlan(IVA_VIGENTE)).await().indefinitely();

        assertEquals(IVA_VIGENTE, recibidos.get(0).get("iva_codigo_porcentaje"));
    }

    @Test
    void testDeberiaRechazarUnPlanConUnaTarifaDeIvaQueNoEstaVigente() {
        CatalogoAdminService servicio = crearServicio();

        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> servicio.actualizar(definir(Catalogo.PLAN), armarPlan("99")).await().indefinitely());

        assertEquals(CodigoError.CATALOGO_REFERENCIA_NO_VIGENTE, error.getCodigo());
        assertEquals(0, recibidos.size());
    }

    @Test
    void testDeberiaQuitarElPredeterminadoAnteriorSoloAlMarcarOtro() {
        CatalogoAdminService servicio = crearServicio();

        servicio.crear(definir(Catalogo.FORMA_PAGO), Map.of("codigo", "90", "descripcion", "Sin marca")).await().indefinitely();
        servicio.actualizar(definir(Catalogo.FORMA_PAGO), Map.of("codigo", "01", "descripcion", "Efectivo", "predeterminado", true))
            .await().indefinitely();
        servicio.crear(definir(Catalogo.TARIFA_IMPUESTO), Map.of("impuesto_codigo", "2", "codigo_porcentaje", "4",
            "descripcion", "IVA 15%", "tarifa", "15", "predeterminado", true)).await().indefinitely();

        assertEquals(List.of(Map.of(), Map.of("impuesto_codigo", "2")), gruposSinPredeterminado);
        assertEquals(false, recibidos.get(0).get("predeterminado"));
    }

    @Test
    void testDeberiaListarLaPaginaDelRepositorio() {
        var pagina = crearServicio().listar(definir(Catalogo.FORMA_PAGO), false, null, null, 0, 20).await().indefinitely();

        assertEquals(1L, pagina.getTotal());
        assertEquals(List.of(Map.of("codigo", "01")), pagina.getItems());
    }

    @Test
    void testDeberiaNormalizarDecimalesYFechasComoTextoAntesDeGuardar() {
        crearServicio().crear(definir(Catalogo.TARIFA_IMPUESTO), Map.of("impuesto_codigo", "2", "codigo_porcentaje", "4",
            "descripcion", "IVA 15%", "tarifa", "15.0", "vigente_desde", "2024-04-01")).await().indefinitely();

        Map<String, Object> guardado = recibidos.get(0);
        assertEquals("15.0", guardado.get("tarifa"));
        assertEquals("2024-04-01", guardado.get("vigente_desde"));
        assertEquals(true, guardado.get("activo"));
    }

    @Test
    void testDeberiaRechazarUnCampoDesconocidoSinLlegarAlRepositorio() {
        CatalogoAdminService servicio = crearServicio();
        CatalogoDef definicion = definir(Catalogo.FORMA_PAGO);

        assertThrows(ErrorNegocioException.class, () -> servicio.crear(definicion, Map.of("campo_raro", "x")));
        assertEquals(0, recibidos.size());
    }

    @Test
    void testDeberiaPedirSoloLasClavesYElEstadoAlCambiarEstado() {
        crearServicio().cambiarEstado(definir(Catalogo.FORMA_PAGO), Map.of("codigo", "01", "activo", false))
            .await().indefinitely();

        assertEquals("01", recibidos.get(0).get("codigo"));
        assertEquals(false, recibidos.get(0).get("activo"));
    }
}
