-- «Empresas» (alta de empresas) es una pantalla de la plataforma: solo la usa el super administrador, que da de alta el RUC
-- del cliente y le da acceso a su administrador. Cuelga de la carpeta «Plataforma», antes de «Catálogos del SRI».
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso, icono)
    select 'super-administracion.empresas', p.id, 'super-administracion', 'empresas', 'Empresas', 5, 'super-administracion:read', 'empresa'
    from opcion_menu p
    where p.codigo = 'plataforma';
