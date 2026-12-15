# micro-administracion

Micro de Administración: un Web Component (`<micro-administracion>`) que agrupa los módulos del menú `configuracion-empresa`, `plantillas-correo`, `administracion-accesos`, `cuenta-usuario`.
Cada módulo es un corte `src/app/<modulo>/` con sus capas (dominio, aplicación, infraestructura, presentación); el shell le pasa los
atributos `modulo` y `path`. Qué módulos atiende está en `mfes.json` del shell (`modulos`): la base de datos no sabe de micros.

`npm start` (puerto 4201), `npm run lint`, `npm test`, `npm run build`.
