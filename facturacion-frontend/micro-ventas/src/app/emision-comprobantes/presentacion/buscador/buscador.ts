import { Component, inject, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Boton, CampoTexto } from '@facturacion-frontend/ui';
import { Buscador } from '../../aplicacion/buscador/buscador';
import { BUSQUEDA_CLIENTES, BUSQUEDA_FACTURAS } from '../../aplicacion/puertos';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import { AVISO_SIN_CLIENTES } from '../../dominio/busqueda/busqueda';
import { AVISO_SIN_FACTURAS, describirFactura } from '../../dominio/factura-emitida/factura-emitida';
import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';

// Busca una factura autorizada o un cliente guardado y entrega el elegido a la sección que lo usa.
@Component({
  selector: 'micro-emision-comprobantes-buscador-factura',
  imports: [Alerta, Boton, CampoTexto, ReactiveFormsModule],
  templateUrl: './buscador.html',
})
export class BuscadorFactura {
  private readonly facturas = inject(BUSQUEDA_FACTURAS);

  readonly prefijo = input.required<string>();
  readonly etiqueta = input('Buscar la factura por número, cédula/RUC o nombre');
  readonly elegida = output<FacturaEmitida>();

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly buscador = new Buscador<FacturaEmitida>();
  protected readonly describir = describirFactura;

  protected buscar(): void {
    void this.buscador.buscar(this.texto.value, (limpio) => this.facturas.buscar(limpio), AVISO_SIN_FACTURAS);
  }

  protected elegir(factura: FacturaEmitida): void {
    this.elegida.emit(factura);
    this.buscador.limpiar();
    this.texto.reset();
  }
}

@Component({
  selector: 'micro-emision-comprobantes-buscador-cliente',
  imports: [Alerta, Boton, CampoTexto, ReactiveFormsModule],
  templateUrl: './buscador.html',
})
export class BuscadorCliente {
  private readonly clientes = inject(BUSQUEDA_CLIENTES);

  readonly prefijo = input.required<string>();
  readonly etiqueta = input('Buscar cliente por identificación o nombre');
  readonly elegida = output<Cliente>();

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly buscador = new Buscador<Cliente>();

  protected describir(cliente: Cliente): string {
    return `${cliente.identificacion} · ${cliente.razonSocial}`;
  }

  protected buscar(): void {
    void this.buscador.buscar(this.texto.value, (limpio) => this.clientes.buscar(limpio), AVISO_SIN_CLIENTES);
  }

  protected elegir(cliente: Cliente): void {
    this.elegida.emit(cliente);
    this.buscador.limpiar();
    this.texto.reset();
  }
}
