import { Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { AccionesFila, Alerta, Boton, CampoTexto, DialogoFormulario, type AccionTabla } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { calcularSubtotalLinea } from '../../dominio/calculo/calculo';
import type { LineaComprobante } from '../../dominio/linea/interfaces/linea-comprobante';
import { aCalculable } from '../../dominio/linea/linea';
import type { ItemVendible } from '../../dominio/linea/interfaces/item-vendible';
import { EdicionFila } from '../edicion-fila/edicion-fila';
import { LineaFactura } from '../linea-factura/linea-factura';

// Detalle del comprobante: una tabla con las líneas; se agregan ítems de inventario o líneas escritas a mano y se editan en un diálogo.
@Component({
  selector: 'micro-emision-comprobantes-lineas-factura',
  imports: [AccionesFila, Alerta, Boton, CampoTexto, DialogoFormulario, LineaFactura, ReactiveFormsModule],
  templateUrl: './lineas-factura.html',
})
export class LineasFactura {
  protected readonly fachada = inject(FachadaFactura);
  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly dinero = formatearDinero;
  protected readonly edicion = new EdicionFila();
  protected readonly lineaEnEdicion = computed(() => this.fachada.lineas().find((linea) => linea.clave === this.edicion.clave()));
  protected readonly numeroEnEdicion = computed(() => this.fachada.lineas().findIndex((linea) => linea.clave === this.edicion.clave()) + 1);
  protected readonly acciones: readonly AccionTabla<LineaComprobante>[] = [
    { etiqueta: 'Cambiar la línea', icono: 'editar', ejecutar: (linea) => this.abrirEdicion(linea) },
    { etiqueta: 'Quitar la línea', icono: 'eliminar', ejecutar: (linea) => this.fachada.quitarLinea(linea.clave) },
  ];

  protected subtotal(linea: LineaComprobante): string {
    return formatearDinero(calcularSubtotalLinea(aCalculable(linea)));
  }

  protected describirIva(linea: LineaComprobante): string {
    return this.fachada.tarifasIva().find((tarifa) => tarifa.codigoPorcentaje === linea.codigoPorcentajeIva)?.descripcion ?? linea.codigoPorcentajeIva;
  }

  protected abrirNueva(): void {
    this.fachada.agregarLineaManual();
    const clave = this.fachada.lineas().at(-1)?.clave;
    if (clave !== undefined) {
      this.edicion.abrirNueva(clave, () => this.fachada.quitarLinea(clave));
    }
  }

  private abrirEdicion(linea: LineaComprobante): void {
    const antes = this.fachada.lineas();
    this.edicion.abrirExistente(linea.clave, () => this.fachada.restaurarLineas(antes));
  }

  protected buscar(): void {
    void this.fachada.buscarItems(this.busqueda.value);
  }

  protected agregar(item: ItemVendible): void {
    this.fachada.agregarItem(item);
    this.busqueda.reset();
  }

  protected describir(item: ItemVendible): string {
    return `${item.codigoPrincipal} · ${item.descripcion} · ${formatearDinero(item.precioUnitario)}`;
  }
}
