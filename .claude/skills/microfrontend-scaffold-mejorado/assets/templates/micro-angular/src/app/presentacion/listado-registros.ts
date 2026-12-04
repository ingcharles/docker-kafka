import { Component, type OnInit, inject } from '@angular/core';
import { FachadaRegistros } from '../aplicacion/fachada-registros';

// Pantalla contenedora: lee el estado de la fachada y delega las acciones; no llama a la API.
@Component({
  selector: '__TAG__-listado-registros',
  templateUrl: './listado-registros.html',
  styleUrl: './listado-registros.css',
})
export class ListadoRegistros implements OnInit {
  protected readonly fachada = inject(FachadaRegistros);

  ngOnInit(): void {
    this.fachada.mostrarMigas(null);
    void this.fachada.cargar();
  }
}
