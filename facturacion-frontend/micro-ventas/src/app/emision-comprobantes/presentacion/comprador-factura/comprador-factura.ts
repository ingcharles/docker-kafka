import { Component, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Boton, CampoTexto, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import type { Comprador } from '../../dominio/factura/interfaces/comprador';

function esMismoComprador(a: Comprador, b: Comprador): boolean {
  return (
    a.tipoIdentificacion === b.tipoIdentificacion &&
    a.identificacion === b.identificacion &&
    a.razonSocial === b.razonSocial &&
    a.direccion === b.direccion &&
    a.correo === b.correo
  );
}

// Comprador de la factura (o proveedor de la liquidación de compra): buscar un cliente guardado, consumidor final o escribirlo a mano.
@Component({
  selector: 'micro-emision-comprobantes-comprador-factura',
  imports: [Alerta, Boton, CampoTexto, ReactiveFormsModule, Selector],
  templateUrl: './comprador-factura.html',
})
export class CompradorFactura {
  protected readonly fachada = inject(FachadaFactura);
  /** Cómo se llama la contraparte en el comprobante (comprador, proveedor...). */
  readonly titulo = input('Comprador');
  readonly conConsumidorFinal = input(true);

  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly formulario = new FormGroup({
    tipoIdentificacion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    identificacion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    razonSocial: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    direccion: new FormControl('', { nonNullable: true }),
    correo: new FormControl('', { nonNullable: true }),
  });
  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tiposIdentificacion().map((tipo) => ({ valor: tipo.codigo, texto: tipo.descripcion })),
  );

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });

    // La fachada manda: si elige un cliente o consumidor final, el formulario lo refleja sin volver a avisar el cambio.
    effect(() => {
      const comprador = this.fachada.comprador();
      if (!esMismoComprador(comprador, this.formulario.getRawValue())) {
        this.formulario.setValue({ ...comprador }, { emitEvent: false });
      }
    });
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.fachada.cambiarComprador(this.formulario.getRawValue()));
  }

  protected buscar(): void {
    void this.fachada.buscarClientes(this.busqueda.value);
  }

  protected elegir(cliente: Cliente): void {
    this.fachada.usarCliente(cliente);
    this.busqueda.reset();
  }

  protected describir(cliente: Cliente): string {
    return `${cliente.identificacion} · ${cliente.razonSocial}`;
  }
}
