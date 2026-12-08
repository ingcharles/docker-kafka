# Imagen de micro-consulta-comprobantes (estáticos servidos por nginx sin root). Se construye desde la RAÍZ del proyecto,
# porque incluye la librería comun:
#   docker build -f micro-consulta-comprobantes/Dockerfile -t micro-consulta-comprobantes:<version> .
# Una sola imagen para todos los ambientes: la configuración llega por variables de entorno (ver despliegue/).
# En CI, fija las imágenes base por digest (@sha256:...) o tómalas del proxy de tu registro.
ARG IMAGEN_NODE=node:24-alpine
ARG IMAGEN_NGINX=nginxinc/nginx-unprivileged:1.28-alpine

FROM ${IMAGEN_NODE} AS construccion
WORKDIR /app
COPY comun/package.json comun/package-lock.json ./comun/
RUN npm ci --prefix comun --no-audit --no-fund
COPY comun ./comun
RUN npm run build --prefix comun
COPY micro-consulta-comprobantes/package.json micro-consulta-comprobantes/package-lock.json ./micro-consulta-comprobantes/
RUN npm ci --prefix micro-consulta-comprobantes --no-audit --no-fund
COPY ui ./ui
COPY tools/sincronizar-ui.mjs ./tools/sincronizar-ui.mjs
COPY micro-consulta-comprobantes ./micro-consulta-comprobantes
RUN npm run build --prefix micro-consulta-comprobantes

FROM ${IMAGEN_NGINX}
USER root
RUN chown 101:0 /usr/share/nginx/html
USER 101
COPY --chown=101:0 micro-consulta-comprobantes/despliegue/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --chown=101:0 --chmod=755 micro-consulta-comprobantes/despliegue/05-valores-por-defecto.envsh /docker-entrypoint.d/05-valores-por-defecto.envsh
COPY --chown=101:0 --chmod=755 micro-consulta-comprobantes/despliegue/40-configuracion.sh /docker-entrypoint.d/40-configuracion.sh
COPY --chown=101:0 --from=construccion /app/micro-consulta-comprobantes/dist/micro-consulta-comprobantes/browser /usr/share/nginx/html
COPY --chown=101:0 micro-consulta-comprobantes/despliegue/*.json.template /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/salud || exit 1
