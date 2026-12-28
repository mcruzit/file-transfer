(() => {
  // src/components/DeviceCard.js
  function isMobileDeviceName(name) {
    return /android|ios|iphone|ipad|ipod/i.test(name || "");
  }
  function getDeviceIconSvg(isMobile) {
    if (isMobile) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect>
            <path d="M12 18h.01"></path>
        </svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"></path>
    </svg>`;
  }
  var DeviceCard = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }
    set device(data) {
      this._device = data;
      const { id, name } = data;
      const status = data.status || (data.isConnected ? "connected" : "available");
      const isMobile = isMobileDeviceName(name);
      let badgeLabel = "Disponible";
      if (status === "connected") badgeLabel = "Vinculado";
      else if (status === "pending") badgeLabel = "Solicitando...";
      let actionHtml = "";
      if (status === "connected") {
        actionHtml = `<button id="action-btn" class="btn btn-secondary" type="button">Desvincular</button>`;
      } else if (status === "available") {
        actionHtml = `<button id="action-btn" class="btn btn-primary" type="button">Vincular</button>`;
      }
      this.shadowRoot.innerHTML = `
            <style>
                * {
                    box-sizing: border-box;
                }

                :host {
                    display: block;
                    container-type: inline-size;
                    font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
                    --_bg: var(--surface-high, #2D2A21);
                    --_bg-hover: var(--surface-highest, #38342B);
                    --_surface: var(--surface-container, #231F17);
                    --_border: var(--outline-variant, #3D3729);
                    --_outline: var(--outline, #99907C);
                    --_text: var(--on-surface, #EAE1D4);
                    --_text-muted: var(--on-surface-variant, #C7BDA8);
                    --_primary: var(--primary, #F2CA50);
                    --_on-primary: var(--on-primary, #241A00);
                    --_primary-hover: var(--primary-container, #D4AF37);
                    --_on-primary-hover: var(--on-primary-container, #241A00);
                    --_success: var(--success, #10B981);
                    --_success-bg: var(--success-container, #0B3B2B);
                    --_success-fg: var(--on-success-container, #6EE7B7);
                    --_warning: var(--warning, #F59E0B);
                    --_warning-bg: var(--warning-container, #422B04);
                    --_warning-fg: var(--on-warning-container, #FCD34D);
                }

                .card {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 12px;
                    border-radius: 12px;
                    background: var(--_bg);
                    border: 1px solid var(--_border);
                    animation: fadeIn 200ms cubic-bezier(0.2, 0, 0, 1) forwards;
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(4px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                @keyframes pulseDot {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.4; }
                }

                .info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                    flex: 1;
                }

                .icon-box {
                    width: 40px;
                    height: 40px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    background: var(--_surface);
                    color: var(--_text-muted);
                    border: 1px solid var(--_border);
                }

                .icon-box.is-connected {
                    background: var(--_success-bg);
                    color: var(--_success-fg);
                    border-color: transparent;
                }

                .icon-box.is-pending {
                    background: var(--_warning-bg);
                    color: var(--_warning-fg);
                    border-color: transparent;
                }

                .icon-box svg {
                    width: 20px;
                    height: 20px;
                }

                .meta {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                    min-width: 0;
                }

                .name {
                    margin: 0;
                    font-size: 14px;
                    font-weight: 600;
                    line-height: 20px;
                    color: var(--_text);
                    font-variant-numeric: tabular-nums;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    align-self: flex-start;
                    padding: 2px 8px;
                    border-radius: 9999px;
                    font-size: 12px;
                    font-weight: 600;
                    line-height: 16px;
                    background: var(--_surface);
                    color: var(--_text-muted);
                    border: 1px solid var(--_border);
                }

                .badge.is-connected {
                    background: var(--_success-bg);
                    color: var(--_success-fg);
                    border-color: var(--_success);
                }

                .badge.is-pending {
                    background: var(--_warning-bg);
                    color: var(--_warning-fg);
                    border-color: var(--_warning);
                }

                .dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 9999px;
                    flex-shrink: 0;
                }

                .badge.is-connected .dot {
                    background: var(--_success);
                }

                .badge.is-pending .dot {
                    background: var(--_warning);
                    animation: pulseDot 1.4s ease-in-out infinite;
                }

                .btn {
                    font: inherit;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 36px;
                    padding: 6px 12px;
                    border-radius: 8px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                    flex-shrink: 0;
                    transition: background-color 120ms ease-out, border-color 120ms ease-out, color 120ms ease-out;
                }

                .btn:focus-visible {
                    outline: 2px solid var(--_primary);
                    outline-offset: 2px;
                }

                .btn-primary {
                    background: var(--_primary);
                    color: var(--_on-primary);
                    border: 1px solid transparent;
                }

                .btn-primary:hover {
                    background: var(--_primary-hover);
                    color: var(--_on-primary-hover);
                }

                .btn-secondary {
                    background: var(--_surface);
                    color: var(--_text);
                    border: 1px solid var(--_border);
                }

                .btn-secondary:hover {
                    border-color: var(--_outline);
                    background: var(--_bg-hover);
                }

                @container (max-width: 340px) {
                    .card {
                        gap: 8px;
                        padding: 10px;
                    }

                    .icon-box {
                        width: 36px;
                        height: 36px;
                    }

                    .icon-box svg {
                        width: 18px;
                        height: 18px;
                    }

                    .name {
                        font-size: 13px;
                    }

                    .btn {
                        padding: 6px 10px;
                    }
                }
            </style>
            <article class="card">
                <div class="info">
                    <div class="icon-box is-${status}">
                        ${getDeviceIconSvg(isMobile)}
                    </div>
                    <div class="meta">
                        <h3 class="name" id="device-name-el"></h3>
                        <span class="badge is-${status}" role="status">
                            ${status === "available" ? "" : '<span class="dot" aria-hidden="true"></span>'}
                            <span>${badgeLabel}</span>
                        </span>
                    </div>
                </div>
                ${actionHtml}
            </article>
        `;
      this.shadowRoot.getElementById("device-name-el").textContent = name;
      const actionBtn = this.shadowRoot.getElementById("action-btn");
      if (actionBtn) {
        actionBtn.addEventListener("click", () => {
          const eventName = status === "connected" ? "disconnect" : "connect";
          this.dispatchEvent(new CustomEvent(eventName, {
            detail: { id },
            bubbles: true,
            composed: true
          }));
        });
      }
    }
  };
  customElements.define("device-card", DeviceCard);

  // src/components/TransferItem.js
  function getFileIconSvg(name, state) {
    if (state === "error") {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>`;
    }
    const lower = (name || "").toLowerCase();
    if (/\.(zip|rar|7z|tar|gz|bz2)$/.test(lower)) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 8v13H3V8"></path>
            <path d="M1 3h22v5H1z"></path>
            <path d="M10 12h4"></path>
        </svg>`;
    }
    if (/\.(png|jpe?g|webp|gif|svg|avif|bmp|heic)$/.test(lower)) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect>
            <circle cx="9" cy="9" r="2"></circle>
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
        </svg>`;
    }
    if (/\.(mp4|mov|webm|mkv|avi|mp3|wav|flac|ogg|m4a)$/.test(lower)) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="6 3 20 12 6 21 6 3"></polygon>
        </svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
    </svg>`;
  }
  var TransferItem = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._progress = 0;
      this._speed = 0;
      this._status = "Iniciando...";
      this._downloadUrl = null;
      this._error = false;
      this._completed = false;
      this._type = "send";
      this._name = "Archivo";
      this._size = "";
    }
    connectedCallback() {
      if (!this.shadowRoot.innerHTML) {
        this.render();
      }
    }
    set data(val) {
      this._fileId = val.id;
      this._name = val.name || "Archivo";
      this._size = this.formatBytes(val.size || 0);
      this._type = val.type === "receive" ? "receive" : "send";
      this._status = this._type === "send" ? "Enviando \xB7 0%" : "Recibiendo \xB7 0%";
      this.render();
    }
    set error(msg) {
      this._error = true;
      this._completed = false;
      this._status = msg || "Cancelado";
      this.syncState();
    }
    set progress(val) {
      this.updateProgress(val, this._speed);
    }
    updateProgress(val, speed = 0) {
      if (this._error) return;
      const clamped = Math.max(0, Math.min(100, Number(val) || 0));
      this._progress = clamped;
      this._speed = speed > 0 ? speed : 0;
      if (clamped >= 100) {
        this._completed = true;
        this._status = "Completado";
      } else {
        const verb = this._type === "send" ? "Enviando" : "Recibiendo";
        const speedStr = this._speed > 0 ? ` \xB7 ${this.formatSpeed(this._speed)}` : "";
        this._status = `${verb} \xB7 ${clamped}%${speedStr}`;
      }
      this.syncState();
    }
    set downloadUrl(url) {
      this._downloadUrl = url;
      const btn = this.shadowRoot.getElementById("download-btn");
      if (btn) {
        btn.href = url;
        btn.download = this._name;
        if (this._completed && !this._error) {
          btn.classList.remove("hidden");
        }
      }
    }
    formatBytes(bytes, decimals = 1) {
      if (!bytes || bytes <= 0) return "0 B";
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ["B", "KB", "MB", "GB", "TB"];
      const i2 = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
      const value = bytes / Math.pow(k, i2);
      return `${value.toFixed(i2 === 0 ? 0 : dm)} ${sizes[i2]}`;
    }
    formatSpeed(bytesPerSec) {
      if (!bytesPerSec || bytesPerSec <= 0) return "";
      if (bytesPerSec >= 1024 * 1024) {
        return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
      }
      return `${Math.max(1, Math.round(bytesPerSec / 1024))} KB/s`;
    }
    getDirectionLabel() {
      if (this._completed || this._error) {
        return this._type === "send" ? "Enviado" : "Recibido";
      }
      return this._type === "send" ? "Enviando" : "Recibiendo";
    }
    syncState() {
      const card = this.shadowRoot.getElementById("card");
      const iconBox = this.shadowRoot.getElementById("icon-box");
      const statusEl = this.shadowRoot.getElementById("status-el");
      const badgeEl = this.shadowRoot.getElementById("dir-badge");
      const barTrack = this.shadowRoot.getElementById("progress-track");
      const barFill = this.shadowRoot.getElementById("progress-fill");
      const cancelBtn = this.shadowRoot.getElementById("cancel-btn");
      const downloadBtn = this.shadowRoot.getElementById("download-btn");
      const dismissBtn = this.shadowRoot.getElementById("dismiss-btn");
      if (!card) return;
      card.classList.toggle("is-error", this._error);
      card.classList.toggle("is-complete", this._completed && !this._error);
      if (iconBox) {
        iconBox.className = "icon-box";
        if (this._error) {
          iconBox.classList.add("is-error");
          iconBox.innerHTML = getFileIconSvg(this._name, "error");
        } else if (this._completed) {
          iconBox.classList.add("is-complete");
          iconBox.innerHTML = getFileIconSvg(this._name, "complete");
        } else {
          iconBox.classList.add("is-active");
        }
      }
      if (statusEl) {
        statusEl.textContent = this._status;
        statusEl.className = "status-text";
        if (this._error) statusEl.classList.add("is-error");
        else if (this._completed) statusEl.classList.add("is-complete");
        else statusEl.classList.add("is-active");
      }
      if (badgeEl) {
        badgeEl.textContent = this.getDirectionLabel();
        badgeEl.className = "dir-badge";
        if (this._error) badgeEl.classList.add("is-error");
        else if (this._completed) badgeEl.classList.add("is-complete");
        else badgeEl.classList.add("is-active");
      }
      if (barTrack && barFill) {
        const showBar = !this._completed && !this._error;
        barTrack.classList.toggle("hidden", !showBar);
        barTrack.setAttribute("aria-valuenow", String(this._progress));
        barFill.style.width = `${this._progress}%`;
      }
      if (this._error) {
        cancelBtn?.classList.add("hidden");
        downloadBtn?.classList.add("hidden");
        dismissBtn?.classList.remove("hidden");
      } else if (this._completed) {
        cancelBtn?.classList.add("hidden");
        dismissBtn?.classList.remove("hidden");
        if (this._downloadUrl && downloadBtn) {
          downloadBtn.href = this._downloadUrl;
          downloadBtn.download = this._name;
          downloadBtn.classList.remove("hidden");
        } else {
          downloadBtn?.classList.add("hidden");
        }
      } else {
        cancelBtn?.classList.remove("hidden");
        downloadBtn?.classList.add("hidden");
        dismissBtn?.classList.add("hidden");
      }
    }
    render() {
      this.shadowRoot.innerHTML = `
            <style>
                * {
                    box-sizing: border-box;
                }

                :host {
                    display: block;
                    container-type: inline-size;
                    font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
                    --_bg: var(--surface-high, #2D2A21);
                    --_surface: var(--surface-container, #231F17);
                    --_track: var(--surface-lowest, #110E07);
                    --_border: var(--outline-variant, #3D3729);
                    --_outline: var(--outline, #99907C);
                    --_text: var(--on-surface, #EAE1D4);
                    --_text-muted: var(--on-surface-variant, #C7BDA8);
                    --_primary: var(--primary, #F2CA50);
                    --_on-primary: var(--on-primary, #241A00);
                    --_primary-hover: var(--primary-container, #D4AF37);
                    --_on-primary-hover: var(--on-primary-container, #241A00);
                    --_secondary-bg: var(--secondary-container, #3B3117);
                    --_secondary-fg: var(--on-secondary-container, #F7E1A6);
                    --_success: var(--success, #10B981);
                    --_success-bg: var(--success-container, #0B3B2B);
                    --_success-fg: var(--on-success-container, #6EE7B7);
                    --_error: var(--error, #FF6B6B);
                    --_on-error: var(--on-error, #3B0004);
                    --_error-bg: var(--error-container, #4A1519);
                    --_error-fg: var(--on-error-container, #FFDAD6);
                }

                .hidden {
                    display: none !important;
                }

                .card {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    padding: 14px 16px;
                    border-radius: 12px;
                    background: var(--_bg);
                    border: 1px solid var(--_border);
                    animation: slideIn 200ms cubic-bezier(0.2, 0, 0, 1) forwards;
                }

                .card.is-error {
                    border-color: var(--_error);
                }

                @keyframes slideIn {
                    from { opacity: 0; transform: translateY(4px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .top-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                }

                .file-info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                    flex: 1;
                }

                .icon-box {
                    width: 40px;
                    height: 40px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    background: var(--_secondary-bg);
                    color: var(--_secondary-fg);
                }

                .icon-box.is-complete {
                    background: var(--_success-bg);
                    color: var(--_success-fg);
                }

                .icon-box.is-error {
                    background: var(--_error-bg);
                    color: var(--_error-fg);
                }

                .icon-box svg {
                    width: 20px;
                    height: 20px;
                }

                .meta {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    min-width: 0;
                    flex: 1;
                }

                .title-line {
                    display: flex;
                    align-items: baseline;
                    gap: 8px;
                    flex-wrap: wrap;
                    min-width: 0;
                }

                .file-name {
                    font-size: 14px;
                    font-weight: 600;
                    line-height: 20px;
                    color: var(--_text);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    max-width: 100%;
                }

                .file-size {
                    font-size: 12px;
                    color: var(--_text-muted);
                    font-variant-numeric: tabular-nums;
                    flex-shrink: 0;
                }

                .status-text {
                    font-size: 12px;
                    line-height: 16px;
                    font-variant-numeric: tabular-nums;
                    color: var(--_text-muted);
                }

                .status-text.is-active {
                    color: var(--_primary);
                }

                .status-text.is-complete {
                    color: var(--_success-fg);
                }

                .status-text.is-error {
                    color: var(--_error);
                }

                .actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-shrink: 0;
                }

                .dir-badge {
                    display: inline-flex;
                    align-items: center;
                    padding: 2px 8px;
                    border-radius: 9999px;
                    font-size: 12px;
                    font-weight: 600;
                    line-height: 16px;
                    white-space: nowrap;
                    border: 1px solid var(--_border);
                    background: var(--_secondary-bg);
                    color: var(--_secondary-fg);
                }

                .dir-badge.is-complete {
                    background: var(--_success-bg);
                    color: var(--_success-fg);
                    border-color: var(--_success);
                }

                .dir-badge.is-error {
                    background: var(--_error-bg);
                    color: var(--_error-fg);
                    border-color: var(--_error);
                }

                .btn {
                    font: inherit;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    min-height: 36px;
                    padding: 6px 12px;
                    border-radius: 8px;
                    font-size: 12px;
                    font-weight: 600;
                    text-decoration: none;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background-color 120ms ease-out, border-color 120ms ease-out, color 120ms ease-out;
                }

                .btn:focus-visible {
                    outline: 2px solid var(--_primary);
                    outline-offset: 2px;
                }

                .btn svg {
                    width: 15px;
                    height: 15px;
                    flex-shrink: 0;
                }

                .btn-download {
                    background: var(--_primary);
                    color: var(--_on-primary);
                    border: 1px solid transparent;
                }

                .btn-download:hover {
                    background: var(--_primary-hover);
                    color: var(--_on-primary-hover);
                }

                .btn-cancel {
                    background: var(--_error-bg);
                    color: var(--_error-fg);
                    border: 1px solid var(--_error);
                }

                .btn-cancel:hover {
                    background: var(--_error);
                    color: var(--_on-error);
                }

                .btn-dismiss {
                    width: 36px;
                    height: 36px;
                    padding: 0;
                    background: var(--_surface);
                    color: var(--_text-muted);
                    border: 1px solid var(--_border);
                }

                .btn-dismiss:hover {
                    color: var(--_text);
                    border-color: var(--_outline);
                }

                .progress-track {
                    width: 100%;
                    height: 6px;
                    border-radius: 9999px;
                    background: var(--_track);
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    width: 0%;
                    border-radius: 9999px;
                    background: var(--_primary);
                    transition: width 160ms ease-out;
                }

                @container (max-width: 460px) {
                    .card {
                        padding: 12px;
                        gap: 10px;
                    }

                    .icon-box {
                        display: none;
                    }

                    .top-row {
                        flex-wrap: wrap;
                        align-items: flex-start;
                        gap: 8px;
                    }

                    .file-info {
                        flex: 1 1 65%;
                    }

                    .actions {
                        width: 100%;
                        justify-content: flex-end;
                    }

                    .dir-badge {
                        margin-right: auto;
                    }

                    .btn-download {
                        flex: 1;
                    }
                }
            </style>
            <article id="card" class="card">
                <div class="top-row">
                    <div class="file-info">
                        <div id="icon-box" class="icon-box is-active">
                            ${getFileIconSvg(this._name, "active")}
                        </div>
                        <div class="meta">
                            <div class="title-line">
                                <span class="file-name" id="filename-el"></span>
                                <span class="file-size" id="filesize-el"></span>
                            </div>
                            <span class="status-text is-active" id="status-el"></span>
                        </div>
                    </div>
                    <div class="actions">
                        <span id="dir-badge" class="dir-badge is-active"></span>
                        <a id="download-btn" href="#" class="btn btn-download hidden">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <polyline points="7 10 12 15 17 10"></polyline>
                                <line x1="12" y1="15" x2="12" y2="3"></line>
                            </svg>
                            <span>Descargar</span>
                        </a>
                        <button id="cancel-btn" class="btn btn-cancel" type="button">Cancelar</button>
                        <button id="dismiss-btn" class="btn btn-dismiss hidden" type="button" aria-label="Descartar transferencia">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 6 6 18"></path>
                                <path d="m6 6 12 12"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div id="progress-track" class="progress-track" role="progressbar" aria-valuenow="${this._progress}" aria-valuemin="0" aria-valuemax="100">
                    <div id="progress-fill" class="progress-fill"></div>
                </div>
            </article>
        `;
      this.shadowRoot.getElementById("filename-el").textContent = this._name;
      this.shadowRoot.getElementById("filesize-el").textContent = this._size;
      this.shadowRoot.getElementById("dismiss-btn").setAttribute("aria-label", `Descartar ${this._name}`);
      this.shadowRoot.getElementById("cancel-btn").addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("cancel", {
          detail: { id: this._fileId },
          bubbles: true,
          composed: true
        }));
      });
      this.shadowRoot.getElementById("dismiss-btn").addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("dismiss", {
          detail: { id: this._fileId, url: this._downloadUrl },
          bubbles: true,
          composed: true
        }));
        this.remove();
      });
      this.syncState();
    }
  };
  customElements.define("transfer-item", TransferItem);

  // src/js/utils/device.js
  function generateDeviceId() {
    let id = localStorage.getItem("p2p_device_id");
    if (!id) {
      id = "dev_" + crypto.randomUUID().split("-")[0];
      localStorage.setItem("p2p_device_id", id);
    }
    return id;
  }
  function getOrCreateRoom() {
    const params = new URLSearchParams(window.location.search);
    let room = params.get("room");
    if (!room) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      room = array[0].toString(36).substring(0, 6).toUpperCase();
      if (room.length < 6) room = room.padEnd(6, "A");
      const newUrl = `${window.location.pathname}?room=${room}`;
      window.history.replaceState({ path: newUrl }, "", newUrl);
    }
    return room;
  }
  function getDeviceName(deviceId) {
    const ua = navigator.userAgent;
    let os = "Dispositivo";
    let browser = "";
    if (/android/i.test(ua)) {
      os = "Android";
    } else if (/iPad|iPhone|iPod/.test(ua) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) {
      os = "iOS";
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
      os = "macOS";
    } else if (/Windows/i.test(ua)) {
      os = "Windows";
    } else if (/Linux/i.test(ua)) {
      os = "Linux";
    }
    if (/chrome|crios/i.test(ua) && !/edge|edg/i.test(ua) && !/opr/i.test(ua)) {
      browser = "Chrome";
    } else if (/firefox|fxios/i.test(ua)) {
      browser = "Firefox";
    } else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) {
      browser = "Safari";
    } else if (/edge|edg/i.test(ua)) {
      browser = "Edge";
    } else if (/opr/i.test(ua)) {
      browser = "Opera";
    }
    const browserStr = browser ? ` (${browser})` : "";
    const suffix = deviceId ? `-${deviceId.substr(-4)}` : "";
    return `${os}${browserStr}${suffix}`;
  }

  // src/js/utils/qrCode.js
  var ECC_CODEWORDS_L = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
  var NUM_ERROR_CORRECTION_BLOCKS_L = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
  var DATA_CAPACITY_L = [0, 19, 34, 55, 80, 108, 136, 156, 194, 232, 274];
  var ALIGNMENT_POSITIONS = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];
  function gfMultiply(x2, y) {
    let z = 0;
    for (let i2 = 7; i2 >= 0; i2--) {
      z = z << 1 ^ (z >>> 7) * 285;
      z ^= (y >>> i2 & 1) * x2;
    }
    return z;
  }
  function rsComputeDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i2 = 0; i2 < degree; i2++) {
      for (let j = 0; j < degree; j++) {
        result[j] = gfMultiply(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMultiply(root, 2);
    }
    return result;
  }
  function rsComputeRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const b of data) {
      const factor = b ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i2 = 0; i2 < divisor.length; i2++) {
        result[i2] ^= gfMultiply(divisor[i2], factor);
      }
    }
    return result;
  }
  function appendBits(val, len, bitBuf) {
    for (let i2 = len - 1; i2 >= 0; i2--) {
      bitBuf.push(val >>> i2 & 1);
    }
  }
  function chooseVersion(byteLength) {
    for (let ver = 1; ver <= 10; ver++) {
      const cciBits = ver <= 9 ? 8 : 16;
      const maxBits = DATA_CAPACITY_L[ver] * 8;
      if (4 + cciBits + byteLength * 8 <= maxBits) {
        return ver;
      }
    }
    throw new RangeError(`URL too long for QR Version 10 (${byteLength} bytes)`);
  }
  function buildDataCodewords(bytes, version) {
    const bitBuf = [];
    const cciBits = version <= 9 ? 8 : 16;
    appendBits(4, 4, bitBuf);
    appendBits(bytes.length, cciBits, bitBuf);
    for (const b of bytes) {
      appendBits(b, 8, bitBuf);
    }
    const capacityBits = DATA_CAPACITY_L[version] * 8;
    const terminatorLen = Math.min(4, capacityBits - bitBuf.length);
    appendBits(0, terminatorLen, bitBuf);
    while (bitBuf.length % 8 !== 0) {
      bitBuf.push(0);
    }
    let padByte = 236;
    while (bitBuf.length < capacityBits) {
      appendBits(padByte, 8, bitBuf);
      padByte = padByte === 236 ? 17 : 236;
    }
    const codewords = new Uint8Array(DATA_CAPACITY_L[version]);
    for (let i2 = 0; i2 < bitBuf.length; i2++) {
      codewords[i2 >>> 3] |= bitBuf[i2] << 7 - (i2 & 7);
    }
    return codewords;
  }
  function addEccAndInterleave(data, version) {
    const numBlocks = NUM_ERROR_CORRECTION_BLOCKS_L[version];
    const blockEccLen = ECC_CODEWORDS_L[version];
    const rawCodewords = data.length + numBlocks * blockEccLen;
    const numShortBlocks = numBlocks - rawCodewords % numBlocks;
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);
    const blocks = [];
    const rsDiv = rsComputeDivisor(blockEccLen);
    for (let i2 = 0, k = 0; i2 < numBlocks; i2++) {
      const datLen = shortBlockLen - blockEccLen + (i2 < numShortBlocks ? 0 : 1);
      const dat = data.subarray(k, k + datLen);
      k += datLen;
      const ecc = rsComputeRemainder(dat, rsDiv);
      if (i2 < numShortBlocks) {
        const padded = new Uint8Array(datLen + 1);
        padded.set(dat);
        blocks.push({ dat: padded, datLen, ecc });
      } else {
        blocks.push({ dat, datLen, ecc });
      }
    }
    const result = new Uint8Array(rawCodewords);
    let idx = 0;
    const maxDatLen = Math.max(...blocks.map((b) => b.dat.length));
    for (let i2 = 0; i2 < maxDatLen; i2++) {
      for (let j = 0; j < numBlocks; j++) {
        if (i2 < blocks[j].datLen) {
          result[idx++] = blocks[j].dat[i2];
        }
      }
    }
    for (let i2 = 0; i2 < blockEccLen; i2++) {
      for (let j = 0; j < numBlocks; j++) {
        result[idx++] = blocks[j].ecc[i2];
      }
    }
    return result;
  }
  function createEmptyGrid(size) {
    const grid = new Array(size);
    for (let y = 0; y < size; y++) {
      grid[y] = new Uint8Array(size);
    }
    return grid;
  }
  function setFunctionModule(modules, isFunction, x2, y, isDark) {
    modules[y][x2] = isDark ? 1 : 0;
    isFunction[y][x2] = 1;
  }
  function drawFinderPattern(modules, isFunction, size, cx, cy) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x2 = cx + dx;
        const y = cy + dy;
        if (x2 >= 0 && x2 < size && y >= 0 && y < size) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunctionModule(modules, isFunction, x2, y, dist !== 2 && dist !== 4);
        }
      }
    }
  }
  function drawAlignmentPattern(modules, isFunction, cx, cy) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunctionModule(modules, isFunction, cx + dx, cy + dy, dist !== 1);
      }
    }
  }
  function drawFunctionPatterns(modules, isFunction, size, version) {
    for (let i2 = 0; i2 < size; i2++) {
      setFunctionModule(modules, isFunction, 6, i2, i2 % 2 === 0);
      setFunctionModule(modules, isFunction, i2, 6, i2 % 2 === 0);
    }
    drawFinderPattern(modules, isFunction, size, 3, 3);
    drawFinderPattern(modules, isFunction, size, size - 4, 3);
    drawFinderPattern(modules, isFunction, size, 3, size - 4);
    const pos = ALIGNMENT_POSITIONS[version];
    for (let i2 = 0; i2 < pos.length; i2++) {
      for (let j = 0; j < pos.length; j++) {
        const isCorner = i2 === 0 && j === 0 || i2 === 0 && j === pos.length - 1 || i2 === pos.length - 1 && j === 0;
        if (!isCorner) {
          drawAlignmentPattern(modules, isFunction, pos[i2], pos[j]);
        }
      }
    }
    for (let i2 = 0; i2 <= 5; i2++) setFunctionModule(modules, isFunction, 8, i2, false);
    setFunctionModule(modules, isFunction, 8, 7, false);
    setFunctionModule(modules, isFunction, 8, 8, false);
    setFunctionModule(modules, isFunction, 7, 8, false);
    for (let i2 = 9; i2 < 15; i2++) setFunctionModule(modules, isFunction, 14 - i2, 8, false);
    for (let i2 = 0; i2 < 8; i2++) setFunctionModule(modules, isFunction, size - 1 - i2, 8, false);
    for (let i2 = 8; i2 < 15; i2++) setFunctionModule(modules, isFunction, 8, size - 15 + i2, false);
    setFunctionModule(modules, isFunction, 8, size - 8, true);
    if (version >= 7) {
      let rem = version;
      for (let i2 = 0; i2 < 12; i2++) {
        rem = rem << 1 ^ (rem >>> 11) * 7973;
      }
      const bits = version << 12 | rem;
      for (let i2 = 0; i2 < 18; i2++) {
        const bit = (bits >>> i2 & 1) !== 0;
        const a = size - 11 + i2 % 3;
        const b = Math.floor(i2 / 3);
        setFunctionModule(modules, isFunction, a, b, bit);
        setFunctionModule(modules, isFunction, b, a, bit);
      }
    }
  }
  function drawFormatBits(modules, isFunction, size, mask) {
    const data = 1 << 3 | mask;
    let rem = data;
    for (let i2 = 0; i2 < 10; i2++) {
      rem = rem << 1 ^ (rem >>> 9) * 1335;
    }
    const bits = (data << 10 | rem) ^ 21522;
    for (let i2 = 0; i2 <= 5; i2++) setFunctionModule(modules, isFunction, 8, i2, (bits >>> i2 & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, 7, (bits >>> 6 & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, 8, (bits >>> 7 & 1) !== 0);
    setFunctionModule(modules, isFunction, 7, 8, (bits >>> 8 & 1) !== 0);
    for (let i2 = 9; i2 < 15; i2++) setFunctionModule(modules, isFunction, 14 - i2, 8, (bits >>> i2 & 1) !== 0);
    for (let i2 = 0; i2 < 8; i2++) setFunctionModule(modules, isFunction, size - 1 - i2, 8, (bits >>> i2 & 1) !== 0);
    for (let i2 = 8; i2 < 15; i2++) setFunctionModule(modules, isFunction, 8, size - 15 + i2, (bits >>> i2 & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, size - 8, true);
  }
  function drawCodewords(modules, isFunction, size, data) {
    let i2 = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x2 = right - j;
          const upward = (right + 1 & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunction[y][x2] && i2 < data.length * 8) {
            modules[y][x2] = data[i2 >>> 3] >>> 7 - (i2 & 7) & 1;
            i2++;
          }
        }
      }
    }
  }
  function applyMask(modules, isFunction, size, mask) {
    for (let y = 0; y < size; y++) {
      for (let x2 = 0; x2 < size; x2++) {
        if (isFunction[y][x2]) continue;
        let invert = false;
        switch (mask) {
          case 0:
            invert = (x2 + y) % 2 === 0;
            break;
          case 1:
            invert = y % 2 === 0;
            break;
          case 2:
            invert = x2 % 3 === 0;
            break;
          case 3:
            invert = (x2 + y) % 3 === 0;
            break;
          case 4:
            invert = (Math.floor(x2 / 3) + Math.floor(y / 2)) % 2 === 0;
            break;
          case 5:
            invert = x2 * y % 2 + x2 * y % 3 === 0;
            break;
          case 6:
            invert = (x2 * y % 2 + x2 * y % 3) % 2 === 0;
            break;
          case 7:
            invert = ((x2 + y) % 2 + x2 * y % 3) % 2 === 0;
            break;
        }
        if (invert) modules[y][x2] ^= 1;
      }
    }
  }
  function getPenaltyScore(modules, size) {
    let penalty = 0;
    for (let y = 0; y < size; y++) {
      let runColor = modules[y][0];
      let runLen = 1;
      for (let x2 = 1; x2 < size; x2++) {
        if (modules[y][x2] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[y][x2];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let x2 = 0; x2 < size; x2++) {
      let runColor = modules[0][x2];
      let runLen = 1;
      for (let y = 1; y < size; y++) {
        if (modules[y][x2] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[y][x2];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let y = 0; y < size - 1; y++) {
      for (let x2 = 0; x2 < size - 1; x2++) {
        const c = modules[y][x2];
        if (c === modules[y][x2 + 1] && c === modules[y + 1][x2] && c === modules[y + 1][x2 + 1]) {
          penalty += 3;
        }
      }
    }
    let dark = 0;
    for (let y = 0; y < size; y++) {
      for (let x2 = 0; x2 < size; x2++) {
        if (modules[y][x2]) dark++;
      }
    }
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    penalty += Math.max(0, k) * 10;
    return penalty;
  }
  function escapeXmlAttr(str) {
    return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function generateQrMatrix(text) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    const version = chooseVersion(bytes.length);
    const size = version * 4 + 17;
    const dataCodewords = buildDataCodewords(bytes, version);
    const allCodewords = addEccAndInterleave(dataCodewords, version);
    const modules = createEmptyGrid(size);
    const isFunction = createEmptyGrid(size);
    drawFunctionPatterns(modules, isFunction, size, version);
    drawCodewords(modules, isFunction, size, allCodewords);
    let bestMask = 0;
    let minPenalty = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      applyMask(modules, isFunction, size, mask);
      drawFormatBits(modules, isFunction, size, mask);
      const penalty = getPenaltyScore(modules, size);
      if (penalty < minPenalty) {
        minPenalty = penalty;
        bestMask = mask;
      }
      applyMask(modules, isFunction, size, mask);
    }
    applyMask(modules, isFunction, size, bestMask);
    drawFormatBits(modules, isFunction, size, bestMask);
    return { size, modules };
  }
  function generateQrSvg(text, { label = "C\xF3digo QR de la sala", quietZone = 2 } = {}) {
    const { size, modules } = generateQrMatrix(text);
    const viewSize = size + quietZone * 2;
    const parts = [];
    for (let y = 0; y < size; y++) {
      const row = modules[y];
      let x2 = 0;
      while (x2 < size) {
        if (row[x2]) {
          let runEnd = x2 + 1;
          while (runEnd < size && row[runEnd]) runEnd++;
          parts.push(`M${x2 + quietZone} ${y + quietZone}h${runEnd - x2}v1h-${runEnd - x2}z`);
          x2 = runEnd;
        } else {
          x2++;
        }
      }
    }
    const safeLabel = escapeXmlAttr(label);
    return `<svg viewBox="0 0 ${viewSize} ${viewSize}" role="img" aria-label="${safeLabel}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${viewSize}" height="${viewSize}" fill="#FFFFFF"/><path fill="#110E07" d="${parts.join("")}"/></svg>`;
  }

  // src/js/services/SignalingService.js
  var SignalingService = class extends EventTarget {
    constructor() {
      super();
      this.ws = null;
      this.localId = null;
      this._joinPayload = null;
      this._reconnectAttempts = 0;
      this._reconnectTimer = null;
      this._closedManually = false;
      this.setupErrorRelays();
      this.connect();
    }
    getWsUrl() {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      return `${protocol}//${window.location.host}/ws`;
    }
    connect() {
      if (this._closedManually) return;
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        return;
      }
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;
      ws.addEventListener("message", (event) => {
        if (typeof event.data !== "string") return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch (err2) {
          console.warn("Invalid signaling message received:", err2);
          return;
        }
        switch (msg.type) {
          case "welcome":
            this.localId = msg.id;
            this._reconnectAttempts = 0;
            this.emitEvent("connected", { socketId: msg.id });
            break;
          case "users-update":
            this.emitEvent("users-update", msg.users || []);
            break;
          case "connection-requested":
            this.emitEvent("connection-requested", {
              from: msg.from,
              fromDeviceId: msg.fromDeviceId
            });
            break;
          case "connection-accepted":
            this.emitEvent("connection-accepted", {
              from: msg.from,
              fromDeviceId: msg.fromDeviceId
            });
            break;
          case "connection-rejected":
            this.emitEvent("connection-rejected", {
              from: msg.from,
              fromDeviceId: msg.fromDeviceId
            });
            break;
          case "signal":
            this.emitEvent("signal", {
              from: msg.from,
              fromDeviceId: msg.fromDeviceId,
              signal: msg.signal
            });
            break;
          default:
            break;
        }
      });
      ws.addEventListener("close", () => {
        if (this.ws === ws) {
          this.ws = null;
        }
        if (!this._closedManually) {
          this.scheduleReconnect();
        }
      });
      ws.addEventListener("error", (err2) => {
        console.warn("WebSocket signaling error:", err2);
      });
    }
    scheduleReconnect() {
      if (this._reconnectTimer) return;
      const delay = Math.min(1e3 * Math.pow(2, this._reconnectAttempts), 15e3);
      this._reconnectAttempts += 1;
      this._reconnectTimer = setTimeout(() => {
        this._reconnectTimer = null;
        this.connect();
      }, delay);
    }
    send(payload) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(payload));
        return true;
      }
      return false;
    }
    setupErrorRelays() {
      window.addEventListener("error", (event) => {
        this.send({
          type: "client-error",
          error: {
            message: event.message,
            source: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            stack: event.error ? event.error.stack : null
          }
        });
      });
      window.addEventListener("unhandledrejection", (event) => {
        this.send({
          type: "client-error",
          error: {
            message: event.reason ? event.reason.message || String(event.reason) : "Unhandled promise rejection",
            stack: event.reason && event.reason.stack ? event.reason.stack : null
          }
        });
      });
    }
    joinRoom(name, room, deviceId) {
      this._joinPayload = { name, room, deviceId };
      this.send({ type: "join", name, room, deviceId });
    }
    requestConnection(toSocketId, fromDeviceId) {
      this.send({ type: "request-connection", to: toSocketId, fromDeviceId });
    }
    acceptConnection(toSocketId, fromDeviceId) {
      this.send({ type: "accept-connection", to: toSocketId, fromDeviceId });
    }
    rejectConnection(toSocketId, fromDeviceId) {
      this.send({ type: "reject-connection", to: toSocketId, fromDeviceId });
    }
    sendSignal(toSocketId, fromDeviceId, signal) {
      this.send({ type: "signal", to: toSocketId, fromDeviceId, signal });
    }
    emitEvent(type, detail) {
      this.dispatchEvent(new CustomEvent(type, { detail }));
    }
  };

  // src/js/services/WebRTCManager.js
  var WebRTCManager = class extends EventTarget {
    constructor(signalingService2, localDeviceId2) {
      super();
      this.signalingService = signalingService2;
      this.localDeviceId = localDeviceId2;
      this.activePeers = /* @__PURE__ */ new Map();
      this.iceServers = null;
      this.signalingService.addEventListener("signal", async (e) => {
        const { from, fromDeviceId, signal } = e.detail;
        await this.handleSignal(fromDeviceId, from, signal);
      });
    }
    async getIceServers() {
      if (this.iceServers) return this.iceServers;
      try {
        const response = await fetch("/api/ice-servers");
        if (!response.ok) throw new Error("HTTP error " + response.status);
        const data = await response.json();
        this.iceServers = data.iceServers;
      } catch (e) {
        console.warn("Error fetching ICE servers, using default Google STUN:", e);
        this.iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
      }
      return this.iceServers;
    }
    async initConnection(targetDeviceId, targetSocketId, isInitiator) {
      if (this.activePeers.has(targetDeviceId)) return;
      const iceServers = await this.getIceServers();
      const pc = new RTCPeerConnection({ iceServers });
      const peerData = { pc, dc: null, socketId: targetSocketId };
      this.activePeers.set(targetDeviceId, peerData);
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          const currentSocketId = peerData.socketId;
          this.signalingService.sendSignal(currentSocketId, this.localDeviceId, { candidate: event.candidate });
        }
      };
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "failed" || pc.iceConnectionState === "closed" || pc.iceConnectionState === "disconnected") {
          this.disconnectPeer(targetDeviceId);
        }
      };
      if (isInitiator) {
        const dc = pc.createDataChannel("fileTransfer");
        peerData.dc = dc;
        this.setupDataChannel(targetDeviceId, dc);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.signalingService.sendSignal(peerData.socketId, this.localDeviceId, { sdp: offer });
      } else {
        pc.ondatachannel = (event) => {
          peerData.dc = event.channel;
          this.setupDataChannel(targetDeviceId, event.channel);
        };
      }
    }
    async handleSignal(fromDeviceId, fromSocketId, signal) {
      if (!this.activePeers.has(fromDeviceId)) {
        await this.initConnection(fromDeviceId, fromSocketId, false);
      } else {
        this.activePeers.get(fromDeviceId).socketId = fromSocketId;
      }
      const { pc } = this.activePeers.get(fromDeviceId);
      if (signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === "offer") {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          this.signalingService.sendSignal(fromSocketId, this.localDeviceId, { sdp: answer });
        }
      } else if (signal.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch (e) {
          console.warn("ICE candidate error:", e);
        }
      }
    }
    setupDataChannel(targetDeviceId, dc) {
      dc.binaryType = "arraybuffer";
      dc.addEventListener("open", () => this.dispatchEvent(new CustomEvent("peer-connected", { detail: { targetDeviceId } })));
      dc.addEventListener("close", () => this.disconnectPeer(targetDeviceId));
      dc.addEventListener("error", (e) => {
        console.error("DataChannel error:", e);
        this.disconnectPeer(targetDeviceId);
      });
      dc.addEventListener("message", (event) => {
        this.dispatchEvent(new CustomEvent("message-received", { detail: { targetDeviceId, data: event.data } }));
      });
    }
    disconnectPeer(targetDeviceId) {
      const peer = this.activePeers.get(targetDeviceId);
      if (peer) {
        if (peer.dc) peer.dc.close();
        if (peer.pc) peer.pc.close();
        this.activePeers.delete(targetDeviceId);
        this.dispatchEvent(new CustomEvent("peer-disconnected", { detail: { targetDeviceId } }));
      }
    }
    getActivePeers() {
      return this.activePeers;
    }
  };

  // src/js/services/FileTransferService.js
  var FileTransferService = class extends EventTarget {
    constructor(webrtcManager2) {
      super();
      this.webrtcManager = webrtcManager2;
      this.CHUNK_SIZE = 16384;
      this.peerStates = /* @__PURE__ */ new Map();
      this.canceledTransfers = /* @__PURE__ */ new Set();
      this.sendQueue = Promise.resolve();
      this.webrtcManager.addEventListener("message-received", (e) => {
        this.handleMessage(e.detail.targetDeviceId, e.detail.data);
      });
    }
    async sendFiles(files) {
      for (const file of files) {
        const iterator = (async function* () {
          const CHUNK_SIZE = 1048576;
          for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
            const slice = file.slice(offset, offset + CHUNK_SIZE);
            yield await new Promise((resolve) => {
              const r = new FileReader();
              r.onload = (e) => resolve(new Uint8Array(e.target.result));
              r.readAsArrayBuffer(slice);
            });
          }
        })();
        await this.sendStream({ name: file.name, size: file.size }, iterator);
      }
    }
    async sendStream(info, iterator) {
      const fileId = crypto.randomUUID();
      this.dispatchEvent(new CustomEvent("transfer-init", { detail: { fileId, file: info, type: "send" } }));
      const executeTransfer = async () => {
        const peersMap = this.webrtcManager.getActivePeers();
        if (peersMap.size === 0) {
          if (typeof iterator.return === "function") await iterator.return();
          return;
        }
        if (this.canceledTransfers.has(fileId)) {
          this.canceledTransfers.delete(fileId);
          if (typeof iterator.return === "function") await iterator.return();
          return;
        }
        let maxChunkSize = 16384;
        const firstPeer = peersMap.values().next().value;
        if (firstPeer && firstPeer.pc && firstPeer.pc.sctp) {
          const sctpMax = firstPeer.pc.sctp.maxMessageSize;
          if (sctpMax && sctpMax !== 0) {
            maxChunkSize = Math.min(sctpMax, 262144);
          } else {
            maxChunkSize = 262144;
          }
        }
        const startMsg = JSON.stringify({ type: "start", info: { id: fileId, name: info.name, size: info.size } });
        peersMap.forEach((peer) => {
          if (peer.dc && peer.dc.readyState === "open") peer.dc.send(startMsg);
        });
        let offset = 0;
        let lastTickTime = performance.now();
        let lastTickBytes = 0;
        let smoothedSpeed = 0;
        let lastProgress = -1;
        const BUFFER_THRESHOLD = Math.max(65536, maxChunkSize * 2);
        try {
          for await (const chunk of iterator) {
            if (this.canceledTransfers.has(fileId)) {
              const abortMsg = JSON.stringify({ type: "abort", fileId });
              peersMap.forEach((peer) => {
                if (peer.dc && peer.dc.readyState === "open") peer.dc.send(abortMsg);
              });
              this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId, message: "Cancelado localmente" } }));
              this.canceledTransfers.delete(fileId);
              return;
            }
            let subOffset = 0;
            while (subOffset < chunk.length) {
              let hasActivePeers = false;
              peersMap.forEach((peer) => {
                if (peer.dc && peer.dc.readyState === "open") hasActivePeers = true;
              });
              if (!hasActivePeers) {
                this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId, message: "Conexi\xF3n perdida con el destinatario" } }));
                return;
              }
              const subChunk = chunk.subarray(subOffset, subOffset + maxChunkSize);
              subOffset += subChunk.length;
              let congestedPeers = [];
              peersMap.forEach((peer) => {
                if (peer.dc && peer.dc.readyState === "open" && peer.dc.bufferedAmount > BUFFER_THRESHOLD) {
                  congestedPeers.push(peer);
                }
              });
              if (congestedPeers.length > 0) {
                await Promise.all(congestedPeers.map((peer) => new Promise((resolve) => {
                  if (!peer.dc || peer.dc.readyState !== "open") return resolve();
                  const cleanup = () => {
                    peer.dc.removeEventListener("bufferedamountlow", cleanup);
                    peer.dc.removeEventListener("close", cleanup);
                    peer.dc.removeEventListener("error", cleanup);
                    resolve();
                  };
                  peer.dc.addEventListener("bufferedamountlow", cleanup);
                  peer.dc.addEventListener("close", cleanup);
                  peer.dc.addEventListener("error", cleanup);
                })));
              }
              peersMap.forEach((peer) => {
                if (peer.dc && peer.dc.readyState === "open") peer.dc.send(subChunk);
              });
              offset += subChunk.length;
              const progress = info.size > 0 ? Math.min(100, Math.round(offset / info.size * 100)) : 100;
              const now = performance.now();
              const elapsedMs = now - lastTickTime;
              if (elapsedMs >= 200 || progress === 100 || lastProgress === -1) {
                if (elapsedMs > 0 && offset > lastTickBytes) {
                  const instSpeed = (offset - lastTickBytes) / (elapsedMs / 1e3);
                  smoothedSpeed = smoothedSpeed > 0 ? smoothedSpeed * 0.65 + instSpeed * 0.35 : instSpeed;
                  lastTickTime = now;
                  lastTickBytes = offset;
                }
                if (progress !== lastProgress || elapsedMs >= 250) {
                  lastProgress = progress;
                  this.dispatchEvent(new CustomEvent("transfer-progress", {
                    detail: { fileId, progress, speed: smoothedSpeed }
                  }));
                }
              }
            }
          }
          const endMsg = JSON.stringify({ type: "end", fileId });
          peersMap.forEach((peer) => {
            if (peer.dc && peer.dc.readyState === "open") peer.dc.send(endMsg);
          });
          this.dispatchEvent(new CustomEvent("transfer-complete", { detail: { fileId, streamComplete: true } }));
        } catch (err2) {
          console.error("Error during sendStream:", err2);
          this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId, message: "Error al procesar stream" } }));
        }
      };
      this.sendQueue = this.sendQueue.then(executeTransfer).catch(console.error);
      return this.sendQueue;
    }
    handleMessage(targetDeviceId, data) {
      let state = this.peerStates.get(targetDeviceId);
      if (!state) {
        state = { fileId: null, info: null, chunks: [], size: 0, useStream: false, port: null };
        this.peerStates.set(targetDeviceId, state);
      }
      if (typeof data === "string") {
        const msg = JSON.parse(data);
        if (msg.type === "start") {
          state.fileId = msg.info.id || crypto.randomUUID();
          const safeName = msg.info.name.replace(/^.*[\\\/]/, "") || "Archivo";
          state.info = { ...msg.info, name: safeName };
          state.size = 0;
          state.lastTickTime = performance.now();
          state.lastTickBytes = 0;
          state.smoothedSpeed = 0;
          state.lastProgress = -1;
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            state.useStream = true;
            state.streamUrl = `/stream-download/${state.fileId}`;
            const channel = new MessageChannel();
            state.port = channel.port1;
            navigator.serviceWorker.controller.postMessage({
              type: "create-stream",
              url: state.streamUrl,
              headers: {
                "Content-Type": "application/octet-stream",
                "Content-Disposition": `attachment; filename="${encodeURIComponent(state.info.name)}"`,
                "Content-Length": state.info.size.toString()
              }
            }, [channel.port2]);
            state.port.onmessage = (e) => {
              if (e.data === "ready") {
                this.dispatchEvent(new CustomEvent("transfer-init", {
                  detail: { fileId: state.fileId, file: state.info, type: "receive", streamUrl: state.streamUrl }
                }));
              } else if (e.data === "abort") {
                this.cancelTransfer(state.fileId);
              }
            };
          } else {
            state.useStream = false;
            state.chunks = [];
            this.dispatchEvent(new CustomEvent("transfer-init", { detail: { fileId: state.fileId, file: state.info, type: "receive" } }));
          }
        } else if (msg.type === "abort") {
          if (msg.fileId) {
            this.canceledTransfers.add(msg.fileId);
            this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId: msg.fileId, message: "Cancelado por el destinatario" } }));
          }
          if (state.fileId) {
            if (state.useStream && state.port) {
              state.port.postMessage("abort");
            }
            this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId: state.fileId, message: "Cancelado por el remitente" } }));
          }
          this.peerStates.delete(targetDeviceId);
        } else if (msg.type === "end") {
          if (state.useStream) {
            state.port.postMessage("end");
            this.dispatchEvent(new CustomEvent("transfer-complete", {
              detail: { fileId: state.fileId, filename: state.info.name, streamComplete: true }
            }));
          } else {
            const blob = new Blob(state.chunks);
            const url = URL.createObjectURL(blob);
            this.dispatchEvent(new CustomEvent("transfer-complete", {
              detail: { fileId: state.fileId, url, filename: state.info.name }
            }));
            state.chunks = [];
          }
        }
      } else {
        if (state.fileId) {
          const byteLen = data.byteLength || data.size;
          if (state.useStream) {
            if (data instanceof ArrayBuffer) {
              state.port.postMessage(data, [data]);
            } else {
              state.port.postMessage(data);
            }
          } else {
            state.chunks.push(data);
          }
          state.size += byteLen;
          const progress = state.info.size > 0 ? Math.min(100, Math.round(state.size / state.info.size * 100)) : 100;
          const now = performance.now();
          const elapsedMs = now - state.lastTickTime;
          if (elapsedMs >= 200 || progress === 100 || state.lastProgress === -1) {
            if (elapsedMs > 0 && state.size > state.lastTickBytes) {
              const instSpeed = (state.size - state.lastTickBytes) / (elapsedMs / 1e3);
              state.smoothedSpeed = state.smoothedSpeed > 0 ? state.smoothedSpeed * 0.65 + instSpeed * 0.35 : instSpeed;
              state.lastTickTime = now;
              state.lastTickBytes = state.size;
            }
            if (progress !== state.lastProgress || elapsedMs >= 250) {
              state.lastProgress = progress;
              this.dispatchEvent(new CustomEvent("transfer-progress", {
                detail: { fileId: state.fileId, progress, speed: state.smoothedSpeed }
              }));
            }
          }
        }
      }
    }
    cancelTransfer(fileId) {
      this.canceledTransfers.add(fileId);
      this.peerStates.forEach((state, deviceId) => {
        if (state.fileId === fileId) {
          if (state.useStream && state.port) {
            state.port.postMessage("abort");
          }
          const peer = this.webrtcManager.getActivePeers().get(deviceId);
          if (peer && peer.dc && peer.dc.readyState === "open") {
            peer.dc.send(JSON.stringify({ type: "abort", fileId }));
          }
          this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId, message: "Cancelado localmente" } }));
          this.peerStates.delete(deviceId);
        }
      });
    }
    peerDisconnected(targetDeviceId) {
      const state = this.peerStates.get(targetDeviceId);
      if (state && state.fileId) {
        if (state.useStream && state.port) {
          state.port.postMessage("abort");
        }
        this.dispatchEvent(new CustomEvent("transfer-error", { detail: { fileId: state.fileId, message: "Conexi\xF3n perdida" } }));
        this.peerStates.delete(targetDeviceId);
      }
    }
  };

  // src/js/utils/fflate.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var et = /* @__PURE__ */ new u8(0);
  var crct = /* @__PURE__ */ (function() {
    var t = new Int32Array(256);
    for (var i2 = 0; i2 < 256; ++i2) {
      var c = i2, k = 9;
      while (--k)
        c = (c & 1 && -306674912) ^ c >>> 1;
      t[i2] = c;
    }
    return t;
  })();
  var crc = function() {
    var c = -1;
    return {
      p: function(d) {
        var cr = c;
        for (var i2 = 0; i2 < d.length; ++i2)
          cr = crct[cr & 255 ^ d[i2]] ^ cr >>> 8;
        c = cr;
      },
      d: function() {
        return ~c;
      }
    };
  };
  var mrg = function(a, b) {
    var o = {};
    for (var k in a)
      o[k] = a[k];
    for (var k in b)
      o[k] = b[k];
    return o;
  };
  var wbytes = function(d, b, v) {
    for (; v; ++b)
      d[b] = v, v >>>= 8;
  };
  var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  function strToU8(str, latin1) {
    if (latin1) {
      var ar_1 = new u8(str.length);
      for (var i2 = 0; i2 < str.length; ++i2)
        ar_1[i2] = str.charCodeAt(i2);
      return ar_1;
    }
    if (te)
      return te.encode(str);
    var l = str.length;
    var ar = new u8(str.length + (str.length >> 1));
    var ai = 0;
    var w = function(v) {
      ar[ai++] = v;
    };
    for (var i2 = 0; i2 < l; ++i2) {
      if (ai + 5 > ar.length) {
        var n = new u8(ai + 8 + (l - i2 << 1));
        n.set(ar);
        ar = n;
      }
      var c = str.charCodeAt(i2);
      if (c < 128 || latin1)
        w(c);
      else if (c < 2048)
        w(192 | c >> 6), w(128 | c & 63);
      else if (c > 55295 && c < 57344)
        c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
      else
        w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
    }
    return slc(ar, 0, ai);
  }
  var exfl = function(ex) {
    var le = 0;
    if (ex) {
      for (var k in ex) {
        var l = ex[k].length;
        if (l > 65535)
          err(9);
        le += l + 4;
      }
    }
    return le;
  };
  var wzh = function(d, b, f, fn, u, c, ce, co) {
    var fl2 = fn.length, ex = f.extra, col = co && co.length;
    var exl = exfl(ex);
    wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
    if (ce != null)
      d[b++] = 20, d[b++] = f.os;
    d[b] = 20, b += 2;
    d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
    d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
    var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
    if (y < 0 || y > 119)
      err(10);
    wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
    if (c != -1) {
      wbytes(d, b, f.crc);
      wbytes(d, b + 4, c < 0 ? -c - 2 : c);
      wbytes(d, b + 8, f.size);
    }
    wbytes(d, b + 12, fl2);
    wbytes(d, b + 14, exl), b += 16;
    if (ce != null) {
      wbytes(d, b, col);
      wbytes(d, b + 6, f.attrs);
      wbytes(d, b + 10, ce), b += 14;
    }
    d.set(fn, b);
    b += fl2;
    if (exl) {
      for (var k in ex) {
        var exf = ex[k], l = exf.length;
        wbytes(d, b, +k);
        wbytes(d, b + 2, l);
        d.set(exf, b + 4), b += 4 + l;
      }
    }
    if (col)
      d.set(co, b), b += col;
    return b;
  };
  var wzf = function(o, b, c, d, e) {
    wbytes(o, b, 101010256);
    wbytes(o, b + 8, c);
    wbytes(o, b + 10, c);
    wbytes(o, b + 12, d);
    wbytes(o, b + 16, e);
  };
  var ZipPassThrough = /* @__PURE__ */ (function() {
    function ZipPassThrough2(filename) {
      this.filename = filename;
      this.c = crc();
      this.size = 0;
      this.compression = 0;
    }
    ZipPassThrough2.prototype.process = function(chunk, final) {
      this.ondata(null, chunk, final);
    };
    ZipPassThrough2.prototype.push = function(chunk, final) {
      if (!this.ondata)
        err(5);
      this.c.p(chunk);
      this.size += chunk.length;
      if (final)
        this.crc = this.c.d();
      this.process(chunk, final || false);
    };
    return ZipPassThrough2;
  })();
  var Zip = /* @__PURE__ */ (function() {
    function Zip2(cb) {
      this.ondata = cb;
      this.u = [];
      this.d = 1;
    }
    Zip2.prototype.add = function(file) {
      var _this = this;
      if (!this.ondata)
        err(5);
      if (this.d & 2)
        this.ondata(err(4 + (this.d & 1) * 8, 0, 1), null, false);
      else {
        var f = strToU8(file.filename), fl_1 = f.length;
        var com = file.comment, o = com && strToU8(com);
        var u = fl_1 != file.filename.length || o && com.length != o.length;
        var hl_1 = fl_1 + exfl(file.extra) + 30;
        if (fl_1 > 65535)
          this.ondata(err(11, 0, 1), null, false);
        var header = new u8(hl_1);
        wzh(header, 0, file, f, u, -1);
        var chks_1 = [header];
        var pAll_1 = function() {
          for (var _i = 0, chks_2 = chks_1; _i < chks_2.length; _i++) {
            var chk = chks_2[_i];
            _this.ondata(null, chk, false);
          }
          chks_1 = [];
        };
        var tr_1 = this.d;
        this.d = 0;
        var ind_1 = this.u.length;
        var uf_1 = mrg(file, {
          f,
          u,
          o,
          t: function() {
            if (file.terminate)
              file.terminate();
          },
          r: function() {
            pAll_1();
            if (tr_1) {
              var nxt = _this.u[ind_1 + 1];
              if (nxt)
                nxt.r();
              else
                _this.d = 1;
            }
            tr_1 = 1;
          }
        });
        var cl_1 = 0;
        file.ondata = function(err2, dat, final) {
          if (err2) {
            _this.ondata(err2, dat, final);
            _this.terminate();
          } else {
            cl_1 += dat.length;
            chks_1.push(dat);
            if (final) {
              var dd = new u8(16);
              wbytes(dd, 0, 134695760);
              wbytes(dd, 4, file.crc);
              wbytes(dd, 8, cl_1);
              wbytes(dd, 12, file.size);
              chks_1.push(dd);
              uf_1.c = cl_1, uf_1.b = hl_1 + cl_1 + 16, uf_1.crc = file.crc, uf_1.size = file.size;
              if (tr_1)
                uf_1.r();
              tr_1 = 1;
            } else if (tr_1)
              pAll_1();
          }
        };
        this.u.push(uf_1);
      }
    };
    Zip2.prototype.end = function() {
      var _this = this;
      if (this.d & 2) {
        this.ondata(err(4 + (this.d & 1) * 8, 0, 1), null, true);
        return;
      }
      if (this.d)
        this.e();
      else
        this.u.push({
          r: function() {
            if (!(_this.d & 1))
              return;
            _this.u.splice(-1, 1);
            _this.e();
          },
          t: function() {
          }
        });
      this.d = 3;
    };
    Zip2.prototype.e = function() {
      var bt = 0, l = 0, tl = 0;
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        tl += 46 + f.f.length + exfl(f.extra) + (f.o ? f.o.length : 0);
      }
      var out = new u8(tl + 22);
      for (var _b2 = 0, _c = this.u; _b2 < _c.length; _b2++) {
        var f = _c[_b2];
        wzh(out, bt, f, f.f, f.u, -f.c - 2, l, f.o);
        bt += 46 + f.f.length + exfl(f.extra) + (f.o ? f.o.length : 0), l += f.b;
      }
      wzf(out, bt, this.u.length, tl, l);
      this.ondata(null, out, true);
      this.d = 2;
    };
    Zip2.prototype.terminate = function() {
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        f.t();
      }
      this.d = 2;
    };
    return Zip2;
  })();

  // src/js/utils/zipHandler.js
  async function processDataTransfer(items) {
    const entries = [];
    const readDirectory = async (dirReader) => {
      return new Promise((resolve) => {
        dirReader.readEntries(async (results) => {
          if (!results.length) {
            resolve();
          } else {
            for (const result of results) {
              if (result.isDirectory) {
                await readDirectory(result.createReader());
              } else {
                entries.push(result);
              }
            }
            await readDirectory(dirReader);
            resolve();
          }
        });
      });
    };
    for (let i2 = 0; i2 < items.length; i2++) {
      const item = items[i2];
      if (item.kind === "file") {
        const entry = item.webkitGetAsEntry();
        if (entry) {
          if (entry.isDirectory) {
            await readDirectory(entry.createReader());
          } else {
            entries.push(entry);
          }
        }
      }
    }
    return entries;
  }
  async function getTotalSize(entries) {
    let total = 0;
    for (const entry of entries) {
      total += await new Promise((resolve) => entry.file((f) => resolve(f.size)));
    }
    return total;
  }
  async function* createZipIterator(entries) {
    let zipResolve = null;
    let pushQueue = [];
    let aborted = false;
    const zip = new Zip((err2, dat, final) => {
      if (!err2 && dat.length > 0) {
        pushQueue.push({ dat, final });
      } else if (final) {
        pushQueue.push({ dat: new Uint8Array(0), final: true });
      }
      if (zipResolve) {
        zipResolve();
        zipResolve = null;
      }
    });
    (async () => {
      try {
        for (const entry of entries) {
          if (aborted) break;
          const fileStream = new ZipPassThrough(entry.fullPath.replace(/^\//, ""));
          zip.add(fileStream);
          const file = await new Promise((res, rej) => entry.file(res, rej));
          const CHUNK_SIZE = 1024 * 512;
          for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
            if (aborted) break;
            while (pushQueue.length > 20 && !aborted) {
              await new Promise((r) => setTimeout(r, 10));
            }
            if (aborted) break;
            const slice = file.slice(offset, offset + CHUNK_SIZE);
            const chunk = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = (e) => resolve(new Uint8Array(e.target.result));
              r.onerror = reject;
              r.readAsArrayBuffer(slice);
            });
            fileStream.push(chunk, false);
          }
          fileStream.push(new Uint8Array(0), true);
        }
        zip.end();
      } catch (err2) {
        console.error("Error during zip feeding:", err2);
        if (!aborted) {
          pushQueue.push({ dat: new Uint8Array(0), final: true });
          if (zipResolve) zipResolve();
        }
      }
    })();
    try {
      while (true) {
        if (pushQueue.length === 0) {
          await new Promise((r) => zipResolve = r);
        }
        const { dat, final } = pushQueue.shift();
        if (dat.length > 0) yield dat;
        if (final) break;
      }
    } finally {
      aborted = true;
      if (zipResolve) zipResolve();
    }
  }

  // src/js/app.js
  var ICON_MONITOR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path></svg>`;
  var ICON_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path></svg>`;
  var ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  var THEME_STORAGE_KEY = "color-scheme";
  var colorSchemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  var metaThemeColor = document.querySelector('meta[name="theme-color"]');
  var themeToggleBtn = document.getElementById("theme-toggle");
  var themeLabelEl = document.getElementById("theme-label");
  function getStoredTheme() {
    try {
      const val = localStorage.getItem(THEME_STORAGE_KEY);
      return val === "dark" || val === "light" ? val : null;
    } catch (e) {
      return null;
    }
  }
  function getSystemTheme() {
    return colorSchemeQuery && colorSchemeQuery.matches ? "dark" : "light";
  }
  function applyTheme(stored) {
    const metaValue = stored === "dark" || stored === "light" ? stored : "light dark";
    const resolved = stored || getSystemTheme();
    if (metaColorScheme) {
      metaColorScheme.setAttribute("content", metaValue);
    }
    document.documentElement.setAttribute("data-theme", resolved);
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", resolved === "dark" ? "#110E07" : "#FAF6EE");
    }
    if (themeLabelEl) {
      themeLabelEl.textContent = resolved === "dark" ? "Oscuro" : "Claro";
    }
  }
  applyTheme(getStoredTheme());
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = getStoredTheme() || getSystemTheme();
      const target = current === "dark" ? "light" : "dark";
      const sys = getSystemTheme();
      let nextStored = null;
      try {
        if (target === sys) {
          localStorage.removeItem(THEME_STORAGE_KEY);
          nextStored = null;
        } else {
          localStorage.setItem(THEME_STORAGE_KEY, target);
          nextStored = target;
        }
      } catch (e) {
        nextStored = target;
      }
      applyTheme(nextStored);
    });
  }
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY) {
      applyTheme(getStoredTheme());
    }
  });
  if (colorSchemeQuery && typeof colorSchemeQuery.addEventListener === "function") {
    colorSchemeQuery.addEventListener("change", () => {
      if (!getStoredTheme()) {
        applyTheme(null);
      }
    });
  }
  var localDeviceId = generateDeviceId();
  var roomName = getOrCreateRoom();
  var deviceName = getDeviceName(localDeviceId);
  var signalingService = new SignalingService();
  var webrtcManager = new WebRTCManager(signalingService, localDeviceId);
  var fileTransferService = new FileTransferService(webrtcManager);
  var lastUsers = [];
  var pendingPeers = /* @__PURE__ */ new Map();
  var transferComponents = /* @__PURE__ */ new Map();
  var devicesContainer = document.getElementById("devices-container");
  var deviceNameEl = document.getElementById("device-name");
  var deviceIconEl = document.getElementById("my-device-icon");
  var deviceCountEl = document.getElementById("device-count");
  var broadcastStatusEl = document.getElementById("broadcast-status");
  var dropZone = document.getElementById("drop-zone");
  var dropZoneSubtitle = document.getElementById("drop-zone-subtitle");
  var fileInput = document.getElementById("file-input");
  var transferList = document.getElementById("transfer-list");
  var transferCountEl = document.getElementById("transfer-count");
  var transferEmptyState = document.getElementById("transfer-empty-state");
  var roomIdEl = document.getElementById("room-id");
  var roomIdPillEl = document.getElementById("room-id-pill");
  var roomQrSvgEl = document.getElementById("room-qr-svg");
  var roomQrPanel = document.getElementById("room-qr-panel");
  var qrTriggerMobile = document.getElementById("qr-trigger-mobile");
  var copyBtn = document.getElementById("copy-room-btn");
  var joinRoomForm = document.getElementById("join-room-form");
  var joinRoomInput = document.getElementById("join-room-input");
  deviceNameEl.textContent = deviceName;
  if (deviceIconEl) {
    const isMobile = /android|ios|iphone|ipad|ipod/i.test(deviceName);
    deviceIconEl.innerHTML = isMobile ? ICON_PHONE : ICON_MONITOR;
  }
  if (roomIdEl) roomIdEl.textContent = roomName;
  if (roomIdPillEl) roomIdPillEl.textContent = roomName;
  if (roomQrSvgEl) {
    try {
      roomQrSvgEl.innerHTML = generateQrSvg(window.location.href, {
        label: `C\xF3digo QR de la sala ${roomName}`,
        quietZone: 2
      });
    } catch (err2) {
      console.warn("No se pudo generar el QR de la sala:", err2);
      roomQrSvgEl.textContent = roomName;
    }
  }
  if (qrTriggerMobile && roomQrPanel) {
    qrTriggerMobile.addEventListener("click", () => {
      const isHidden = roomQrPanel.hasAttribute("hidden");
      if (isHidden) {
        roomQrPanel.removeAttribute("hidden");
        qrTriggerMobile.setAttribute("aria-expanded", "true");
      } else {
        roomQrPanel.setAttribute("hidden", "");
        qrTriggerMobile.setAttribute("aria-expanded", "false");
      }
    });
  }
  if (copyBtn) {
    const originalCopyHtml = copyBtn.innerHTML;
    let copyResetTimer = null;
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        clearTimeout(copyResetTimer);
        copyBtn.innerHTML = `${ICON_CHECK}<span>\xA1Copiado!</span>`;
        copyBtn.classList.add("is-copied");
        copyResetTimer = setTimeout(() => {
          copyBtn.innerHTML = originalCopyHtml;
          copyBtn.classList.remove("is-copied");
        }, 2e3);
      }).catch((err2) => console.error("Error al copiar el enlace:", err2));
    });
  }
  if (joinRoomInput) {
    joinRoomInput.addEventListener("input", () => {
      const sanitized = joinRoomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (joinRoomInput.value !== sanitized) {
        joinRoomInput.value = sanitized;
      }
      joinRoomInput.classList.remove("is-invalid");
    });
  }
  if (joinRoomForm && joinRoomInput) {
    joinRoomForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = joinRoomInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length < 4) {
        joinRoomInput.classList.add("is-invalid");
        joinRoomInput.focus();
        return;
      }
      window.location.href = `${window.location.pathname}?room=${encodeURIComponent(code)}`;
    });
  }
  function clearPendingPeer(deviceId) {
    const timer = pendingPeers.get(deviceId);
    if (timer) {
      clearTimeout(timer);
      pendingPeers.delete(deviceId);
    }
  }
  function showTemporaryStatus(msg) {
    const status = document.createElement("p");
    status.className = "temp-status";
    status.setAttribute("role", "status");
    status.textContent = msg;
    devicesContainer.prepend(status);
    setTimeout(() => status.remove(), 3e3);
  }
  function updateTransferCount() {
    const count = transferList.querySelectorAll("transfer-item").length;
    if (transferCountEl) {
      transferCountEl.textContent = count === 1 ? "1 elemento" : `${count} elementos`;
    }
    if (transferEmptyState) {
      if (count > 0) {
        transferEmptyState.setAttribute("hidden", "");
      } else {
        transferEmptyState.removeAttribute("hidden");
      }
    }
  }
  function updateConnectionControls() {
    const activeCount = webrtcManager.getActivePeers().size;
    const isEnabled = activeCount > 0;
    if (dropZone) {
      dropZone.classList.toggle("is-disabled", !isEnabled);
      dropZone.setAttribute("aria-disabled", String(!isEnabled));
    }
    if (dropZoneSubtitle) {
      if (activeCount === 0) {
        dropZoneSubtitle.textContent = "Vincula al menos un dispositivo para comenzar a enviar";
      } else if (activeCount === 1) {
        dropZoneSubtitle.textContent = "Env\xEDo directo P2P y streaming de carpetas en ZIP sin l\xEDmite de tama\xF1o";
      } else {
        dropZoneSubtitle.textContent = `Env\xEDo broadcast a ${activeCount} dispositivos y carpetas en ZIP`;
      }
    }
    if (broadcastStatusEl) {
      if (activeCount === 0) {
        broadcastStatusEl.textContent = "Vincula al menos un dispositivo para habilitar el env\xEDo directo P2P";
      } else if (activeCount === 1) {
        broadcastStatusEl.textContent = "1 dispositivo vinculado \u2022 Env\xEDo directo P2P";
      } else {
        broadcastStatusEl.textContent = `${activeCount} dispositivos vinculados \u2022 Env\xEDo broadcast P2P`;
      }
    }
  }
  function updateUIState() {
    updateConnectionControls();
    renderDevices(lastUsers);
  }
  function renderDevices(devices) {
    if (deviceCountEl) {
      deviceCountEl.textContent = `${devices.length} en red`;
    }
    if (devices.length === 0) {
      devicesContainer.innerHTML = '<p class="status-msg">No se detectaron otros dispositivos en esta sala. Escanea el QR o comparte el enlace.</p>';
      return;
    }
    devicesContainer.innerHTML = "";
    const activePeers = webrtcManager.getActivePeers();
    devices.forEach((device) => {
      const card = document.createElement("device-card");
      const isConnected = activePeers.has(device.deviceId);
      const isPending = !isConnected && pendingPeers.has(device.deviceId);
      const status = isConnected ? "connected" : isPending ? "pending" : "available";
      card.device = { ...device, isConnected, status };
      card.addEventListener("connect", () => {
        if (!activePeers.has(device.deviceId) && !pendingPeers.has(device.deviceId)) {
          const timer = setTimeout(() => {
            pendingPeers.delete(device.deviceId);
            renderDevices(lastUsers);
          }, 3e4);
          pendingPeers.set(device.deviceId, timer);
          signalingService.requestConnection(device.id, localDeviceId);
          renderDevices(lastUsers);
          showTemporaryStatus(`Solicitando vinculaci\xF3n con ${device.name}...`);
        }
      });
      card.addEventListener("disconnect", () => {
        clearPendingPeer(device.deviceId);
        webrtcManager.disconnectPeer(device.deviceId);
      });
      devicesContainer.appendChild(card);
    });
  }
  updateConnectionControls();
  updateTransferCount();
  signalingService.addEventListener("connected", () => {
    signalingService.joinRoom(deviceName, roomName, localDeviceId);
  });
  signalingService.addEventListener("users-update", (e) => {
    const users = e.detail;
    lastUsers = users.filter((u) => u.id !== signalingService.localId);
    const presentIds = new Set(lastUsers.map((u) => u.deviceId));
    for (const deviceId of Array.from(pendingPeers.keys())) {
      if (!presentIds.has(deviceId)) {
        clearPendingPeer(deviceId);
      }
    }
    renderDevices(lastUsers);
  });
  signalingService.addEventListener("connection-requested", (e) => {
    const { from, fromDeviceId } = e.detail;
    const sender = lastUsers.find((u) => u.deviceId === fromDeviceId);
    const senderName = sender ? sender.name : `Dispositivo (${from.substr(0, 4)})`;
    const confirmModal = document.getElementById("confirm-modal");
    const confirmMsg = document.getElementById("confirm-modal-msg");
    const acceptBtn = document.getElementById("confirm-accept-btn");
    const rejectBtn = document.getElementById("confirm-reject-btn");
    if (!confirmModal) {
      if (confirm(`El dispositivo "${senderName}" quiere vincularse contigo. \xBFAceptas?`)) {
        signalingService.acceptConnection(from, localDeviceId);
      } else {
        signalingService.rejectConnection(from, localDeviceId);
      }
      return;
    }
    confirmMsg.textContent = `El dispositivo "${senderName}" quiere vincularse contigo para transferir archivos. \xBFDeseas aceptar la vinculaci\xF3n?`;
    const newAcceptBtn = acceptBtn.cloneNode(true);
    const newRejectBtn = rejectBtn.cloneNode(true);
    acceptBtn.parentNode.replaceChild(newAcceptBtn, acceptBtn);
    rejectBtn.parentNode.replaceChild(newRejectBtn, rejectBtn);
    let handled = false;
    const onClose = () => {
      confirmModal.removeEventListener("close", onClose);
      if (!handled) {
        handled = true;
        signalingService.rejectConnection(from, localDeviceId);
      }
      confirmModal.returnValue = "";
    };
    confirmModal.addEventListener("close", onClose);
    newAcceptBtn.addEventListener("click", () => {
      handled = true;
      signalingService.acceptConnection(from, localDeviceId);
      confirmModal.close("accept");
    });
    newRejectBtn.addEventListener("click", () => {
      handled = true;
      signalingService.rejectConnection(from, localDeviceId);
      confirmModal.close("reject");
    });
    confirmModal.showModal();
  });
  signalingService.addEventListener("connection-accepted", (e) => {
    const { from, fromDeviceId } = e.detail;
    clearPendingPeer(fromDeviceId);
    webrtcManager.initConnection(fromDeviceId, from, true);
  });
  signalingService.addEventListener("connection-rejected", (e) => {
    const { from, fromDeviceId } = e.detail;
    clearPendingPeer(fromDeviceId);
    renderDevices(lastUsers);
    const peer = lastUsers.find((u) => u.deviceId === fromDeviceId);
    const peerName = peer ? peer.name : `Dispositivo (${String(from || "").substr(0, 4)})`;
    showTemporaryStatus(`${peerName} rechaz\xF3 la solicitud de vinculaci\xF3n.`);
  });
  webrtcManager.addEventListener("peer-connected", (e) => {
    if (e.detail && e.detail.targetDeviceId) {
      clearPendingPeer(e.detail.targetDeviceId);
    }
    updateUIState();
  });
  webrtcManager.addEventListener("peer-disconnected", (e) => {
    const { targetDeviceId } = e.detail;
    clearPendingPeer(targetDeviceId);
    fileTransferService.peerDisconnected(targetDeviceId);
    updateUIState();
  });
  fileTransferService.addEventListener("transfer-init", (e) => {
    const { fileId, file, type, streamUrl } = e.detail;
    const component = document.createElement("transfer-item");
    component.data = { id: fileId, name: file.name, size: file.size, type };
    transferList.prepend(component);
    transferComponents.set(fileId, component);
    updateTransferCount();
    if (streamUrl) {
      const a = document.createElement("a");
      a.href = streamUrl;
      a.download = file.name;
      a.click();
    }
  });
  fileTransferService.addEventListener("transfer-progress", (e) => {
    const { fileId, progress, speed } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
      component.updateProgress(progress, speed);
    }
  });
  fileTransferService.addEventListener("transfer-complete", (e) => {
    const { fileId, url } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
      if (url) component.downloadUrl = url;
      component.updateProgress(100, 0);
    }
  });
  fileTransferService.addEventListener("transfer-error", (e) => {
    const { fileId, message } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
      component.error = message;
    }
  });
  transferList.addEventListener("cancel", (e) => {
    const { id } = e.detail;
    if (id) {
      fileTransferService.cancelTransfer(id);
    }
  });
  transferList.addEventListener("dismiss", (e) => {
    const { id, url } = e.detail;
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
    if (id) {
      transferComponents.delete(id);
    }
    queueMicrotask(updateTransferCount);
  });
  async function handleFiles(files, items) {
    if (webrtcManager.getActivePeers().size === 0) {
      showTemporaryStatus("Vincula al menos un dispositivo antes de enviar archivos.");
      return;
    }
    let entries = [];
    if (items && items.length > 0 && items[0].webkitGetAsEntry) {
      entries = await processDataTransfer(items);
    } else {
      entries = Array.from(files).map((f) => ({
        isFile: true,
        fullPath: f.webkitRelativePath || f.name,
        file: (cb) => cb(f)
      }));
    }
    if (entries.length === 0) return;
    if (entries.length === 1 && entries[0].isFile) {
      entries[0].file((f) => fileTransferService.sendFiles([f]));
    } else {
      const totalSize = await getTotalSize(entries);
      const iterator = createZipIterator(entries);
      let zipName = "Archivos.zip";
      if (entries.length > 0 && entries[0].fullPath) {
        const parts = entries[0].fullPath.split("/").filter(Boolean);
        if (parts.length > 1) zipName = parts[0] + ".zip";
      }
      await fileTransferService.sendStream({ name: zipName, size: totalSize }, iterator);
    }
  }
  function triggerFilePicker() {
    if (webrtcManager.getActivePeers().size === 0) {
      showTemporaryStatus("Vincula al menos un dispositivo antes de enviar archivos.");
      return;
    }
    fileInput.click();
  }
  dropZone.addEventListener("click", triggerFilePicker);
  dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerFilePicker();
    }
  });
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    if (webrtcManager.getActivePeers().size > 0) {
      dropZone.classList.add("drag-over");
    }
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    handleFiles(e.dataTransfer.files, e.dataTransfer.items);
  });
  fileInput.addEventListener("change", (e) => {
    handleFiles(e.target.files, null);
    fileInput.value = "";
  });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (e, dialog) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = isOutsideDialog(e, dialog);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && isOutsideDialog(e, dialog)) {
          dialog.close();
        }
      });
    });
  }
  document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("welcome-modal");
    const closeBtn = document.getElementById("close-modal-btn");
    if (modal && !localStorage.getItem("p2p_welcome_seen")) {
      setTimeout(() => modal.showModal(), 400);
    }
    if (modal && closeBtn) {
      closeBtn.addEventListener("click", () => {
        modal.close("start");
        localStorage.setItem("p2p_welcome_seen", "true");
      });
    }
    if (modal) {
      modal.addEventListener("close", () => {
        if (modal.returnValue === "" && !localStorage.getItem("p2p_welcome_seen")) {
          localStorage.setItem("p2p_welcome_seen", "true");
        }
        modal.returnValue = "";
      });
    }
  });
  function showUpdateToast(worker) {
    if (document.getElementById("update-toast")) return;
    const toast = document.createElement("div");
    toast.id = "update-toast";
    toast.className = "toast-notification";
    toast.setAttribute("role", "status");
    toast.innerHTML = `
        <div class="toast-content">
            <p><strong>Nueva versi\xF3n disponible</strong></p>
            <p>Actualiza para obtener los \xFAltimos cambios y mejoras.</p>
        </div>
        <div class="toast-actions">
            <button id="toast-dismiss-btn" class="btn-secondary" type="button">Ignorar</button>
            <button id="toast-refresh-btn" class="btn-primary" type="button">Actualizar</button>
        </div>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 100);
    toast.querySelector("#toast-refresh-btn").addEventListener("click", () => {
      worker.postMessage({ type: "SKIP_WAITING" });
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    });
    toast.querySelector("#toast-dismiss-btn").addEventListener("click", () => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    });
  }
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").then((reg) => {
        if (reg.waiting) showUpdateToast(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              showUpdateToast(newWorker);
            }
          });
        });
      }).catch((err2) => console.error("Error al registrar Service Worker:", err2));
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    });
  }
})();
//# sourceMappingURL=bundle.js.map
