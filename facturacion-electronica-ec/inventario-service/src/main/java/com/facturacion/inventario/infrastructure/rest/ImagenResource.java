package com.facturacion.inventario.infrastructure.rest;

import java.net.URI;
import java.nio.file.Files;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.Parameter;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.reactive.TrabajoBloqueante;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.commons.security.PermisoDeModulo;
import com.facturacion.inventario.application.dto.ImagenItemResponse;
import com.facturacion.inventario.application.dto.SubirImagenRequest;
import com.facturacion.inventario.application.service.ImagenService;
import com.facturacion.inventario.domain.model.entity.ImagenItem;
import com.facturacion.inventario.infrastructure.security.AccesoEmpresa;
import com.facturacion.inventario.shared.error.CodigoError;

/**
 * Imágenes de productos y servicios. El contenido se guarda en Postgres
 * ({@code bytea}) en vez de un object storage (MinIO/S3) — ver la nota
 * completa en {@link ImagenService}. En resumen: para el tamaño de
 * catálogo que este servicio de referencia asume, evita levantar un
 * componente de infraestructura adicional en el stack; la API pública
 * (esta clase) no expone el contenido en ningún listado, así que migrar la
 * implementación después no rompe a los clientes.
 */
@Path("")
@Tag(name = "Imágenes", description = "Imágenes de productos y servicios")
@PermisoDeModulo("inventario")
public class ImagenResource {

    private static final Pattern CARACTERES_NO_SEGUROS = Pattern.compile("[^A-Za-z0-9._ -]");
    private static final String REEMPLAZO = "_";
    private static final String NOMBRE_POR_DEFECTO = "imagen";
    private static final Set<String> CAMPOS_ORDENABLES = Set.of("orden", "nombreArchivo", "creadoEn");
    private static final Orden ORDEN_POR_DEFECTO = new Orden("orden", true);

    private final ImagenService imagenService;
    private final AccesoEmpresa acceso;

    @Inject
    public ImagenResource(ImagenService imagenService, AccesoEmpresa acceso) {
        this.imagenService = imagenService;
        this.acceso = acceso;
    }

    @POST
    @Path("/items/{id}/imagenes")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    @Produces(MediaType.APPLICATION_JSON)
    @Operation(summary = "Subir una imagen para un ítem",
        description = "Máximo 5 MB, formatos JPEG/PNG/WEBP/GIF. Si esPrincipal=true, desmarca cualquier otra imagen principal del mismo ítem.")
    @APIResponse(responseCode = "201", description = "Imagen guardada",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = ImagenItemResponse.class)))
    @APIResponse(responseCode = "400", description = "Imagen inválida (tamaño, tipo, o vacía)")
    @APIResponse(responseCode = "404", description = "Ítem no encontrado")
    public Uni<Response> subir(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @Valid @BeanParam SubirImagenRequest form, @Context UriInfo uriInfo) {
        // Primero se comprueba que el ítem sea de la empresa de la api-key: no se lee el archivo subido si no lo es.
        // OJO: solo la lectura del archivo va fuera del event loop; la comprobación de acceso usa Hibernate Reactive y
        // debe correr en el hilo de eventos de Vert.x (envolver toda la cadena fallaría con HR000068).
        return acceso.exigirItemEscritura(id)
            .chain(() -> TrabajoBloqueante.ejecutar(() -> leerArchivo(form)))
            .onItem().transformToUni(contenido -> imagenService.subirImagen(id, contenido,
                form.archivo.fileName(), form.archivo.contentType(), form.esPrincipal, form.orden))
            .map(response -> {
                URI location = uriInfo.getBaseUriBuilder()
                    .path("imagenes").path(response.getId().toString()).path("contenido").build();
                return Respuestas.creado(location, response);
            });
    }

    @GET
    @Path("/items/{id}/imagenes")
    @Produces(MediaType.APPLICATION_JSON)
    @Operation(summary = "Listar las imágenes de un ítem", description = "Metadata solamente — ver .../contenido para los bytes.")
    @APIResponse(responseCode = "200", description = "Listado")
    public Uni<PaginadoResponse<ImagenItemResponse>> listarPorItem(
            @Parameter(description = "Id del ítem", required = true) @PathParam("id") UUID id,
            @Valid @BeanParam PaginaRequest pagina) {
        List<Orden> orden = pagina.ordenar(CAMPOS_ORDENABLES, ORDEN_POR_DEFECTO);
        return acceso.exigirItem(id)
            .chain(() -> imagenService.listarPorItem(id, pagina.getPage(), pagina.getLimit(), orden));
    }

    @GET
    @Path("/imagenes/{id}/contenido")
    @Operation(summary = "Descargar el contenido binario de una imagen")
    @APIResponse(responseCode = "200", description = "Bytes de la imagen, con el Content-Type original")
    @APIResponse(responseCode = "404", description = "Imagen no encontrada")
    public Uni<Response> obtenerContenido(
            @Parameter(description = "Id de la imagen", required = true) @PathParam("id") UUID id) {
        return acceso.exigirImagen(id)
            .chain(() -> imagenService.obtenerParaDescarga(id))
            .map((ImagenItem imagen) -> Response.ok(imagen.getContenido())
                .type(imagen.getTipoMime())
                .header("Content-Disposition", "inline; filename=\"" + limpiarNombre(imagen.getNombreArchivo()) + "\"")
                .build());
    }

    /** El nombre lo puso quien subió el archivo: a la cabecera solo pasan caracteres que no la rompen. */
    static String limpiarNombre(String nombre) {
        return nombre == null ? NOMBRE_POR_DEFECTO : CARACTERES_NO_SEGUROS.matcher(nombre).replaceAll(REEMPLAZO);
    }

    @DELETE
    @Path("/imagenes/{id}")
    @Operation(summary = "Eliminar una imagen")
    @APIResponse(responseCode = "204", description = "Eliminada")
    @APIResponse(responseCode = "404", description = "Imagen no encontrada")
    public Uni<Response> eliminar(
            @Parameter(description = "Id de la imagen", required = true) @PathParam("id") UUID id) {
        return acceso.exigirImagenEscritura(id).chain(() -> imagenService.eliminar(id))
            .map(ignorado -> Respuestas.sinContenido());
    }

    private byte[] leerArchivo(SubirImagenRequest form) {
        try {
            return Files.readAllBytes(form.archivo.uploadedFile());
        } catch (Exception excepcion) {
            throw new ErrorNegocioException(CodigoError.ARCHIVO_IMAGEN_ILEGIBLE);
        }
    }
}
