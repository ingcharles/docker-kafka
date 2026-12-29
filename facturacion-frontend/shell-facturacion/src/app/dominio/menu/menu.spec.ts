import {
  buscarUbicacion,
  contarPantallas,
  filtrarPorPermisos,
  leerItemsMenu,
  listarAccesosRapidos,
  leerOpcionesDeApi,
  obtenerRutaInicial,
  podarMenu,
  tieneModulo,
} from './menu';
import type { OpcionMenu } from './interfaces/opcion-menu';

const pantalla = (codigo: string, ruta: string, modulo?: string): OpcionMenu => ({ codigo, etiqueta: codigo, ruta, modulo, opciones: [] });
const carpeta = (codigo: string, opciones: OpcionMenu[]): OpcionMenu => ({ codigo, etiqueta: codigo, opciones });

const REPORTES = carpeta('reportes', [
  carpeta('reportes-ventas', [pantalla('reportes-ventas.cliente', 'por-cliente', 'reportes-ventas')]),
  carpeta('reportes-inventario', [carpeta('stock', [pantalla('reportes-inventario.valoracion', 'valoracion', 'reportes-inventario')])]),
]);

describe('leerItemsMenu', () => {
  it('deberia traducir el contrato del micro a pantallas', () => {
    expect(leerItemsMenu([{ label: 'Listado', path: 'listado', permission: 'ventas:read' }])).toEqual([
      { codigo: 'listado', etiqueta: 'Listado', ruta: 'listado', permiso: 'ventas:read', opciones: [] },
    ]);
  });

  it('deberia descartar items mal formados o con rutas peligrosas', () => {
    const crudo = [null, 'x', { label: 'Sin ruta' }, { label: 'Externa', path: 'https://malo' }, { label: 'Ok', path: 'a/b', permission: 3 }];
    expect(leerItemsMenu(crudo)).toEqual([{ codigo: 'a-b', etiqueta: 'Ok', ruta: 'a/b', permiso: undefined, opciones: [] }]);
  });

  it('deberia devolver vacio si no es una lista', () => {
    expect(leerItemsMenu({ items: [] })).toEqual([]);
  });

  it('deberia recortar etiquetas largas', () => {
    expect(leerItemsMenu([{ label: 'x'.repeat(100), path: 'a' }])[0].etiqueta).toHaveLength(40);
  });
});

describe('filtrarPorPermisos', () => {
  const items = [pantalla('ver', 'ver'), { ...pantalla('crear', 'crear'), permiso: 'ventas:write' }];

  it('deberia dejar solo lo que el usuario puede', () => {
    expect(filtrarPorPermisos(items, ['ventas:read']).map((i) => i.ruta)).toEqual(['ver']);
    expect(filtrarPorPermisos(items, ['ventas:write']).map((i) => i.ruta)).toEqual(['ver', 'crear']);
  });
});

describe('leerOpcionesDeApi', () => {
  it('deberia leer carpetas y pantallas anidadas de cualquier nivel', () => {
    const respuesta = {
      opciones: [
        {
          codigo: 'reportes',
          etiqueta: 'Reportes',
          icono: 'reportes',
          opciones: [
            { codigo: 'reportes-ventas', etiqueta: 'Ventas', opciones: [{ codigo: 'reportes-ventas.ventas', etiqueta: 'Ventas', modulo: 'reportes-ventas', ruta: 'ventas', permiso: 'reportes-ventas:read' }] },
          ],
        },
      ],
    };
    expect(leerOpcionesDeApi(respuesta)).toEqual([
      {
        codigo: 'reportes',
        etiqueta: 'Reportes',
        icono: 'reportes',
        modulo: undefined,
        ruta: undefined,
        permiso: undefined,
        opciones: [
          {
            codigo: 'reportes-ventas',
            etiqueta: 'Ventas',
            icono: undefined,
            modulo: undefined,
            ruta: undefined,
            permiso: undefined,
            opciones: [
              { codigo: 'reportes-ventas.ventas', etiqueta: 'Ventas', icono: undefined, modulo: 'reportes-ventas', ruta: 'ventas', permiso: 'reportes-ventas:read', opciones: [] },
            ],
          },
        ],
      },
    ]);
  });

  it('deberia descartar lo mal formado, dejar sin ruta una ruta peligrosa y sin icono lo vacio', () => {
    const respuesta = {
      opciones: [
        { codigo: 'ok', etiqueta: 'Ok', icono: '', opciones: [{ codigo: 'a', etiqueta: 'A', ruta: 'https://malo' }, null] },
        { codigo: 'con espacio', etiqueta: 'Malo', opciones: [] },
        { etiqueta: 'Sin codigo' },
      ],
    };
    const [ok, ...otras] = leerOpcionesDeApi(respuesta);
    expect(otras).toEqual([]);
    expect(ok.icono).toBeUndefined();
    expect(ok.opciones.map((o) => o.ruta)).toEqual([undefined]);
  });

  it('deberia devolver vacio si la respuesta no trae opciones', () => {
    expect(leerOpcionesDeApi(null)).toEqual([]);
    expect(leerOpcionesDeApi({ opciones: 'x' })).toEqual([]);
  });

  it('deberia dejar de bajar a partir de un limite de niveles', () => {
    let hondo: unknown = { codigo: 'n0', etiqueta: 'N0', opciones: [] };
    for (let i = 1; i < 20; i++) {
      hondo = { codigo: `n${i}`, etiqueta: `N${i}`, opciones: [hondo] };
    }
    let nivel = leerOpcionesDeApi({ opciones: [hondo] });
    let profundidad = 0;
    while (nivel.length > 0) {
      profundidad++;
      nivel = nivel[0].opciones;
    }
    expect(profundidad).toBe(6);
  });
});

describe('recorrer el menu', () => {
  it('deberia abrir la primera pantalla de una carpeta aunque este dentro de otras', () => {
    expect(obtenerRutaInicial(REPORTES)).toBe('/reportes-ventas/por-cliente');
    expect(obtenerRutaInicial(carpeta('ventas', []))).toBe('/ventas');
  });

  it('deberia usar el modulo de la carpeta de primer nivel si la pantalla no trae el suyo', () => {
    expect(obtenerRutaInicial(carpeta('clientes', [pantalla('lista', 'lista')]))).toBe('/clientes/lista');
  });

  it('deberia contar las pantallas de todo lo que contiene', () => {
    expect(contarPantallas(REPORTES)).toBe(2);
  });

  it('deberia reconocer un modulo que solo esta en un nivel profundo', () => {
    expect(tieneModulo(REPORTES, 'reportes-inventario')).toBe(true);
    expect(tieneModulo(REPORTES, 'clientes')).toBe(false);
  });

  it('deberia ubicar la pantalla abierta con todas sus carpetas', () => {
    const ubicacion = buscarUbicacion([REPORTES], 'reportes-inventario', 'valoracion');
    expect(ubicacion?.carpetas.map((c) => c.codigo)).toEqual(['reportes', 'reportes-inventario', 'stock']);
    expect(ubicacion?.pantalla.ruta).toBe('valoracion');
  });

  it('deberia ubicar la primera pantalla del modulo si la ruta no coincide', () => {
    expect(buscarUbicacion([REPORTES], 'reportes-ventas', 'otra')?.pantalla.ruta).toBe('por-cliente');
  });
});

describe('podarMenu', () => {
  it('deberia quitar las pantallas sin micro y las carpetas que quedan vacias', () => {
    const podado = podarMenu([REPORTES], (modulo) => modulo === 'reportes-ventas');
    expect(podado).toEqual([carpeta('reportes', [carpeta('reportes-ventas', [pantalla('reportes-ventas.cliente', 'por-cliente', 'reportes-ventas')])])]);
  });

  it('deberia quitar todo si ningun micro atiende', () => {
    expect(podarMenu([REPORTES], () => false)).toEqual([]);
  });
});

describe('listarAccesosRapidos', () => {
  it('deberia dar las primeras pantallas de cualquier nivel con su ruta', () => {
    expect(listarAccesosRapidos(REPORTES, 1)).toEqual([{ codigo: 'reportes-ventas.cliente', etiqueta: 'reportes-ventas.cliente', ruta: '/reportes-ventas/por-cliente' }]);
    expect(listarAccesosRapidos(REPORTES, 5).map((a) => a.ruta)).toEqual(['/reportes-ventas/por-cliente', '/reportes-inventario/valoracion']);
  });
});
