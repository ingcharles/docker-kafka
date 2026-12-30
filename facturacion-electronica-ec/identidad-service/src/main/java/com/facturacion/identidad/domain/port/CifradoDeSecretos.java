package com.facturacion.identidad.domain.port;

/** Cifrado en reposo de los secretos que hay que poder volver a leer. */
public interface CifradoDeSecretos {

    byte[] cifrar(byte[] datosClaros);

    byte[] descifrar(byte[] datosCifrados);
}
