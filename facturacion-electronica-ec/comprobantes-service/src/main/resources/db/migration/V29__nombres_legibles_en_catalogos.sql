-- Las pantallas muestran la descripción del catálogo tal cual. La ficha técnica del SRI las publica en mayúsculas sin tildes,
-- y los combos mezclaban «CEDULA» con «Factura»; ahora se escriben con inicial en mayúscula y sus tildes. Los códigos no cambian.
update tipo_identificacion set descripcion = 'RUC', actualizado_en = now() where codigo = '04' and descripcion <> 'RUC';
update tipo_identificacion set descripcion = 'Cédula', actualizado_en = now() where codigo = '05' and descripcion <> 'Cédula';
update tipo_identificacion set descripcion = 'Pasaporte', actualizado_en = now() where codigo = '06' and descripcion <> 'Pasaporte';
update tipo_identificacion set descripcion = 'Venta a consumidor final', actualizado_en = now() where codigo = '07' and descripcion <> 'Venta a consumidor final';
update tipo_identificacion set descripcion = 'Identificación del exterior', actualizado_en = now() where codigo = '08' and descripcion <> 'Identificación del exterior';

update forma_pago set descripcion = 'Sin utilización del sistema financiero', actualizado_en = now() where codigo = '01' and descripcion <> 'Sin utilización del sistema financiero';
update forma_pago set descripcion = 'Compensación de deudas', actualizado_en = now() where codigo = '15' and descripcion <> 'Compensación de deudas';
update forma_pago set descripcion = 'Tarjeta de débito', actualizado_en = now() where codigo = '16' and descripcion <> 'Tarjeta de débito';
update forma_pago set descripcion = 'Dinero electrónico', actualizado_en = now() where codigo = '17' and descripcion <> 'Dinero electrónico';
update forma_pago set descripcion = 'Tarjeta prepago', actualizado_en = now() where codigo = '18' and descripcion <> 'Tarjeta prepago';
update forma_pago set descripcion = 'Tarjeta de crédito', actualizado_en = now() where codigo = '19' and descripcion <> 'Tarjeta de crédito';
update forma_pago set descripcion = 'Otros con utilización del sistema financiero', actualizado_en = now() where codigo = '20' and descripcion <> 'Otros con utilización del sistema financiero';
update forma_pago set descripcion = 'Endoso de títulos', actualizado_en = now() where codigo = '21' and descripcion <> 'Endoso de títulos';
