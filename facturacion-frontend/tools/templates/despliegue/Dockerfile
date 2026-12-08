# Imagen de __DIR__ (estáticos servidos por nginx sin root). Se construye desde la RAÍZ del proyecto,
# porque incluye la librería comun:
#   docker build -f __DIR__/Dockerfile -t __DIR__:<version> .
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
COPY __DIR__/package.json __DIR__/package-lock.json ./__DIR__/
RUN npm ci --prefix __DIR__ --no-audit --no-fund
COPY ui ./ui
COPY tools/sincronizar-ui.mjs ./tools/sincronizar-ui.mjs
COPY __DIR__ ./__DIR__
RUN npm run build --prefix __DIR__

FROM ${IMAGEN_NGINX}
USER root
RUN chown 101:0 /usr/share/nginx/html
USER 101
COPY --chown=101:0 __DIR__/despliegue/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --chown=101:0 --chmod=755 __DIR__/despliegue/05-valores-por-defecto.envsh /docker-entrypoint.d/05-valores-por-defecto.envsh
COPY --chown=101:0 --chmod=755 __DIR__/despliegue/40-configuracion.sh /docker-entrypoint.d/40-configuracion.sh
COPY --chown=101:0 --from=construccion /app/__DIR__/dist/__DIR__/browser /usr/share/nginx/html
COPY --chown=101:0 __DIR__/despliegue/*.json.template /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/salud || exit 1
