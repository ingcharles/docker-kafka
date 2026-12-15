import { describe, expect, it } from 'vitest';
import { armarPaginaEnMemoria, armarParametros, convertirACsv, escaparValorCsv, LIMITE_MAXIMO, normalizarConsulta, recorrerPaginas, resumirPagina } from './paginacion';
import type { Pagina } from './interfaces/pagina';

function crearPagina(page: number, limit: number, total: number, items: number[]): Pagina<number> {
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

describe('normalizarConsulta', () => {
  it('deberia usar 0 y 10 cuando no se pide nada', () => {
    expect(normalizarConsulta({})).toEqual({ page: 0, limit: 10 });
  });

  it('deberia acotar el limite a 200 y la pagina a 0 o mas', () => {
    expect(normalizarConsulta({ page: -3, limit: 5000 })).toEqual({ page: 0, limit: LIMITE_MAXIMO });
    expect(normalizarConsulta({ page: 2.9, limit: 0 })).toEqual({ page: 2, limit: 1 });
  });

  it('deberia conservar el orden pedido', () => {
    expect(normalizarConsulta({ sort: 'ruc,desc' }).sort).toBe('ruc,desc');
  });
});

describe('armarParametros', () => {
  it('deberia enviar solo los filtros con valor', () => {
    const parametros = armarParametros(
      { page: 1, limit: 10, sort: 'nombre,asc' },
      { q: 'ana', estado: '', activo: false, vacio: null },
    );
    expect(parametros.toString()).toBe('page=1&limit=10&sort=nombre%2Casc&q=ana&activo=false');
  });

  it('deberia armar solo la pagina cuando no hay filtros', () => {
    expect(armarParametros({}).toString()).toBe('page=0&limit=10');
  });
});

describe('resumirPagina', () => {
  it('deberia indicar el rango mostrado y si hay mas paginas', () => {
    const resumen = resumirPagina(crearPagina(1, 20, 45, new Array<number>(20).fill(0)));
    expect(resumen).toEqual({ hayAnterior: true, haySiguiente: true, desde: 21, hasta: 40 });
  });

  it('deberia manejar una lista vacia y la ultima pagina', () => {
    expect(resumirPagina(crearPagina(0, 20, 0, []))).toEqual({
      hayAnterior: false,
      haySiguiente: false,
      desde: 0,
      hasta: 0,
    });
    expect(resumirPagina(crearPagina(2, 20, 45, [1, 2, 3, 4, 5])).haySiguiente).toBe(false);
  });
});

describe('recorrerPaginas', () => {
  it('deberia bajar todas las paginas de 200 en 200 y avisar el progreso', async () => {
    const llamadas: number[] = [];
    const avances: number[] = [];
    const resultado = await recorrerPaginas<number>(
      async ({ page, limit }) => {
        llamadas.push(page);
        expect(limit).toBe(LIMITE_MAXIMO);
        return crearPagina(page, limit, 450, new Array<number>(page === 2 ? 50 : 200).fill(page));
      },
      { alProgresar: (descargados) => avances.push(descargados) },
    );
    expect(llamadas).toEqual([0, 1, 2]);
    expect(avances).toEqual([200, 400, 450]);
    expect(resultado).toHaveLength(450);
  });

  it('deberia pedir una sola pagina cuando no hay datos y pasar el orden', async () => {
    let orden: string | undefined;
    const resultado = await recorrerPaginas<number>(
      async (consulta) => {
        orden = consulta.sort;
        return crearPagina(0, 200, 0, []);
      },
      { sort: 'fecha,desc' },
    );
    expect(resultado).toEqual([]);
    expect(orden).toBe('fecha,desc');
  });

  it('deberia detenerse cuando se cancela', async () => {
    const control = new AbortController();
    let llamadas = 0;
    const exportacion = recorrerPaginas<number>(
      async ({ page, limit }) => {
        llamadas += 1;
        control.abort();
        return crearPagina(page, limit, 1000, [1]);
      },
      { senal: control.signal },
    );
    await expect(exportacion).rejects.toThrow('Exportación cancelada');
    expect(llamadas).toBe(1);
  });
});

describe('convertirACsv', () => {
  it('deberia escapar comas, comillas y saltos de linea y empezar con BOM', () => {
    interface Fila {
      nombre: string;
      nota: string | null;
    }
    const csv = convertirACsv<Fila>(
      [
        { titulo: 'Nombre', valor: (fila) => fila.nombre },
        { titulo: 'Nota', valor: (fila) => fila.nota },
      ],
      [
        { nombre: 'Pérez, Ana', nota: 'dijo "hola"' },
        { nombre: 'Luis', nota: null },
      ],
    );
    expect(csv).toBe('﻿Nombre,Nota\r\n"Pérez, Ana","dijo ""hola"""\r\nLuis,\r\n');
  });

  it('deberia escribir las fechas en ISO y dejar vacios los nulos', () => {
    expect(escaparValorCsv(new Date('2026-12-06T10:00:00Z'))).toBe('2026-12-06T10:00:00.000Z');
    expect(escaparValorCsv(undefined)).toBe('');
    expect(escaparValorCsv('a\nb')).toBe('"a\nb"');
  });
});

describe('armarPaginaEnMemoria', () => {
  it('deberia cortar la lista como lo hace la API', () => {
    const elementos = [1, 2, 3, 4, 5];
    expect(armarPaginaEnMemoria(elementos, { page: 1, limit: 2 })).toEqual({ items: [3, 4], page: 1, limit: 2, total: 5, totalPages: 3 });
    expect(armarPaginaEnMemoria(elementos, { page: 9, limit: 2 }).items).toEqual([]);
    expect(armarPaginaEnMemoria([], {})).toEqual({ items: [], page: 0, limit: 10, total: 0, totalPages: 0 });
  });
});
