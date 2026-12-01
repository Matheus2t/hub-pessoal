import { html, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import { LightElement } from "../ui";
import { mindAccessToken, mindCloudEnabled, restoreMindSession, signInMind, signOutMind } from "../mind/cloud-auth";
import { loadUtilityCapabilities, resolveUtilityLink, UtilityApiError } from "./api";
import { frontendUtilityAccess } from "./flags";
import type { CapabilitiesResult, LinkResolveResponse } from "./types";

const CLIENT_TIMEOUT_MS = 20_000;

@customElement("utility-link-unshortener")
export class UtilityLinkUnshortener extends LightElement {
  @state() private capabilities: CapabilitiesResult = { state: "unavailable" };
  @state() private checkingCapabilities = true;
  @state() private inputValue = "";
  @state() private validationMessage = "";
  @state() private requestMessage = "";
  @state() private result: LinkResolveResponse | null = null;
  @state() private loading = false;
  @state() private copyMessage = "";
  @state() private authenticated = false;
  @state() private checkingSession = false;
  @state() private loginVisible = false;
  @state() private authBusy = false;
  @state() private loginEmail = "";
  @state() private loginPassword = "";
  @state() private authMessage = "";

  private active = false;
  private capabilitiesController?: AbortController;
  private requestController?: AbortController;
  private requestSequence = 0;
  private timeoutHandle?: number;

  connectedCallback() {
    super.connectedCallback();
    this.active = true;
    if (!frontendUtilityAccess().linkResolver) {
      this.checkingCapabilities = false;
      this.capabilities = { state: "disabled" };
      return;
    }
    this.capabilitiesController = new AbortController();
    void loadUtilityCapabilities(this.capabilitiesController.signal).then(result => {
      if (!this.isConnected) return;
      this.capabilities = result;
      this.checkingCapabilities = false;
      if (this.adminLoginAvailable) void this.restoreAdminSession();
    });
  }

  disconnectedCallback() {
    this.active = false;
    this.requestSequence++;
    this.capabilitiesController?.abort();
    this.requestController?.abort();
    if (this.timeoutHandle !== undefined) window.clearTimeout(this.timeoutHandle);
    super.disconnectedCallback();
  }

  private get serviceReady(): boolean {
    return frontendUtilityAccess().linkResolver &&
      this.capabilities.state === "enabled" &&
      this.capabilities.capabilities.utilities_enabled &&
      this.capabilities.capabilities.link_resolver_enabled;
  }

  private get adminLoginAvailable(): boolean {
    return this.serviceReady && mindCloudEnabled() && this.capabilities.state === "enabled" &&
      this.capabilities.capabilities.admin_login_enabled === true;
  }

  private get serviceMessage(): string {
    const local = frontendUtilityAccess().loopback;
    if (!frontendUtilityAccess().linkResolver) return local
      ? "Prévia disponível somente no ambiente local autorizado."
      : "O Desencurtador está desativado.";
    if (this.checkingCapabilities) return local ? "Verificando o backend local…" : "Verificando o serviço…";
    if (this.capabilities.state === "unavailable") return local
      ? "Backend local indisponível. Inicie a API para analisar links."
      : "Serviço indisponível. Tente novamente mais tarde.";
    if (this.capabilities.state === "disabled") return local
      ? "O serviço de Utilitários está desativado neste backend."
      : "O Desencurtador está desativado.";
    if (!this.capabilities.capabilities.utilities_enabled || !this.capabilities.capabilities.link_resolver_enabled) {
      return local ? "O Desencurtador está desativado neste backend local." : "O Desencurtador está desativado.";
    }
    if (this.adminLoginAvailable) return this.authenticated
      ? "Conta administradora conectada. O servidor valida a permissão em cada análise e bloqueia redes privadas e locais."
      : "Sem login, aceita apenas encurtadores aprovados. Entre com a conta da Mente para seguir redirecionamentos em outros sites públicos.";
    return local
      ? "A URL é enviada à API 2T. A aplicação não guarda consultas nem verifica reputação."
      : "Aceita apenas HTTPS dos encurtadores aprovados; não visita o destino final nem verifica reputação.";
  }

  private async restoreAdminSession() {
    if (!this.adminLoginAvailable) return;
    this.checkingSession = true;
    const allowed = await restoreMindSession();
    if (!this.active) return;
    this.checkingSession = false;
    this.authenticated = allowed;
  }

  private async login(event: Event) {
    event.preventDefault();
    if (this.authBusy || !this.adminLoginAvailable) return;
    this.authBusy = true;
    this.authMessage = "";
    try {
      await signInMind(this.loginEmail.trim(), this.loginPassword);
      if (!this.active) return;
      this.loginPassword = "";
      this.authenticated = true;
      this.loginVisible = false;
      this.authMessage = "Conta administradora conectada.";
    } catch (error) {
      if (!this.active) return;
      this.authMessage = error instanceof Error ? error.message : "Não foi possível entrar na conta da Mente.";
    } finally {
      this.authBusy = false;
    }
  }

  private async logout() {
    await signOutMind();
    if (!this.active) return;
    this.authenticated = false;
    this.loginPassword = "";
    this.loginVisible = false;
    this.authMessage = "Sessão encerrada.";
    this.result = null;
  }

  private onInput(event: Event) {
    this.inputValue = (event.currentTarget as HTMLInputElement).value;
    this.validationMessage = "";
    this.requestMessage = "";
    this.copyMessage = "";
    this.result = null;
  }

  private validateInput(): string | null {
    const value = this.inputValue.trim();
    if (!value) return "Informe um endereço para analisar.";
    if (value.length > 2048) return "O endereço deve ter no máximo 2.048 caracteres.";
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return "Informe a URL completa, incluindo http:// ou https://.";
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "Use um endereço que comece com http:// ou https://.";
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
      return "Informe um endereço válido, sem usuário ou senha.";
    }
    return null;
  }

  private async onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (this.loading) return;
    this.validationMessage = "";
    this.requestMessage = "";
    this.copyMessage = "";
    this.result = null;

    if (!this.serviceReady) {
      this.requestMessage = this.serviceMessage;
      return;
    }

    const validation = this.validateInput();
    if (validation) {
      this.validationMessage = validation;
      await this.updateComplete;
      this.querySelector<HTMLInputElement>("#link-address")?.focus();
      return;
    }

    const sequence = ++this.requestSequence;
    const controller = new AbortController();
    let timedOut = false;
    let focusResult = false;
    this.requestController = controller;
    this.loading = true;
    this.requestMessage = "Analisando o endereço…";
    this.timeoutHandle = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    try {
      let accessToken: string | undefined;
      if (this.authenticated) {
        try {
          accessToken = await mindAccessToken(controller.signal);
        } catch {
          this.authenticated = false;
          this.loginVisible = true;
          this.requestMessage = "Sua sessão da Mente expirou. Entre novamente para analisar outros sites públicos.";
          return;
        }
      }
      this.result = await resolveUtilityLink(this.inputValue.trim(), controller.signal, accessToken);
      if (!this.isCurrentRequest(sequence)) return;
      this.requestMessage = "";
      focusResult = true;
    } catch (error) {
      if (!this.isCurrentRequest(sequence)) return;
      if (controller.signal.aborted) {
        this.requestMessage = timedOut
          ? "A consulta excedeu o tempo limite. Tente novamente."
          : "Análise cancelada.";
      } else if (error instanceof UtilityApiError) {
        if (error.status === 401 || error.status === 403) {
          this.authenticated = false;
          this.loginVisible = this.adminLoginAvailable;
          this.loginPassword = "";
          void signOutMind();
        }
        this.requestMessage = error.kind === "rate_limited"
          ? error.retryAfterSeconds === undefined
            ? "Muitas consultas em sequência. Aguarde um pouco e tente novamente."
            : `Muitas consultas em sequência. Tente novamente em ${error.retryAfterSeconds} s.`
          : error.kind === "disabled"
          ? "O serviço de análise está desativado neste ambiente."
          : error.status === 401 || error.status === 403
            ? "A sessão administrativa não foi aceita. Entre novamente com a conta da Mente."
          : error.kind === "invalid_response"
            ? "O backend retornou uma resposta inválida. Tente novamente."
            : error.status === 408
              ? "A leitura da solicitação demorou demais. Tente novamente."
              : error.status === 413
                ? "A solicitação excedeu o limite permitido."
            : frontendUtilityAccess().loopback
              ? "Não foi possível concluir a consulta ao backend local. Tente novamente."
              : "Não foi possível concluir a consulta. Tente novamente.";
      } else {
        this.requestMessage = frontendUtilityAccess().loopback
          ? "Não foi possível conectar ao backend local. Tente novamente."
          : "Não foi possível conectar ao serviço. Tente novamente.";
      }
      focusResult = true;
    } finally {
      if (this.timeoutHandle !== undefined) window.clearTimeout(this.timeoutHandle);
      if (this.isCurrentRequest(sequence)) {
        this.loading = false;
        this.requestController = undefined;
        if (focusResult) this.focusResult(sequence);
      }
    }
  }

  private isCurrentRequest(sequence: number): boolean {
    return this.isConnected && this.requestSequence === sequence;
  }

  private cancelRequest() {
    if (!this.loading) return;
    this.requestSequence++;
    this.requestController?.abort();
    this.requestController = undefined;
    if (this.timeoutHandle !== undefined) window.clearTimeout(this.timeoutHandle);
    this.timeoutHandle = undefined;
    this.loading = false;
    this.requestMessage = "Análise cancelada.";
  }

  private focusResult(sequence: number) {
    void this.updateComplete.then(() => {
      if (this.isCurrentRequest(sequence)) this.querySelector<HTMLElement>("#link-result-heading")?.focus();
    });
  }

  private async copyFinalAddress() {
    const value = this.confirmedFinalUrl;
    if (!value) return;
    this.copyMessage = "";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(value);
    } catch {
      if (!this.copyWithFallback(value)) {
        this.copyMessage = "Não foi possível copiar. Selecione e copie o endereço manualmente.";
        return;
      }
    }
    this.copyMessage = "Endereço copiado.";
  }

  private copyWithFallback(value: string): boolean {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.setAttribute("aria-hidden", "true");
    field.style.position = "fixed";
    field.style.opacity = "0";
    field.style.pointerEvents = "none";
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { copied = false; }
    field.remove();
    this.querySelector<HTMLButtonElement>("#copy-final-address")?.focus();
    return copied;
  }

  private get confirmedFinalUrl(): string | null {
    return this.result?.status === "resolved" || this.result?.status === "destination_identified"
      ? this.result.final_url : null;
  }

  private finalDomain(url: string): string {
    try { return new URL(url).hostname; } catch { return "Destino identificado"; }
  }

  private resultMessage(result: LinkResolveResponse): string {
    if (result.status === "destination_identified")
      return "O encurtador informou este destino. A página final não foi acessada nem verificada.";
    if (result.status === "unresolved" && result.security.warnings.some(warning =>
      warning.toLocaleLowerCase("pt-BR").includes("etapa intermediária")))
      return "O Shrtslug apresentou uma etapa intermediária. A 2T não executa nem ignora essa etapa para obter o destino.";
    if (result.status !== "resolved") return this.resultStatusMessage(result);
    if (result.final_status_code !== null && result.final_status_code >= 400) {
      return `Destino identificado, mas o servidor respondeu com HTTP ${result.final_status_code}.`;
    }
    return result.redirect_count === 0
      ? "Este endereço não apresentou redirecionamentos HTTP."
      : `Destino encontrado após ${result.redirect_count} ${result.redirect_count === 1 ? "redirecionamento" : "redirecionamentos"}.`;
  }

  private statusMessage(status: LinkResolveResponse["status"]): string {
    const messages: Record<LinkResolveResponse["status"], string> = {
      resolved: "Destino encontrado.",
      destination_identified: "Destino informado pelo encurtador; página final não verificada.",
      invalid_url: "O endereço informado é inválido. Confira o formato e tente novamente.",
      blocked_url: "Este endereço foi bloqueado pela política de segurança. O destino não foi confirmado.",
      timeout: "A consulta excedeu o tempo limite. O destino não foi confirmado.",
      redirect_loop: "Foi detectado um ciclo de redirecionamentos. O destino final não foi confirmado.",
      redirect_limit: "A sequência ultrapassou o limite de redirecionamentos. O destino final não foi confirmado.",
      tls_error: "Não foi possível validar o certificado ou negociar a conexão TLS. O destino não foi confirmado.",
      unresolved: "Não foi possível confirmar o destino final. Confira o link e tente novamente.",
      service_unavailable: "O serviço de análise está indisponível. Tente novamente mais tarde.",
    };
    return messages[status];
  }

  private resultStatusMessage(result: LinkResolveResponse): string {
    if (result.status === "blocked_url" && result.security.warnings.some(warning =>
      warning.toLocaleLowerCase("pt-BR").includes("sem login"))) {
      return "Sem login, só é possível analisar os encurtadores aprovados. Entre com a conta da Mente para outros sites públicos.";
    }
    return this.statusMessage(result.status);
  }

  private displayWarning(warning: string): string {
    const normalized = warning.toLocaleLowerCase("pt-BR");
    if (normalized.includes("sem criptografia")) return "A cadeia passou por uma conexão HTTP sem criptografia.";
    if (normalized.includes("domínio mudou")) return "O endereço redirecionou para outro domínio.";
    return "A análise encontrou um aviso sobre a conexão.";
  }

  private renderPath(result: LinkResolveResponse) {
    if (!result.redirects.length) return nothing;
    const nodes = [result.original_url];
    for (const hop of result.redirects.slice(1)) {
      if (nodes[nodes.length - 1] !== hop.url) nodes.push(hop.url);
    }
    const isResolved = (result.status === "resolved" || result.status === "destination_identified") && result.final_url !== null;
    if (isResolved && result.final_url && nodes[nodes.length - 1] !== result.final_url) nodes.push(result.final_url);

    return html`<details class="link-path">
      <summary>Caminho do link <span class="link-path-count">${result.redirect_count} ${result.redirect_count === 1 ? "salto" : "saltos"}</span></summary>
      <ol class="link-path-list">
        ${nodes.map((url, index) => html`<li class="link-path-node">
          <span class="link-path-label">${index === 0 ? "Link original" : isResolved && index === nodes.length - 1 ? "Destino final" : `Endereço ${index + 1}`}</span>
          <span class="link-path-url" dir="ltr">${url}</span>
          ${index < result.redirects.length ? html`<span class="link-path-transition"><span aria-hidden="true">↓</span><span>HTTP ${result.redirects[index].status_code}</span></span>` : nothing}
        </li>`)}
        ${!isResolved ? html`<li class="link-path-unconfirmed" aria-label="Destino final não confirmado">Destino final não confirmado</li>` : nothing}
      </ol>
    </details>`;
  }

  private renderResult() {
    const result = this.result;
    if (!result) return nothing;
    const reported = result.status === "destination_identified";
    const resolved = (result.status === "resolved" || reported) && result.final_url !== null;
    const finalUrl = resolved ? result.final_url : null;
    const warnings = result.security.warnings;
    const statusTone = resolved ? "confirmed" : "partial";
    return html`<section class="link-result link-result--${statusTone}" aria-labelledby="link-result-heading">
      <div class="link-result-main">
        <div class="link-result-copy">
          <p class="utilities-eyebrow">${reported ? "DESTINO INFORMADO · NÃO VERIFICADO" : resolved ? "DESTINO IDENTIFICADO" : "RESOLUÇÃO PARCIAL"}</p>
          <h2 id="link-result-heading" tabindex="-1">${resolved ? this.finalDomain(finalUrl!) : "Destino final não confirmado"}</h2>
          ${resolved ? html`<p class="link-result-url" dir="ltr">${finalUrl}</p>` : nothing}
          <p class="link-result-message">${this.resultMessage(result)}</p>
        </div>
        ${resolved ? html`<button id="copy-final-address" class="button link-copy-button" type="button" @click=${this.copyFinalAddress}>
          <span aria-hidden="true">⧉</span> Copiar endereço
        </button>` : nothing}
      </div>

      ${resolved ? html`<dl class="link-result-meta">
        <div><dt>Protocolo</dt><dd>${result.security.https ? "HTTPS" : "HTTP"}</dd></div>
        <div><dt>Redirecionamentos</dt><dd>${result.redirect_count}</dd></div>
        ${result.final_status_code !== null ? html`<div><dt>Resposta HTTP</dt><dd>${result.final_status_code}</dd></div>` : nothing}
      </dl>` : nothing}

      ${warnings.length ? html`<ul class="link-warnings" aria-label="Avisos da análise">
        ${warnings.map(warning => html`<li>${this.displayWarning(warning)}</li>`)}
      </ul>` : nothing}
      <p class="link-reputation-note">${reported
        ? "A 2T não acessou a página de destino. O endereço informado não comprova que o site existe ou é seguro."
        : result.security.reputation_checked
          ? "A análise de redirecionamentos não substitui a avaliação do conteúdo do site."
          : "A ferramenta identifica redirecionamentos, mas não verifica se o site é confiável."}</p>
      ${this.renderPath(result)}
      <p class="link-copy-feedback" role="status" aria-live="polite">${this.copyMessage}</p>
    </section>`;
  }

  private renderAdminAccess() {
    if (!this.adminLoginAvailable) return nothing;
    if (this.checkingSession) return html`<p class="link-admin-session" role="status">Verificando a sessão da Mente…</p>`;
    if (this.authenticated) return html`<div class="link-admin-access link-admin-access--signed-in">
      <p class="link-admin-session" role="status">Conta administradora conectada.</p>
      <button class="button link-admin-toggle" type="button" @click=${this.logout} ?disabled=${this.authBusy || this.loading}>Sair da conta</button>
      ${this.authMessage ? html`<span class="link-admin-message" role="status">${this.authMessage}</span>` : nothing}
    </div>`;
    return html`<section class="link-admin-access" aria-label="Acesso administrativo">
      <div class="link-admin-copy">
        <p class="utilities-eyebrow">ACESSO ADMINISTRATIVO</p>
        <p>Para analisar outros sites públicos, entre com a mesma conta da Mente.</p>
      </div>
      ${this.loginVisible ? html`<form class="link-admin-login" @submit=${this.login}>
        <label>E-mail<input type="email" autocomplete="username" required .value=${this.loginEmail}
          ?disabled=${this.authBusy} @input=${(event: Event) => this.loginEmail = (event.currentTarget as HTMLInputElement).value} /></label>
        <label>Senha<input type="password" autocomplete="current-password" required .value=${this.loginPassword}
          ?disabled=${this.authBusy} @input=${(event: Event) => this.loginPassword = (event.currentTarget as HTMLInputElement).value} /></label>
        <div class="link-admin-actions">
          <button class="button link-admin-submit" type="submit" ?disabled=${this.authBusy}>${this.authBusy ? "Entrando…" : "Entrar"}</button>
          <button class="button link-admin-cancel" type="button" ?disabled=${this.authBusy} @click=${() => { this.loginVisible = false; this.loginPassword = ""; this.authMessage = ""; }}>Cancelar</button>
        </div>
        ${this.authMessage ? html`<p class="link-admin-message" role="alert">${this.authMessage}</p>` : nothing}
      </form>` : html`<button class="button link-admin-toggle" type="button" @click=${() => { this.loginVisible = true; this.authMessage = ""; }}>Entrar como administrador</button>`}
    </section>`;
  }

  render() {
    const serviceReady = this.serviceReady;
    const disabled = !serviceReady || this.loading;
    return html`<section class="utilities-page utility-link-page" aria-labelledby="utility-link-title">
      <header class="utilities-heading">
        <p class="utilities-eyebrow"><a href="#/utilitarios">Utilitários</a> / ${frontendUtilityAccess().loopback ? "PRÉVIA LOCAL" : "SERVIÇO"}</p>
        <h1 id="utility-link-title">Desencurtador de Links</h1>
        <p>Descubra para onde os links redirecionam antes de abrir o destino.</p>
      </header>

      <section class="link-resolver-panel" aria-label="Analisar endereço">
        <form class="link-resolver-form" novalidate @submit=${this.onSubmit}>
          <label class="utility-input link-address-field" for="link-address">
            <span>Endereço</span>
            <input id="link-address" type="url" inputmode="url" autocomplete="url" spellcheck="false"
              placeholder="https://exemplo.com/abc" .value=${this.inputValue} ?disabled=${disabled}
              aria-describedby="link-address-help${this.validationMessage ? " link-address-error" : ""}"
              aria-invalid=${this.validationMessage ? "true" : "false"} @input=${this.onInput} />
          </label>
          <button class="button utility-submit" type="submit" ?disabled=${disabled}>
            ${this.loading ? html`<span class="link-progress-mark" aria-hidden="true"></span>Analisando…` : "Analisar endereço"}
          </button>
          ${this.loading ? html`<button class="button link-cancel-button" type="button" @click=${this.cancelRequest}>Cancelar</button>` : nothing}
          <span id="link-address-help" class="link-input-help">Aceita HTTP e HTTPS. A análise não abre o destino no seu navegador.</span>
        </form>
        ${this.renderAdminAccess()}
        ${this.validationMessage ? html`<p id="link-address-error" class="link-validation-error" role="alert">${this.validationMessage}</p>` : nothing}
        <p class="link-service-status" role="status" aria-live="polite">${this.loading ? "Analisando o endereço…" : this.requestMessage || this.serviceMessage}</p>
      </section>
      ${this.renderResult()}
    </section>`;
  }
}
