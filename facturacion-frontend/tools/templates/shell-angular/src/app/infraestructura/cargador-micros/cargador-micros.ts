import { loadRemoteModule } from '@angular-architects/native-federation';

// Carga de micros en tiempo de ejecución a partir de /mfes.json.
// Los nombres de campo del manifiesto (label, tag, script…) son el contrato público con los micros.
export interface EntradaMicro {
  label: string;
  tag: string;
  /** Script del micro (Web Component suelto, sin compartir Angular). Se usa si no hay `remoteEntry`. */
  script?: string;
  /** remoteEntry.json de Native Federation: el micro comparte Angular con el shell y expone `./bootstrap`. */
  remoteEntry?: string;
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
const MODULO_EXPUESTO = './bootstrap';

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

/** Carga una sola vez el micro (por Native Federation o por script suelto) y espera a que registre su Web Component. */
export function cargarMicro(nombre: string, entrada: EntradaMicro): Promise<void> {
  const origen = entrada.remoteEntry ?? entrada.script ?? nombre;
  let promesa = cargados.get(origen);
  if (!promesa) {
    promesa = (entrada.remoteEntry ? cargarPorFederacion(entrada) : cargarPorScript(entrada))
      .then(() => customElements.whenDefined(entrada.tag))
      .then(() => undefined);
    promesa.catch(() => cargados.delete(origen));
    cargados.set(origen, promesa);
  }
  return promesa;
}

function cargarEstilo(entrada: EntradaMicro): void {
  if (entrada.style) {
    const enlace = document.createElement('link');
    enlace.rel = 'stylesheet';
    enlace.href = entrada.style;
    document.head.appendChild(enlace);
  }
}

// El remote se registra con el nombre de su proyecto (micro-<modulo>), que es también su etiqueta.
async function cargarPorFederacion(entrada: EntradaMicro): Promise<void> {
  cargarEstilo(entrada);
  try {
    await loadRemoteModule({ remoteName: entrada.tag, remoteEntry: entrada.remoteEntry, exposedModule: MODULO_EXPUESTO });
  } catch (error) {
    throw new Error(`No se pudo cargar ${entrada.remoteEntry} (¿el micro está levantado?)`, { cause: error });
  }
}

function cargarPorScript(entrada: EntradaMicro): Promise<void> {
  const direccion = entrada.script;
  if (!direccion) {
    return Promise.reject(new Error(`El micro «${entrada.tag}» no tiene remoteEntry ni script en mfes.json`));
  }
  return new Promise<void>((resolver, rechazar) => {
    cargarEstilo(entrada);
    const script = document.createElement('script');
    script.type = 'module';
    script.src = direccion;
    script.onload = () => resolver();
    script.onerror = () => rechazar(new Error(`No se pudo cargar ${direccion} (¿el micro está levantado?)`));
    document.head.appendChild(script);
  });
}
