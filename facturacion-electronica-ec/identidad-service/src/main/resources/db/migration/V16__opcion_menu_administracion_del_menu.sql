-- Pantalla para administrar los módulos y pantallas del menú (con sus iconos), dentro de Accesos y menú. Ver la pantalla
-- pide administracion-accesos:read; cambiar el menú lo permite la API solo a un super administrador.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono)
values ('administracion-accesos', 'menu', 'Menú y pantallas', 30, 'administracion-accesos:read', 'catalogo')
on conflict (modulo, ruta) do nothing;
