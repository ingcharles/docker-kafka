import { Component, type OnInit, inject, input } from '@angular/core';
import { armarNumeroDesdeClaveAcceso, formatearFechaHora } from '@facturacion-frontend/comun';
import { Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaDetalleSaga } from '../../aplicacion/fachada-detalle-saga/fachada-detalle-saga';

const CONFIRMAR_REINTENTO = '¿Volver a enviar el último paso de esta saga? Es seguro: el servicio que lo recibe ignora lo que ya hizo.';

// Pantalla "Detalle de una saga": estado, datos de la saga y su línea de tiempo; reintentarla si quedó detenida.
@Component({
  selector: 'micro-operaciones-detalle-saga',
  imports: [Avisos, Boton],
  templateUrl: './detalle-saga.html',
})
export class DetalleSaga implements OnInit {
  readonly id = input.required<string>();
  protected readonly fachada = inject(FachadaDetalleSaga);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly fecha = formatearFechaHora;
  protected readonly numero = armarNumeroDesdeClaveAcceso;

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas('Detalle de la saga');
    void this.fachada.cargarPermisos();
    void this.fachada.estados.cargar();
    void this.fachada.pasos.cargar();
    void this.fachada.estadosPaso.cargar();
    void this.fachada.cargar(this.id());
  }

  protected async reintentar(): Promise<void> {
    const confirmado = await this.confirmacion.confirmar({ mensaje: CONFIRMAR_REINTENTO, etiquetaConfirmar: 'Reintentar' });
    if (confirmado) {
      await this.fachada.reintentar();
    }
  }
}
