#!/usr/bin/env bash
# Da, quita o lista el permiso de super administrador de la plataforma (tabla identidad.usuario_super_admin).
# La cuenta ya debe existir (POST /usuarios). No hay endpoint para darse este permiso: el primero se otorga aquí.
#
# Uso:    ./scripts/super-admin.sh otorgar <correo>
#         ./scripts/super-admin.sh quitar <correo>
#         ./scripts/super-admin.sh listar
# Variables opcionales: CONTENEDOR_DB (facturacion-db), POSTGRES_USER (postgres), POSTGRES_DB (facturacion).
set -euo pipefail

contenedor="${CONTENEDOR_DB:-facturacion-db}"
usuario="${POSTGRES_USER:-postgres}"
base="${POSTGRES_DB:-facturacion}"
accion="${1:-}"
correo="${2:-}"

sql() {
  docker exec -i "$contenedor" psql -U "$usuario" -d "$base" -v ON_ERROR_STOP=1 -v correo="$correo" "$@"
}

case "$accion" in
  otorgar)
    [ -n "$correo" ] || { echo "Falta el correo." >&2; exit 2; }
    sql <<'SQL'
insert into identidad.usuario_super_admin (usuario_id)
    select id from identidad.usuario where email = lower(trim(:'correo'))
    on conflict do nothing;
select u.email, s.otorgado_en from identidad.usuario_super_admin s join identidad.usuario u on u.id = s.usuario_id
    where u.email = lower(trim(:'correo'));
SQL
    ;;
  quitar)
    [ -n "$correo" ] || { echo "Falta el correo." >&2; exit 2; }
    sql <<'SQL'
delete from identidad.usuario_super_admin
    where usuario_id in (select id from identidad.usuario where email = lower(trim(:'correo')));
SQL
    ;;
  listar)
    sql <<'SQL'
select u.email, s.otorgado_en from identidad.usuario_super_admin s join identidad.usuario u on u.id = s.usuario_id order by s.otorgado_en;
SQL
    ;;
  *)
    echo "Uso: $0 <otorgar|quitar> <correo>  |  $0 listar" >&2
    exit 2
    ;;
esac
