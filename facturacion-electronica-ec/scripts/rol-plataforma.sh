#!/usr/bin/env bash
# Da, quita o lista los roles de plataforma (sin empresa) de una cuenta: tabla identidad.usuario_rol_plataforma.
# La cuenta ya debe existir (POST /usuarios). No hay endpoint para darse estos roles: se otorgan aquí.
#
# Uso:    ./scripts/rol-plataforma.sh otorgar <correo> [rol]   (rol por defecto: SUPER_ADMIN)
#         ./scripts/rol-plataforma.sh quitar <correo> [rol]
#         ./scripts/rol-plataforma.sh listar
# Un rol nuevo de plataforma se crea en identidad.rol con de_plataforma = true.
# Variables opcionales: CONTENEDOR_DB (facturacion-db), POSTGRES_USER (postgres), POSTGRES_DB (facturacion).
set -euo pipefail

contenedor="${CONTENEDOR_DB:-facturacion-db}"
usuario="${POSTGRES_USER:-postgres}"
base="${POSTGRES_DB:-facturacion}"
accion="${1:-}"
correo="${2:-}"
rol="${3:-SUPER_ADMIN}"

sql() {
  docker exec -i "$contenedor" psql -U "$usuario" -d "$base" -v ON_ERROR_STOP=1 -v correo="$correo" -v rol="$rol" "$@"
}

listar_de_una_cuenta="select u.email, p.rol, p.otorgado_en from identidad.usuario_rol_plataforma p
    join identidad.usuario u on u.id = p.usuario_id where u.email = lower(trim(:'correo')) order by p.rol;"

case "$accion" in
  otorgar)
    [ -n "$correo" ] || { echo "Falta el correo." >&2; exit 2; }
    sql <<SQL
insert into identidad.usuario_rol_plataforma (usuario_id, rol)
    select u.id, r.codigo from identidad.usuario u join identidad.rol r on r.codigo = upper(trim(:'rol')) and r.de_plataforma
    where u.email = lower(trim(:'correo'))
    on conflict (usuario_id, rol) do nothing;
$listar_de_una_cuenta
SQL
    ;;
  quitar)
    [ -n "$correo" ] || { echo "Falta el correo." >&2; exit 2; }
    sql <<SQL
delete from identidad.usuario_rol_plataforma
    where rol = upper(trim(:'rol'))
      and usuario_id in (select id from identidad.usuario where email = lower(trim(:'correo')));
$listar_de_una_cuenta
SQL
    ;;
  listar)
    sql <<'SQL'
select u.email, p.rol, p.otorgado_en from identidad.usuario_rol_plataforma p
    join identidad.usuario u on u.id = p.usuario_id order by p.rol, p.otorgado_en;
SQL
    ;;
  *)
    echo "Uso: $0 <otorgar|quitar> <correo> [rol]  |  $0 listar" >&2
    exit 2
    ;;
esac
