import { html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { LightElement } from '../ui';
import { apiUrl } from '../config';

@customElement('dollar-quote')
export class DollarQuote extends LightElement {
  @state() private value: number | null = null;
  @state() private loading = true;
  @state() private failed = false;
  private timer?: number;

  connectedCallback() {
    super.connectedCallback();
    void this.load();
    this.timer = window.setInterval(() => void this.load(), 5 * 60 * 1000);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.timer) window.clearInterval(this.timer);
  }

  private async load() {
    try {
      const response = await fetch(apiUrl('/api/currency/usd-brl'), { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('currency');
      const data = await response.json() as { value: number };
      if (!Number.isFinite(data.value)) throw new Error('currency');
      this.value = data.value;
      this.failed = false;
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }

  render() {
    const label = this.loading ? 'Carregando dólar…' : this.failed ? 'Dólar indisponível' : `US$ 1 = ${this.value!.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
    return html`<span class="footer-dollar" title="Cotação comercial de referência · atualização automática" aria-label=${label}>${label}</span>`;
  }
}
