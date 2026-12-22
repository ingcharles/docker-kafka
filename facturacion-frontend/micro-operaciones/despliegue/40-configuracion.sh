#!/bin/sh
# Genera los JSON de configuración desde variables de entorno al arrancar el contenedor (factor III).
# Cada archivo <nombre>.json.template de la carpeta web produce <nombre>.json.
# Con readOnlyRootFilesystem en Kubernetes, monta config.json (y mfes.json) desde un ConfigMap en su lugar.
set -eu
cd /usr/share/nginx/html
for plantilla in *.json.template; do
  [ -e "$plantilla" ] || continue
  envsubst < "$plantilla" > "${plantilla%.template}"
  echo "40-configuracion: generado ${plantilla%.template}"
done
