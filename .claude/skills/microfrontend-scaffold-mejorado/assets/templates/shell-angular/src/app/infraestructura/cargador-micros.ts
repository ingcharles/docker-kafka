// Carga de micros en tiempo de ejecución a partir de /mfes.json.
// Los nombres de campo del manifiesto (label, tag, script…) son el contrato público con los micros.
export interface EntradaMicro {
  label: string;
  tag: string;
  script: string;
  style?: string;
  /** URL del menu.json que publica el micro. */
  menu?: string;
  /** Permiso para ver el módulo (p. ej. "ventas:access"). */
  permission?: string;
}

export type Manifiesto = Record<string, EntradaMicro>;

const RUTA_MANIFIESTO = '/mfes.json';
let promesaManifiesto: Promise<Manifiesto> | undefined;
const cargados = new Map<string, Promise<void>>();

export function obtenerManifiesto(): Promise<Manifiesto> {
  promesaManifiesto ??= fetch(RUTA_MANIFIESTO, { cache: 'no-store' })
    .then((respuesta) => {
      if (!respuesta.ok) {
        throw new Error(`No se pudo leer ${RUTA_MANIFIESTO}`);
      }
      return respuesta.json() as Promise<Manifiesto>;
    })
    .catch((error: unknown) => {
      promesaManifiesto = undefined;
      throw error;
    });
  return promesaManifiesto;
}

/** Inserta una sola vez el script (y el estilo) del micro y espera a que registre su Web Component. */
export function cargarMicro(entrada: EntradaMicro): Promise<void> {
  let promesa = cargados.get(entrada.script);
  if (!promesa) {
    promesa = new Promise<void>((resolver, rechazar) => {
      if (entrada.style) {
        const enlace = document.createElement('link');
        enlace.rel = 'stylesheet';
        enlace.href = entrada.style;
        document.head.appendChild(enlace);
      }
      const script = document.createElement('script');
      script.type = 'module';
      script.src = entrada.script;
      script.onload = () => resolver();
      script.onerror = () => rechazar(new Error(`No se pudo cargar ${entrada.script} (¿el micro está levantado?)`));
      document.head.appendChild(script);
    })
      .then(() => customElements.whenDefined(entrada.tag))
      .then(() => undefined);
    promesa.catch(() => cargados.delete(entrada.script));
    cargados.set(entrada.script, promesa);
  }
  return promesa;
}
