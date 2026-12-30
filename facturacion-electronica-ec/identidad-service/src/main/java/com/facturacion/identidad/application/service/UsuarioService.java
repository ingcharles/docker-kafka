package com.facturacion.identidad.application.service;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.validation.Valid;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.identidad.application.dto.ActualizarPerfilRequest;
import com.facturacion.identidad.application.dto.CambiarContrasenaRequest;
import com.facturacion.identidad.application.dto.CrearUsuarioRequest;
import com.facturacion.identidad.application.dto.EmpresaRolResponse;
import com.facturacion.identidad.application.dto.LoginRequest;
import com.facturacion.identidad.application.dto.MiembroEmpresaResponse;
import com.facturacion.identidad.application.dto.TokenResponse;
import com.facturacion.identidad.application.dto.UsuarioResponse;
import com.facturacion.identidad.application.mapper.SegundoFactorResponseMapper;
import com.facturacion.identidad.application.mapper.UsuarioEmpresaRolResponseMapper;
import com.facturacion.identidad.application.mapper.UsuarioResponseMapper;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.port.HashDeContrasena;
import com.facturacion.identidad.domain.repository.EmpresaLocalRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.domain.service.PoliticaContrasena;
import com.facturacion.identidad.shared.error.IdentidadError;
import com.facturacion.identidad.shared.exception.EmailDuplicadoException;
import com.facturacion.identidad.shared.exception.RolInsuficienteException;

/**
 * Dueño del agregado Usuario y de su asociación con empresas (ruc). El hash y la verificación de contraseñas salen
 * por el puerto {@link HashDeContrasena}: aquí no hay código bloqueante ni hilos.
 */
@ApplicationScoped
public class UsuarioService {

    /** Campos por los que se puede ordenar el listado de miembros. */
    /** Campos por los que se puede ordenar el listado de miembros (los del miembro y el correo y nombres del usuario). */
    public static final Set<String> CAMPOS_ORDENABLES_MIEMBROS = Set.of("email", "nombres", "rol", "creadoEn");
    public static final Set<String> CAMPOS_ORDENABLES_EMPRESAS = Set.of("ruc", "rol");

    private final UsuarioRepository usuarioRepository;
    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final UsuarioResponseMapper mapper;
    private final UsuarioEmpresaRolResponseMapper empresaRolMapper;
    private final EmisorTokens jwtService;
    private final ApiKeyService apiKeyService;
    private final HashDeContrasena hashDeContrasena;
    private final ValidadorDeAlcance validadorDeAlcance;
    private final EmpresaLocalRepository empresaLocalRepository;

    private final RecuperacionPasswordService recuperacionPasswordService;
    private final SegundoFactorService segundoFactorService;
    private final SegundoFactorResponseMapper segundoFactorMapper;

    @Inject
    public UsuarioService(UsuarioRepository usuarioRepository, UsuarioEmpresaRolRepository empresaRolRepository,
            UsuarioResponseMapper mapper,
            UsuarioEmpresaRolResponseMapper empresaRolMapper, EmisorTokens jwtService, ApiKeyService apiKeyService,
            HashDeContrasena hashDeContrasena, ValidadorDeAlcance validadorDeAlcance,
            EmpresaLocalRepository empresaLocalRepository, RecuperacionPasswordService recuperacionPasswordService,
            SegundoFactorService segundoFactorService, SegundoFactorResponseMapper segundoFactorMapper) {
        this.usuarioRepository = usuarioRepository;
        this.recuperacionPasswordService = recuperacionPasswordService;
        this.empresaRolRepository = empresaRolRepository;
        this.mapper = mapper;
        this.empresaRolMapper = empresaRolMapper;
        this.jwtService = jwtService;
        this.apiKeyService = apiKeyService;
        this.hashDeContrasena = hashDeContrasena;
        this.validadorDeAlcance = validadorDeAlcance;
        this.empresaLocalRepository = empresaLocalRepository;
        this.segundoFactorService = segundoFactorService;
        this.segundoFactorMapper = segundoFactorMapper;
    }

    /** El correo se guarda y se busca sin espacios y en minúsculas: "Ana@X.com" y "ana@x.com" son la misma cuenta. */
    static String normalizarEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    @WithTransaction
    public Uni<UsuarioResponse> crear(@Valid CrearUsuarioRequest request) {
        String email = normalizarEmail(request.getEmail());
        if (PoliticaContrasena.esComun(request.getPassword())) {
            return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.CONTRASENA_COMUN));
        }
        return usuarioRepository.existsByEmail(email)
            .onItem().transformToUni(existe -> {
                if (Boolean.TRUE.equals(existe)) {
                    return Uni.createFrom().failure(new EmailDuplicadoException(email));
                }
                return hashDeContrasena.generar(request.getPassword())
                    .onItem().transformToUni(hash -> {
                        return usuarioRepository.persist(crearUsuario(email, hash, request.getNombres(), request.getApellidos()))
                            .map(mapper::toResponse);
                    });
            });
    }

    @WithTransaction
    public Uni<TokenResponse> iniciarSesion(@Valid LoginRequest request) {
        return usuarioRepository.findByEmail(normalizarEmail(request.getEmail()))
            .onItem().transformToUni(usuario -> {
                // Sin cuenta el puerto igual gasta el tiempo de una verificación real (no delata qué correos existen).
                return hashDeContrasena.verificar(request.getPassword(), usuario == null ? null : usuario.getPasswordHash())
                    .onItem().transformToUni(passwordCorrecta -> {
                        if (usuario == null || !usuario.isActivo() || !passwordCorrecta) {
                            return Uni.createFrom().<TokenResponse>failure(
                                new ErrorNegocioException(IdentidadError.CREDENCIALES_INVALIDAS));
                        }
                        return segundoFactorService.exigir(usuario).map(desafio -> desafio
                            .map(segundoFactorMapper::toResponse)
                            .orElseGet(() -> new TokenResponse(jwtService.generarTokenSesion(usuario.getId(), usuario.getEmail(),
                                usuario.isDebeCambiarContrasena()))));
                    });
            });
    }

    @WithSession
    public Uni<UsuarioResponse> obtenerPorId(UUID id) {
        return usuarioRepository.findById(id)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.USUARIO_NO_ENCONTRADO, id))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<UsuarioResponse> actualizarPerfil(UUID usuarioId, @Valid ActualizarPerfilRequest request) {
        return usuarioRepository.findById(usuarioId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.USUARIO_NO_ENCONTRADO, usuarioId))
            .onItem().transformToUni(usuario -> {
                usuario.setNombres(request.getNombres());
                usuario.setApellidos(request.getApellidos());
                usuario.setActualizadoEn(Instant.now());
                return usuarioRepository.update(usuario);
            })
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<Void> cambiarPassword(UUID usuarioId, @Valid CambiarContrasenaRequest request) {
        return usuarioRepository.findById(usuarioId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.USUARIO_NO_ENCONTRADO, usuarioId))
            .onItem().transformToUni(usuario -> {
                return hashDeContrasena.verificar(request.getPasswordActual(), usuario.getPasswordHash())
                    .onItem().transformToUni(coincide -> {
                        if (!coincide) {
                            return Uni.createFrom().<Usuario>failure(
                                new ErrorNegocioException(IdentidadError.PASSWORD_ACTUAL_INCORRECTA));
                        }
                        if (usuario.getEmail().equalsIgnoreCase(request.getPasswordNueva().trim())) {
                            return Uni.createFrom().<Usuario>failure(
                                new ErrorNegocioException(IdentidadError.CONTRASENA_IGUAL_AL_CORREO));
                        }
                        if (PoliticaContrasena.esComun(request.getPasswordNueva())) {
                            return Uni.createFrom().<Usuario>failure(new ErrorNegocioException(IdentidadError.CONTRASENA_COMUN));
                        }
                        return hashDeContrasena.generar(request.getPasswordNueva())
                            .onItem().transformToUni(nuevoHash -> {
                                usuario.setPasswordHash(nuevoHash);
                                usuario.setDebeCambiarContrasena(false);
                                usuario.setActualizadoEn(Instant.now());
                                return usuarioRepository.update(usuario);
                            });
                    });
            })
            .replaceWithVoid();
    }

    private static UsuarioEmpresaRol crearAsociacion(UUID usuarioId, String ruc, Rol rol, String establecimiento,
            String puntoEmision) {
        UsuarioEmpresaRol nueva = new UsuarioEmpresaRol();
        nueva.setId(UuidV7.generar());
        nueva.setUsuarioId(usuarioId);
        nueva.setRuc(ruc);
        nueva.setRol(rol);
        nueva.setEstablecimiento(establecimiento);
        nueva.setPuntoEmision(puntoEmision);
        nueva.setCreadoEn(Instant.now());
        return nueva;
    }

    /**
     * Un ADMIN del ruc da acceso a un usuario ya registrado (por su correo). Es la forma de sumar gente a una
     * empresa que ya tiene dueño: es la única vía de acceso además del alta de la empresa (el creador queda ADMIN).
     */
    @WithTransaction
    public Uni<EmpresaRolResponse> agregarMiembro(UUID solicitanteId, String ruc, String email, String rolTexto,
            String establecimiento, String puntoEmision, String nombres, String apellidos) {
        Rol rol = convertirARol(rolTexto);
        return exigirAdmin(solicitanteId, ruc)
            .chain(() -> validadorDeAlcance.validar(ruc, establecimiento, puntoEmision))
            .onItem().transformToUni(ignorado -> usuarioRepository.findByEmail(normalizarEmail(email)))
            .onItem().ifNull().switchTo(() -> crearInvitado(ruc, normalizarEmail(email), nombres, apellidos))
            .onItem().transformToUni(usuario -> empresaRolRepository.findByUsuarioIdAndRuc(usuario.getId(), ruc)
                .onItem().transformToUni(existente -> existente != null
                    ? Uni.<UsuarioEmpresaRol>createFrom().failure(new ConflictoException(IdentidadError.USUARIO_YA_TIENE_ACCESO, email, ruc,
                        usuario.getId()))
                    : empresaRolRepository.persist(crearAsociacion(usuario.getId(), ruc, rol, establecimiento, puntoEmision))))
            .map(empresaRolMapper::toResponse);
    }

    /** La contraseña inicial es el propio correo; el enlace que se envía sirve para cambiarla. */
    private Uni<Usuario> crearInvitado(String ruc, String email, String nombres, String apellidos) {
        if (nombres == null || nombres.isBlank()) {
            return Uni.createFrom().failure(new NoEncontradoException(IdentidadError.USUARIO_SIN_REGISTRO_POR_CORREO, email));
        }
        return hashDeContrasena.generar(email)
            .chain(hash -> {
                Usuario invitado = crearUsuario(email, hash, nombres.trim(), apellidos);
                invitado.setDebeCambiarContrasena(true);
                return usuarioRepository.persist(invitado);
            })
            .chain(usuario -> empresaLocalRepository.findByRucs(Set.of(ruc))
                .chain(empresas -> recuperacionPasswordService.invitar(usuario,
                    empresas.containsKey(ruc) ? empresas.get(ruc).getRazonSocial() : ruc))
                .replaceWith(usuario));
    }

    private static Usuario crearUsuario(String email, String hash, String nombres, String apellidos) {
        Instant ahora = Instant.now();
        Usuario usuario = new Usuario();
        usuario.setId(UuidV7.generar());
        usuario.setEmail(email);
        usuario.setPasswordHash(hash);
        usuario.setNombres(nombres);
        usuario.setApellidos(apellidos);
        usuario.setActivo(true);
        usuario.setCreadoEn(ahora);
        usuario.setActualizadoEn(ahora);
        return usuario;
    }

    @WithSession
    public Uni<PaginadoResponse<EmpresaRolResponse>> listarEmpresas(UUID usuarioId, int page, int limit,
            List<Orden> orden) {
        return empresaRolRepository.findPagedByUsuarioId(page, limit, usuarioId, orden)
            .chain(pagina -> convertirConRazonSocial(pagina.items())
                .map(items -> PaginadoResponse.of(items, page, limit, pagina.total())));
    }

    @WithSession
    public Uni<List<EmpresaRolResponse>> listarTodasLasEmpresas(UUID usuarioId) {
        return empresaRolRepository.findByUsuarioId(usuarioId).chain(this::convertirConRazonSocial);
    }

    /** Cada asociación con la razón social de su empresa, tomada de la copia local de identidad. */
    private Uni<List<EmpresaRolResponse>> convertirConRazonSocial(List<UsuarioEmpresaRol> asociaciones) {
        // Una sola consulta para todas las empresas de la página (no una por asociación).
        Set<String> rucs = asociaciones.stream().map(UsuarioEmpresaRol::getRuc).collect(Collectors.toSet());
        return empresaLocalRepository.findByRucs(rucs).map(empresas -> asociaciones.stream()
            .map(asociacion -> empresaRolMapper.toResponse(asociacion, empresas.get(asociacion.getRuc()))).toList());
    }

    /**
     * El propio usuario abandona un ruc al que tiene acceso — misma
     * protección de {@link #asegurarNoUltimoAdmin} que la revocación hecha
     * por un ADMIN ({@link #revocarMiembro}): no puede irse si es el único
     * ADMIN que le queda a esa empresa.
     */
    @WithTransaction
    public Uni<Void> salirDeEmpresa(UUID usuarioId, String ruc) {
        return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.NO_ASOCIADO_AL_RUC, ruc))
            .onItem().transformToUni(existente -> asegurarNoUltimoAdmin(ruc, existente, null)
                .chain(() -> empresaRolRepository.delete(existente))
                .chain(() -> apiKeyService.revocarDeUsuarioEnRuc(usuarioId, ruc)));
    }

    /**
     * Gestión de miembros de una empresa — solo un ADMIN de ese ruc puede
     * ver, cambiar el rol de, o revocar a otros usuarios asociados a él
     * (no hay autoasociación: el acceso lo da el creador de la empresa o un ADMIN, ver {@link #agregarMiembro}).
     */
    @WithSession
    public Uni<PaginadoResponse<MiembroEmpresaResponse>> listarMiembros(UUID solicitanteId, String ruc, String texto,
            String rolFiltro, int page, int limit, List<Orden> orden) {
        return exigirAdmin(solicitanteId, ruc)
            .onItem().transformToUni(ignorado -> empresaRolRepository.findPagedByRuc(page, limit, ruc, rolFiltro,
                texto, orden))
            .onItem().transformToUni(pagina -> {
                List<UUID> usuarioIds = pagina.items().stream().map(UsuarioEmpresaRol::getUsuarioId)
                    .collect(Collectors.toList());
                return usuarioRepository.findByIds(usuarioIds).map(usuarios -> {
                    Map<UUID, Usuario> porId = usuarios.stream()
                        .collect(Collectors.toMap(Usuario::getId, usuario -> usuario));
                    List<MiembroEmpresaResponse> items = pagina.items().stream().map(miembro -> {
                        Usuario usuario = porId.get(miembro.getUsuarioId());
                        return new MiembroEmpresaResponse(miembro.getUsuarioId(), usuario.getEmail(),
                            usuario.getNombres(), usuario.getApellidos(), miembro.getRol().name(),
                            miembro.getCreadoEn(), miembro.getEstablecimiento(), miembro.getPuntoEmision());
                    }).collect(Collectors.toList());
                    return PaginadoResponse.of(items, page, limit, pagina.total());
                });
            });
    }

    @WithTransaction
    public Uni<EmpresaRolResponse> cambiarRolMiembro(UUID solicitanteId, String ruc, UUID miembroId,
            String nuevoRolTexto,
            String establecimiento, String puntoEmision) {
        Rol nuevoRol = convertirARol(nuevoRolTexto);
        return exigirAdmin(solicitanteId, ruc)
            .chain(() -> validadorDeAlcance.validar(ruc, establecimiento, puntoEmision))
            .onItem().transformToUni(ignorado -> empresaRolRepository.findByUsuarioIdAndRuc(miembroId, ruc))
            .onItem().ifNull().failWith(
                () -> new NoEncontradoException(IdentidadError.MIEMBRO_NO_ASOCIADO_AL_RUC, miembroId, ruc))
            .onItem().transformToUni(existente -> asegurarNoUltimoAdmin(ruc, existente, nuevoRol)
                .chain(() -> {
                    // Las api-keys llevan el rol y el alcance de cuando se emitieron: si cambian hay que invalidarlas,
                    // para que quien baja de ADMIN a LECTURA no conserve el acceso anterior.
                    boolean cambia = !Objects.equals(existente.getRol(), nuevoRol)
                        || !Objects.equals(existente.getEstablecimiento(), establecimiento)
                        || !Objects.equals(existente.getPuntoEmision(), puntoEmision);
                    existente.setRol(nuevoRol);
                    existente.setEstablecimiento(establecimiento);
                    existente.setPuntoEmision(puntoEmision);
                    return empresaRolRepository.update(existente)
                        .call(() -> cambia ? apiKeyService.revocarDeUsuarioEnRuc(miembroId, ruc)
                            : Uni.createFrom().voidItem());
                }))
            .map(empresaRolMapper::toResponse);
    }

    @WithTransaction
    public Uni<Void> revocarMiembro(UUID solicitanteId, String ruc, UUID miembroId) {
        return exigirAdmin(solicitanteId, ruc)
            .onItem().transformToUni(ignorado -> empresaRolRepository.findByUsuarioIdAndRuc(miembroId, ruc))
            .onItem().ifNull().failWith(
                () -> new NoEncontradoException(IdentidadError.MIEMBRO_NO_ASOCIADO_AL_RUC, miembroId, ruc))
            .onItem().transformToUni(existente -> asegurarNoUltimoAdmin(ruc, existente, null)
                .chain(() -> empresaRolRepository.delete(existente))
                .chain(() -> apiKeyService.revocarDeUsuarioEnRuc(miembroId, ruc)));
    }

    /** 403 si el usuario autenticado no es ADMIN de ese ruc — mismo criterio que las demás excepciones de este servicio. */
    public Uni<UsuarioEmpresaRol> exigirAdmin(UUID usuarioId, String ruc) {
        return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
            .onItem().transformToUni(asociacion -> {
                if (asociacion == null || !Rol.ADMIN.equals(asociacion.getRol())) {
                    return Uni.createFrom().failure(new RolInsuficienteException(ruc));
                }
                return Uni.createFrom().item(asociacion);
            });
    }

    /**
     * 409 si la operación (cambiar de rol a algo distinto de ADMIN, o
     * revocar del todo — {@code nuevoRol == null}) dejaría a la empresa sin
     * ningún ADMIN. No importa quién la pida, ni siquiera el propio ADMIN
     * afectado puede autodegradarse si es el último.
     */
    private Uni<Void> asegurarNoUltimoAdmin(String ruc, UsuarioEmpresaRol existente, Rol nuevoRol) {
        if (!Rol.ADMIN.equals(existente.getRol()) || Rol.ADMIN.equals(nuevoRol)) {
            return Uni.createFrom().voidItem();
        }
        return empresaRolRepository.contarPorRucYRol(ruc, Rol.ADMIN)
            .onItem().transformToUni(cantidad -> {
                if (cantidad <= 1) {
                    return Uni.createFrom().failure(
                        new ConflictoException(IdentidadError.ULTIMO_ADMIN, ruc));
                }
                return Uni.createFrom().voidItem();
            });
    }

    static Rol convertirARol(String texto) {
        try {
            return Rol.valueOf(texto);
        } catch (IllegalArgumentException excepcion) {
            throw new ErrorNegocioException(IdentidadError.ROL_INVALIDO, texto, Arrays.toString(Rol.values()));
        }
    }
}
