// Migas de pan: el shell pone "Inicio › Módulo › Pantalla"; cada micro puede añadir niveles con el evento
//   window.dispatchEvent(new CustomEvent('mfe:breadcrumb', { detail: { mfe: 'ventas', items: [{ label: 'Pedido #1' }] } }))
export interface Miga {
  etiqueta: string;
  enlace?: string;
}
