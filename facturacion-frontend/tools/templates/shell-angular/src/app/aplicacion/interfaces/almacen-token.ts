export interface AlmacenToken {
  leer(): string | null;
  guardar(token: string): void;
  borrar(): void;
}
