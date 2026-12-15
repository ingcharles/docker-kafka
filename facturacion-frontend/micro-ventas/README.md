# micro-ventas

Micro de Ventas: un Web Component (`<micro-ventas>`) que agrupa los módulos del menú `clientes`, `emision-comprobantes`, `consulta-comprobantes`, `reportes`.
Cada módulo es un corte `src/app/<modulo>/` con sus capas (dominio, aplicación, infraestructura, presentación); el shell le pasa los
atributos `modulo` y `path`. Qué módulos atiende está en `mfes.json` del shell (`modulos`): la base de datos no sabe de micros.

`npm start` (puerto 4206), `npm run lint`, `npm test`, `npm run build`.
