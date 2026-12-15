import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Boton, CampoTexto } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { ItemVendible } from '../../dominio/linea/interfaces/item-vendible';
import { LineaFactura } from '../linea-factura/linea-factura';

// Detalle de la factura: agregar ítems de inventario o líneas escritas a mano, y editarlas.
@Component({
  selector: 'micro-emision-comprobantes-lineas-factura',
  imports: [Boton, CampoTexto, LineaFactura, ReactiveFormsModule],
  templateUrl: './lineas-factura.html',
})
export class LineasFactura {
  protected readonly fachada = inject(FachadaFactura);
  protected readonly busqueda = new FormControl('', { nonNullable: true });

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
