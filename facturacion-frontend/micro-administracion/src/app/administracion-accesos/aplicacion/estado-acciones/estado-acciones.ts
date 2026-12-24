import { inject } from '@angular/core';
import { EstadoAccionesBase } from '@facturacion-frontend/ui';
import type { Shell } from '../interfaces/shell';
import { SHELL } from '../puertos';

/** El estado de las acciones de escritura de este módulo, con su permiso; las fachadas lo extienden. */
export abstract class EstadoAcciones extends EstadoAccionesBase<Shell> {
  constructor() {
    super(inject(SHELL), 'administracion-accesos:write');
  }
}
