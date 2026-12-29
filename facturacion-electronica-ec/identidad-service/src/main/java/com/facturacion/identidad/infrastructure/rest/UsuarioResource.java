package com.facturacion.identidad.infrastructure.rest;

import java.net.URI;
import java.util.List;

import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BeanParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.Parameter;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.security.SecurityRequirement;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import io.smallrye.mutiny.Uni;

import io.vertx.core.http.HttpServerRequest;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginaRequest;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.rest.Respuestas;
import com.facturacion.identidad.application.dto.ActualizarPerfilRequest;
import com.facturacion.identidad.application.dto.CambiarContrasenaRequest;
import com.facturacion.identidad.application.dto.CrearUsuarioRequest;
import com.facturacion.identidad.application.dto.EmitirTokenWebRequest;
import com.facturacion.identidad.application.dto.EmpresaRolResponse;
import com.facturacion.identidad.application.dto.LoginRequest;
import com.facturacion.identidad.application.dto.MenuResponse;
import com.facturacion.identidad.application.dto.RestablecerPasswordRequest;
import com.facturacion.identidad.application.dto.SolicitarRecuperacionRequest;
import com.facturacion.identidad.application.dto.TokenResponse;
import com.facturacion.identidad.application.dto.TokenSuperAdminResponse;
import com.facturacion.identidad.application.dto.TokenWebResponse;
import com.facturacion.identidad.application.dto.UsuarioResponse;
import com.facturacion.identidad.application.service.LimiteDeLogin;
import com.facturacion.identidad.application.service.MenuService;
import com.facturacion.identidad.application.service.RecuperacionPasswordService;
import com.facturacion.identidad.application.service.TokenSuperAdminService;
import com.facturacion.identidad.application.service.TokenWebService;
import com.facturacion.identidad.application.service.UsuarioService;

@Path("/usuarios")
@Produces(MediaType.APPLICATION_JSON)
@Tag(name = "Usuarios", description = "Cuentas de usuario, login, y asociación a empresas (ruc)")
public class UsuarioResource {

    private static final Orden ORDEN_EMPRESAS_POR_DEFECTO = new Orden("ruc", true);

    private final UsuarioService usuarioService;
    private final SesionActual sesionActual;
    private final LimiteDeLogin limiteDeLogin;
    private final TokenWebService tokenWebService;
    private final TokenSuperAdminService tokenSuperAdminService;
    private final RecuperacionPasswordService recuperacionService;
    private final MenuService menuService;

    @Inject
    public UsuarioResource(UsuarioService usuarioService, SesionActual sesionActual, LimiteDeLogin limiteDeLogin,
            TokenWebService tokenWebService, TokenSuperAdminService tokenSuperAdminService,
            RecuperacionPasswordService recuperacionService, MenuService menuService) {
        this.usuarioService = usuarioService;
        this.sesionActual = sesionActual;
        this.limiteDeLogin = limiteDeLogin;
        this.tokenWebService = tokenWebService;
        this.tokenSuperAdminService = tokenSuperAdminService;
        this.recuperacionService = recuperacionService;
        this.menuService = menuService;
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Crear una cuenta de usuario")
    @APIResponse(responseCode = "201", description = "Usuario creado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = UsuarioResponse.class)))
    @APIResponse(responseCode = "409", description = "Ya existe un usuario con ese email")
    public Uni<Response> crear(@NotNull @Valid CrearUsuarioRequest request, @Context UriInfo uriInfo) {
        return usuarioService.crear(request).map(response -> {
            URI location = uriInfo.getAbsolutePathBuilder().path(response.getId().toString()).build();
            return Respuestas.creado(location, response);
        });
    }

    @POST
    @Path("/login")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Autenticarse", description = "Devuelve un token de sesión — solo sirve para hablar con este servicio, no es una api-key.")
    @APIResponse(responseCode = "200", description = "Token de sesión",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = TokenResponse.class)))
    @APIResponse(responseCode = "401", description = "Email o contraseña incorrectos")
    @APIResponse(responseCode = "429", description = "Demasiados intentos sin éxito en la cuenta o desde la dirección IP; ver Retry-After")
    public Uni<Response> iniciarSesion(@NotNull @Valid LoginRequest request, @Context HttpServerRequest peticion) {
        String direccionIp = peticion.remoteAddress().hostAddress();
        return limiteDeLogin.proteger(request.getEmail(), direccionIp, () -> usuarioService.iniciarSesion(request))
            .map(Respuestas::actualizado);
    }


    @POST
    @Path("/recuperar-password")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Pedir el correo de recuperación de contraseña",
        description = "Sin autenticación. Responde siempre 202, tenga o no cuenta el correo (no revela cuáles existen). Si la tiene, llega un correo con un enlace de un solo uso que vence a los pocos minutos. Límite: 3 por hora por cuenta.")
    @APIResponse(responseCode = "202", description = "Solicitud recibida")
    @APIResponse(responseCode = "429", description = "Demasiadas solicitudes de la cuenta; ver Retry-After")
    public Uni<Response> recuperarPassword(@NotNull @Valid SolicitarRecuperacionRequest request) {
        return limiteDeLogin.protegerRecuperacion(request.email(), () -> recuperacionService.solicitar(request.email()))
            .map(resultadoVacio -> Respuestas.aceptado());
    }

    @POST
    @Path("/restablecer-password")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Cambiar la contraseña con el token del correo",
        description = "Sin autenticación. El token vale una sola vez; con uno vencido o ya usado responde 400. Después se inicia sesión con la contraseña nueva.")
    @APIResponse(responseCode = "204", description = "Contraseña cambiada")
    @APIResponse(responseCode = "400", description = "Token inválido, vencido o ya usado")
    public Uni<Response> restablecerPassword(@NotNull @Valid RestablecerPasswordRequest request) {
        return recuperacionService.restablecer(request).map(resultadoVacio -> Respuestas.sinContenido());
    }

    @GET
    @Path("/me")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Operation(summary = "Datos del usuario autenticado")
    public Uni<UsuarioResponse> obtenerPerfil() {
        return usuarioService.obtenerPorId(sesionActual.getUsuarioId());
    }

    @PATCH
    @Path("/me")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Actualizar el perfil del usuario autenticado", description = "Solo nombres/apellidos — el email de login no se cambia por aquí. PATCH porque solo toca una parte del recurso Usuario, no lo reemplaza entero.")
        @APIResponse(responseCode = "200", description = "Actualizado",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = UsuarioResponse.class)))
public Uni<Response> actualizarPerfil(@NotNull @Valid ActualizarPerfilRequest request) {
        return usuarioService.actualizarPerfil(sesionActual.getUsuarioId(), request).map(Respuestas::actualizado);
    }

    @PATCH
    @Path("/me/password")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Cambiar la contraseña del usuario autenticado", description = "Exige la contraseña actual.")
    @APIResponse(responseCode = "204", description = "Contraseña cambiada")
    @APIResponse(responseCode = "401", description = "La contraseña actual no es correcta")
    public Uni<Response> cambiarPassword(@NotNull @Valid CambiarContrasenaRequest request) {
        return usuarioService.cambiarPassword(sesionActual.getUsuarioId(), request)
            .map(ignorado -> Respuestas.sinContenido());
    }

    @DELETE
    @Path("/me/empresas/{ruc}")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Operation(summary = "Abandonar una empresa (ruc)", description = "No se permite si eres el único ADMIN que le queda.")
    @APIResponse(responseCode = "204", description = "Ya no estás asociado a ese ruc")
    @APIResponse(responseCode = "404", description = "No estabas asociado a ese ruc")
    @APIResponse(responseCode = "409", description = "Dejarías al ruc sin ningún ADMIN")
    public Uni<Response> salirDeEmpresa(
            @Parameter(description = "RUC de la empresa", required = true) @PathParam("ruc") String ruc) {
        return usuarioService.salirDeEmpresa(sesionActual.getUsuarioId(), ruc)
            .map(ignorado -> Respuestas.sinContenido());
    }

    @POST
    @Path("/me/token-plataforma")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Operation(summary = "Obtener el token de super administrador de la plataforma",
        description = "Solo para las cuentas con permiso de super administrador en la base (tabla usuario_super_admin). El token no pertenece a ninguna empresa y solo sirve para editar los catálogos del SRI (PUT /catalogos/{catalogo}).")
    @APIResponse(responseCode = "200", description = "Token de super administrador",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = TokenSuperAdminResponse.class)))
    @APIResponse(responseCode = "403", description = "La cuenta no es super administrador")
    public Uni<Response> obtenerTokenPlataforma() {
        return tokenSuperAdminService.emitir(sesionActual.getUsuarioId()).map(Respuestas::actualizado);
    }

    @POST
    @Path("/me/empresas/{ruc}/token")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Obtener el token web de una empresa",
        description = "Con el token de sesión devuelve un token corto (minutos) para operar esa empresa desde el navegador en todos los servicios. "
            + "Lleva el rol del usuario y su alcance (establecimiento y punto de emisión); el body es opcional y solo puede acotar más, nunca ampliar. "
            + "Se renueva volviendo a llamar con la sesión: así un cambio de rol o la pérdida de acceso se aplican al vencer el token.")
    @APIResponse(responseCode = "200", description = "Token web",
        content = @Content(mediaType = MediaType.APPLICATION_JSON, schema = @Schema(implementation = TokenWebResponse.class)))
    @APIResponse(responseCode = "403", description = "No estás asociado al ruc, o pides un alcance fuera del tuyo")
    @APIResponse(responseCode = "404", description = "El establecimiento o el punto de emisión no existen o están inactivos")
    public Uni<Response> obtenerTokenWeb(
            @Parameter(description = "RUC de la empresa", required = true) @PathParam("ruc") String ruc,
            @Valid EmitirTokenWebRequest request) {
        return tokenWebService.emitir(sesionActual.getUsuarioId(), ruc, request).map(Respuestas::actualizado);
    }

    @GET
    @Path("/me/menu")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Operation(summary = "Menú y permisos del usuario autenticado", description = "Sin ruc: lo de su cuenta. Con ruc: se suman los permisos de su rol en esa empresa y sus excepciones.")
    @APIResponse(responseCode = "200", description = "Menú por módulo y permisos efectivos")
    @APIResponse(responseCode = "403", description = "El usuario no está asociado al ruc indicado")
    public Uni<MenuResponse> obtenerMenu(@Parameter(description = "RUC de la empresa (opcional)") @QueryParam("ruc") String ruc) {
        return menuService.obtener(sesionActual.getUsuarioId(), ruc);
    }

    @GET
    @Path("/me/empresas")
    @Autenticado
    @SecurityRequirement(name = "token")
    @Operation(summary = "Listar las empresas (ruc) a las que está asociado el usuario autenticado")
    public Uni<PaginadoResponse<EmpresaRolResponse>> listarEmpresas(@Valid @BeanParam PaginaRequest pagina) {
        List<Orden> orden = pagina.ordenar(UsuarioService.CAMPOS_ORDENABLES_EMPRESAS, ORDEN_EMPRESAS_POR_DEFECTO);
        return usuarioService.listarEmpresas(sesionActual.getUsuarioId(), pagina.getPage(), pagina.getLimit(), orden);
    }
}
