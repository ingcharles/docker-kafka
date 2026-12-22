package com.facturacion.identidad.domain.repository;

import java.util.Collection;
import java.util.Map;

import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.domain.model.entity.EmpresaLocal;

public interface EmpresaLocalRepository {

    /** Upsert por id (empresaId) — se llama al recibir EmpresaRegistrada/EmpresaActualizada desde Kafka. */
    Uni<EmpresaLocal> insertarOActualizar(EmpresaLocal empresa);

    /** Null si no existe ninguna copia local para ese ruc todavía. */
    Uni<EmpresaLocal> findByRuc(String ruc);

    /** Las copias locales de esos ruc en una sola consulta, por ruc; los que no existen no aparecen. */
    Uni<Map<String, EmpresaLocal>> findByRucs(Collection<String> rucs);
}
