import { registerLocaleData } from '@angular/common';
import localeIdioma from './idioma/es-ec';
import { bootstrapApplication } from '@angular/platform-browser';
import { crearConfiguracionApp } from './app/app.config';
import { cargarConfiguracion } from './app/infraestructura/configuracion/configuracion';
import { iniciarTelemetria } from './app/infraestructura/telemetria/telemetria';
import { aplicarColorMarca, iniciarTema } from './app/infraestructura/tema/tema';
import { iniciarTamano } from './app/infraestructura/tamano/tamano';
import { Raiz } from './app/presentacion/raiz/raiz';

registerLocaleData(localeIdioma);
iniciarTema();
iniciarTamano();

// La configuración se lee antes de arrancar: así cada servicio la recibe inyectada (factor III).
cargarConfiguracion()
  .then((configuracion) => {
    aplicarColorMarca(configuracion.colorMarca);
    void iniciarTelemetria(configuracion.telemetria);
    return bootstrapApplication(Raiz, crearConfiguracionApp(configuracion));
  })
  .catch((error: unknown) => {
    console.error(error);
    const aviso = document.createElement('p');
    aviso.className = 'alert';
    aviso.setAttribute('role', 'alert');
    aviso.textContent =
      'No se pudo iniciar la aplicación. Revisa la configuración e inténtalo de nuevo.';
    document.body.replaceChildren(aviso);
  });
