-- La pantalla guardaba el color del RIDE como "ride.color", que nadie leía: la clave es "empresa.color1".
update configuracion_empresa set clave = 'empresa.color1' where clave = 'ride.color';
