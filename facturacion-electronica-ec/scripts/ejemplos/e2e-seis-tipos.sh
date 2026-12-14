#!/usr/bin/env bash
# Emite los 6 tipos de comprobante contra el SRI (ambiente PRUEBAS) por el gateway WSO2 y espera la autorización de cada uno.
# Uso: CLAVE_USUARIO='...' (DEST=correo | SIN_CORREO=1) [GATEWAY=https://localhost:8243] [USUARIO=...] ./e2e-seis-tipos.sh
#   USUARIO (por omisión dev-prueba@example.com) debe ser ADMIN de la empresa. Crea una api-key temporal y la revoca al terminar.
#   La ApiKey de WSO2 sale de WSO2_API_KEY o, si no está, de wso2/.local/api-key-desarrollo-local.txt (la deja configurar-wso2.pl).
#   DIRECTO=1 omite el gateway y llama a cada servicio por su puerto (8093 comprobantes, 8094 sri, 8095 notificacion, 8096 sagas, 8097 identidad), sin ApiKey de WSO2.
#   DEST: a dónde van los correos de los 6 comprobantes. SIN_CORREO=1 no envía ninguno. SOLO_TRES=1 omite factura y notas.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
G="${GATEWAY:-https://localhost:8243}"
K=""; [ -n "${DIRECTO:-}" ] || K="${WSO2_API_KEY:-$(cat "$RAIZ/wso2/.local/api-key-desarrollo-local.txt")}"
DEST="${DEST:-}"
[ -n "${SIN_CORREO:-}" ] || [ -n "$DEST" ] || { echo "Define DEST=correo (recibe los 6 correos) o SIN_CORREO=1" >&2; exit 2; }
USUARIO="${USUARIO:-dev-prueba@example.com}"
RUC=1722039953001
if [ -n "${DIRECTO:-}" ]; then
  H="${HOST_SERVICIOS:-http://localhost}"
  ID_API=$H:8097/identidad/api/v1; COM=$H:8093/comprobantes/api/v1; SAG=$H:8096/sagas/api/v1; SRI=$H:8094/sri/api/v1; NOT=$H:8095/notificaciones/api/v1
  gw() { command curl -sk "$@"; }
else
  ID_API=$G/identidad/api/v1; COM=$G/comprobantes/api/v1; SAG=$G/sagas/api/v1; SRI=$G/sri/api/v1; NOT=$G/notificaciones/api/v1
  gw() { command curl -sk -H "ApiKey: $K" "$@"; }
fi
campo() { perl -ne "print \$1 and exit if /\"$1\":\"([^\"]*)\"/"; }
MARCA="$(date +%s)"
# SIN_CORREO=1: no se manda ningún correo en ningún tipo (las sagas terminan en AUTORIZADO_SIN_NOTIFICACION).
CORREO_COMPRADOR=""; CORREO_SUJETO=""; CORREO_PROVEEDOR=""; CORREO_GUIA=""
if [ -z "${SIN_CORREO:-}" ]; then
  CORREO_COMPRADOR="\"compradorCorreo\":\"$DEST\","; CORREO_SUJETO="\"sujetoRetenidoCorreo\":\"$DEST\","
  CORREO_PROVEEDOR="\"proveedorCorreo\":\"$DEST\","; CORREO_GUIA="\"correo\":\"$DEST\","
fi
SALIDA="$(mktemp -d)"; RES="$SALIDA/resultados.txt"; : > "$RES"
SESION=""; APIKEY_ID=""
limpiar() { [ -n "$APIKEY_ID" ] && gw -o /dev/null -w "== api-key temporal revocada -> %{http_code}\n" -X DELETE -H "Authorization: Bearer $SESION" "$ID_API/api-keys/$APIKEY_ID"; }
trap limpiar EXIT

echo "== 1. login por el gateway"
R="$(gw -X POST -H 'Content-Type: application/json' "$ID_API/usuarios/login" -d "{\"email\":\"$USUARIO\",\"password\":\"${CLAVE_USUARIO:?define CLAVE_USUARIO}\"}")"
SESION="$(echo "$R" | campo token)"; echo "   sesión de ${#SESION} caracteres"; [ -n "$SESION" ] || { echo "$R" | cut -c1-300; exit 1; }
R="$(gw -X POST -H "Authorization: Bearer $SESION" -H 'Content-Type: application/json' "$ID_API/api-keys" -d "{\"nombre\":\"e2e-seis-tipos-$MARCA\",\"ruc\":\"$RUC\",\"expiracionEnDias\":1}")"
AK="$(echo "$R" | perl -ne 'print $1 and exit if /"(eyJ[\w-]+\.[\w-]+\.[\w-]+)"/')"; APIKEY_ID="$(echo "$R" | campo id)"
echo "   api-key temporal de ${#AK} caracteres"; [ -n "$AK" ] || { echo "$R" | cut -c1-300; exit 1; }
A="Authorization: Bearer $AK"

EMP="{\"ruc\":\"$RUC\",\"razonSocial\":\"ANCHUNDIA VALENCIA CARLOS EDUARDO\",\"direccionMatriz\":\"LLANO CHICO\",\"ambiente\":\"PRUEBAS\",\"establecimiento\":\"001\",\"puntoEmision\":\"001\"}"
COMP="\"compradorTipoIdentificacion\":\"05\",\"compradorIdentificacion\":\"1710034065\",\"compradorRazonSocial\":\"Consumidor de Prueba\",\"compradorDireccion\":\"Quito\",${CORREO_COMPRADOR}\"moneda\":\"DOLAR\""
IVA15='{"codigo":"2","codigoPorcentaje":"4","tarifa":15.00}'
det() { echo "{\"codigoPrincipal\":\"$1\",\"descripcion\":\"$2\",\"cantidad\":$3,\"precioUnitario\":$4,\"impuestos\":[$5]}"; }

# emitir NOMBRE ruta json -> guarda "NOMBRE|id|http|secuencial|clave|detalle"
emitir() {
  local nombre="$1" ruta="$2" json="$3" out http cuerpo
  out="$(gw -w '\n%{http_code}' -X POST -H "$A" -H "Idempotency-Key: e2e6-$MARCA-$nombre" -H 'Content-Type: application/json' --data-binary "$json" "$COM/$ruta")"
  http="$(echo "$out" | tail -1)"; cuerpo="$(echo "$out" | head -1)"
  if [ "$http" = 201 ]; then
    echo "$nombre|$(echo "$cuerpo" | perl -MJSON::PP -e 'my $j=decode_json(<STDIN>); print join("|",$j->{id},"201",$j->{secuencial},$j->{claveAcceso},"")')" >> "$RES"
  else
    echo "$nombre|-|$http|-|-|$(echo "$cuerpo" | cut -c1-300)" >> "$RES"
  fi
}
estado_de() { gw -H "$A" "$COM/comprobantes/$1" | campo estado; }
esperar() { # esperar_id id limite
  local t0=$(date +%s) e
  while :; do e="$(estado_de "$1")"
    case "$e" in AUTORIZADO|NOTIFICADO|NO_AUTORIZADO|RECHAZADO*|FIRMA_FALLIDA|STOCK_INSUFICIENTE|EXPIRADO) echo "$e"; return ;; esac
    [ $(( $(date +%s) - t0 )) -ge "${2:-300}" ] && { echo "TIEMPO:$e"; return; }
    sleep 5
  done
}

if [ -z "${SOLO_TRES:-}" ]; then
echo "== 2. factura base (también prueba la factura): 1 x 100.00 + IVA 15 %"
emitir FACTURA facturas "{\"empresa\":$EMP,$COMP,\"detalles\":[$(det BASE-1 'Factura base de las notas' 1 100.00 "$IVA15")],\"pagos\":[{\"formaPago\":\"01\",\"total\":115.00}]}"
IFS='|' read -r _ ID_BASE HTTP SEC_BASE CLAVE_BASE _ < <(grep '^FACTURA|' "$RES"); echo "   HTTP $HTTP id=$ID_BASE sec=$SEC_BASE"; [ "$HTTP" = 201 ] || { cat "$RES"; exit 1; }
echo "   esperando autorización de la factura base: $(esperar "$ID_BASE" 300)"
FECHA_BASE="$(date -u -d '-5 hours' +%d/%m/%Y)"; HOY="$FECHA_BASE"
DOC="\"docModificadoTipo\":\"01\",\"docModificadoNumero\":\"001-001-$SEC_BASE\",\"docModificadoFecha\":\"$FECHA_BASE\""
fi
FECHA_BASE="$(date -u -d '-5 hours' +%d/%m/%Y)"; HOY="$FECHA_BASE"

echo "== 3. nota de crédito, nota de débito, guía de remisión, retención y liquidación de compra"
if [ -z "${SOLO_TRES:-}" ]; then
emitir NOTA_CREDITO notas-credito "{\"empresa\":$EMP,$COMP,$DOC,\"motivo\":\"DEVOLUCION DE MERCADERIA\",\"detalles\":[$(det P-15 'Producto IVA 15%' 1 10.00 "$IVA15")]}"
emitir NOTA_DEBITO notas-debito "{\"empresa\":$EMP,$COMP,$DOC,\"motivos\":[{\"razon\":\"Interes por mora\",\"valor\":15.00}],\"impuestos\":[$IVA15],\"pagos\":[{\"formaPago\":\"01\",\"total\":17.25}]}"
fi
GR="\"empresa\":$EMP,\"dirPartida\":\"LLANO CHICO, Quito\",\"transportistaRazonSocial\":\"Transportes de Prueba SA\",\"transportistaTipoIdentificacion\":\"04\",\"transportistaRuc\":\"1790000000001\",\"fechaIniTransporte\":\"$HOY\",\"fechaFinTransporte\":\"$HOY\",\"placa\":\"PBX1234\""
emitir GUIA guias-remision "{$GR,\"destinatarios\":[{\"identificacion\":\"1710034065\",\"razonSocial\":\"Consumidor de Prueba\",${CORREO_GUIA}\"direccion\":\"Av. Amazonas y Naciones Unidas, Quito\",\"motivoTraslado\":\"Venta de mercaderia\",\"detalles\":[{\"codigoPrincipal\":\"TAB-02\",\"descripcion\":\"Tablet 10 pulgadas\",\"cantidad\":1}]}]}"
SUJ="\"sujetoRetenidoTipoIdentificacion\":\"04\",\"sujetoRetenidoIdentificacion\":\"1790000000001\",\"sujetoRetenidoRazonSocial\":\"Proveedor de Prueba SA\",${CORREO_SUJETO}\"periodoFiscal\":\"$(date -u -d '-5 hours' +%m/%Y)\",\"parteRelacionada\":\"NO\""
DS="\"codSustento\":\"01\",\"docSustentoCodigo\":\"01\",\"docSustentoNumero\":\"001001000000123\",\"docSustentoFecha\":\"$FECHA_BASE\",\"pagoLocExt\":\"01\",\"totalSinImpuestos\":300.00,\"importeTotal\":345.00,\"impuestos\":[{\"codigo\":\"2\",\"codigoPorcentaje\":\"4\",\"baseImponible\":300.00,\"tarifa\":15.00,\"valor\":45.00}]"
emitir RETENCION retenciones "{\"empresa\":$EMP,$SUJ,\"documentosSustento\":[{$DS,\"retenciones\":[{\"codigo\":\"1\",\"codigoRetencion\":\"312\",\"baseImponible\":300.00,\"porcentajeRetener\":2,\"valorRetenido\":6.00},{\"codigo\":\"2\",\"codigoRetencion\":\"9\",\"baseImponible\":45.00,\"porcentajeRetener\":10,\"valorRetenido\":4.50}],\"pagos\":[{\"formaPago\":\"01\",\"total\":345.00}]}]}"
emitir LIQUIDACION liquidaciones-compra "{\"empresa\":$EMP,\"proveedorTipoIdentificacion\":\"05\",\"proveedorIdentificacion\":\"1710034065\",\"proveedorRazonSocial\":\"Persona Natural Proveedora\",${CORREO_PROVEEDOR}\"moneda\":\"DOLAR\",\"detalles\":[$(det SERV01 'Servicio de mantenimiento' 1 50.00 "$IVA15")],\"pagos\":[{\"formaPago\":\"01\",\"total\":57.50}]}"

echo "== 4. esperar el resultado de cada uno (hasta 5 min)"
printf '%-12s %-5s %-10s %-22s %-14s %s\n' TIPO HTTP SECUENCIAL ESTADO SAGA DETALLE
while IFS='|' read -r nombre id http sec clave detalle; do
  if [ "$http" = 201 ]; then
    est="$(esperar "$id" 300)"; sg="$(gw -H "$A" "$SAG/$id" | campo state)"
    j="$(gw -H "$A" "$COM/comprobantes/$id")"
    tot="$(echo "$j" | perl -ne 'print $1 if /"importeTotal":([\d.]+)/')"; mot="$(echo "$j" | campo motivoRechazo)"
    printf '%-12s %-5s %-10s %-22s %-14s %s\n' "$nombre" "$http" "$sec" "$est" "$sg" "total=$tot ${mot:0:200}"
  else
    printf '%-12s %-5s %-10s %-22s %-14s %s\n' "$nombre" "$http" "-" "(no creado)" "-" "$detalle"
  fi
done < "$RES"

echo "== 5. evidencia por comprobante: autorización, XML autorizado, RIDE y notificación"
while IFS='|' read -r nombre id http sec clave detalle; do
  [ "$http" = 201 ] || continue
  aut="$(gw -H "$A" "$COM/comprobantes/$id" | campo numeroAutorizacion)"
  xml=$(gw -o "$SALIDA/$nombre.xml" -w '%{http_code}/%{size_download}B' -H "$A" "$SRI/envios/comprobante/$id/xml")
  ride=$(gw -o "$SALIDA/$nombre.pdf" -w '%{http_code}/%{size_download}B' -H "$A" "$COM/comprobantes/$id/ride")
  nt="$(gw -H "$A" "$NOT/notificaciones/comprobante/$id" | perl -ne 'print "$1/$2" if /"estado":"(\w+)".*?"intentos":(\d+)/ or /"estado":"(\w+)"/' )"
  printf '   %-12s autorización=%s  xml=%s  ride=%s  notificación=%s\n' "$nombre" "${aut:-(sin)}" "$xml" "$ride" "${nt:-(sin)}"
done < "$RES"
cp "$RES" "$SALIDA/../e2e-seis-tipos-ultimo.txt" 2>/dev/null
echo "== archivos en $SALIDA"
