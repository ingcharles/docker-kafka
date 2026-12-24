import { formatearDinero } from '@facturacion-frontend/comun';
import type { ChartConfiguration } from 'chart.js';
import type { Posicion } from '../../dominio/tablero/interfaces/posicion';
import type { ColoresGrafico } from './interfaces/colores-grafico';
import type { TipoGrafico } from './tipos/tipo-grafico';

/** Paleta categórica en orden fijo, apta para daltonismo; los nombres van siempre en la leyenda. */
export const PALETA = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

const GROSOR_BARRA = 18;
const RADIO_BARRA = 4;
const LETRAS_EN_EJE = 22;

function recortar(nombre: string): string {
  return nombre.length > LETRAS_EN_EJE ? `${nombre.slice(0, LETRAS_EN_EJE - 1)}…` : nombre;
}

/** Arma la configuración de Chart.js de cada tipo de gráfico del tablero. */
export function armarConfiguracion(
  tipo: TipoGrafico,
  posiciones: readonly Posicion[],
  colores: ColoresGrafico,
  paleta: readonly string[],
  esDinero: boolean,
): ChartConfiguration {
  const nombres = posiciones.map((posicion) => posicion.nombre);
  const valores = posiciones.map((posicion) => posicion.valor);
  const texto = (valor: number): string => (esDinero ? formatearDinero(valor) : String(valor));
  const ejeValor = { beginAtZero: true, grid: { color: colores.rejilla }, ticks: { color: colores.texto, callback: (valor: string | number) => texto(Number(valor)) } };
  const ejeNombre = { grid: { display: false }, ticks: { color: colores.texto } };
  const comunes = { responsive: true, maintainAspectRatio: false };

  if (tipo === 'dona') {
    return {
      type: 'doughnut',
      data: { labels: nombres, datasets: [{ data: valores, backgroundColor: [...paleta], borderWidth: 2 }] },
      options: {
        ...comunes,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { color: colores.texto, usePointStyle: true } },
          tooltip: { callbacks: { label: (punto) => ` ${punto.label}: ${texto(Number(punto.raw))}` } },
        },
      },
    } as ChartConfiguration;
  }

  const plugins = { legend: { display: false }, tooltip: { callbacks: { label: (punto: { raw: unknown }) => ` ${texto(Number(punto.raw))}` } } };
  if (tipo === 'linea') {
    return {
      type: 'line',
      data: {
        labels: nombres,
        datasets: [{ data: valores, borderColor: colores.serie, borderWidth: 2, backgroundColor: `${colores.serie}22`, fill: true, tension: 0.3, pointRadius: 4, pointHoverRadius: 6 }],
      },
      options: { ...comunes, interaction: { mode: 'index', intersect: false }, plugins, scales: { x: ejeNombre, y: ejeValor } },
    } as ChartConfiguration;
  }
  return {
    type: 'bar',
    data: { labels: nombres, datasets: [{ data: valores, backgroundColor: colores.serie, borderRadius: RADIO_BARRA, maxBarThickness: GROSOR_BARRA }] },
    options: {
      ...comunes,
      indexAxis: 'y',
      plugins,
      scales: { x: ejeValor, y: { ...ejeNombre, ticks: { color: colores.texto, callback: (_valor: unknown, indice: number) => recortar(nombres[indice] ?? '') } } },
    },
  } as ChartConfiguration;
}
