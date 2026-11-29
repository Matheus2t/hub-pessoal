import { html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LightElement } from '../ui';

@customElement('unit-select')
export class UnitSelect extends LightElement {
  @property() label = '';
  @property() name = '';
  @property() value = '';
  @property({ attribute: false }) options: [string, string][] = [];
  @property({ type: Boolean }) disabled = false;

  private select(value: string) {
    if (this.disabled || value === this.value) return;
    this.dispatchEvent(new CustomEvent('unit-change', {
      detail: { name: this.name, value },
      bubbles: true,
      composed: true,
    }));
  }

  render() {
    return html`<div class="unit-control">
      <span class="unit-control-label">${this.label}</span>
      <div class="unit-control-options" role="group" aria-label=${this.label}>
        ${this.options.map(([value, label]) => html`<button
          type="button"
          class="unit-control-option"
          aria-pressed=${String(value === this.value)}
          ?disabled=${this.disabled}
          @click=${() => this.select(value)}
        >${label}</button>`)}
      </div>
    </div>`;
  }
}
