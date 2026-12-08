import { Component, type OnDestroy, type OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FachadaRegistros } from '../../aplicacion/fachada-registros/fachada-registros';
import { LONGITUD_MAXIMA_NOMBRE } from '../../dominio/registro/registro';

// Formulario reactivo tipado. La validación de negocio vive en el dominio (validarNombre) y la repite la fachada.
@Component({
  selector: 'micro-plantillas-correo-nuevo-registro',
  imports: [ReactiveFormsModule],
  templateUrl: './nuevo-registro.html',
})
export class NuevoRegistro implements OnInit, OnDestroy {
  protected readonly fachada = inject(FachadaRegistros);
  protected readonly longitudMaxima = LONGITUD_MAXIMA_NOMBRE;
  protected readonly nombre = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(LONGITUD_MAXIMA_NOMBRE)],
  });

  ngOnInit(): void {
    this.fachada.mostrarMigas('Nuevo');
  }

  ngOnDestroy(): void {
    this.fachada.mostrarMigas(null);
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.nombre.valid) {
      await this.fachada.crear(this.nombre.value);
    } else {
      this.nombre.markAsTouched();
    }
  }
}
