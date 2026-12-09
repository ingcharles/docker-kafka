import { filtrarPorPermisos, leerItemsMenu, leerModulosDeApi, obtenerRutaInicial } from './menu';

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

describe('leerModulosDeApi', () => {
  it('deberia traducir los modulos y opciones con sus iconos', () => {
    const respuesta = {
      modulos: [
        {
          codigo: 'administracion-accesos',
          etiqueta: 'Administración de accesos',
          icono: 'permisos',
          opciones: [{ ruta: 'usuarios', etiqueta: 'Usuarios y permisos', icono: 'clientes', permiso: 'administracion-accesos:read' }],
        },
      ],
    };
    expect(leerModulosDeApi(respuesta)).toEqual([
      {
        nombre: 'administracion-accesos',
        etiqueta: 'Administración de accesos',
        icono: 'permisos',
        items: [{ etiqueta: 'Usuarios y permisos', ruta: 'usuarios', permiso: 'administracion-accesos:read', icono: 'clientes' }],
      },
    ]);
  });

  it('deberia dejar sin icono lo que viene vacio y descartar lo mal formado', () => {
    const respuesta = {
      modulos: [
        { codigo: 'ok', etiqueta: 'Ok', icono: '', opciones: [{ ruta: 'a', etiqueta: 'A' }, { ruta: 'https://malo', etiqueta: 'Malo' }, null] },
        { codigo: 'con espacio', etiqueta: 'Malo', opciones: [] },
        { etiqueta: 'Sin codigo' },
      ],
    };
    expect(leerModulosDeApi(respuesta)).toEqual([
      { nombre: 'ok', etiqueta: 'Ok', icono: undefined, items: [{ etiqueta: 'A', ruta: 'a', permiso: undefined, icono: undefined }] },
    ]);
  });

  it('deberia devolver vacio si la respuesta no trae modulos', () => {
    expect(leerModulosDeApi(null)).toEqual([]);
    expect(leerModulosDeApi({ modulos: 'x' })).toEqual([]);
  });
});
