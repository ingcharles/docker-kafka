package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.quarkus.panache.common.Page;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroComprobantes;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ComprobanteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.SecuencialComprobanteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.ComprobanteMapper;

@ApplicationScoped
public class ComprobanteRepositoryImpl implements ComprobanteRepository {

    private static final String EXPRESION_NUMERO = "concat(establecimiento, '-', puntoEmision, '-', secuencial)";
    /** El mismo número escrito sin guiones. */
    private static final String EXPRESION_NUMERO_SIN_GUIONES = "concat(establecimiento, puntoEmision, secuencial)";
    private static final List<String> CAMPOS_TEXTO = List.of("compradorRazonSocial", "claveAcceso", "numeroAutorizacion");

    private static final String CONSULTA_POR_NUMERO = "empresaRuc = ?1 and tipoComprobante = ?2 and establecimiento = ?3 "
        + "and puntoEmision = ?4 and secuencial = ?5";
    private static final String REPUBLICAR_POR_IDS = "empresaRuc = ?1 and id in ?2 and estado in ?3 and tipoComprobante <> ?4 "
        + "order by fechaEmision, id";
    private static final String REPUBLICAR_POR_RANGO = "empresaRuc = ?1 and fechaEmision >= ?2 and fechaEmision < ?3 "
        + "and estado in ?4 and tipoComprobante <> ?5 order by fechaEmision, id";
    private static final String SUMA_NOTAS_CREDITO = "select sum(c.importeTotal) from ComprobanteEntity c "
        + "where c.empresaRuc = :ruc and c.tipoComprobante = :tipo and c.docModificadoTipo = :docTipo "
        + "and c.docModificadoNumero = :docNumero and c.estado in :estados";

    private static final String SUMA_DEVOLUCIONES = "select d.itemId, sum(d.cantidad) from DetalleComprobanteEntity d "
        + "join d.comprobante c where d.devuelveInventario = true and c.empresaRuc = :ruc and c.tipoComprobante = :tipo "
        + "and c.docModificadoTipo = :docTipo and c.docModificadoNumero = :docNumero and c.estado in :estados "
        + "group by d.itemId";

    private final ComprobantePanacheRepository repository;
    private final SecuencialComprobantePanacheRepository secuencialRepository;
    private final ComprobanteMapper mapper;

    @Inject
    public ComprobanteRepositoryImpl(ComprobantePanacheRepository repository,
            SecuencialComprobantePanacheRepository secuencialRepository, ComprobanteMapper mapper) {
        this.repository = repository;
        this.secuencialRepository = secuencialRepository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Comprobante> persist(Comprobante domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<Comprobante> update(Comprobante domain) {
        return repository.<ComprobanteEntity>findById(domain.getId())
            .onItem().ifNotNull().transformToUni(entity -> {
                entity.estado = mapper.map(domain.getEstado());
                entity.xmlFirmado = domain.getXmlFirmado();
                entity.xmlAutorizado = domain.getXmlAutorizado();
                entity.numeroAutorizacion = domain.getNumeroAutorizacion();
                entity.fechaAutorizacion = domain.getFechaAutorizacion();
                entity.motivoRechazo = domain.getMotivoRechazo();
                entity.anuladoEn = domain.getAnuladoEn();
                entity.motivoAnulacion = domain.getMotivoAnulacion();
                entity.ridePdf = domain.getRidePdf();
                entity.actualizadoEn = Instant.now();
                return Uni.createFrom().item(mapper.toDomain(entity));
            });
    }

    @Override
    public Uni<Comprobante> findById(UUID id) {
        return repository.<ComprobanteEntity>findById(id)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Comprobante> findByClaveAcceso(String claveAcceso) {
        return repository.find("claveAcceso", claveAcceso)
            .<ComprobanteEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Comprobante> buscarParaModificar(String ruc, TipoComprobante tipo, String establecimiento,
            String puntoEmision, String secuencial) {
        return repository.find(CONSULTA_POR_NUMERO, ruc, tipo.name(), establecimiento, puntoEmision, secuencial)
            .withLock(LockModeType.PESSIMISTIC_WRITE)
            .<ComprobanteEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<BigDecimal> sumarNotasCreditoVigentes(String ruc, String docModificadoTipo, String docModificadoNumero) {
        return Panache.getSession()
            .chain(sesion -> sesion.createQuery(SUMA_NOTAS_CREDITO, BigDecimal.class)
                .setParameter("ruc", ruc)
                .setParameter("tipo", TipoComprobante.NOTA_CREDITO.name())
                .setParameter("docTipo", docModificadoTipo)
                .setParameter("docNumero", docModificadoNumero)
                .setParameter("estados", obtenerEstadosVigentes())
                .getSingleResult())
            .map(suma -> suma == null ? BigDecimal.ZERO : suma);
    }

    @Override
    public Uni<Map<UUID, BigDecimal>> sumarCantidadesDevueltas(String ruc, String docModificadoTipo,
            String docModificadoNumero) {
        return Panache.getSession()
            .chain(sesion -> sesion.createQuery(SUMA_DEVOLUCIONES, Object[].class)
                .setParameter("ruc", ruc)
                .setParameter("tipo", TipoComprobante.NOTA_CREDITO.name())
                .setParameter("docTipo", docModificadoTipo)
                .setParameter("docNumero", docModificadoNumero)
                .setParameter("estados", obtenerEstadosVigentes())
                .getResultList())
            .map(filas -> filas.stream().collect(Collectors.toMap(fila -> (UUID) fila[0], fila -> (BigDecimal) fila[1])));
    }

    private static List<String> obtenerEstadosVigentes() {
        return Arrays.stream(EstadoComprobante.values())
            .filter(EstadoComprobante::esContadoComoEmitido).map(EstadoComprobante::name).collect(Collectors.toList());
    }

    @Override
    public Uni<List<Comprobante>> buscarParaRepublicar(String empresaRuc, List<UUID> ids, Instant desde, Instant hasta,
            int limite) {
        List<String> estados = EstadoComprobante.obtenerEstadosContables().stream().map(EstadoComprobante::name).toList();
        String guia = TipoComprobante.GUIA_REMISION.name();
        var consulta = ids == null || ids.isEmpty()
            ? repository.find(REPUBLICAR_POR_RANGO, empresaRuc, desde, hasta, estados, guia)
            : repository.find(REPUBLICAR_POR_IDS, empresaRuc, ids, estados, guia);
        return consulta.page(Page.ofSize(limite)).<ComprobanteEntity>list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<ResultadoPagina<Comprobante>> findPaged(int page, int limit, FiltroComprobantes filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("empresaRuc", filtro.empresaRuc())
            .igual("estado", filtro.estado() == null ? null : filtro.estado().name())
            .igual("tipoComprobante", filtro.tipo() == null ? null : filtro.tipo().name())
            .igual("establecimiento", filtro.establecimiento())
            .igual("puntoEmision", filtro.puntoEmision())
            .desde("fechaEmision", filtro.desde())
            .antesDe("fechaEmision", filtro.hasta())
            .empiezaCon("compradorIdentificacion", filtro.identificacionComprador())
            .cualquieraContiene(List.of(EXPRESION_NUMERO, EXPRESION_NUMERO_SIN_GUIONES), filtro.numero())
            .cualquieraContiene(CAMPOS_TEXTO, filtro.texto());

        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<ComprobanteEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();

        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }

    @Override
    public Uni<Long> obtenerSiguienteSecuencial(String ruc, TipoComprobante tipo, String establecimiento,
            String puntoEmision) {
        return secuencialRepository.update(
                "ultimoSecuencial = ultimoSecuencial + 1 "
                    + "where ruc = ?1 and tipoComprobante = ?2 and establecimiento = ?3 and puntoEmision = ?4",
                ruc, tipo.name(), establecimiento, puntoEmision)
            .onItem().transformToUni(filasActualizadas -> {
                if (filasActualizadas == 0) {
                    SecuencialComprobanteEntity nuevo = new SecuencialComprobanteEntity();
                    nuevo.id = UuidV7.generar();
                    nuevo.ruc = ruc;
                    nuevo.tipoComprobante = tipo.name();
                    nuevo.establecimiento = establecimiento;
                    nuevo.puntoEmision = puntoEmision;
                    nuevo.ultimoSecuencial = 1;
                    return secuencialRepository.persist(nuevo).map(entity -> entity.ultimoSecuencial);
                }
                // Fila ya existía y se acaba de incrementar vía UPDATE masivo — como
                // nunca se cargó antes en esta transacción, esta lectura es segura
                // (no hay caché de primer nivel obsoleto que arrastrar, a diferencia
                // del caso documentado en inventario-service/ItemService).
                return secuencialRepository.find(
                        "ruc = ?1 and tipoComprobante = ?2 and establecimiento = ?3 and puntoEmision = ?4",
                        ruc, tipo.name(), establecimiento, puntoEmision)
                    .<SecuencialComprobanteEntity>firstResult()
                    .map(entity -> entity.ultimoSecuencial);
            });
    }
}
