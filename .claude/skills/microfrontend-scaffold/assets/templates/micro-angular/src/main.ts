import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { MfeRoot } from './app/mfe-root';

// Contrato del microfrontend: un Web Component que el shell inserta en la página.
createApplication({ providers: [provideBrowserGlobalErrorListeners()] })
  .then((app) => {
    if (!customElements.get('__TAG__')) {
      customElements.define('__TAG__', createCustomElement(MfeRoot, { injector: app.injector }));
    }
  })
  .catch((err) => console.error(err));
