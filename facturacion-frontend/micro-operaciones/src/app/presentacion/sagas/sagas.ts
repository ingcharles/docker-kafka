import { Component, type OnInit, computed, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { armarNumeroDesdeClaveAcceso, formatearFechaHora } from '@facturacion-frontend/comun';
import { Avisos, Boton, CampoTexto, Selector, TablaPaginada, type AccionTabla, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaSagas } from '../../aplicacion/fachada-sagas/fachada-sagas';
import type { FiltroSagas } from '../../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../../dominio/saga/interfaces/saga';

const TODOS = '';

// Pantalla "Sagas de emisión": el proceso de cada comprobante de la empresa (crear, firmar, SRI, correo) con filtros que aplica la API.
@Component({
  selector: 'micro-operaciones-sagas',
  imports: [Avisos, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada],
  templateUrl: './sagas.html',
})
export class Sagas implements OnInit {
  protected readonly fachada = inject(FachadaSagas);

  protected readonly opcionesEstado = computed<readonly OpcionSelector[]>(() => [{ valor: TODOS, texto: 'Todos' }, ...this.fachada.estados.opciones()]);
  protected readonly filtros = new FormGroup({
    state: new FormControl(TODOS, { nonNullable: true }),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
    claveAcceso: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<Saga>[] = [
    { titulo: 'Número', valor: (saga) => armarNumeroDesdeClaveAcceso(saga.claveAcceso) },
    { titulo: 'Clave de acceso', valor: (saga) => saga.claveAcceso ?? saga.comprobanteId },
    { titulo: 'Estado', valor: (saga) => this.fachada.estados.obtenerTexto(saga.state), campoOrden: 'state' },
    { titulo: 'Reintentos', numerica: true, valor: (saga) => saga.reintentos, campoOrden: 'reintentos' },
    { titulo: 'Creada', valor: (saga) => formatearFechaHora(saga.createdAt), campoOrden: 'createdAt' },
    { titulo: 'Actualizada', valor: (saga) => formatearFechaHora(saga.updatedAt), campoOrden: 'updatedAt' },
    { titulo: 'Motivo del fallo', valor: (saga) => saga.failureReason ?? '' },
  ];

  protected readonly acciones: readonly AccionTabla<Saga>[] = [
    { etiqueta: 'Ver el detalle de la saga', icono: 'ver', ejecutar: (saga) => this.fachada.abrir(saga) },
  ];

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.estados.cargar();
    void this.fachada.sagas.cargar();
  }

  protected filtrar(): void {
    const { state, desde, hasta, claveAcceso } = this.filtros.getRawValue();
    const filtros: FiltroSagas = {
      ...(state ? { state } : {}),
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
      ...(claveAcceso.trim() ? { claveAcceso: claveAcceso.trim() } : {}),
    };
    void this.fachada.filtrar(filtros);
  }
}
