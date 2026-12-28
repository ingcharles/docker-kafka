import { describe, expect, it } from 'vitest';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from './fachada-listado-paginado';

interface Fila {
  id: number;
}

/** API de mentira que corta como lo hace el servidor: por página y límite. */
function crearApi(total: number, llamadas: ConsultaPagina[] = []) {
  return async (consulta: ConsultaPagina): Promise<Pagina<Fila>> => {
    llamadas.push(consulta);
    const inicio = consulta.page * consulta.limit;
    const items = Array.from({ length: Math.max(0, Math.min(consulta.limit, total - inicio)) }, (_, i) => ({ id: inicio + i }));
    return { items, page: consulta.page, limit: consulta.limit, total, totalPages: Math.ceil(total / consulta.limit) };
  };
}

describe('FachadaListadoPaginado', () => {
  it('deberia cargar la primera pagina con el limite pedido', async () => {
    const llamadas: ConsultaPagina[] = [];
    const fachada = new FachadaListadoPaginado<Fila>(crearApi(45, llamadas), undefined, { limite: 20 });
    await fachada.cargar();
    expect(llamadas).toEqual([{ page: 0, limit: 20 }]);
    expect(fachada.items()).toHaveLength(20);
    expect(fachada.resumen()).toEqual({ hayAnterior: false, haySiguiente: true, desde: 1, hasta: 20 });
  });

  it('deberia ir a la siguiente y a la anterior solo si existen', async () => {
    const llamadas: ConsultaPagina[] = [];
    const fachada = new FachadaListadoPaginado<Fila>(crearApi(30, llamadas), undefined, { limite: 20 });
    await fachada.anterior();
    expect(llamadas).toHaveLength(0);
    await fachada.cargar();
    await fachada.siguiente();
    expect(fachada.pagina()?.page).toBe(1);
    expect(fachada.items()).toHaveLength(10);
    await fachada.siguiente();
    expect(llamadas.map((c) => c.page)).toEqual([0, 1]);
    await fachada.anterior();
    expect(fachada.pagina()?.page).toBe(0);
  });

  it('deberia volver a la primera pagina al cambiar el limite, el orden o los filtros', async () => {
    const llamadas: ConsultaPagina[] = [];
    const filtrosVistos: unknown[] = [];
    const api = crearApi(100, llamadas);
    const fachada = new FachadaListadoPaginado<Fila, { q: string }>(
      (consulta, filtros) => {
        filtrosVistos.push(filtros);
        return api(consulta);
      },
      { q: '' },
    );
    await fachada.cargar(3);
    await fachada.cambiarLimite(50);
    await fachada.ordenarPor('nombre');
    await fachada.aplicarFiltros({ q: 'ana' });
    expect(llamadas.map((c) => [c.page, c.limit, c.sort])).toEqual([
      [3, 10, undefined],
      [0, 50, undefined],
      [0, 50, 'nombre,asc'],
      [0, 50, 'nombre,asc'],
    ]);
    expect(filtrosVistos.at(-1)).toEqual({ q: 'ana' });
  });

  it('deberia invertir el orden al pedir el mismo campo y mostrar su sentido', async () => {
    const fachada = new FachadaListadoPaginado<Fila>(crearApi(5));
    await fachada.ordenarPor('ruc');
    expect(fachada.sentidoDe('ruc')).toBe('asc');
    await fachada.ordenarPor('ruc');
    expect(fachada.orden()).toBe('ruc,desc');
    expect(fachada.sentidoDe('ruc')).toBe('desc');
    expect(fachada.sentidoDe('rol')).toBeNull();
    await fachada.ordenarPor('rol');
    expect(fachada.orden()).toBe('rol,asc');
  });

  it('deberia mostrar el error de la API con su codigo y dejar de cargar', async () => {
    const fachada = new FachadaListadoPaginado<Fila>(async () => {
      throw Object.assign(new Error('Falló'), { estado: 500, codigo: 'GEN-500' });
    });
    await fachada.cargar();
    expect(fachada.error()).toBeTruthy();
    expect(fachada.cargando()).toBe(false);
    expect(fachada.pagina()).toBeNull();
  });

  it('deberia descartar la respuesta de una consulta vieja', async () => {
    let liberar: () => void = () => undefined;
    const lenta = new Promise<void>((resolver) => (liberar = resolver));
    let primera = true;
    const fachada = new FachadaListadoPaginado<Fila>(async (consulta) => {
      if (primera) {
        primera = false;
        await lenta;
        return { items: [{ id: 99 }], page: consulta.page, limit: consulta.limit, total: 1, totalPages: 1 };
      }
      return crearApi(1)(consulta);
    });
    const vieja = fachada.cargar();
    await fachada.cargar();
    liberar();
    await vieja;
    expect(fachada.items()).toEqual([{ id: 0 }]);
  });

  it('deberia exportar todas las paginas con el orden y los filtros actuales', async () => {
    const llamadas: ConsultaPagina[] = [];
    const fachada = new FachadaListadoPaginado<Fila>(crearApi(450, llamadas), undefined, { orden: 'id,desc' });
    await fachada.cargar();
    llamadas.length = 0;
    const csv = await fachada.exportarCsv([{ titulo: 'Id', valor: (fila) => fila.id }]);
    expect(llamadas.map((c) => [c.page, c.limit, c.sort])).toEqual([
      [0, 200, 'id,desc'],
      [1, 200, 'id,desc'],
      [2, 200, 'id,desc'],
    ]);
    expect(csv?.split('\r\n')).toHaveLength(452);
    expect(fachada.exportando()).toBe(false);
    expect(fachada.avanceExportacion()).toBeNull();
  });

  it('deberia devolver null y no marcar error cuando se cancela la exportacion', async () => {
    const fachada = new FachadaListadoPaginado<Fila>(async (consulta) => {
      fachada.cancelarExportacion();
      return crearApi(1000)(consulta);
    });
    const csv = await fachada.exportarCsv([{ titulo: 'Id', valor: (fila) => fila.id }]);
    expect(csv).toBeNull();
    expect(fachada.error()).toBeUndefined();
  });

  it('deberia informar el error si la exportacion falla', async () => {
    const fachada = new FachadaListadoPaginado<Fila>(async () => {
      throw new Error('sin red');
    });
    expect(await fachada.exportarCsv([])).toBeNull();
    expect(fachada.error()).toBeTruthy();
  });
});

describe('FachadaListadoPaginado con totales', () => {
  it('deberia reunir todas las filas, no solo las de la pagina', async () => {
    const filas = [1, 2, 3];
    const fachada = new FachadaListadoPaginado<number>(
      async ({ page, limit }) => ({ items: filas.slice(page * limit, (page + 1) * limit), page, limit, total: filas.length, totalPages: Math.ceil(filas.length / limit) }),
      undefined,
      { limite: 2, conTotales: true },
    );

    await fachada.cargar();

    expect(fachada.items()).toEqual([1, 2]);
    expect(fachada.filasTotales()).toEqual([1, 2, 3]);
  });
});
