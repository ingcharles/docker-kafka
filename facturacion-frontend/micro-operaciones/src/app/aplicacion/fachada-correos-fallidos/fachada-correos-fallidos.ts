import { Injectable, inject } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { armarAvisoReenvio, validarLimiteReenvio } from '../../dominio/reenvio-correos/reenvio-correos';
import type { FiltroSagas } from '../../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { ESTADO_NOTIFICACION_FALLIDA } from '../../dominio/saga/saga';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ACCIONES_SAGAS, LECTURA_SAGAS } from '../puertos';

const ORDEN_CORREOS = 'updatedAt,desc';
const RUTA_SAGAS = 'sagas';

// Caso de uso "correos fallidos": las sagas cuyo correo falló y el reenvío en masa de la empresa.
@Injectable()
export class FachadaCorreosFallidos extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_SAGAS);
  private readonly acciones = inject(ACCIONES_SAGAS);

  readonly correos = new FachadaListadoPaginado<Saga, FiltroSagas>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    { state: ESTADO_NOTIFICACION_FALLIDA },
    { orden: ORDEN_CORREOS },
  );

  /** Pide reenviar el correo de hasta `limite` sagas (correos reales a los compradores) y vuelve a listar. */
  async reenviar(limite: number): Promise<boolean> {
    const problema = validarLimiteReenvio(limite);
    if (problema) {
      return this.fallar([problema]);
    }
    let solicitados = 0;
    const reenviados = await this.ejecutar('', async () => {
      solicitados = await this.acciones.reenviarCorreosFallidos(limite);
    });
    if (reenviados) {
      this.aviso.set(armarAvisoReenvio(solicitados));
      await this.correos.cargar();
    }
    return reenviados;
  }

  abrir(saga: Saga): void {
    this.shell.navegar(`${RUTA_SAGAS}/${saga.comprobanteId}`);
  }
}
