import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, recorrerPaginas, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { LecturaTablero } from '../../aplicacion/interfaces/lectura-tablero';
import type { Agrupacion } from '../../dominio/reporte/tipos/agrupacion';
import type { Observado } from '../../dominio/tablero/interfaces/observado';
import type { ResumenComprobantes } from '../../dominio/tablero/interfaces/resumen-comprobantes';
import type { Tablero } from '../../dominio/tablero/interfaces/tablero';
import type { VentaNeta } from '../../dominio/tablero/interfaces/venta-neta';
import { calcularPeriodoAnterior, sumarVentaNeta } from '../../dominio/tablero/tablero';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const PRIMEROS = 5;
/** Formas de pago que caben en una página: el catálogo del SRI tiene menos de diez. */
const FORMAS_DE_PAGO = 20;

// Adaptador HTTP del puerto LecturaTablero: reúne los reportes que ya publica comprobantes-service. El corte y el orden
// (de mayor a menor) los hace la API; aquí solo se piden los primeros.
@Injectable()
export class LecturaTableroHttp implements LecturaTablero {
  private readonly http = inject(HttpClient);

  async obtener(desde: string, hasta: string, agrupar: Agrupacion): Promise<Tablero> {
    const { apiUrl } = await obtenerConfiguracion();
    const rango = { desde, hasta };
    const pedir = <T>(ruta: string, consulta: ConsultaPagina, extra: Record<string, string> = {}): Promise<Pagina<T>> =>
      firstValueFrom(
        this.http.get<Pagina<T>>(`${apiUrl}/reportes/${ruta}`, { params: { ...rango, ...extra, ...Object.fromEntries(armarParametros(consulta)) } }),
      );
    const primeros = { page: 0, limit: PRIMEROS };

    const [resumen, ventas, anteriores, clientes, items, formasPago, observados] = await Promise.all([
      firstValueFrom(this.http.get<ResumenComprobantes>(`${apiUrl}/reportes/resumen`, { params: rango })),
      recorrerPaginas<VentaNeta>((consulta) => pedir<VentaNeta>('ventas-netas', consulta, { agrupar })),
      recorrerPaginas<VentaNeta>((consulta) => pedir<VentaNeta>('ventas-netas', consulta, { ...calcularPeriodoAnterior(desde, hasta), agrupar })),
      pedir<{ razonSocial: string; importeTotal: number }>('ventas-por-cliente', primeros),
      pedir<{ descripcion: string; totalSinImpuestos: number }>('ventas-por-item', primeros),
      pedir<{ descripcion: string; total: number }>('ventas-por-forma-pago', { page: 0, limit: FORMAS_DE_PAGO }),
      pedir<{ id: string; numero: string; compradorRazonSocial: string; motivoRechazo: string | null; importeTotal: number }>('observados', primeros),
    ]);
    return {
      resumen,
      // La API los entrega del más reciente al más antiguo; el gráfico va en el orden del tiempo.
      ventas: [...ventas].reverse(),
      ventaNetaAnterior: sumarVentaNeta(anteriores),
      clientes: clientes.items.map((fila) => ({ nombre: fila.razonSocial, valor: fila.importeTotal })),
      items: items.items.map((fila) => ({ nombre: fila.descripcion, valor: fila.totalSinImpuestos })),
      formasPago: formasPago.items.map((fila) => ({ nombre: fila.descripcion, valor: fila.total })),
      observados: observados.items.map((fila): Observado => ({
        id: fila.id, numero: fila.numero, comprador: fila.compradorRazonSocial, motivo: fila.motivoRechazo, importeTotal: fila.importeTotal,
      })),
      totalObservados: observados.total,
    };
  }
}
