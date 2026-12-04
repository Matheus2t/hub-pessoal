import {
  GlobalWorkerOptions, getDocument,
  type PDFDocumentLoadingTask, type PDFDocumentProxy, type RenderTask,
} from "pdfjs-dist";

type Turn = "next" | "previous";
const MAX_PDF_BYTES = 25 * 1024 * 1024;
const TURN_DURATION = 640;

GlobalWorkerOptions.workerSrc = new URL("/pdf.worker.min.mjs", window.location.origin).href;

class MindBookReader extends HTMLElement {
  private readonly root: ShadowRoot;
  private source: Blob | null = null;
  private bookName = "Livro";
  private loadingTask: PDFDocumentLoadingTask | null = null;
  private document: PDFDocumentProxy | null = null;
  private renderTasks: RenderTask[] = [];
  private generation = 0;
  private renderGeneration = 0;
  private spreadStart = 0;
  private turning = false;
  private resizeObserver: ResizeObserver;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    this.root.innerHTML = '<style>' + this.styles() + '</style>' +
      '<section class="reader" aria-label="Leitor de livros">' +
        '<header class="toolbar">' +
          '<button type="button" data-action="previous" aria-label="Página anterior">←</button>' +
          '<div class="book-heading"><strong class="book-title"></strong><span class="page-status" role="status" aria-live="polite">Preparando leitura…</span></div>' +
          '<button type="button" data-action="next" aria-label="Próxima página">→</button>' +
        '</header>' +
        '<div class="book-stage" tabindex="0" aria-label="Páginas do livro">' +
          '<div class="spread">' +
            '<div class="page page-left"><canvas id="page-left" aria-hidden="true"></canvas><span class="page-number"></span><span class="sr-only page-accessible-text"></span></div>' +
            '<div class="page page-right"><canvas id="page-right" aria-hidden="true"></canvas><span class="page-number"></span><span class="sr-only page-accessible-text"></span></div>' +
          '</div>' +
          '<div class="turn-leaf" hidden aria-hidden="true">' +
            '<div class="turn-face turn-front"><canvas id="turn-front"></canvas></div>' +
            '<div class="turn-face turn-back"><canvas id="turn-back"></canvas></div>' +
          '</div>' +
        '</div>' +
        '<p class="reader-hint">Use as setas, os botões ou clique nas páginas para avançar.</p>' +
        '<p class="reader-error" role="alert" hidden></p>' +
      '</section>';

    this.root.addEventListener("click", event => {
      const target = event.target as HTMLElement;
      const button = target.closest<HTMLButtonElement>("button[data-action]");
      if (button?.dataset.action === "previous") void this.turn("previous");
      else if (button?.dataset.action === "next") void this.turn("next");
      else if (target.closest(".page-left")) void this.turn("previous");
      else if (target.closest(".page-right")) void this.turn("next");
    });
    this.root.addEventListener("keydown", event => {
      const key = event as KeyboardEvent;
      if (key.key === "ArrowRight") {
        key.preventDefault();
        void this.turn("next");
      } else if (key.key === "ArrowLeft") {
        key.preventDefault();
        void this.turn("previous");
      }
    });

    this.resizeObserver = new ResizeObserver(() => {
      if (this.document && !this.turning) void this.drawSpread(this.generation);
    });
  }

  connectedCallback() {
    this.tabIndex = 0;
    this.resizeObserver.observe(this);
    if (this.source) void this.openDocument();
    this.updateTitle();
  }

  disconnectedCallback() {
    this.generation += 1;
    this.resizeObserver.disconnect();
    this.cancelRenders();
    const loading = this.loadingTask;
    this.loadingTask = null;
    this.document = null;
    if (loading) void loading.destroy().catch(() => undefined);
  }

  set pdfBlob(value: Blob | null) {
    if (this.source === value) return;
    this.source = value;
    if (this.isConnected) void this.openDocument();
  }

  get pdfBlob() {
    return this.source;
  }

  set bookTitle(value: string) {
    this.bookName = value;
    this.updateTitle();
  }

  get bookTitle() {
    return this.bookName;
  }

  private async openDocument() {
    const generation = ++this.generation;
    this.cancelRenders();
    const oldLoading = this.loadingTask;
    this.loadingTask = null;
    this.document = null;
    this.turning = false;
    const oldLeaf = this.root.querySelector<HTMLElement>(".turn-leaf");
    if (oldLeaf) oldLeaf.hidden = true;
    if (oldLoading) void oldLoading.destroy().catch(() => undefined);

    this.spreadStart = 0;
    this.showError("");
    this.setStatus("Preparando leitura…");
    const blob = this.source;
    if (!blob) {
      this.showError("Este livro não está disponível para leitura.");
      return;
    }
    if (blob.size < 5 || blob.size > MAX_PDF_BYTES ||
        await blob.slice(0, 5).text() !== "%PDF-") {
      this.showError("O arquivo não passou pela validação de PDF.");
      return;
    }

    try {
      const data = new Uint8Array(await blob.arrayBuffer());
      if (generation !== this.generation) return;
      const task = getDocument({
        data, enableXfa: false, stopAtErrors: true,
        maxImageSize: 20_000_000, canvasMaxAreaInBytes: 32 * 1024 * 1024,
      });
      this.loadingTask = task;
      const document = await task.promise;
      if (generation !== this.generation) {
        await task.destroy();
        return;
      }
      this.document = document;
      this.spreadStart = 0;
      await this.drawSpread(generation);
    } catch {
      if (generation === this.generation) {
        this.showError("Não foi possível renderizar este PDF. Você ainda pode abri-lo no navegador.");
      }
    }
  }

  private pageNumbers(start: number) {
    if (!this.document) return { left: 0, right: 0 };
    return start === 0
      ? { left: 0, right: 1 }
      : { left: start + 1, right: start + 2 };
  }

  private hasNext() {
    if (!this.document) return false;
    return this.spreadStart === 0
      ? this.document.numPages > 1
      : this.spreadStart + 2 < this.document.numPages;
  }

  private async drawSpread(generation: number) {
    const document = this.document;
    if (!document || generation !== this.generation) return;
    const renderGeneration = ++this.renderGeneration;
    this.cancelRenders();
    const pages = this.pageNumbers(this.spreadStart);
    const left = this.root.querySelector<HTMLCanvasElement>("#page-left");
    const right = this.root.querySelector<HTMLCanvasElement>("#page-right");
    if (!left || !right) return;
    this.updatePageLabels(pages.left, pages.right, document.numPages);
    try {
      await Promise.all([
        this.paintPage(document, pages.left, left),
        this.paintPage(document, pages.right, right),
      ]);
      if (generation !== this.generation || renderGeneration !== this.renderGeneration) return;
      this.setStatus(this.spreadLabel(pages.left, pages.right, document.numPages));
      this.updateControls();
      this.showError("");
    } catch {
      if (generation === this.generation && renderGeneration === this.renderGeneration) {
        this.showError("Uma página deste PDF não pôde ser exibida.");
      }
    }
  }

  private async paintPage(document: PDFDocumentProxy, pageNumber: number, canvas: HTMLCanvasElement) {
    const wrapper = canvas.parentElement as HTMLElement;
    const numberLabel = wrapper.querySelector<HTMLElement>(".page-number");
    if (!pageNumber || pageNumber > document.numPages) {
      canvas.width = 1;
      canvas.height = 1;
      canvas.style.width = "1px";
      canvas.style.height = "1px";
      wrapper.classList.add("is-empty");
      if (numberLabel) numberLabel.textContent = "";
      const accessibleText = wrapper.querySelector<HTMLElement>(".page-accessible-text");
      if (accessibleText) accessibleText.textContent = "";
      return;
    }
    wrapper.classList.remove("is-empty");
    const page = await document.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const stage = this.root.querySelector<HTMLElement>(".book-stage");
    const bounds = stage?.getBoundingClientRect();
    const pageWidth = Math.max(100, ((bounds?.width ?? 800) - 28) / 2);
    const pageHeight = Math.max(180, (bounds?.height ?? 620) - 18);
    const scale = Math.min(pageWidth / base.width, pageHeight / base.height, 1.65);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: scale * pixelRatio });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.width = (viewport.width / pixelRatio) + "px";
    canvas.style.height = (viewport.height / pixelRatio) + "px";
    canvas.setAttribute("aria-label", "Página " + pageNumber);
    if (numberLabel) numberLabel.textContent = String(pageNumber);
    const accessibleText = wrapper.querySelector<HTMLElement>(".page-accessible-text");
    if (accessibleText) {
      const text = await page.getTextContent();
      accessibleText.textContent = text.items
        .flatMap(item => "str" in item ? [item.str] : [])
        .join(" ").slice(0, 16000);
    }
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Canvas indisponível");
    const task = page.render({ canvas, canvasContext: context, viewport });
    this.renderTasks.push(task);
    try {
      await task.promise;
    } finally {
      this.renderTasks = this.renderTasks.filter(current => current !== task);
    }
  }

  private async turn(direction: Turn) {
    const document = this.document;
    if (!document || this.turning || (direction === "next" ? !this.hasNext() : this.spreadStart === 0)) return;
    const generation = this.generation;
    const targetStart = direction === "next"
      ? (this.spreadStart === 0 ? 1 : this.spreadStart + 2)
      : (this.spreadStart === 1 ? 0 : this.spreadStart - 2);
    const current = this.pageNumbers(this.spreadStart);
    const target = this.pageNumbers(targetStart);
    const frontNumber = direction === "next" ? current.right : current.left;
    const backNumber = direction === "next" ? target.left : target.right;
    const front = this.root.querySelector<HTMLCanvasElement>("#turn-front");
    const back = this.root.querySelector<HTMLCanvasElement>("#turn-back");
    const leaf = this.root.querySelector<HTMLElement>(".turn-leaf");
    if (!front || !back || !leaf || !backNumber) return;

    this.turning = true;
    this.updateControls();
    try {
      await Promise.all([
        this.paintPage(document, frontNumber, front),
        this.paintPage(document, backNumber, back),
      ]);
      if (generation !== this.generation) return;
      leaf.dataset.direction = direction;
      leaf.hidden = false;
      void leaf.offsetWidth;
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : TURN_DURATION;
      await this.wait(duration / 2);
      if (generation !== this.generation) return;
      this.spreadStart = targetStart;
      await this.drawSpread(generation);
      await this.wait(duration / 2);
      if (generation !== this.generation) return;
      leaf.hidden = true;
      this.turning = false;
      this.updateControls();
    } catch {
      if (generation === this.generation) {
        leaf.hidden = true;
        this.turning = false;
        this.updateControls();
        this.showError("Não foi possível virar a página deste PDF.");
      }
    }
  }

  private wait(milliseconds: number) {
    return new Promise<void>(resolve => window.setTimeout(resolve, milliseconds));
  }

  private spreadLabel(left: number, right: number, total: number) {
    if (!left) return "Capa · página 1 de " + total;
    if (right > total) return "Página " + left + " de " + total;
    return "Páginas " + left + "–" + right + " de " + total;
  }

  private updatePageLabels(left: number, right: number, total: number) {
    const stage = this.root.querySelector<HTMLElement>(".book-stage");
    if (stage) stage.setAttribute("aria-label", this.spreadLabel(left, right, total));
  }

  private updateControls() {
    const previous = this.root.querySelector<HTMLButtonElement>('[data-action="previous"]');
    const next = this.root.querySelector<HTMLButtonElement>('[data-action="next"]');
    if (previous) previous.disabled = this.turning || this.spreadStart === 0;
    if (next) next.disabled = this.turning || !this.hasNext();
  }

  private setStatus(message: string) {
    const status = this.root.querySelector<HTMLElement>(".page-status");
    if (status) status.textContent = message;
  }

  private showError(message: string) {
    const error = this.root.querySelector<HTMLElement>(".reader-error");
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
    if (message) this.setStatus("Leitura indisponível");
  }

  private updateTitle() {
    const title = this.root.querySelector<HTMLElement>(".book-title");
    if (title) title.textContent = this.bookName;
  }

  private cancelRenders() {
    for (const task of this.renderTasks) {
      try { task.cancel(); } catch { /* A completed page needs no cancellation. */ }
    }
    this.renderTasks = [];
  }

  private styles() {
    return ':host{display:block;min-width:0;color:var(--text,#161616);font-family:inherit}' +
      '.reader{display:grid;gap:10px;width:100%}' +
      '.toolbar{display:grid;grid-template-columns:42px minmax(0,1fr) 42px;align-items:center;gap:10px}' +
      '.toolbar button{display:grid;place-items:center;width:40px;height:40px;border:1px solid var(--line-soft,#d9d9d9);border-radius:50%;background:transparent;color:var(--secondary,#555);font:inherit;font-size:19px;cursor:pointer}' +
      '.toolbar button:hover:not(:disabled){background:var(--hover,#eee);color:var(--text,#111)}' +
      '.toolbar button:disabled{opacity:.4;cursor:default}' +
      '.toolbar button:focus-visible,.book-stage:focus-visible{outline:2px solid var(--focus,#777);outline-offset:3px}' +
      '.book-heading{display:grid;justify-items:center;gap:3px;min-width:0;text-align:center}' +
      '.book-title{max-width:100%;overflow:hidden;color:var(--text,#111);font-size:13px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}' +
      '.page-status{color:var(--muted,#777);font-size:11px;font-variant-numeric:tabular-nums}' +
      '.book-stage{position:relative;display:grid;align-items:center;width:100%;height:min(72vh,820px);min-height:410px;overflow:hidden;perspective:1800px;border:1px solid var(--line-soft,#ddd);border-radius:4px;background:var(--raised,#f2f2f2);box-shadow:0 12px 34px rgba(0,0,0,.08);touch-action:pan-y}' +
      '.spread{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:0;padding:14px 10px}' +
      '.page{position:relative;display:grid;place-items:center;min-width:0;height:100%;overflow:hidden;background:#f7f7f7;box-shadow:0 8px 19px rgba(0,0,0,.11)}' +
      '.page-left{border-radius:3px 0 0 3px;box-shadow:inset -12px 0 18px -17px #111,0 8px 19px rgba(0,0,0,.11)}' +
      '.page-right{border-radius:0 3px 3px 0;box-shadow:inset 12px 0 18px -17px #111,0 8px 19px rgba(0,0,0,.11)}' +
      '.page canvas{display:block;max-width:100%;max-height:100%;background:#fff}' +
      '.page-number{position:absolute;bottom:8px;color:#777;font:10px/1.2 ui-monospace,monospace}' +
      '.page-left .page-number{left:50%}.page-right .page-number{right:50%}' +
      '.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:normal;border:0}' +
      '.page.is-empty{visibility:hidden;box-shadow:none}' +
      '.turn-leaf{position:absolute;top:14px;bottom:14px;z-index:3;width:calc(50% - 10px);transform-style:preserve-3d;pointer-events:none}' +
      '.turn-leaf[hidden]{display:none}' +
      '.turn-leaf[data-direction="next"]{left:calc(50% + 0px);transform-origin:left center;animation:turn-next '+TURN_DURATION+'ms cubic-bezier(.25,.72,.3,1) forwards}' +
      '.turn-leaf[data-direction="previous"]{left:10px;transform-origin:right center;animation:turn-previous '+TURN_DURATION+'ms cubic-bezier(.25,.72,.3,1) forwards}' +
      '.turn-face{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;background:#f7f7f7;backface-visibility:hidden;box-shadow:0 8px 22px rgba(0,0,0,.17)}' +
      '.turn-face canvas{display:block;max-width:100%;max-height:100%;background:#fff}' +
      '.turn-front{background:linear-gradient(90deg,#ececec 0%,#fff 8%,#fff 88%,#e4e4e4 100%)}' +
      '.turn-back{transform:rotateY(180deg);background:linear-gradient(90deg,#e6e6e6 0%,#fff 12%,#fff 92%,#eee 100%)}' +
      '@keyframes turn-next{from{transform:rotateY(0)}to{transform:rotateY(-180deg)}}' +
      '@keyframes turn-previous{from{transform:rotateY(0)}to{transform:rotateY(180deg)}}' +
      '.reader-hint{color:var(--muted,#777);font-size:11px;line-height:1.5;text-align:center}' +
      '.reader-error{padding:10px 12px;border-left:2px solid var(--border-highlight,#999);color:var(--secondary,#555);font-size:12px;line-height:1.55}' +
      '.reader-error[hidden]{display:none}' +
      '@media(max-width:700px){.toolbar{grid-template-columns:38px minmax(0,1fr) 38px;gap:6px}.toolbar button{width:36px;height:36px}.book-stage{height:66vh;min-height:340px}.spread{padding:9px 4px}.turn-leaf{top:9px;bottom:9px;width:calc(50% - 4px)}.turn-leaf[data-direction="previous"]{left:4px}.page-number{bottom:5px;font-size:9px}}' +
      '@media(prefers-reduced-motion:reduce){.turn-leaf[data-direction="next"],.turn-leaf[data-direction="previous"]{animation-duration:180ms}}';
  }
}

if (!customElements.get("mind-book-reader")) {
  customElements.define("mind-book-reader", MindBookReader);
}
