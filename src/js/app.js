import '../components/DeviceCard.js';
import '../components/TransferItem.js';
import { generateDeviceId, getOrCreateRoom, getDeviceName } from './utils/device.js';
import { generateQrSvg } from './utils/qrCode.js';
import { SignalingService } from './services/SignalingService.js';
import { WebRTCManager } from './services/WebRTCManager.js';
import { FileTransferService } from './services/FileTransferService.js';
import { processDataTransfer, getTotalSize, createZipIterator } from './utils/zipHandler.js';

// Icons
const ICON_MONITOR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path></svg>`;
const ICON_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

// Theme management (2-state persistent override following system preference)
const THEME_STORAGE_KEY = 'color-scheme';
const colorSchemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
const metaThemeColor = document.querySelector('meta[name="theme-color"]');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeLabelEl = document.getElementById('theme-label');

function getStoredTheme() {
    try {
        const val = localStorage.getItem(THEME_STORAGE_KEY);
        return val === 'dark' || val === 'light' ? val : null;
    } catch (e) {
        return null;
    }
}

function getSystemTheme() {
    return colorSchemeQuery && colorSchemeQuery.matches ? 'dark' : 'light';
}

function applyTheme(stored) {
    const metaValue = stored === 'dark' || stored === 'light' ? stored : 'light dark';
    const resolved = stored || getSystemTheme();

    if (metaColorScheme) {
        metaColorScheme.setAttribute('content', metaValue);
    }
    document.documentElement.setAttribute('data-theme', resolved);
    if (metaThemeColor) {
        metaThemeColor.setAttribute('content', resolved === 'dark' ? '#110E07' : '#FAF6EE');
    }
    if (themeLabelEl) {
        themeLabelEl.textContent = resolved === 'dark' ? 'Oscuro' : 'Claro';
    }
}

applyTheme(getStoredTheme());

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const current = getStoredTheme() || getSystemTheme();
        const target = current === 'dark' ? 'light' : 'dark';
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

window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY) {
        applyTheme(getStoredTheme());
    }
});

if (colorSchemeQuery && typeof colorSchemeQuery.addEventListener === 'function') {
    colorSchemeQuery.addEventListener('change', () => {
        if (!getStoredTheme()) {
            applyTheme(null);
        }
    });
}

// Initialize context
const localDeviceId = generateDeviceId();
const roomName = getOrCreateRoom();
const deviceName = getDeviceName(localDeviceId);

// Initialize Services
const signalingService = new SignalingService();
const webrtcManager = new WebRTCManager(signalingService, localDeviceId);
const fileTransferService = new FileTransferService(webrtcManager);

let lastUsers = [];
const pendingPeers = new Map(); // deviceId -> timeoutId
const transferComponents = new Map(); // fileId -> transfer-item element

// UI Elements
const devicesContainer = document.getElementById('devices-container');
const deviceNameEl = document.getElementById('device-name');
const deviceIconEl = document.getElementById('my-device-icon');
const deviceCountEl = document.getElementById('device-count');
const broadcastStatusEl = document.getElementById('broadcast-status');
const dropZone = document.getElementById('drop-zone');
const dropZoneSubtitle = document.getElementById('drop-zone-subtitle');
const fileInput = document.getElementById('file-input');
const transferList = document.getElementById('transfer-list');
const transferCountEl = document.getElementById('transfer-count');
const transferEmptyState = document.getElementById('transfer-empty-state');
const roomIdEl = document.getElementById('room-id');
const roomIdPillEl = document.getElementById('room-id-pill');
const roomQrSvgEl = document.getElementById('room-qr-svg');
const roomQrPanel = document.getElementById('room-qr-panel');
const qrTriggerMobile = document.getElementById('qr-trigger-mobile');
const copyBtn = document.getElementById('copy-room-btn');
const joinRoomForm = document.getElementById('join-room-form');
const joinRoomInput = document.getElementById('join-room-input');

// Bootstrap UI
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
            label: `Código QR de la sala ${roomName}`,
            quietZone: 2
        });
    } catch (err) {
        console.warn('No se pudo generar el QR de la sala:', err);
        roomQrSvgEl.textContent = roomName;
    }
}

if (qrTriggerMobile && roomQrPanel) {
    qrTriggerMobile.addEventListener('click', () => {
        const isHidden = roomQrPanel.hasAttribute('hidden');
        if (isHidden) {
            roomQrPanel.removeAttribute('hidden');
            qrTriggerMobile.setAttribute('aria-expanded', 'true');
        } else {
            roomQrPanel.setAttribute('hidden', '');
            qrTriggerMobile.setAttribute('aria-expanded', 'false');
        }
    });
}

if (copyBtn) {
    const originalCopyHtml = copyBtn.innerHTML;
    let copyResetTimer = null;

    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(window.location.href).then(() => {
            clearTimeout(copyResetTimer);
            copyBtn.innerHTML = `${ICON_CHECK}<span>¡Copiado!</span>`;
            copyBtn.classList.add('is-copied');
            copyResetTimer = setTimeout(() => {
                copyBtn.innerHTML = originalCopyHtml;
                copyBtn.classList.remove('is-copied');
            }, 2000);
        }).catch((err) => console.error('Error al copiar el enlace:', err));
    });
}

if (joinRoomInput) {
    joinRoomInput.addEventListener('input', () => {
        const sanitized = joinRoomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (joinRoomInput.value !== sanitized) {
            joinRoomInput.value = sanitized;
        }
        joinRoomInput.classList.remove('is-invalid');
    });
}

if (joinRoomForm && joinRoomInput) {
    joinRoomForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = joinRoomInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length < 4) {
            joinRoomInput.classList.add('is-invalid');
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
    const status = document.createElement('p');
    status.className = 'temp-status';
    status.setAttribute('role', 'status');
    status.textContent = msg;
    devicesContainer.prepend(status);
    setTimeout(() => status.remove(), 3000);
}

function updateTransferCount() {
    const count = transferList.querySelectorAll('transfer-item').length;
    if (transferCountEl) {
        transferCountEl.textContent = count === 1 ? '1 elemento' : `${count} elementos`;
    }
    if (transferEmptyState) {
        if (count > 0) {
            transferEmptyState.setAttribute('hidden', '');
        } else {
            transferEmptyState.removeAttribute('hidden');
        }
    }
}

function updateConnectionControls() {
    const activeCount = webrtcManager.getActivePeers().size;
    const isEnabled = activeCount > 0;

    if (dropZone) {
        dropZone.classList.toggle('is-disabled', !isEnabled);
        dropZone.setAttribute('aria-disabled', String(!isEnabled));
    }

    if (dropZoneSubtitle) {
        if (activeCount === 0) {
            dropZoneSubtitle.textContent = 'Vincula al menos un dispositivo para comenzar a enviar';
        } else if (activeCount === 1) {
            dropZoneSubtitle.textContent = 'Envío directo P2P y streaming de carpetas en ZIP sin límite de tamaño';
        } else {
            dropZoneSubtitle.textContent = `Envío broadcast a ${activeCount} dispositivos y carpetas en ZIP`;
        }
    }

    if (broadcastStatusEl) {
        if (activeCount === 0) {
            broadcastStatusEl.textContent = 'Vincula al menos un dispositivo para habilitar el envío directo P2P';
        } else if (activeCount === 1) {
            broadcastStatusEl.textContent = '1 dispositivo vinculado • Envío directo P2P';
        } else {
            broadcastStatusEl.textContent = `${activeCount} dispositivos vinculados • Envío broadcast P2P`;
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

    devicesContainer.innerHTML = '';
    const activePeers = webrtcManager.getActivePeers();

    devices.forEach((device) => {
        const card = document.createElement('device-card');
        const isConnected = activePeers.has(device.deviceId);
        const isPending = !isConnected && pendingPeers.has(device.deviceId);
        const status = isConnected ? 'connected' : (isPending ? 'pending' : 'available');

        card.device = { ...device, isConnected, status };

        card.addEventListener('connect', () => {
            if (!activePeers.has(device.deviceId) && !pendingPeers.has(device.deviceId)) {
                const timer = setTimeout(() => {
                    pendingPeers.delete(device.deviceId);
                    renderDevices(lastUsers);
                }, 30000);
                pendingPeers.set(device.deviceId, timer);
                signalingService.requestConnection(device.id, localDeviceId);
                renderDevices(lastUsers);
                showTemporaryStatus(`Solicitando vinculación con ${device.name}...`);
            }
        });

        card.addEventListener('disconnect', () => {
            clearPendingPeer(device.deviceId);
            webrtcManager.disconnectPeer(device.deviceId);
        });

        devicesContainer.appendChild(card);
    });
}

// Initial control state
updateConnectionControls();
updateTransferCount();

// Signaling Event Listeners
signalingService.addEventListener('connected', () => {
    signalingService.joinRoom(deviceName, roomName, localDeviceId);
});

signalingService.addEventListener('users-update', (e) => {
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

signalingService.addEventListener('connection-requested', (e) => {
    const { from, fromDeviceId } = e.detail;
    const sender = lastUsers.find((u) => u.deviceId === fromDeviceId);
    const senderName = sender ? sender.name : `Dispositivo (${from.substr(0, 4)})`;

    const confirmModal = document.getElementById('confirm-modal');
    const confirmMsg = document.getElementById('confirm-modal-msg');
    const acceptBtn = document.getElementById('confirm-accept-btn');
    const rejectBtn = document.getElementById('confirm-reject-btn');

    if (!confirmModal) {
        if (confirm(`El dispositivo "${senderName}" quiere vincularse contigo. ¿Aceptas?`)) {
            signalingService.acceptConnection(from, localDeviceId);
        } else {
            signalingService.rejectConnection(from, localDeviceId);
        }
        return;
    }

    confirmMsg.textContent = `El dispositivo "${senderName}" quiere vincularse contigo para transferir archivos. ¿Deseas aceptar la vinculación?`;

    const newAcceptBtn = acceptBtn.cloneNode(true);
    const newRejectBtn = rejectBtn.cloneNode(true);
    acceptBtn.parentNode.replaceChild(newAcceptBtn, acceptBtn);
    rejectBtn.parentNode.replaceChild(newRejectBtn, rejectBtn);

    let handled = false;
    const onClose = () => {
        confirmModal.removeEventListener('close', onClose);
        if (!handled) {
            handled = true;
            signalingService.rejectConnection(from, localDeviceId);
        }
        confirmModal.returnValue = '';
    };
    confirmModal.addEventListener('close', onClose);

    newAcceptBtn.addEventListener('click', () => {
        handled = true;
        signalingService.acceptConnection(from, localDeviceId);
        confirmModal.close('accept');
    });

    newRejectBtn.addEventListener('click', () => {
        handled = true;
        signalingService.rejectConnection(from, localDeviceId);
        confirmModal.close('reject');
    });
    confirmModal.showModal();
});

signalingService.addEventListener('connection-accepted', (e) => {
    const { from, fromDeviceId } = e.detail;
    clearPendingPeer(fromDeviceId);
    webrtcManager.initConnection(fromDeviceId, from, true);
});

signalingService.addEventListener('connection-rejected', (e) => {
    const { from, fromDeviceId } = e.detail;
    clearPendingPeer(fromDeviceId);
    renderDevices(lastUsers);
    const peer = lastUsers.find((u) => u.deviceId === fromDeviceId);
    const peerName = peer ? peer.name : `Dispositivo (${String(from || '').substr(0, 4)})`;
    showTemporaryStatus(`${peerName} rechazó la solicitud de vinculación.`);
});

// WebRTC Event Listeners
webrtcManager.addEventListener('peer-connected', (e) => {
    if (e.detail && e.detail.targetDeviceId) {
        clearPendingPeer(e.detail.targetDeviceId);
    }
    updateUIState();
});

webrtcManager.addEventListener('peer-disconnected', (e) => {
    const { targetDeviceId } = e.detail;
    clearPendingPeer(targetDeviceId);
    fileTransferService.peerDisconnected(targetDeviceId);
    updateUIState();
});

// File Transfer Event Listeners
fileTransferService.addEventListener('transfer-init', (e) => {
    const { fileId, file, type, streamUrl } = e.detail;
    const component = document.createElement('transfer-item');
    component.data = { id: fileId, name: file.name, size: file.size, type };
    transferList.prepend(component);
    transferComponents.set(fileId, component);
    updateTransferCount();

    if (streamUrl) {
        const a = document.createElement('a');
        a.href = streamUrl;
        a.download = file.name;
        a.click();
    }
});

fileTransferService.addEventListener('transfer-progress', (e) => {
    const { fileId, progress, speed } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
        component.updateProgress(progress, speed);
    }
});

fileTransferService.addEventListener('transfer-complete', (e) => {
    const { fileId, url, filename } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
        if (url) component.downloadUrl = url;
        component.updateProgress(100, 0);
    }
    if (url && filename) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
    }
});

fileTransferService.addEventListener('transfer-error', (e) => {
    const { fileId, message } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
        component.error = message;
    }
});

// Transfer List Event Delegation
transferList.addEventListener('cancel', (e) => {
    const { id } = e.detail;
    if (id) {
        fileTransferService.cancelTransfer(id);
    }
});

transferList.addEventListener('dismiss', (e) => {
    const { id, url } = e.detail;
    if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
    }
    if (id) {
        transferComponents.delete(id);
    }
    queueMicrotask(updateTransferCount);
});

// File UI Handling
async function handleFiles(files, items) {
    if (webrtcManager.getActivePeers().size === 0) {
        showTemporaryStatus('Vincula al menos un dispositivo antes de enviar archivos.');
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
        let zipName = 'Archivos.zip';
        if (entries.length > 0 && entries[0].fullPath) {
            const parts = entries[0].fullPath.split('/').filter(Boolean);
            if (parts.length > 1) zipName = parts[0] + '.zip';
        }
        await fileTransferService.sendStream({ name: zipName, size: totalSize }, iterator);
    }
}

function triggerFilePicker() {
    if (webrtcManager.getActivePeers().size === 0) {
        showTemporaryStatus('Vincula al menos un dispositivo antes de enviar archivos.');
        return;
    }
    fileInput.click();
}

dropZone.addEventListener('click', triggerFilePicker);
dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerFilePicker();
    }
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (webrtcManager.getActivePeers().size > 0) {
        dropZone.classList.add('drag-over');
    }
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files, e.dataTransfer.items);
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files, null);
    fileInput.value = '';
});

// Fallback for browsers without native <dialog closedby="any"> support (e.g., Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (e, dialog) => {
        const rect = dialog.getBoundingClientRect();
        return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };

    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
            pressedOutside = isOutsideDialog(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && isOutsideDialog(e, dialog)) {
                dialog.close();
            }
        });
    });
}

// Welcome Modal
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('welcome-modal');
    const closeBtn = document.getElementById('close-modal-btn');

    if (modal && !localStorage.getItem('p2p_welcome_seen')) {
        setTimeout(() => modal.showModal(), 400);
    }

    if (modal && closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.close('start');
            localStorage.setItem('p2p_welcome_seen', 'true');
        });
    }

    if (modal) {
        modal.addEventListener('close', () => {
            if (modal.returnValue === '' && !localStorage.getItem('p2p_welcome_seen')) {
                localStorage.setItem('p2p_welcome_seen', 'true');
            }
            modal.returnValue = '';
        });
    }
});

// PWA Service Worker Updates
function showUpdateToast(worker) {
    if (document.getElementById('update-toast')) return;

    const toast = document.createElement('div');
    toast.id = 'update-toast';
    toast.className = 'toast-notification';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
        <div class="toast-content">
            <p><strong>Nueva versión disponible</strong></p>
            <p>Actualiza para obtener los últimos cambios y mejoras.</p>
        </div>
        <div class="toast-actions">
            <button id="toast-dismiss-btn" class="btn-secondary" type="button">Ignorar</button>
            <button id="toast-refresh-btn" class="btn-primary" type="button">Actualizar</button>
        </div>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);

    toast.querySelector('#toast-refresh-btn').addEventListener('click', () => {
        worker.postMessage({ type: 'SKIP_WAITING' });
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    });

    toast.querySelector('#toast-dismiss-btn').addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    });
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then((reg) => {
            if (reg.waiting) showUpdateToast(reg.waiting);
            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        showUpdateToast(newWorker);
                    }
                });
            });
        }).catch((err) => console.error('Error al registrar Service Worker:', err));

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!refreshing) {
                refreshing = true;
                window.location.reload();
            }
        });
    });
}
