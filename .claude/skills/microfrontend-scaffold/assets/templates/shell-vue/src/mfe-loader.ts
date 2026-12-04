// Carga de micros en runtime a partir de /mfes.json (misma lógica en los tres shells).
export interface MfeEntry {
  label: string;
  tag: string;
  script: string;
  style?: string;
  menu?: string; // URL del menu.json que publica el micro
  permission?: string; // permiso necesario para ver el módulo (ej. "orders:access")
}
export type Manifest = Record<string, MfeEntry>;

let manifestPromise: Promise<Manifest> | undefined;

export function getManifest(): Promise<Manifest> {
  manifestPromise ??= fetch("/mfes.json", { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error("No se pudo leer /mfes.json");
      return r.json() as Promise<Manifest>;
    })
    .catch((e) => {
      manifestPromise = undefined;
      throw e;
    });
  return manifestPromise;
}

const loaded = new Map<string, Promise<void>>();

export function loadMfe(entry: MfeEntry): Promise<void> {
  let p = loaded.get(entry.script);
  if (!p) {
    p = new Promise<void>((ok, fail) => {
      if (entry.style) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = entry.style;
        document.head.appendChild(link);
      }
      const s = document.createElement("script");
      s.type = "module";
      s.src = entry.script;
      s.onload = () => ok();
      s.onerror = () => fail(new Error(`No se pudo cargar ${entry.script} (¿el micro está levantado?)`));
      document.head.appendChild(s);
    })
      .then(() => customElements.whenDefined(entry.tag))
      .then(() => undefined);
    p.catch(() => loaded.delete(entry.script));
    loaded.set(entry.script, p);
  }
  return p;
}
