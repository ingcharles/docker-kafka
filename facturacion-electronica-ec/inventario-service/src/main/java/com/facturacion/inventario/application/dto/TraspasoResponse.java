package com.facturacion.inventario.application.dto;

/** Los dos movimientos de kárdex de un traspaso: la salida de la bodega de origen y la entrada a la de destino. */
public class TraspasoResponse {

    private MovimientoKardexResponse salida;

    private MovimientoKardexResponse entrada;

    public TraspasoResponse() {
    }

    public TraspasoResponse(MovimientoKardexResponse salida, MovimientoKardexResponse entrada) {
        this.salida = salida;
        this.entrada = entrada;
    }

    public MovimientoKardexResponse getSalida() {
        return salida;
    }

    public void setSalida(MovimientoKardexResponse salida) {
        this.salida = salida;
    }

    public MovimientoKardexResponse getEntrada() {
        return entrada;
    }

    public void setEntrada(MovimientoKardexResponse entrada) {
        this.entrada = entrada;
    }
}
