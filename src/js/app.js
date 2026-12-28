import '../components/DeviceCard.js';
import '../components/TransferItem.js';
import { generateDeviceId, getOrCreateRoom, getDeviceName } from './utils/device.js';
import { SignalingService } from './services/SignalingService.js';
import { WebRTCManager } from './services/WebRTCManager.js';
import { FileTransferService } from './services/FileTransferService.js';
import { processDataTransfer, getTotalSize, createZipIterator } from './utils/zipHandler.js';

// Initialize context
const localDeviceId = generateDeviceId();
const roomName = getOrCreateRoom();
const deviceName = getDeviceName(localDeviceId);

// Initialize Services
const signalingService = new SignalingService();
const webrtcManager = new WebRTCManager(signalingService, localDeviceId);
const fileTransferService = new FileTransferService(webrtcManager);

let lastUsers = [];
const transferComponents = new Map(); // fileId -> transfer-item element

// UI Elements
const devicesContainer = document.getElementById('devices-container');
const deviceNameEl = document.getElementById('device-name');
const transferZone = document.getElementById('transfer-zone');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const transferList = document.getElementById('transfer-list');
const roomBadge = document.getElementById('my-room');
const roomIdEl = document.getElementById('room-id');
const copyBtn = document.getElementById('copy-room-btn');

// Bootstrap UI
deviceNameEl.textContent = deviceName;

if (roomBadge && roomIdEl) {
    roomIdEl.textContent = roomName;
    roomBadge.classList.remove('hidden');
}

if (copyBtn) {
    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(window.location.href).then(() => {
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = '<span style="font-size: 0.75rem; margin-right: 4px;">¡Copiado!</span>';
            copyBtn.style.color = 'var(--success)';
            setTimeout(() => {
                copyBtn.innerHTML = originalHTML;
                copyBtn.style.color = '';
            }, 2000);
        }).catch(err => console.error('Error al copiar el enlace:', err));
    });
}

function showTemporaryStatus(msg) {
    const status = document.createElement('p');
    status.className = 'status-msg animate-fade-in';
    status.textContent = msg;
    devicesContainer.prepend(status);
    setTimeout(() => status.remove(), 3000);
}

function updateUIState() {
    if (webrtcManager.getActivePeers().size > 0) {
        transferZone.classList.remove('hidden');
    } else {
        transferZone.classList.add('hidden');
    }
    renderDevices(lastUsers);
}

function renderDevices(devices) {
    if (devices.length === 0) {
        devicesContainer.innerHTML = '<p class="status-msg">No se detectaron otros dispositivos en la red.</p>';
        return;
    }

    devicesContainer.innerHTML = '';
    const activePeers = webrtcManager.getActivePeers();

    devices.forEach(device => {
        const card = document.createElement('device-card');
        const isConnected = activePeers.has(device.deviceId);
        card.device = { ...device, isConnected };

        card.addEventListener('connect', () => {
            if (!activePeers.has(device.deviceId)) {
                signalingService.requestConnection(device.id, localDeviceId);
                showTemporaryStatus(`Solicitando vinculación con ${device.name}...`);
            }
        });

        card.addEventListener('disconnect', () => {
            webrtcManager.disconnectPeer(device.deviceId);
        });

        devicesContainer.appendChild(card);
    });
}

// Signaling Event Listeners
signalingService.addEventListener('connected', () => {
    signalingService.joinRoom(deviceName, roomName, localDeviceId);
});

signalingService.addEventListener('users-update', (e) => {
    const users = e.detail;
    lastUsers = users.filter(u => u.id !== signalingService.localId);
    renderDevices(lastUsers);
});

signalingService.addEventListener('connection-requested', (e) => {
    const { from, fromDeviceId } = e.detail;
    const sender = lastUsers.find(u => u.deviceId === fromDeviceId);
    const senderName = sender ? sender.name : `Dispositivo (${from.substr(0, 4)})`;

    const confirmModal = document.getElementById('confirm-modal');
    const confirmMsg = document.getElementById('confirm-modal-msg');
    const acceptBtn = document.getElementById('confirm-accept-btn');
    const rejectBtn = document.getElementById('confirm-reject-btn');

    if (!confirmModal) {
        if (confirm(`El dispositivo "${senderName}" quiere vincularse contigo. ¿Aceptas?`)) {
            signalingService.acceptConnection(from, localDeviceId);
        }
        return;
    }

    confirmMsg.textContent = `El dispositivo "${senderName}" quiere vincularse contigo para transferir archivos. ¿Deseas aceptar la vinculación?`;

    const newAcceptBtn = acceptBtn.cloneNode(true);
    const newRejectBtn = rejectBtn.cloneNode(true);
    acceptBtn.parentNode.replaceChild(newAcceptBtn, acceptBtn);
    rejectBtn.parentNode.replaceChild(newRejectBtn, rejectBtn);

    newAcceptBtn.addEventListener('click', () => {
        signalingService.acceptConnection(from, localDeviceId);
        confirmModal.close();
    });

    newRejectBtn.addEventListener('click', () => confirmModal.close());
    confirmModal.showModal();
});

signalingService.addEventListener('connection-accepted', (e) => {
    const { from, fromDeviceId } = e.detail;
    webrtcManager.initConnection(fromDeviceId, from, true);
});

// WebRTC Event Listeners
webrtcManager.addEventListener('peer-connected', () => updateUIState());
webrtcManager.addEventListener('peer-disconnected', (e) => {
    const { targetDeviceId } = e.detail;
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

    if (streamUrl) {
        const a = document.createElement('a');
        a.href = streamUrl;
        a.download = file.name;
        a.click();
    }
});

fileTransferService.addEventListener('transfer-progress', (e) => {
    const { fileId, progress } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
        component.progress = progress;
    }
});

fileTransferService.addEventListener('transfer-complete', (e) => {
    const { fileId, url, filename } = e.detail;
    const component = transferComponents.get(fileId);
    if (component) {
        if (url) component.downloadUrl = url;
        component.progress = 100;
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
});

// File UI Handling
async function handleFiles(files, items) {
    let entries = [];
    if (items && items.length > 0 && items[0].webkitGetAsEntry) {
        entries = await processDataTransfer(items);
    } else {
        entries = Array.from(files).map(f => ({
            isFile: true,
            fullPath: f.webkitRelativePath || f.name,
            file: (cb) => cb(f)
        }));
    }

    if (entries.length === 0) return;

    if (entries.length === 1 && entries[0].isFile) {
        entries[0].file(f => fileTransferService.sendFiles([f]));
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

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files, e.dataTransfer.items);
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files, null);
    fileInput.value = ''; // Reset so same files can be selected again
});

// Welcome Modal
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('welcome-modal');
    const closeBtn = document.getElementById('close-modal-btn');

    if (!localStorage.getItem('p2p_welcome_seen')) {
        setTimeout(() => modal.showModal(), 500);
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.close();
            localStorage.setItem('p2p_welcome_seen', 'true');
        });
    }
});

// PWA Service Worker Updates
function showUpdateToast(worker) {
    if (document.getElementById('update-toast')) return;

    const toast = document.createElement('div');
    toast.id = 'update-toast';
    toast.className = 'toast-notification';
    toast.innerHTML = `
        <div class="toast-content">
            <p><strong>Nueva versión disponible</strong></p>
            <p style="font-size: 0.8rem; color: var(--text-dim); margin-top: 4px;">Actualiza para obtener los últimos cambios y mejoras.</p>
        </div>
        <div class="toast-actions">
            <button id="toast-refresh-btn" class="btn-elegant">Actualizar</button>
            <button id="toast-dismiss-btn" class="btn-secondary">Ignorar</button>
        </div>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);

    toast.querySelector('#toast-refresh-btn').addEventListener('click', () => {
        worker.postMessage({ type: 'SKIP_WAITING' });
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 500);
    });

    toast.querySelector('#toast-dismiss-btn').addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 500);
    });
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(reg => {
            if (reg.waiting) showUpdateToast(reg.waiting);
            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        showUpdateToast(newWorker);
                    }
                });
            });
        }).catch(err => console.error('Error al registrar Service Worker:', err));

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!refreshing) {
                refreshing = true;
                window.location.reload();
            }
        });
    });
}
