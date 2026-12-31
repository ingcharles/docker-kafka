import { Component, type OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { armarNumeroDesdeClaveAcceso, formatearFechaHora } from '@facturacion-frontend/comun';
import { Avisos, Boton, CampoTexto, ServicioConfirmacion, TablaPaginada, type AccionTabla, type ColumnaTabla } from '@facturacion-frontend/ui';
import { FachadaCorreosFallidos } from '../../aplicacion/fachada-correos-fallidos/fachada-correos-fallidos';
import { LIMITE_REENVIO_POR_DEFECTO } from '../../dominio/reenvio-correos/reenvio-correos';
import type { Saga } from '../../dominio/saga/interfaces/saga';

// Pantalla "Correos fallidos": las sagas autorizadas cuyo correo no llegó y el reenvío en masa (correos reales a los compradores).
@Component({
  selector: 'micro-operaciones-correos-fallidos',
  imports: [Avisos, Boton, CampoTexto, ReactiveFormsModule, TablaPaginada],
  templateUrl: './correos-fallidos.html',
})
export class CorreosFallidos implements OnInit {
  protected readonly fachada = inject(FachadaCorreosFallidos);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly limite = new FormControl(String(LIMITE_REENVIO_POR_DEFECTO), { nonNullable: true });

  protected readonly columnas: readonly ColumnaTabla<Saga>[] = [
    { titulo: 'Número', valor: (saga) => armarNumeroDesdeClaveAcceso(saga.claveAcceso) },
    { titulo: 'Clave de acceso', valor: (saga) => saga.claveAcceso ?? saga.comprobanteId },
    { titulo: 'Reintentos del correo', numerica: true, valor: (saga) => saga.reintentosNotificacion, campoOrden: 'reintentos' },
    { titulo: 'Último intento', valor: (saga) => formatearFechaHora(saga.updatedAt), campoOrden: 'updatedAt' },
    { titulo: 'Motivo', valor: (saga) => saga.failureReason ?? '' },
  ];

  protected readonly acciones: readonly AccionTabla<Saga>[] = [
    { etiqueta: 'Ver el detalle de la saga', icono: 'ver', ejecutar: (saga) => this.fachada.abrir(saga) },
  ];

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.correos.cargar();
  }

  protected async reenviar(): Promise<void> {
    const limite = Number(this.limite.value);
    const confirmado = await this.confirmacion.confirmar({
      mensaje: `¿Reenviar los correos fallidos de la empresa (hasta ${limite} por vez)? Se envían correos reales a los compradores.`,
      etiquetaConfirmar: 'Reenviar',
    });
    if (confirmado) {
      await this.fachada.reenviar(limite);
    }
  }
}
