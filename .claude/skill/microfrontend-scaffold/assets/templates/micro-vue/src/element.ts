import { createApp, h, ref, type App as VueApp } from 'vue';
import App from './App.vue';
import './styles.css';

// Contrato del microfrontend: un Web Component que el shell inserta en la página.
// El atributo "path" indica la pantalla actual (ej. "listado") y puede cambiar sin recargar el micro.
class MfeElement extends HTMLElement {
  static observedAttributes = ['path'];
  private app?: VueApp;
  private path = ref('');

  connectedCallback() {
    this.path.value = this.getAttribute('path') ?? '';
    this.app = createApp({ render: () => h(App, { path: this.path.value }) });
    this.app.mount(this);
  }

  attributeChangedCallback(_name: string, _old: string | null, value: string | null) {
    this.path.value = value ?? '';
  }

  disconnectedCallback() {
    this.app?.unmount();
    this.app = undefined;
  }
}

if (!customElements.get('__TAG__')) customElements.define('__TAG__', MfeElement);
