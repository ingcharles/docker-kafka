// Paleta derivada de un solo color de marca (por ejemplo, el de la empresa guardado en la base).
// Del color se calculan el fondo suave, el texto que va encima (contraste AA) y la versión del tema oscuro.
export interface TonosMarca {
  marca: string;
  contraste: string;
  suave: string;
}
