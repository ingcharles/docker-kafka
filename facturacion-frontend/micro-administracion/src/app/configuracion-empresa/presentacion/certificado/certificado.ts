import { DatePipe } from '@angular/common';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Avisos, Boton, CampoArchivo, CampoContrasena, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaCertificado } from '../../aplicacion/fachada-certificado/fachada-certificado';
import { diasParaVencer, estaPorVencer } from '../../dominio/certificado/certificado';

const CONFIRMAR_REVOCAR = 'Sin certificado no se pueden firmar comprobantes hasta que subas uno nuevo.';
const CONFIRMAR_BORRAR_LOGO = 'Los RIDE que se autoricen desde ahora saldrán sin logo.';

// Pantalla "Certificado y logo": la firma electrónica (.p12) de la empresa y la imagen del RIDE. Subir uno nuevo revoca el
// certificado anterior. La API nunca devuelve el .p12 ni su contraseña.
@Component({
  selector: 'micro-configuracion-empresa-certificado',
  imports: [Alerta, Avisos, Boton, CampoArchivo, CampoContrasena, DatePipe, ReactiveFormsModule],
  templateUrl: './certificado.html',
})
export class Certificado implements OnInit {
  protected readonly fachada = inject(FachadaCertificado);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly archivoCertificado = new FormControl<File | null>(null);
  protected readonly contrasena = new FormControl('', { nonNullable: true });
  protected readonly archivoLogo = new FormControl<File | null>(null);

  protected readonly diasRestantes = computed(() => {
    const certificado = this.fachada.certificado();
    return certificado ? diasParaVencer(certificado.fechaExpiracionCertificado, new Date()) : null;
  });
  protected readonly porVencer = computed(() => {
    const certificado = this.fachada.certificado();
    return certificado ? estaPorVencer(certificado.fechaExpiracionCertificado, new Date()) : false;
  });

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected async subirCertificado(): Promise<void> {
    const subido = await this.fachada.subirCertificado(this.archivoCertificado.value, this.contrasena.value);
    if (subido) {
      this.archivoCertificado.reset();
      this.contrasena.reset('');
    }
  }

  protected revocarCertificado(): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_REVOCAR, etiquetaConfirmar: 'Revocar certificado', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.revocarCertificado();
      }
    });
  }

  protected async subirLogo(): Promise<void> {
    if (await this.fachada.subirLogo(this.archivoLogo.value)) {
      this.archivoLogo.reset();
    }
  }

  protected borrarLogo(): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_BORRAR_LOGO, etiquetaConfirmar: 'Borrar logo', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.borrarLogo();
      }
    });
  }
}
