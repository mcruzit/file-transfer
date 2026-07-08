class DeviceCard extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    set device(data) {
        this._device = data;
        const isConnected = data.isConnected;
        const { id, name } = data;

        this.shadowRoot.innerHTML = `
            <style>
                * {
                    box-sizing: border-box;
                }
                :host {
                    display: block;
                    box-sizing: border-box;
                    background: rgba(25, 25, 25, 0.65);
                    border: 1px solid rgba(212, 175, 55, 0.2);
                    border-radius: 12px;
                    padding: 24px 20px;
                    text-align: center;
                    transition: all 0.4s ease;
                    animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    font-family: 'Inter', sans-serif;
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(5px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                :host(:hover) {
                    border-color: #d4af37;
                    background: rgba(212, 175, 55, 0.03);
                    transform: translateY(-2px);
                }

                .icon {
                    width: 48px;
                    height: 48px;
                    background: ${isConnected ? 'rgba(212, 175, 55, 0.05)' : 'rgba(255, 255, 255, 0.02)'};
                    border-radius: 50%;
                    border: 1px solid ${isConnected ? 'rgba(212, 175, 55, 0.3)' : 'rgba(255, 255, 255, 0.1)'};
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 16px;
                    margin-top: 16px;
                    color: ${isConnected ? '#d4af37' : '#999999'};
                    transition: all 0.3s ease;
                }

                h3 {
                    margin: 0 0 20px;
                    font-size: 1.05rem;
                    font-weight: 400;
                    color: #e0e0e0;
                    letter-spacing: 0.3px;
                }

                button {
                    background: transparent;
                    color: ${isConnected ? '#999999' : '#d4af37'};
                    border: 1px solid ${isConnected ? 'rgba(255, 255, 255, 0.1)' : 'rgba(212, 175, 55, 0.2)'};
                    padding: 8px 16px;
                    border-radius: 4px;
                    font-family: 'Inter', sans-serif;
                    font-size: 0.85rem;
                    font-weight: 400;
                    letter-spacing: 0.5px;
                    cursor: pointer;
                    width: 100%;
                    transition: all 0.3s ease;
                }

                button:hover {
                    background: ${isConnected ? 'rgba(255, 255, 255, 0.02)' : 'rgba(212, 175, 55, 0.05)'};
                    color: ${isConnected ? '#e0e0e0' : '#d4af37'};
                    border-color: ${isConnected ? 'rgba(255, 255, 255, 0.2)' : '#d4af37'};
                }
            </style>
            <div class="icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            </div>
            <h3 id="device-name-el"></h3>
            <button id="action-btn">${isConnected ? 'Desvincular' : 'Vincular'}</button>
        `;

        this.shadowRoot.getElementById('device-name-el').textContent = name;

        this.shadowRoot.getElementById('action-btn').addEventListener('click', () => {
            const eventName = isConnected ? 'disconnect' : 'connect';
            this.dispatchEvent(new CustomEvent(eventName, {
                detail: { id },
                bubbles: true,
                composed: true
            }));
        });
    }
}

customElements.define('device-card', DeviceCard);
export default DeviceCard;
