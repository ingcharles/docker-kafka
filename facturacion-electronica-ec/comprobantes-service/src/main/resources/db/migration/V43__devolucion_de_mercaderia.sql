-- Devolución de mercadería en la nota de crédito: qué líneas vuelven al inventario y de qué factura salieron.
alter table detalle_comprobante add column devuelve_inventario boolean not null default false;
alter table comprobante add column doc_modificado_id uuid;

comment on column detalle_comprobante.devuelve_inventario is 'Nota de crédito: true si la mercadería de la línea vuelve al inventario al autorizarse. false en descuentos, correcciones de precio y en el resto de comprobantes.';
comment on column comprobante.doc_modificado_id is 'Comprobante de este sistema que modifica la nota de crédito (su factura de origen); vacío si el documento es de otro sistema.';

-- Movimientos de kárdex que generan los comprobantes.
insert into tipo_movimiento (codigo, descripcion) values
    ('DEVOLUCION_VENTA', 'Devolución de venta'),
    ('INGRESO_COMPRA', 'Ingreso por compra'),
    ('ANULACION_ENTRADA', 'Anulación de ingreso');

-- Pasos de la saga que mueven inventario por devoluciones, compras y anulaciones.
insert into paso_saga (codigo, descripcion) values
    ('STOCK_DEVOLVER', 'Se pidió devolver mercadería al inventario'),
    ('STOCK_INGRESAR', 'Se pidió ingresar la mercadería comprada'),
    ('STOCK_REVERSAR', 'Se pidió deshacer el movimiento de inventario');
