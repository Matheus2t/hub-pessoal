import { html, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import { LightElement } from "../ui";
import { obsidianMark } from "./obsidian-mark";
import { mindCloudEnabled, mindLocalModeEnabled, publicMindPdfUrl, restoreMindSession, safeMindPdfFileName, signInMind, signOutMind } from "./cloud-auth";
import { checkPublicCloudPdf, deleteCloudMindItem, downloadCloudPdf, downloadPublicCloudPdf, listCloudMindItems, saveCloudMindItem } from "./cloud-store";
import {
  checkedPdf, createMindBackup, deleteMindItem, displayFileSize,
  listMindItems, MAX_MIND_PDF_BYTES, normalizedTags, parseMindBackup, restoreMindBackup, saveMindItem,
  type MindItem,
} from "./store";

type Filter = "all" | "pdf" | "note" | "book" | "favorite";
const BOOK_TAG = "Livro";
function isBookTag(tag: string) {
  return tag.trim().toLocaleLowerCase("pt-BR") === BOOK_TAG.toLocaleLowerCase("pt-BR");
}
function isBookItem(item: Pick<MindItem, "kind" | "tags">) {
  return item.kind === "pdf" && item.tags.some(isBookTag);
}
function ensureBookTag(tags: string[]) {
  return [...tags.filter(tag => !isBookTag(tag)).slice(0, 11), BOOK_TAG];
}
@customElement("mind-page")
export class MindPage extends LightElement {
  @state() private items: MindItem[] = [];
  @state() private ready = false;
  @state() private busy = false;
  @state() private notice = "";
  @state() private error = "";
  @state() private query = "";
  @state() private filter: Filter = "all";
  @state() private topic = "all";
  @state() private selectedId: string | null = null;
  @state() private draft: MindItem | null = null;
  @state() private editing = false;
  private active = false;
  private pdfPreviewGeneration = 0;
  @state() private authenticated = false;
  @state() private checkingSession = false;
  @state() private loginVisible = false;
  @state() private authBusy = false;
  @state() private loginEmail = "";
  @state() private loginPassword = "";
  @state() private pdfInlineId: string | null = null;
  @state() private pdfExpanded = false;
  @state() private pdfFrameStatus: "loading" | "ready" | "loaded" | "error" = "loading";
  @state() private pdfFrameError = "";
  @state() private bookPdfBlob: Blob | null = null;
  private bookReaderLoad: Promise<void> | null = null;
  @state() private pendingAdminAction: "note" | "pdf" | "book-folder" | null = null;

  connectedCallback() {
    super.connectedCallback();
    this.active = true;
    void this.reload();
    if (mindCloudEnabled()) void this.restoreCloudSession();
  }

  private async restoreCloudSession() {
    this.checkingSession = true;
    const allowed = await restoreMindSession();
    if (!this.active) return;
    this.checkingSession = false;
    this.authenticated = allowed;
    if (allowed) await this.reload();
  }

  private async login(event: Event) {
    event.preventDefault();
    if (this.authBusy) return;
    this.authBusy = true; this.clearMessages();
    try {
      await signInMind(this.loginEmail.trim(), this.loginPassword);
      if (!this.active) return;
      this.loginPassword = "";
      this.authenticated = true;
      this.loginVisible = false;
      await this.reload();
      const pending = this.pendingAdminAction;
      this.pendingAdminAction = null;
      if (pending === "note") this.startNote();
      if (pending === "pdf") void this.updateComplete.then(() => this.querySelector<HTMLInputElement>("#mind-pdf-input")?.click());
      if (pending === "book-folder") void this.updateComplete.then(() => this.querySelector<HTMLInputElement>("#mind-book-folder-input")?.click());
    } catch (e) { this.error = this.message(e); }
    finally { this.authBusy = false; }
  }

  private async logout() {
    await signOutMind();
    if (!this.active) return;
    this.authenticated = false;
    this.draft = null; this.editing = false; this.pendingAdminAction = null;
    this.loginPassword = ""; this.loginVisible = false; this.clearMessages();
    await this.reload();
  }

  disconnectedCallback() {
    this.active = false;
    this.pdfPreviewGeneration += 1;
    super.disconnectedCallback();
  }

  private async reload() {
    if (!this.libraryAvailable) {
      if (!this.active) return;
      this.items = [];
      this.ready = true;
      return;
    }
    try {
      const result = mindCloudEnabled() ? await listCloudMindItems() : await listMindItems();
      if (!this.active) return;
      this.items = result.sort((a, b) => b.updatedAt - a.updatedAt);
      this.ready = true;
    } catch (e) {
      if (!this.active) return;
      this.ready = true;
      this.error = e instanceof Error ? e.message : "Não foi possível abrir os dados locais.";
    }
  }

  private get selected() {
    const item = this.items.find(x => x.id === this.selectedId);
    if (item && this.filter === "pdf" && (item.kind !== "pdf" || isBookItem(item))) return undefined;
    if (item && this.filter === "book" && !isBookItem(item)) return undefined;
    return item;
  }
  private get libraryAvailable() { return mindCloudEnabled() || mindLocalModeEnabled(); }
  private get topics() {
    const count = new Map<string, number>();
    for (const item of this.items) count.set(item.topic, (count.get(item.topic) ?? 0) + 1);
    return [...count].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }
  private get visible() {
    const q = this.query.trim().toLocaleLowerCase("pt-BR");
    return this.items.filter(item => {
      if (this.filter === "pdf" && (item.kind !== "pdf" || isBookItem(item))) return false;
      if (this.filter === "note" && item.kind !== "note") return false;
      if (this.filter === "book" && !isBookItem(item)) return false;
      if (this.filter === "favorite" && !item.favorite) return false;
      if (this.topic !== "all" && item.topic !== this.topic) return false;
      return !q || [item.title, item.topic, item.description, item.content, ...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(q);
    });
  }

  private requireAdmin(action: "note" | "pdf" | "book-folder"): boolean {
    if (!this.libraryAvailable) {
      this.error = "A biblioteca compartilhada não está configurada neste deployment.";
      return false;
    }
    if (!mindCloudEnabled() || this.authenticated) return true;
    this.pendingAdminAction = action;
    this.loginVisible = true;
    this.clearMessages();
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".mind-admin-login")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return false;
  }

  private startNote = () => {
    if (!this.requireAdmin("note")) return;
    this.clearMessages();
    this.selectedId = null;
    this.draft = {
      id: crypto.randomUUID(), kind: "note", title: "", topic: this.topic === "all" ? "Sem assunto" : this.topic,
      tags: [], description: "", content: "", createdAt: Date.now(), updatedAt: Date.now(), favorite: false,
    };
    this.editing = true;
    this.revealReaderOnSmallScreens();
  };

  private editSelected = () => {
    if (!this.libraryAvailable || !this.selected || (mindCloudEnabled() && !this.authenticated)) return;
    this.clearMessages();
    this.draft = { ...this.selected, tags: [...this.selected.tags] };
    this.editing = true;
  };

  private cancelEdit = () => { this.editing = false; this.draft = null; };
  private clearMessages() { this.notice = ""; this.error = ""; }
  private setDraft(field: keyof Pick<MindItem, "title" | "topic" | "description" | "content">, value: string) {
    if (this.draft) this.draft = { ...this.draft, [field]: value };
  }
  private tagsInput(event: Event) {
    if (!this.draft) return;
    this.draft = { ...this.draft, tags: normalizedTags((event.target as HTMLInputElement).value) };
  }

  private async saveDraft(event: Event) {
    event.preventDefault();
    if (!this.libraryAvailable || !this.draft || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    const title = this.draft.title.trim();
    if (!title) { this.error = "Informe um título."; return; }
    const original = this.items.find(item => item.id === this.draft!.id);
    const book = this.draft.kind === "pdf" && (isBookItem(this.draft) || (original ? isBookItem(original) : this.filter === "book"));
    const item: MindItem = {
      ...this.draft,
      title: title.slice(0, 180),
      topic: this.draft.topic.trim().slice(0, 80) || "Sem assunto",
      tags: book ? ensureBookTag(this.draft.tags) : this.draft.tags,
      description: this.draft.description.slice(0, 3000),
      content: this.draft.content.slice(0, 250000),
      updatedAt: Date.now(),
    };
    this.busy = true;
    this.clearMessages();
    try {
      let cleanupPending = false;
      if (mindCloudEnabled()) cleanupPending = await saveCloudMindItem(item);
      else await saveMindItem(item);
      await this.reload();
      this.selectedId = item.id;
      this.editing = false;
      this.draft = null;
      this.notice = mindCloudEnabled()
        ? cleanupPending ? "Item publicado; o PDF anterior ainda precisa de limpeza." : "Alterações publicadas na biblioteca 2T."
        : item.kind === "note" ? "Nota salva neste navegador." : "Documento atualizado neste navegador.";
    } catch (e) { this.error = this.message(e); }
    finally { this.busy = false; }
  }

  private async uploadPdfs(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const selectedFiles = [...(input.files ?? [])];
    const folderUpload = input.id === "mind-book-folder-input";
    const files = folderUpload
      ? selectedFiles.filter(file => file.type === "application/pdf" || /\\.pdf$/i.test(file.name))
      : selectedFiles;
    const ignoredNonPdf = selectedFiles.length - files.length;
    input.value = "";
    if (!this.libraryAvailable || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    if (!files.length) {
      if (folderUpload) {
        this.clearMessages();
        this.notice = selectedFiles.length
          ? "Nenhum PDF encontrado na pasta selecionada; os outros arquivos foram ignorados."
          : "Nenhum PDF encontrado na pasta selecionada.";
      }
      return;
    }
    this.busy = true;
    this.clearMessages();
    let imported = 0;
    let cleanupPending = false;
    let cleanupReviewPending = false;
    const rejected: string[] = [];
    const failed: string[] = [];
    const summarizeNames = (names: string[]) =>
      names.slice(0, 3).join(", ") + (names.length > 3 ? " e mais " + (names.length - 3) : "");
    const skippedFilesMessage = ignoredNonPdf === 1
      ? "1 arquivo que não é PDF foi ignorado."
      : ignoredNonPdf + " arquivos que não são PDF foram ignorados.";
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const fileLabel = folderUpload
          ? (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
          : file.name;
        this.notice = (this.filter === "book" ? "Processando livros " : "Processando PDFs ") +
          (index + 1) + " de " + files.length + ": " + fileLabel;
        await this.updateComplete;
        let validPdf = false;
        try { validPdf = await checkedPdf(file); } catch { validPdf = false; }
        if (!validPdf) {
          rejected.push(fileLabel);
          continue;
        }
        const now = Date.now();
        const item: MindItem = {
          id: crypto.randomUUID(), kind: "pdf", title: file.name.replace(/\.pdf$/i, "").slice(0, 180),
          topic: this.topic === "all" ? "Sem assunto" : this.topic, tags: this.filter === "book" ? [BOOK_TAG] : [], description: "", content: "",
          createdAt: now, updatedAt: now, favorite: false,
          fileName: file.name.slice(0, 180), fileSize: file.size, file,
        };
        try {
          if (mindCloudEnabled()) cleanupPending = (await saveCloudMindItem(item)) || cleanupPending;
          else await saveMindItem(item);
          this.selectedId = item.id;
          imported += 1;
        } catch (error) {
          if (this.message(error).includes("O upload foi preservado porque não foi possível confirmar com segurança")) {
            cleanupReviewPending = true;
          }
          failed.push(fileLabel);
        }
      }
      if (imported || failed.length) await this.reload();
      if (imported) {
        const itemLabel = this.filter === "book"
          ? imported === 1 ? "livro" : "livros"
          : imported === 1 ? "PDF" : "PDFs";
        const verb = imported === 1
          ? mindCloudEnabled() ? "publicado" : "armazenado"
          : mindCloudEnabled() ? "publicados" : "armazenados";
        this.notice = imported + " " + itemLabel + " " + verb + " " +
          (mindCloudEnabled() ? "na biblioteca 2T." : "localmente.");
        if (cleanupPending) this.notice += " Um arquivo anterior ainda precisa de limpeza.";
      } else this.notice = "";
      if (ignoredNonPdf) this.notice += (this.notice ? " " : "Nenhum PDF foi importado. ") + skippedFilesMessage;
      const issues: string[] = [];
      if (rejected.length) issues.push(
        "Arquivos ignorados (PDF inválido ou acima de 25 MB): " + summarizeNames(rejected) + ".",
      );
      if (failed.length) issues.push(
        "Não foi possível confirmar o envio de: " + summarizeNames(failed) +
          ". Confira a biblioteca antes de reenviar.",
      );
      if (cleanupReviewPending) issues.push(
        "Um upload foi preservado no Storage porque não foi possível confirmar o vínculo; revise a biblioteca antes de tentar novamente.",
      );
      if (issues.length) this.error = issues.join(" ");
    } catch (e) {
      this.error = this.message(e) + (mindCloudEnabled()
        ? " Confira a biblioteca antes de reenviar arquivos."
        : " Verifique o espaço livre e exporte um backup.");
    }
    finally { this.busy = false; }
  }
  private async toggleFavorite() {
    if (!this.libraryAvailable || !this.selected || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    this.busy = true;
    try {
      const updated = { ...this.selected, file: mindCloudEnabled() ? undefined : this.selected.file, favorite: !this.selected.favorite, updatedAt: Date.now() };
      if (mindCloudEnabled()) await saveCloudMindItem(updated);
      else await saveMindItem(updated);
      await this.reload();
    } catch (e) { this.error = this.message(e); }
    finally { this.busy = false; }
  }

  private async removeSelected() {
    if (!this.libraryAvailable || !this.selected || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    if (!window.confirm(mindCloudEnabled()
      ? "Excluir da biblioteca pública em todos os dispositivos? Faça backup antes de continuar."
      : "Excluir este item do 2T Obsidian neste navegador? Esta ação não poderá ser desfeita sem backup.")) return;
    this.busy = true;
    this.clearMessages();
    try {
      const cleanupPending = mindCloudEnabled() ? await deleteCloudMindItem(this.selected) : false;
      if (!mindCloudEnabled()) await deleteMindItem(this.selected.id);
      this.selectedId = null;
      await this.reload();
      this.notice = mindCloudEnabled()
        ? cleanupPending ? "Item removido; o arquivo público ficou pendente de limpeza." : "Item removido da biblioteca pública."
        : "Item excluído deste navegador.";
    } catch (e) { this.error = this.message(e); }
    finally { this.busy = false; }
  }

  private async fileAction(download: boolean) {
    const item = this.selected;
    if (!this.libraryAvailable || !item || this.busy) return;
    if (mindCloudEnabled() && item.storagePath && !download) {
      window.open(publicMindPdfUrl(item.storagePath), "_blank", "noopener,noreferrer");
      return;
    }
    this.busy = true;
    this.clearMessages();
    try {
      const file = mindCloudEnabled() ? await downloadPublicCloudPdf(item) : item.file;
      if (!file) throw new Error("O PDF não está disponível para esta ação.");
      const url = URL.createObjectURL(file);
      if (download) {
        const a = document.createElement("a");
        a.href = url; a.download = safeMindPdfFileName(item.fileName || item.title + ".pdf");
        document.body.append(a); a.click(); a.remove();
        this.notice = "Download iniciado.";
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { this.error = this.message(e); }
    finally { this.busy = false; }
  }

  private closeManageMenu() { this.querySelector<HTMLDetailsElement>(".mind-backup")?.removeAttribute("open"); }

  private async backup() {
    if (!this.libraryAvailable || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    this.busy = true; this.clearMessages();
    try {
      const allItems = mindCloudEnabled()
        ? await Promise.all(this.items.map(async item => item.kind === "pdf"
            ? { ...item, file: await downloadCloudPdf(item) } : item))
        : this.items;
      const blob = await createMindBackup(allItems);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "2t-obsidian-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.append(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      this.notice = "Backup gerado com notas e PDFs. Guarde o arquivo em local seguro.";
    } catch (e) { this.error = this.message(e); }
    finally { this.busy = false; }
  }

  private async restore(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!this.libraryAvailable || !file || this.busy || (mindCloudEnabled() && !this.authenticated)) return;
    if (!window.confirm("Importar e mesclar os itens do backup com esta biblioteca? IDs repetidos serão atualizados.")) return;
    this.busy = true; this.clearMessages();
    let restored = 0;
    let cleanupPending = false;
    try {
      const imported = mindCloudEnabled() ? await parseMindBackup(file) : await restoreMindBackup(file);
      if (mindCloudEnabled()) {
        for (const item of imported) {
          cleanupPending = (await saveCloudMindItem(item)) || cleanupPending;
          restored += 1;
        }
      } else {
        restored = imported.length;
      }
      await this.reload();
      this.topic = "all"; this.filter = "all"; this.query = "";
      this.selectedId = imported[0]?.id ?? null;
      this.notice = imported.length + (mindCloudEnabled()
        ? cleanupPending ? " itens restaurados; um PDF anterior ficou pendente de limpeza." : " itens restaurados na biblioteca pública."
        : " itens restaurados neste navegador.");
    } catch (e) {
      if (mindCloudEnabled() && restored) await this.reload();
      this.error = this.message(e) + (mindCloudEnabled() && restored ? " " + restored + " itens foram restaurados; reimportar o mesmo backup atualiza os IDs sem duplicá-los." : "");
    }
    finally { this.busy = false; }
  }

  private async migrateLocal() {
    if (!this.libraryAvailable || this.busy || !this.authenticated || !mindCloudEnabled()) return;
    if (!window.confirm("Copiar os registros deste navegador para a nuvem? Os originais continuarão salvos localmente.")) return;
    this.busy = true; this.clearMessages();
    let copied = 0, skipped = 0, cleanupPending = false;
    try {
      const localItems = await listMindItems();
      const remoteIds = new Set(this.items.map(item => item.id));
      for (const item of localItems) {
        if (remoteIds.has(item.id)) { skipped++; continue; }
        cleanupPending = (await saveCloudMindItem(item)) || cleanupPending;
        copied++;
      }
      await this.reload();
      this.notice = copied + " itens publicados, " + skipped + " já existentes. Os originais locais foram preservados." +
        (cleanupPending ? " Um PDF anterior ficou pendente de limpeza." : "");
    } catch (e) {
      await this.reload();
      this.error = this.message(e) + " " + copied + " registros copiados. Os originais locais permanecem intactos.";
    } finally { this.busy = false; }
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : "O navegador não conseguiu concluir a operação.";
  }

  private revealReaderOnSmallScreens() {
    if (!window.matchMedia("(max-width: 700px)").matches) return;
    void this.updateComplete.then(() =>
      this.querySelector<HTMLElement>(".mind-inspector")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  private togglePdfPreview(item: MindItem) {
    if (this.pdfInlineId === item.id && this.pdfFrameStatus !== "error") {
      this.pdfPreviewGeneration += 1;
      this.pdfInlineId = null;
      this.pdfExpanded = false;
      this.bookPdfBlob = null;
      return;
    }
    void this.preparePdfPreview(item);
  }

  private async ensureBookReader() {
    if (customElements.get("mind-book-reader")) return;
    if (!this.bookReaderLoad) {
      const moduleUrl = new URL("/book-reader.js", window.location.origin).href;
      this.bookReaderLoad = import(moduleUrl).then(() => {
        if (!customElements.get("mind-book-reader")) throw new Error("Leitor de livros indisponível.");
      }).catch(error => {
        this.bookReaderLoad = null;
        throw error;
      });
    }
    await this.bookReaderLoad;
  }

  private usesBookReader(item: MindItem) {
    return this.filter === "book" && isBookItem(item);
  }

  private async preparePdfPreview(item: MindItem) {
    const generation = ++this.pdfPreviewGeneration;
    this.pdfInlineId = item.id;
    this.pdfExpanded = false;
    this.pdfFrameStatus = "loading";
    this.pdfFrameError = "";
    this.bookPdfBlob = null;
    try {
      if (this.usesBookReader(item)) {
        const pdf = mindCloudEnabled() ? await downloadPublicCloudPdf(item) : item.file;
        if (!pdf) throw new Error("O arquivo PDF deste livro não está disponível neste navegador.");
        await this.ensureBookReader();
        if (!this.active || generation !== this.pdfPreviewGeneration) return;
        this.bookPdfBlob = pdf;
        this.pdfExpanded = true;
      } else if (mindCloudEnabled()) {
        await checkPublicCloudPdf(item);
      }
      if (!this.active || generation !== this.pdfPreviewGeneration) return;
      this.pdfFrameStatus = "ready";
    } catch (error) {
      if (!this.active || generation !== this.pdfPreviewGeneration) return;
      this.pdfFrameError = this.message(error);
      this.pdfFrameStatus = "error";
    }
  }

  private itemButton(item: MindItem) {
    const book = isBookItem(item);
    const subtitle = book
      ? `Livro${item.topic === "Sem assunto" ? "" : " · " + item.topic}`
      : item.topic === "Sem assunto"
        ? (item.kind === "pdf" ? "PDF" : "Nota")
        : item.topic;
    return html`<button class="mind-item ${this.selectedId === item.id && !this.editing ? "is-selected" : ""}"
      type="button" aria-pressed=${this.selectedId === item.id && !this.editing}
      @click=${() => {
        this.selectedId = item.id; this.editing = false; this.draft = null;
        this.pdfPreviewGeneration += 1;
        this.pdfInlineId = null;
        this.pdfExpanded = false;
        this.bookPdfBlob = null;
        if (mindCloudEnabled() && item.kind === "pdf" && item.storagePath) void this.preparePdfPreview(item);
        this.clearMessages();
        this.revealReaderOnSmallScreens();
      }}>
      <span class="mind-item-symbol ${book ? "mind-item-symbol--book" : ""}" aria-hidden="true">${book ? "LIVRO" : item.kind === "pdf" ? "PDF" : "✎"}</span>
      <span class="mind-item-main"><strong>${item.title}</strong><span>${subtitle}${item.favorite ? " · ★" : ""}</span></span>
    </button>`;
  }

  private editor() {
    if (!this.draft) return nothing;
    const d = this.draft;
    const documentType = d.kind === "pdf"
      ? (isBookItem(d) ? "LIVRO · PDF" : "DOCUMENTO PDF")
      : "NOTA";
    return html`<form class="mind-editor" @submit=${this.saveDraft}>
      <div class="mind-detail-heading"><div><small>${documentType}</small><h2>${this.items.some(x => x.id === d.id) ? "Editar item" : "Nova nota"}</h2></div></div>
      <label>Título<input name="title" maxlength="180" required .value=${d.title} @input=${(e: Event) => this.setDraft("title", (e.target as HTMLInputElement).value)} /></label>
      <label>Assunto<input name="topic" maxlength="80" placeholder="Ex.: Investimentos" .value=${d.topic} @input=${(e: Event) => this.setDraft("topic", (e.target as HTMLInputElement).value)} /></label>
      <label>Etiquetas <span>(separe por vírgula)</span><input name="tags" maxlength="600" placeholder="2027, ações, estudo" .value=${d.tags.join(", ")} @change=${this.tagsInput} /></label>
      <label>Descrição <span>(opcional)</span><textarea name="description" rows="3" maxlength="3000" .value=${d.description} @input=${(e: Event) => this.setDraft("description", (e.target as HTMLTextAreaElement).value)}></textarea></label>
      ${d.kind === "note" ? html`<label>Conteúdo<textarea class="mind-note-content" name="content" rows="11" maxlength="250000" placeholder="Registre suas análises, referências e ideias…" .value=${d.content} @input=${(e: Event) => this.setDraft("content", (e.target as HTMLTextAreaElement).value)}></textarea></label>` : nothing}
      <div class="mind-actions"><button class="mind-primary" type="submit" ?disabled=${this.busy}>Salvar</button><button type="button" @click=${this.cancelEdit}>Cancelar</button></div>
    </form>`;
  }

  private detail(item: MindItem) {
    const book = isBookItem(item);
    const bookReader = this.usesBookReader(item);
    return html`<div class="mind-detail">
      <div class="mind-detail-heading">
        <div class="mind-detail-title">
          <small>${item.kind === "pdf" ? (book ? "LIVRO · PDF · " : "PDF · ") + displayFileSize(item.fileSize || 0) : "NOTA"}</small>
          <h2>${item.title}</h2>
          <p>${item.topic === "Sem assunto" ? "" : item.topic + " · "}Atualizado em ${new Date(item.updatedAt).toLocaleDateString("pt-BR")}</p>
        </div>
        ${(this.libraryAvailable && (!mindCloudEnabled() || this.authenticated)) ? html`<div class="mind-detail-footer" role="group" aria-label="Ações do item">
          <button type="button" @click=${this.editSelected}>Editar</button>
          <button type="button" @click=${this.toggleFavorite} ?disabled=${this.busy} aria-label=${item.favorite ? "Remover favorito" : "Favoritar"} title=${item.favorite ? "Remover favorito" : "Favoritar"}>${item.favorite ? "★" : "☆"}</button>
          <button type="button" class="mind-danger" @click=${this.removeSelected} ?disabled=${this.busy}>Excluir</button>
        </div>` : nothing}
      </div>
      ${item.tags.length ? html`<div class="mind-tags">${item.tags.map(tag => html`<span>#${tag}</span>`)}</div>` : nothing}
      ${item.description ? html`<p class="mind-description">${item.description}</p>` : nothing}
      ${item.kind === "pdf" ? html`<div class="mind-actions mind-pdf-actions">
          ${mindCloudEnabled() && item.storagePath ? html`
            <a class="mind-pdf-external" href=${publicMindPdfUrl(item.storagePath)} target="_blank" rel="noopener noreferrer">Abrir no navegador ↗</a>
            <button class="mind-pdf-external" type="button" @click=${() => this.fileAction(true)} ?disabled=${this.busy}>Baixar PDF</button>`
            : html`<button class="mind-primary" type="button" ?disabled=${!item.file} @click=${() => this.fileAction(false)}>Abrir PDF</button>
              <button type="button" ?disabled=${!item.file} @click=${() => this.fileAction(true)}>Baixar arquivo</button>`}
          ${this.pdfInlineId === item.id ? html`<button class="mind-pdf-external mind-pdf-expand" type="button" aria-pressed=${this.pdfExpanded} @click=${() => this.pdfExpanded = !this.pdfExpanded}>${this.pdfExpanded ? "Voltar à biblioteca" : "Expandir leitura"}</button>` : nothing}
          ${(bookReader || mindCloudEnabled() && !!item.storagePath) ? html`<button class="mind-preview-toggle" type="button" @click=${() => this.togglePdfPreview(item)}>${this.pdfInlineId === item.id ? this.pdfFrameStatus === "error" ? "Tentar novamente" : bookReader ? "Fechar leitura" : "Fechar visualização" : bookReader ? "Ler como livro" : "Visualizar PDF"}</button>` : nothing}
        </div>
        ${this.pdfInlineId === item.id ? html`<div class="mind-pdf-embed ${bookReader ? "mind-book-embed" : ""}">
          ${this.pdfFrameStatus === "loading" ? html`<p role="status" aria-live="polite">${bookReader ? "Preparando a leitura do livro…" : "Verificando o arquivo PDF…"}</p>`
            : this.pdfFrameStatus === "error" ? html`<p class="mind-error" role="alert">${this.pdfFrameError}${mindCloudEnabled() ? html` Use “Abrir no navegador” para tentar novamente.` : nothing}</p>`
              : bookReader && this.bookPdfBlob ? html`<mind-book-reader .pdfBlob=${this.bookPdfBlob} .bookTitle=${item.title}></mind-book-reader>`
                : !bookReader && mindCloudEnabled() && item.storagePath ? html`<iframe title="Prévia do PDF" src=${publicMindPdfUrl(item.storagePath)} loading="lazy" @load=${() => this.pdfFrameStatus = "loaded"} @error=${() => { this.pdfFrameStatus = "error"; this.pdfFrameError = "Não foi possível carregar a prévia."; }}></iframe>
                  <p role="status" aria-live="polite">${this.pdfFrameStatus === "loaded" ? "Documento aberto. Use os controles do visualizador para navegar e ajustar o zoom; se não aparecer, abra em outra aba." : "Abrindo o visualizador de PDF…"}</p>` : nothing}
        </div>` : nothing}`
       : html`<div class="mind-note-view">${item.content || "Esta nota ainda não possui conteúdo."}</div>`}
    </div>`;
  }

  private renderAdminLogin() {
    if (!mindCloudEnabled() || !this.loginVisible || this.authenticated) return nothing;
    return html`<section class="mind-admin-login" aria-label="Login do administrador">
      <div><p class="mind-eyebrow">ADMINISTRAÇÃO</p><h2>Entrar para editar</h2><p>Qualquer pessoa pode consultar a biblioteca. Apenas o administrador pode publicar ou alterar conteúdo.</p></div>
      <form class="mind-login-form" @submit=${this.login}>
        <label>E-mail<input type="email" autocomplete="username" required .value=${this.loginEmail} @input=${(e: Event) => this.loginEmail = (e.target as HTMLInputElement).value} /></label>
        <label>Senha<input type="password" autocomplete="current-password" required .value=${this.loginPassword} @input=${(e: Event) => this.loginPassword = (e.target as HTMLInputElement).value} /></label>
        <div class="mind-actions"><button class="mind-primary" type="submit" ?disabled=${this.authBusy}>Entrar</button><button type="button" @click=${() => { this.loginVisible = false; this.pendingAdminAction = null; this.loginPassword = ""; this.clearMessages(); }}>Cancelar</button></div>
        <small>Cadastro público indisponível.</small>
      </form>
    </section>`;
  }

  render() {
    const visible = this.visible;
    const bookCount = this.items.filter(isBookItem).length;
    const documentCount = this.items.filter(item => item.kind === "pdf" && !isBookItem(item)).length;
    const emptyTitle = this.filter === "book"
      ? bookCount ? "Nenhum resultado" : "Nenhum livro ainda"
      : this.filter === "pdf"
        ? documentCount ? "Nenhum resultado" : "Nenhum documento ainda"
        : this.items.length ? "Nenhum resultado" : "Acervo vazio";
    const emptyDescription = this.filter === "book" && bookCount === 0
      ? "Adicione um ou vários PDFs; cada arquivo será identificado como um livro automaticamente."
      : this.filter === "pdf" && documentCount === 0
        ? bookCount ? "Os livros aparecem somente na coleção Livros." : "Adicione um PDF para começar."
        : this.items.length ? "Experimente outro filtro ou pesquisa." : "Os documentos publicados aparecerão aqui.";
    return html`<section class="mind-page" aria-labelledby="mind-title">
      <header class="mind-header">
        <div class="mind-heading"><span class="mind-mark">${obsidianMark}</span><div><p class="mind-eyebrow">2T / BIBLIOTECA PESSOAL</p><h1 id="mind-title">2T Obsidian</h1><p class="mind-tagline">Notas e documentos, organizados para leitura.</p></div></div>
        ${this.libraryAvailable ? html`<div class="mind-header-actions">
          ${this.filter !== "book" ? html`<button class="mind-primary" type="button" @click=${this.startNote} ?disabled=${this.busy}>+ Nova nota</button>` : nothing}
          <button type="button" @click=${() => { if (this.requireAdmin("pdf")) this.querySelector<HTMLInputElement>("#mind-pdf-input")?.click(); }} ?disabled=${this.busy}>${this.filter === "book" ? "Adicionar livros em PDF" : "Adicionar PDF"}</button>
          ${this.filter === "book" ? html`<button type="button" @click=${() => { if (this.requireAdmin("book-folder")) this.querySelector<HTMLInputElement>("#mind-book-folder-input")?.click(); }} ?disabled=${this.busy}>Adicionar pasta de livros</button>` : nothing}
          ${mindCloudEnabled() ? (this.authenticated ? html`<button class="mind-logout-button" type="button" @click=${this.logout} ?disabled=${this.busy || this.authBusy} title="Encerrar sessão do 2T Obsidian">Sair da conta</button>` : html`<button type="button" @click=${() => { this.pendingAdminAction = null; this.loginVisible = !this.loginVisible; }}>Login do administrador</button>`) : nothing}
          <input id="mind-pdf-input" type="file" accept=".pdf,application/pdf" multiple hidden @change=${this.uploadPdfs} />
          <input id="mind-book-folder-input" type="file" accept=".pdf,application/pdf" multiple webkitdirectory hidden @change=${this.uploadPdfs} />
        </div>` : nothing}
      </header>
      ${mindCloudEnabled() ? html`<div class="mind-local-warning" role="note"><span class="mind-storage-dot" aria-hidden="true"></span><span><strong>2T Obsidian público</strong> · Leitura livre, edição restrita</span><details><summary>Sobre os dados</summary><p>Notas e PDFs desta biblioteca são públicos e podem ser acessados por qualquer pessoa, inclusive por links diretos. Somente o administrador autenticado pode publicar, editar e excluir. Faça backups regulares. Dados locais antigos não são publicados automaticamente.</p></details></div>` : mindLocalModeEnabled() ?
        html`<div class="mind-local-warning" role="note"><span class="mind-storage-dot" aria-hidden="true"></span><span><strong>2T Obsidian local</strong> · Arquivos somente neste navegador</span><details><summary>Sobre os dados</summary><p>Notas e PDFs ficam somente neste navegador e perfil, sem sincronização nem criptografia. Podem desaparecer se os dados do navegador forem apagados. Faça backups e evite dispositivos compartilhados.</p></details></div>` :
        html`<div class="mind-local-warning" role="status"><span><strong>Biblioteca indisponível</strong> · A configuração pública não está disponível neste deployment.</span></div>`}
      ${this.renderAdminLogin()}
      ${this.notice ? html`<p class="mind-notice" role="status">${this.notice}</p>` : nothing}
      ${this.error ? html`<p class="mind-error" role="alert">${this.error}</p>` : nothing}
      <div class="mind-workspace ${this.pdfExpanded ? "mind-workspace--pdf-expanded" : ""}">
        ${this.libraryAvailable ? html`
        <aside class="mind-facets" aria-label="Navegação do 2T Obsidian">
          <div class="mind-facet-title sr-only">Explorar</div>
          <div class="mind-filter-tabs" role="group" aria-label="Filtrar por tipo ou coleção">
            ${([["all", "Tudo"], ["pdf", "Documentos"], ["book", "Livros"], ["note", "Notas"], ["favorite", "Favoritos"]] as const).map(([id, label]) => html`<button type="button" class=${this.filter === id ? "is-active" : ""} aria-pressed=${this.filter === id} @click=${() => {
              this.filter = id;
              const selected = this.selected;
              if (id === "book" && selected && isBookItem(selected) &&
                  !(this.pdfInlineId === selected.id && (this.bookPdfBlob || this.pdfFrameStatus === "loading"))) {
                void this.preparePdfPreview(selected);
              }
            }}>${label}</button>`)}
          </div>
          <label class="mind-topic-filter"><span class="sr-only">Filtrar por assunto</span>
            <select aria-label="Filtrar por assunto" .value=${this.topic} @change=${(e: Event) => { this.topic = (e.target as HTMLSelectElement).value; }}>
              <option value="all">Todos os assuntos</option>
              ${this.topics.map(([topic, count]) => html`<option value=${topic}>${topic} (${count})</option>`)}
            </select>
          </label>
          ${(!mindCloudEnabled() || this.authenticated) ? html`<details class="mind-backup">
            <summary>Gerenciar</summary>
            <div class="mind-backup-menu">
              ${mindCloudEnabled() ? html`<button type="button" @click=${() => { this.closeManageMenu(); void this.migrateLocal(); }} ?disabled=${this.busy}>Migrar dados deste navegador</button>` : nothing}
              <button type="button" @click=${() => { this.closeManageMenu(); void this.backup(); }} ?disabled=${this.busy}>Exportar backup</button>
              <button type="button" @click=${() => { this.closeManageMenu(); this.querySelector<HTMLInputElement>("#mind-backup-input")?.click(); }} ?disabled=${this.busy}>Restaurar backup</button>
              <input id="mind-backup-input" type="file" accept=".json,application/json" hidden @change=${this.restore} />
              <p>O backup inclui PDFs e não é criptografado.</p>
            </div>
          </details>` : nothing}
        </aside>
        <div class="mind-list">
          <div class="mind-list-header"><h2>${this.filter === "book" ? "Livros" : "Acervo"} <span>${visible.length}</span></h2>
            <label class="mind-search"><span class="sr-only">Pesquisar no acervo</span><input type="search" placeholder="Buscar no acervo…" aria-label="Pesquisar no acervo" .value=${this.query} @input=${(e: Event) => this.query = (e.target as HTMLInputElement).value} /></label>
          </div>
          ${!this.ready ? html`<p class="mind-list-empty">Carregando acervo…</p>` :
            visible.length ? html`<div class="mind-items">${visible.map(item => this.itemButton(item))}</div>` :
            html`<div class="mind-list-empty"><span aria-hidden="true">◎</span><strong>${emptyTitle}</strong><p>${emptyDescription}</p></div>`}
          <p class="mind-file-limit">PDFs de até ${displayFileSize(MAX_MIND_PDF_BYTES)} por arquivo. ${mindCloudEnabled() ? "Biblioteca pública sincronizada." : "A capacidade total depende do navegador."}</p>
        </div>
        <div class="mind-inspector" aria-label="Detalhes e editor" id="mind-reader">
          ${this.editing ? this.editor() : this.selected ? this.detail(this.selected) : html`<div class="mind-unselected">${obsidianMark}<h2>Seu espaço de leitura</h2><p>Selecione uma nota ou documento para começar.</p></div>`}
        </div>
        ` : html`<div class="mind-unavailable" role="status"><h2>A biblioteca compartilhada não está configurada</h2><p>Os dados deste navegador não serão tratados como conteúdo publicado.</p></div>`}
      </div>
    </section>`;
  }
}
