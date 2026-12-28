function isMobileDeviceName(name) {
    return /android|ios|iphone|ipad|ipod/i.test(name || '');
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

class DeviceCard extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    set device(data) {
        this._device = data;
        const { id, name } = data;
        const status = data.status || (data.isConnected ? 'connected' : 'available');
        const isMobile = isMobileDeviceName(name);

        let badgeLabel = 'Disponible';
        if (status === 'connected') badgeLabel = 'Vinculado';
        else if (status === 'pending') badgeLabel = 'Solicitando...';

        let actionHtml = '';
        if (status === 'connected') {
            actionHtml = `<button id="action-btn" class="btn btn-secondary" type="button">Desvincular</button>`;
        } else if (status === 'available') {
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
                            ${status === 'available' ? '' : '<span class="dot" aria-hidden="true"></span>'}
                            <span>${badgeLabel}</span>
                        </span>
                    </div>
                </div>
                ${actionHtml}
            </article>
        `;

        this.shadowRoot.getElementById('device-name-el').textContent = name;

        const actionBtn = this.shadowRoot.getElementById('action-btn');
        if (actionBtn) {
            actionBtn.addEventListener('click', () => {
                const eventName = status === 'connected' ? 'disconnect' : 'connect';
                this.dispatchEvent(new CustomEvent(eventName, {
                    detail: { id },
                    bubbles: true,
                    composed: true
                }));
            });
        }
    }
}

customElements.define('device-card', DeviceCard);
export default DeviceCard;
