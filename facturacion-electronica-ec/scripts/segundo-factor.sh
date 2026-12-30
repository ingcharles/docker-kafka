#!/usr/bin/env bash
# Parametriza el segundo factor de acceso: qué roles lo exigen y el restablecimiento de una cuenta que perdió su
# aplicación de autenticación y sus códigos de recuperación. Para encenderlo en el ambiente: SEGUNDO_FACTOR_HABILITADO.
#
# Uso:    ./scripts/segundo-factor.sh listar                  (roles y si lo exigen; cuentas que ya lo tienen)
#         ./scripts/segundo-factor.sh exigir <rol>            (p. ej. EMISOR)
#         ./scripts/segundo-factor.sh no-exigir <rol>
#         ./scripts/segundo-factor.sh restablecer <correo>    (lo configura de nuevo en su próximo inicio de sesión)
# Variables opcionales: CONTENEDOR_DB (facturacion-db), POSTGRES_USER (postgres), POSTGRES_DB (facturacion).
set -euo pipefail

contenedor="${CONTENEDOR_DB:-facturacion-db}"
usuario="${POSTGRES_USER:-postgres}"
base="${POSTGRES_DB:-facturacion}"
accion="${1:-}"
valor="${2:-}"

sql() {
  docker exec -i "$contenedor" psql -U "$usuario" -d "$base" -v ON_ERROR_STOP=1 -v valor="$valor" "$@"
}

listar_roles="select codigo as rol, exige_segundo_factor from identidad.rol order by codigo;"

case "$accion" in
  listar)
    sql <<SQL
$listar_roles
select u.email, s.actualizado_en from identidad.usuario_segundo_factor s
    join identidad.usuario u on u.id = s.usuario_id where s.activo order by s.actualizado_en desc;
SQL
    ;;
  exigir|no-exigir)
    [ -n "$valor" ] || { echo "Falta el rol." >&2; exit 2; }
    exige=$([ "$accion" = "exigir" ] && echo true || echo false)
    sql <<SQL
update identidad.rol set exige_segundo_factor = $exige where codigo = upper(trim(:'valor'));
$listar_roles
SQL
    ;;
  restablecer)
    [ -n "$valor" ] || { echo "Falta el correo." >&2; exit 2; }
    sql <<'SQL'
delete from identidad.usuario_codigo_recuperacion
    where usuario_id in (select id from identidad.usuario where email = lower(trim(:'valor')));
delete from identidad.usuario_segundo_factor
    where usuario_id in (select id from identidad.usuario where email = lower(trim(:'valor')));
SQL
    ;;
  *)
    echo "Uso: $0 listar | exigir <rol> | no-exigir <rol> | restablecer <correo>" >&2
    exit 2
    ;;
esac
