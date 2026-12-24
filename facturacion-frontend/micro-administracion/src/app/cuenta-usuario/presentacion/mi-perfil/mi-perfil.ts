import { Component, type OnInit, effect, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  Avisos,
  Boton, CampoContrasena, CampoTexto, obligatorio, ValidarEnvio,
} from '@facturacion-frontend/ui';
import { FachadaPerfil } from '../../aplicacion/fachada-perfil/fachada-perfil';

// Pantalla contenedora del perfil: dos formularios (datos y contraseña) que delegan en la fachada.
@Component({
  selector: 'micro-cuenta-usuario-mi-perfil',
  imports: [Avisos, ReactiveFormsModule, Boton, CampoContrasena, CampoTexto, ValidarEnvio],
  templateUrl: './mi-perfil.html',
})
export class MiPerfil implements OnInit {
  protected readonly fachada = inject(FachadaPerfil);

  protected readonly datos = new FormGroup({
    nombres: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    apellidos: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });

  protected readonly contrasena = new FormGroup({
    passwordActual: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    passwordNueva: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    confirmacion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });

  constructor() {
    effect(() => {
      const perfil = this.fachada.perfil();
      if (perfil) {
        this.datos.setValue({ nombres: perfil.nombres, apellidos: perfil.apellidos });
      }
    });
  }

  ngOnInit(): void {
    void this.fachada.cargar();
  }

  protected guardar(): void {
    void this.fachada.guardar(this.datos.getRawValue());
  }

  protected async cambiarContrasena(): Promise<void> {
    const { passwordActual, passwordNueva, confirmacion } = this.contrasena.getRawValue();
    if (await this.fachada.cambiarContrasena({ passwordActual, passwordNueva }, confirmacion)) {
      this.contrasena.reset();
    }
  }
}
