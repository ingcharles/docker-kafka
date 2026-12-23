import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AccionesFila, Boton, CampoTexto, DialogoFormulario, obligatorio, ValidarEnvio, type AccionTabla } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { CampoAdicional } from '../../dominio/factura/interfaces/campo-adicional';
import type { DatosAdicional } from '../../dominio/factura/interfaces/datos-adicional';

const MAXIMO_CAMPOS = 15; // el XSD del SRI admite hasta 15 campoAdicional por comprobante
const MAXIMO_CARACTERES = 300; // y cada nombre y cada valor, de 1 a 300 caracteres
const NOMBRE_CORREO = 'Email';
const NOMBRE_DIRECCION = 'Dirección';

// Información adicional de un comprobante (sale en el XML y en el RIDE): una tabla con lo ya agregado y un botón
// «Agregar dato» que abre los campos en un diálogo. Sirve a todos los comprobantes; `prefijo` arma sus identificadores.
@Component({
  selector: 'micro-emision-comprobantes-adicionales-comprobante',
  imports: [AccionesFila, Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './adicionales-comprobante.html',
})
export class AdicionalesComprobante {
  protected readonly fachada = inject(FachadaFactura);
  readonly prefijo = input.required<string>();

  protected readonly maximoCaracteres = MAXIMO_CARACTERES;
  protected readonly llegoAlMaximo = computed(() => this.fachada.adicionales().length >= MAXIMO_CAMPOS);
  /** Datos del comprador que se acostumbra mostrar en el RIDE (correo y dirección) y todavía no están en la lista. */
  protected readonly sugeridos = computed<readonly DatosAdicional[]>(() => {
    const { correo, direccion } = this.fachada.comprador();
    const existentes = new Set(this.fachada.adicionales().map((campo) => campo.nombre));
    return [{ nombre: NOMBRE_CORREO, valor: correo.trim() }, { nombre: NOMBRE_DIRECCION, valor: direccion.trim() }]
      .filter((dato) => dato.valor !== '' && !existentes.has(dato.nombre));
  });
  protected readonly mostrando = signal(false);
  protected readonly editando = signal<CampoAdicional | null>(null);
  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    valor: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });
  protected readonly acciones = computed<readonly AccionTabla<CampoAdicional>[]>(() => [
    { etiqueta: 'Cambiar el dato', icono: 'editar', ejecutar: (campo) => this.abrirEdicion(campo) },
    { etiqueta: 'Quitar el dato', icono: 'eliminar', ejecutar: (campo) => this.fachada.quitarAdicional(campo.clave) },
  ]);

  protected agregarSugeridos(): void {
    this.sugeridos().slice(0, MAXIMO_CAMPOS - this.fachada.adicionales().length).forEach((dato) => this.fachada.agregarAdicional(dato));
  }

  protected abrirNuevo(): void {
    this.editando.set(null);
    this.formulario.reset({ nombre: '', valor: '' });
    this.mostrando.set(true);
  }

  protected cerrar(): void {
    this.mostrando.set(false);
    this.editando.set(null);
  }

  protected guardar(): void {
    const datos = this.formulario.getRawValue();
    const editando = this.editando();
    if (editando === null) {
      this.fachada.agregarAdicional(datos);
    } else {
      this.fachada.cambiarAdicional({ clave: editando.clave, ...datos });
    }
    this.cerrar();
  }

  private abrirEdicion(campo: CampoAdicional): void {
    this.editando.set(campo);
    this.formulario.reset({ nombre: campo.nombre, valor: campo.valor });
    this.mostrando.set(true);
  }
}
