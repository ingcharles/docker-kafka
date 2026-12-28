// Los reportes que ofrece el micro, uno por endpoint de `/reportes`. Agregar uno es agregar su definición aquí: la pantalla,
// la consulta y la exportación no cambian. Solo cuenta lo que el SRI autorizó (lo decide la API).
import type { ColumnaReporte } from '../reporte/interfaces/columna-reporte';
import type { DefinicionReporte } from '../reporte/interfaces/definicion-reporte';
import type { FormatoColumna } from '../reporte/tipos/formato-columna';

function columna(titulo: string, campo: string, formato: FormatoColumna = 'texto'): ColumnaReporte {
  return { titulo, campo, formato };
}

const COMPROBANTES = { servicio: 'comprobantes', listaEn: 'raiz' } as const;
const INVENTARIO = { servicio: 'inventario', listaEn: 'raiz' } as const;
const CON_RANGO_Y_SEDE = { usaRango: true, usaAgrupacion: false, usaTipo: false, usaSede: true } as const;

export const REPORTES: readonly DefinicionReporte[] = [
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaAgrupacion: true, usaTipo: true,
    id: 'ventas', etiqueta: 'Ventas por día o mes', descripcion: 'Cuánto se vendió en cada período (facturas, salvo que elijas otro tipo).',
    ruta: '/reportes/ventas',
    columnas: [
      columna('Período', 'periodo'), columna('Comprobantes', 'cantidad', 'entero'), columna('Subtotal sin impuestos', 'subtotalSinImpuestos', 'dinero'),
      columna('Descuento', 'totalDescuento', 'dinero'), columna('Importe total', 'importeTotal', 'dinero'),
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaAgrupacion: true,
    id: 'ventas-netas', etiqueta: 'Ventas netas', descripcion: 'Facturas más notas de débito menos notas de crédito, por período.',
    ruta: '/reportes/ventas-netas',
    columnas: [
      columna('Período', 'periodo'), columna('Facturas', 'facturas', 'dinero'), columna('Notas de débito', 'notasDebito', 'dinero'),
      columna('Notas de crédito', 'notasCredito', 'dinero'), columna('Venta neta', 'ventaNeta', 'dinero'),
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaTipo: true,
    id: 'ventas-por-cliente', etiqueta: 'Ventas por cliente', descripcion: 'Quién compra más.', ruta: '/reportes/ventas-por-cliente',
    columnas: [
      columna('Identificación', 'identificacion'), columna('Razón social', 'razonSocial'), columna('Comprobantes', 'cantidad', 'entero'),
      columna('Subtotal sin impuestos', 'subtotalSinImpuestos', 'dinero'), columna('Importe total', 'importeTotal', 'dinero'),
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaTipo: true,
    id: 'ventas-por-item', etiqueta: 'Ventas por producto o servicio', descripcion: 'Qué se vende más, por el código principal de la línea.',
    ruta: '/reportes/ventas-por-item',
    columnas: [
      columna('Código', 'codigo'), columna('Descripción', 'descripcion'), columna('Cantidad', 'cantidad', 'cantidad'),
      columna('Total sin impuestos', 'totalSinImpuestos', 'dinero'), { ...columna('Comprobantes', 'comprobantes', 'entero'), sinTotal: true },
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaTipo: true,
    id: 'ventas-por-forma-pago', etiqueta: 'Ventas por forma de pago', descripcion: 'Cómo se cobra (Tabla 24 del SRI).',
    ruta: '/reportes/ventas-por-forma-pago',
    columnas: [columna('Código', 'formaPago'), columna('Forma de pago', 'descripcion'), { ...columna('Comprobantes', 'comprobantes', 'entero'), sinTotal: true }, columna('Total', 'total', 'dinero')],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaTipo: true,
    id: 'ventas-por-establecimiento', etiqueta: 'Ventas por establecimiento', descripcion: 'Dónde se vende: establecimiento y punto de emisión.',
    ruta: '/reportes/ventas-por-establecimiento',
    columnas: [
      columna('Establecimiento', 'establecimiento'), columna('Punto de emisión', 'puntoEmision'), columna('Comprobantes', 'cantidad', 'entero'),
      columna('Subtotal sin impuestos', 'subtotalSinImpuestos', 'dinero'), columna('Importe total', 'importeTotal', 'dinero'),
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE, usaTipo: true,
    id: 'observados', etiqueta: 'Comprobantes observados', descripcion: 'Rechazados o sin autorizar, con su motivo.',
    ruta: '/reportes/observados',
    columnas: [
      columna('Tipo', 'tipoComprobante'), columna('Número', 'numero'), columna('Fecha de emisión', 'fechaEmision', 'fechaHora'),
      columna('Estado', 'estado'), columna('Motivo', 'motivoRechazo'), columna('Comprador', 'compradorRazonSocial'), columna('Importe total', 'importeTotal', 'dinero'),
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE,
    id: 'impuestos', etiqueta: 'Impuestos por tarifa', descripcion: 'Base y valor por impuesto y tarifa; las notas de crédito restan.',
    ruta: '/reportes/impuestos',
    columnas: [
      columna('Impuesto', 'codigo'), columna('Código de porcentaje', 'codigoPorcentaje'), columna('Tarifa', 'tarifa', 'porcentaje'),
      columna('Base imponible', 'baseImponible', 'dinero'), columna('Valor', 'valor', 'dinero'), { ...columna('Comprobantes', 'comprobantes', 'entero'), sinTotal: true },
    ],
  },
  {
    ...COMPROBANTES, ...CON_RANGO_Y_SEDE,
    id: 'retenciones', etiqueta: 'Retenciones emitidas', descripcion: 'Lo retenido por tipo de impuesto y código de retención.',
    ruta: '/reportes/retenciones',
    columnas: [
      columna('Impuesto', 'codigo'), columna('Código de retención', 'codigoRetencion'), columna('Porcentaje', 'porcentaje', 'porcentaje'),
      columna('Base imponible', 'baseImponible', 'dinero'), columna('Valor retenido', 'valorRetenido', 'dinero'), { ...columna('Comprobantes', 'comprobantes', 'entero'), sinTotal: true },
    ],
  },
  {
    ...INVENTARIO, listaEn: 'items', usaRango: false, usaAgrupacion: false, usaTipo: false, usaSede: false,
    etiquetaTotal: 'Valor total del inventario',
    id: 'valoracion', etiqueta: 'Valoración del inventario', descripcion: 'Existencia por costo promedio de cada producto.',
    ruta: '/reportes/valoracion',
    columnas: [
      columna('Código', 'codigoPrincipal'), columna('Descripción', 'descripcion'), columna('Unidad', 'unidadMedida'),
      columna('Disponible', 'cantidadDisponible', 'cantidad'), { ...columna('Costo promedio', 'costoPromedio', 'dinero'), sinTotal: true }, columna('Valor', 'valorTotal', 'dinero'),
    ],
  },
  {
    ...INVENTARIO, usaRango: true, usaAgrupacion: false, usaTipo: false, usaSede: false,
    id: 'movimientos', etiqueta: 'Movimientos de inventario', descripcion: 'Movimientos del kardex por tipo, con unidades y valor.',
    ruta: '/reportes/movimientos',
    columnas: [columna('Tipo de movimiento', 'tipoMovimiento'), columna('Movimientos', 'movimientos', 'entero'), columna('Cantidad', 'cantidad', 'cantidad'), columna('Valor', 'valor', 'dinero')],
  },
  {
    ...INVENTARIO, usaRango: true, usaAgrupacion: false, usaTipo: false, usaSede: false,
    id: 'salidas', etiqueta: 'Salidas de inventario', descripcion: 'Productos con más salidas (rotación).', ruta: '/reportes/salidas',
    columnas: [columna('Código', 'codigoPrincipal'), columna('Descripción', 'descripcion'), columna('Cantidad que salió', 'cantidadSalida', 'cantidad'), columna('Valor', 'valorSalida', 'dinero')],
  },
];

export function buscarReporte(id: string): DefinicionReporte | undefined {
  return REPORTES.find((reporte) => reporte.id === id);
}
