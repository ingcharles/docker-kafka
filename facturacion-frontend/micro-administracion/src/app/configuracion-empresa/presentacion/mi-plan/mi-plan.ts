import { Component, type OnInit, inject } from '@angular/core';
import { Alerta, Avisos } from '@facturacion-frontend/ui';
import { FachadaMiPlan } from '../../aplicacion/fachada-mi-plan/fachada-mi-plan';
import { describirConsumo, describirDisponibles, describirEstablecimiento, describirVigencia } from '../../dominio/plan/plan';

// Pantalla "Mi plan": los planes vigentes de la empresa y el cupo de comprobantes que les queda.
@Component({
  selector: 'micro-configuracion-empresa-mi-plan',
  imports: [Alerta, Avisos],
  templateUrl: './mi-plan.html',
})
export class MiPlan implements OnInit {
  protected readonly fachada = inject(FachadaMiPlan);

  protected readonly describirConsumo = describirConsumo;
  protected readonly describirDisponibles = describirDisponibles;
  protected readonly describirEstablecimiento = describirEstablecimiento;
  protected readonly describirVigencia = describirVigencia;

  ngOnInit(): void {
    this.fachada.mostrarMigas(null);
    void this.fachada.cargar();
  }
}
