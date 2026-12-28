function getFileIconSvg(name, state) {
    if (state === 'error') {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>`;
    }

    const lower = (name || '').toLowerCase();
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

class TransferItem extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._progress = 0;
        this._speed = 0;
        this._status = 'Iniciando...';
        this._downloadUrl = null;
        this._error = false;
        this._completed = false;
        this._type = 'send';
        this._name = 'Archivo';
        this._size = '';
    }

    connectedCallback() {
        if (!this.shadowRoot.innerHTML) {
            this.render();
        }
    }

    set data(val) {
        this._fileId = val.id;
        this._name = val.name || 'Archivo';
        this._size = this.formatBytes(val.size || 0);
        this._type = val.type === 'receive' ? 'receive' : 'send';
        this._status = this._type === 'send' ? 'Enviando · 0%' : 'Recibiendo · 0%';
        this.render();
    }

    set error(msg) {
        this._error = true;
        this._completed = false;
        this._status = msg || 'Cancelado';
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
            this._status = 'Completado';
        } else {
            const verb = this._type === 'send' ? 'Enviando' : 'Recibiendo';
            const speedStr = this._speed > 0 ? ` · ${this.formatSpeed(this._speed)}` : '';
            this._status = `${verb} · ${clamped}%${speedStr}`;
        }

        this.syncState();
    }

    set downloadUrl(url) {
        this._downloadUrl = url;
        const btn = this.shadowRoot.getElementById('download-btn');
        if (btn) {
            btn.href = url;
            btn.download = this._name;
            if (this._completed && !this._error) {
                btn.classList.remove('hidden');
            }
        }
    }

    formatBytes(bytes, decimals = 1) {
        if (!bytes || bytes <= 0) return '0 B';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
        const value = bytes / Math.pow(k, i);
        return `${value.toFixed(i === 0 ? 0 : dm)} ${sizes[i]}`;
    }

    formatSpeed(bytesPerSec) {
        if (!bytesPerSec || bytesPerSec <= 0) return '';
        if (bytesPerSec >= 1024 * 1024) {
            return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
        }
        return `${Math.max(1, Math.round(bytesPerSec / 1024))} KB/s`;
    }

    getDirectionLabel() {
        if (this._completed || this._error) {
            return this._type === 'send' ? 'Enviado' : 'Recibido';
        }
        return this._type === 'send' ? 'Enviando' : 'Recibiendo';
    }

    syncState() {
        const card = this.shadowRoot.getElementById('card');
        const iconBox = this.shadowRoot.getElementById('icon-box');
        const statusEl = this.shadowRoot.getElementById('status-el');
        const badgeEl = this.shadowRoot.getElementById('dir-badge');
        const barTrack = this.shadowRoot.getElementById('progress-track');
        const barFill = this.shadowRoot.getElementById('progress-fill');
        const cancelBtn = this.shadowRoot.getElementById('cancel-btn');
        const downloadBtn = this.shadowRoot.getElementById('download-btn');
        const dismissBtn = this.shadowRoot.getElementById('dismiss-btn');

        if (!card) return;

        card.classList.toggle('is-error', this._error);
        card.classList.toggle('is-complete', this._completed && !this._error);

        if (iconBox) {
            iconBox.className = 'icon-box';
            if (this._error) {
                iconBox.classList.add('is-error');
                iconBox.innerHTML = getFileIconSvg(this._name, 'error');
            } else if (this._completed) {
                iconBox.classList.add('is-complete');
                iconBox.innerHTML = getFileIconSvg(this._name, 'complete');
            } else {
                iconBox.classList.add('is-active');
            }
        }

        if (statusEl) {
            statusEl.textContent = this._status;
            statusEl.className = 'status-text';
            if (this._error) statusEl.classList.add('is-error');
            else if (this._completed) statusEl.classList.add('is-complete');
            else statusEl.classList.add('is-active');
        }

        if (badgeEl) {
            badgeEl.textContent = this.getDirectionLabel();
            badgeEl.className = 'dir-badge';
            if (this._error) badgeEl.classList.add('is-error');
            else if (this._completed) badgeEl.classList.add('is-complete');
            else badgeEl.classList.add('is-active');
        }

        if (barTrack && barFill) {
            const showBar = !this._completed && !this._error;
            barTrack.classList.toggle('hidden', !showBar);
            barTrack.setAttribute('aria-valuenow', String(this._progress));
            barFill.style.width = `${this._progress}%`;
        }

        if (this._error) {
            cancelBtn?.classList.add('hidden');
            downloadBtn?.classList.add('hidden');
            dismissBtn?.classList.remove('hidden');
        } else if (this._completed) {
            cancelBtn?.classList.add('hidden');
            dismissBtn?.classList.remove('hidden');
            if (this._downloadUrl && downloadBtn) {
                downloadBtn.href = this._downloadUrl;
                downloadBtn.download = this._name;
                downloadBtn.classList.remove('hidden');
            } else {
                downloadBtn?.classList.add('hidden');
            }
        } else {
            cancelBtn?.classList.remove('hidden');
            downloadBtn?.classList.add('hidden');
            dismissBtn?.classList.add('hidden');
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
                            ${getFileIconSvg(this._name, 'active')}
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

        this.shadowRoot.getElementById('filename-el').textContent = this._name;
        this.shadowRoot.getElementById('filesize-el').textContent = this._size;
        this.shadowRoot.getElementById('dismiss-btn').setAttribute('aria-label', `Descartar ${this._name}`);

        this.shadowRoot.getElementById('cancel-btn').addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('cancel', {
                detail: { id: this._fileId },
                bubbles: true,
                composed: true
            }));
        });

        this.shadowRoot.getElementById('dismiss-btn').addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('dismiss', {
                detail: { id: this._fileId, url: this._downloadUrl },
                bubbles: true,
                composed: true
            }));
            this.remove();
        });

        this.syncState();
    }
}

customElements.define('transfer-item', TransferItem);
export default TransferItem;
