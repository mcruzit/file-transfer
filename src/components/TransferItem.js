class TransferItem extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._progress = 0;
        this._status = 'Iniciando...';
        this._downloadUrl = null;
    }

    connectedCallback() {
        this.render();
    }

    set data(val) {
        this._fileId = val.id;
        this._name = val.name;
        this._size = this.formatBytes(val.size);
        this._type = val.type; // 'send' or 'receive'
        this.render();
    }

    set error(msg) {
        this._error = true;
        this._status = msg || 'Cancelado';
        this.updateProgress();
    }

    set progress(val) {
        if (this._error) return;
        this._progress = val;
        this._status = val === 100 ? 'Completado' : `Transfiriendo... ${val}%`;
        this.updateProgress();
    }

    set downloadUrl(url) {
        this._downloadUrl = url;
        const btn = this.shadowRoot.getElementById('download-btn');
        if (btn) {
            btn.href = url;
            if (this._progress === 100) {
                btn.classList.remove('hidden');
            }
        }
    }

    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    updateProgress() {
        const bar = this.shadowRoot.querySelector('.progress-bar-fill');
        const status = this.shadowRoot.querySelector('.status');
        const cancelBtn = this.shadowRoot.getElementById('cancel-btn');

        if (bar) bar.style.width = `${this._progress}%`;
        if (status) status.textContent = this._status;

        if (this._error) {
            if (bar) bar.style.backgroundColor = '#f87171';
            if (status) status.style.color = '#f87171';
            if (cancelBtn) cancelBtn.classList.add('hidden');
            const dismissBtn = this.shadowRoot.getElementById('dismiss-btn');
            if (dismissBtn) dismissBtn.classList.remove('hidden');
            return;
        }

        if (this._progress === 100) {
            if (bar) bar.style.backgroundColor = '#d4af37';
            const btn = this.shadowRoot.getElementById('download-btn');
            if (this._downloadUrl && btn) {
                btn.classList.remove('hidden');
            }
            if (cancelBtn) cancelBtn.classList.add('hidden');
            const dismissBtn = this.shadowRoot.getElementById('dismiss-btn');
            if (dismissBtn) dismissBtn.classList.remove('hidden');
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
                    box-sizing: border-box;
                    background: rgba(255, 255, 255, 0.02);
                    border-radius: 8px;
                    padding: 16px 20px !important;
                    margin-bottom: 12px;
                    border: 1px solid rgba(212, 175, 55, 0.15);
                    animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    font-family: 'Inter', sans-serif;
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateX(-10px); }
                    to { opacity: 1; transform: translateX(0); }
                }

                .info {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 12px;
                    align-items: center;
                }

                .file-meta {
                    display: flex;
                    flex-direction: column;
                    max-width: 70%;
                }

                .file-name {
                    font-weight: 400;
                    color: #e0e0e0;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    letter-spacing: 0.3px;
                }

                .file-size {
                    color: #999999;
                    font-size: 0.8rem;
                    margin-top: 4px;
                }

                .progress-container {
                    height: 4px;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 2px;
                    overflow: hidden;
                    margin-bottom: 12px;
                }

                .progress-bar-fill {
                    height: 100%;
                    background: #d4af37;
                    width: 0%;
                    transition: width 0.1s linear, background-color 0.3s ease;
                }

                .footer {
                    display: flex;
                    justify-content: space-between;
                    font-size: 0.75rem;
                    align-items: center;
                }

                .status {
                    color: #999999;
                }

                .type-badge {
                    padding: 4px 8px;
                    border-radius: 4px;
                    background: transparent;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: #999999;
                    letter-spacing: 0.5px;
                }

                #download-btn {
                    background: transparent;
                    border: 1px solid rgba(212, 175, 55, 0.3);
                    color: #d4af37;
                    padding: 6px 14px;
                    border-radius: 4px;
                    font-size: 0.75rem;
                    cursor: pointer;
                    text-decoration: none;
                    transition: all 0.3s ease;
                    letter-spacing: 0.5px;
                }

                #download-btn:hover {
                    background: rgba(212, 175, 55, 0.05);
                    border-color: #d4af37;
                }

                #cancel-btn {
                    background: transparent;
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    color: #f87171;
                    padding: 6px 14px;
                    border-radius: 4px;
                    font-size: 0.75rem;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                #cancel-btn:hover {
                    background: rgba(248, 113, 113, 0.05);
                    border-color: #f87171;
                }

                .hidden {
                    display: none !important;
                }
            </style>
            <div class="info">
                <div class="file-meta">
                    <span class="file-name" id="filename-el"></span>
                    <span class="file-size" id="filesize-el"></span>
                </div>
                <div style="display: flex; gap: 8px;">
                    <a id="download-btn" href="#" class="hidden">Descargar</a>
                    <button id="cancel-btn">Cancelar</button>
                    <button id="dismiss-btn" class="hidden" style="background:transparent; border:none; color:#999; cursor:pointer; font-size:1.2rem; line-height:1; padding:0 4px;">&times;</button>
                </div>
            </div>
            <div class="progress-container">
                <div class="progress-bar-fill"></div>
            </div>
            <div class="footer">
                <span class="status">${this._status}</span>
                <span class="type-badge">${this._type === 'send' ? 'Enviado' : 'Recibido'}</span>
            </div>
        `;

        this.shadowRoot.getElementById('filename-el').textContent = this._name || 'Archivo';
        this.shadowRoot.getElementById('filesize-el').textContent = this._size || '';
        const downloadBtn = this.shadowRoot.getElementById('download-btn');
        if (this._downloadUrl) downloadBtn.href = this._downloadUrl;
        if (this._name) downloadBtn.download = this._name;

        const cancelBtn = this.shadowRoot.getElementById('cancel-btn');
        const dismissBtn = this.shadowRoot.getElementById('dismiss-btn');

        if (this._progress === 100 || this._error) {
            cancelBtn.classList.add('hidden');
            dismissBtn.classList.remove('hidden');
        }

        cancelBtn.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('cancel', {
                detail: { id: this._fileId },
                bubbles: true,
                composed: true
            }));
        });

        dismissBtn.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('dismiss', {
                detail: { id: this._fileId, url: this._downloadUrl },
                bubbles: true,
                composed: true
            }));
            this.remove();
        });
    }
}

customElements.define('transfer-item', TransferItem);
export default TransferItem;
