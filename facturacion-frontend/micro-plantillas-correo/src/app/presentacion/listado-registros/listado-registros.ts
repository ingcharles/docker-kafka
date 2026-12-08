import { Component, type OnInit, inject } from '@angular/core';
import { FachadaRegistros } from '../../aplicacion/fachada-registros/fachada-registros';

// Pantalla contenedora: lee el estado de la fachada y delega las acciones; no llama a la API.
@Component({
  selector: 'micro-plantillas-correo-listado-registros',
  templateUrl: './listado-registros.html',
})
export class ListadoRegistros implements OnInit {
  protected readonly fachada = inject(FachadaRegistros);

  ngOnInit(): void {
    this.fachada.mostrarMigas(null);
    void this.fachada.cargar();
  }
}
