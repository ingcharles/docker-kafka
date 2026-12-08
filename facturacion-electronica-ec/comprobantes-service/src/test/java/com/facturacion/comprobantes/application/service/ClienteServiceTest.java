package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.application.dto.ActualizarClienteRequest;
import com.facturacion.comprobantes.application.dto.ClienteResponse;
import com.facturacion.comprobantes.application.dto.CrearClienteRequest;
import com.facturacion.comprobantes.application.mapper.ClienteResponseMapper;
import com.facturacion.comprobantes.domain.model.entity.Cliente;
import com.facturacion.comprobantes.domain.model.vo.FiltroClientes;
import com.facturacion.comprobantes.domain.repository.ClienteRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

class ClienteServiceTest {

    private static final String RUC = "1722039953001";
    private static final String OTRO_RUC = "1790011223001";
    private static final String CEDULA = "1710034065";

    /** Repositorio en memoria: la unicidad (empresa, identificación) la hace la base; aquí el servicio la consulta antes. */
    private static final class ClientesEnMemoria implements ClienteRepository {

        final Map<UUID, Cliente> filas = new HashMap<>();

        @Override
        public Uni<Cliente> persist(Cliente cliente) {
            filas.put(cliente.getId(), cliente);
            return Uni.createFrom().item(cliente);
        }

        @Override
        public Uni<Cliente> update(Cliente cliente) {
            filas.put(cliente.getId(), cliente);
            return Uni.createFrom().item(cliente);
        }

        @Override
        public Uni<Cliente> findById(UUID id) {
            return Uni.createFrom().item(filas.get(id));
        }

        @Override
        public Uni<Cliente> findByEmpresaYIdentificacion(String empresaRuc, String identificacion) {
            return Uni.createFrom().item(filas.values().stream()
                .filter(cliente -> cliente.getEmpresaRuc().equals(empresaRuc) && cliente.getIdentificacion().equals(identificacion))
                .findFirst().orElse(null));
        }

        @Override
        public Uni<ResultadoPagina<Cliente>> findPaged(int page, int limit, FiltroClientes filtro, List<Orden> orden) {
            List<Cliente> todos = filas.values().stream().filter(cliente -> cliente.getEmpresaRuc().equals(filtro.empresaRuc())).toList();
            return Uni.createFrom().item(new ResultadoPagina<>(todos, todos.size()));
        }
    }

    private static final ClienteResponseMapper MAPPER = cliente -> new ClienteResponse(cliente.getId(),
        cliente.getEmpresaRuc(), cliente.getTipoIdentificacion(), cliente.getIdentificacion(), cliente.getRazonSocial(),
        cliente.getCorreo(), cliente.getDireccion(), cliente.getTelefono(), cliente.isActivo(), cliente.getCreadoEn(),
        cliente.getActualizadoEn());

    private final ClientesEnMemoria repositorio = new ClientesEnMemoria();
    private final ClienteService service = new ClienteService(repositorio, MAPPER);

    private ClienteResponse crearCliente(String ruc, String identificacion) {
        return service.crear(ruc, new CrearClienteRequest("05", identificacion, "  Ana Pérez ", " ana@mail.com ", "", null))
            .await().indefinitely();
    }

    @Test
    void testDeberiaCrearUnClienteActivoNormalizandoLosTextos() {
        ClienteResponse respuesta = crearCliente(RUC, CEDULA);

        assertEquals("Ana Pérez", respuesta.razonSocial());
        assertEquals("ana@mail.com", respuesta.correo());
        assertNull(respuesta.direccion());
        assertNull(respuesta.telefono());
        assertTrue(respuesta.activo());
        assertEquals(RUC, respuesta.empresaRuc());
    }

    @Test
    void testDeberiaRechazarUnClienteConLaMismaIdentificacionEnLaMismaEmpresa() {
        crearCliente(RUC, CEDULA);

        ConflictoException conflicto = assertThrows(ConflictoException.class, () -> crearCliente(RUC, CEDULA));
        assertEquals(CodigoError.CLIENTE_DUPLICADO, conflicto.getError());
    }

    @Test
    void testDeberiaPermitirLaMismaIdentificacionEnOtraEmpresa() {
        crearCliente(RUC, CEDULA);

        assertEquals(OTRO_RUC, crearCliente(OTRO_RUC, CEDULA).empresaRuc());
    }

    @Test
    void testDeberiaRechazarUnTipoDeIdentificacionInexistenteYUnaCedulaMalFormada() {
        ErrorNegocioException tipo = assertThrows(ErrorNegocioException.class, () -> service
            .crear(RUC, new CrearClienteRequest("99", CEDULA, "Ana", null, null, null)).await().indefinitely());
        assertEquals(CodigoError.TIPO_IDENTIFICACION_NO_EXISTE, tipo.getCodigo());

        ErrorNegocioException longitud = assertThrows(ErrorNegocioException.class, () -> service
            .crear(RUC, new CrearClienteRequest("05", "123", "Ana", null, null, null)).await().indefinitely());
        assertEquals(CodigoError.IDENTIFICACION_LONGITUD_INVALIDA, longitud.getCodigo());
    }

    @Test
    void testDeberiaActualizarLosDatosSinCambiarLaIdentificacion() {
        ClienteResponse creado = crearCliente(RUC, CEDULA);

        ClienteResponse respuesta = service.actualizar(RUC, creado.id(),
            new ActualizarClienteRequest("05", "Ana María Pérez", null, "Quito", "0999999999")).await().indefinitely();

        assertEquals("Ana María Pérez", respuesta.razonSocial());
        assertNull(respuesta.correo());
        assertEquals("Quito", respuesta.direccion());
        assertEquals(CEDULA, respuesta.identificacion());
    }

    @Test
    void testDeberiaDarDeBajaYReactivarUnCliente() {
        ClienteResponse creado = crearCliente(RUC, CEDULA);

        assertFalse(service.cambiarEstado(RUC, creado.id(), false).await().indefinitely().activo());
        assertTrue(service.cambiarEstado(RUC, creado.id(), true).await().indefinitely().activo());
    }

    @Test
    void testDeberiaTratarElClienteDeOtraEmpresaComoInexistente() {
        ClienteResponse creado = crearCliente(RUC, CEDULA);

        assertThrows(NoEncontradoException.class, () -> service.obtenerPorId(OTRO_RUC, creado.id()).await().indefinitely());
        assertThrows(NoEncontradoException.class, () -> service.cambiarEstado(OTRO_RUC, creado.id(), false).await().indefinitely());
    }
}
