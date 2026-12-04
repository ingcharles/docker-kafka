import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from './App';
import './styles.css';

// Contrato del microfrontend: un Web Component que el shell inserta en la página.
// El atributo "path" indica la pantalla actual (ej. "listado") y puede cambiar sin recargar el micro.
class MfeElement extends HTMLElement {
  static observedAttributes = ['path'];
  private root?: Root;

  connectedCallback() {
    this.root = createRoot(this);
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  disconnectedCallback() {
    const root = this.root;
    this.root = undefined;
    queueMicrotask(() => root?.unmount()); // evita desmontar mientras el shell renderiza
  }

  private render() {
    this.root?.render(
      <StrictMode>
        <App path={this.getAttribute('path') ?? ''} />
      </StrictMode>,
    );
  }
}

if (!customElements.get('__TAG__')) customElements.define('__TAG__', MfeElement);
