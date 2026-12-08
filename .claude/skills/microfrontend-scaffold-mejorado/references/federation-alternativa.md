# Alternativa: Native / Module Federation (mismo framework en todo)

Este generador ya usa Native Federation en Angular, con una sola finalidad: compartir Angular y rxjs entre el shell y los micros (cada micro sigue siendo un Web Component y se comunica por eventos `mfe:*`). Lo de abajo sirve para ir más allá: exponer rutas o componentes en vez de elementos, o usar otro framework. Verifica la información con la documentación de cada herramienta antes de usarla.

## Angular: `@angular-architects/native-federation`
- La versión del paquete sigue la de Angular (21.x para Angular 21, 22.x para Angular 22). Existe un paquete puente `@angular-architects/native-federation-v4` para Angular 21 y 20.
- Shell: `ng add @angular-architects/native-federation --project shell --type dynamic-host --port 4200`
- Micro: `ng add @angular-architects/native-federation --project mfe1 --type remote --port 4201`
- Se expone `./routes` en `federation.config.js` y el shell usa `loadRemoteModule` con un `federation.manifest.json`.
- Angular 22: la optimización de chunks de producción puede romper los singletons compartidos; la documentación del paquete recomienda `NG_BUILD_OPTIMIZE_CHUNKS=0`.

## React: Module Federation con Rsbuild
- `npm create rsbuild@latest` + `@module-federation/rsbuild-plugin`.
- Shell declara `remotes: { mfe_orders: 'mfe_orders@http://localhost:4201/mf-manifest.json' }`; el micro declara `exposes: { './App': './src/App.tsx' }`; `react` y `react-dom` como `singleton`.

## Mezclar frameworks con federación
Native Federation (Angular) y Module Federation (Rspack/Webpack) son protocolos distintos. Native Federation Core es agnóstico al framework pero requiere un build propio con el adaptador de esbuild. Para mezclar Angular, React y Vue rápido, usa el enfoque de Web Components de este skill.
