import { registerLocaleData } from '@angular/common';
import localeIdioma from '@angular/common/locales/__LOCALE__';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { configuracionMicro } from './app/app.config';
import { Raiz } from './app/presentacion/raiz/raiz';

// Contrato del microfrontend: un Web Component (<__TAG__>) que el shell inserta en la página.
const ETIQUETA = '__TAG__';

registerLocaleData(localeIdioma);
createApplication(configuracionMicro)
  .then((aplicacion) => {
    if (!customElements.get(ETIQUETA)) {
      customElements.define(ETIQUETA, createCustomElement(Raiz, { injector: aplicacion.injector }));
    }
  })
  .catch((error: unknown) => console.error(error));
