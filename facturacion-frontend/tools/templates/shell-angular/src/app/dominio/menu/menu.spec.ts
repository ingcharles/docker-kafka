import { filtrarPorPermisos, leerItemsMenu, obtenerRutaInicial } from './menu';

describe('leerItemsMenu', () => {
  it('deberia traducir el contrato del micro', () => {
    expect(leerItemsMenu([{ label: 'Listado', path: 'listado', permission: 'ventas:read' }])).toEqual([
      { etiqueta: 'Listado', ruta: 'listado', permiso: 'ventas:read' },
    ]);
  });

  it('deberia descartar items mal formados o con rutas peligrosas', () => {
    const crudo = [null, 'x', { label: 'Sin ruta' }, { label: 'Externa', path: 'https://malo' }, { label: 'Ok', path: 'a/b', permission: 3 }];
    expect(leerItemsMenu(crudo)).toEqual([{ etiqueta: 'Ok', ruta: 'a/b', permiso: undefined }]);
  });

  it('deberia devolver vacio si no es una lista', () => {
    expect(leerItemsMenu({ items: [] })).toEqual([]);
  });

  it('deberia recortar etiquetas largas', () => {
    expect(leerItemsMenu([{ label: 'x'.repeat(100), path: 'p' }])[0].etiqueta).toHaveLength(40);
  });
});

describe('filtrarPorPermisos', () => {
  it('deberia dejar solo lo permitido', () => {
    const items = [
      { etiqueta: 'Ver', ruta: 'ver', permiso: 'ventas:read' },
      { etiqueta: 'Crear', ruta: 'crear', permiso: 'ventas:write' },
      { etiqueta: 'Ayuda', ruta: 'ayuda' },
    ];
    expect(filtrarPorPermisos(items, ['ventas:read']).map((i) => i.ruta)).toEqual(['ver', 'ayuda']);
  });
});

describe('obtenerRutaInicial', () => {
  it('deberia abrir la primera pantalla o el modulo', () => {
    expect(obtenerRutaInicial({ nombre: 'ventas', etiqueta: 'Ventas', items: [{ etiqueta: 'L', ruta: 'listado' }] })).toBe('/ventas/listado');
    expect(obtenerRutaInicial({ nombre: 'ventas', etiqueta: 'Ventas', items: [] })).toBe('/ventas');
  });
});
