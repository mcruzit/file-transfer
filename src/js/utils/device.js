export function generateDeviceId() {
    let id = localStorage.getItem('p2p_device_id');
    if (!id) {
        id = 'dev_' + crypto.randomUUID().split('-')[0];
        localStorage.setItem('p2p_device_id', id);
    }
    return id;
}

export function getOrCreateRoom() {
    const params = new URLSearchParams(window.location.search);
    let room = params.get('room');
    if (!room) {
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        room = array[0].toString(36).substring(0, 6).toUpperCase();
        if (room.length < 6) room = room.padEnd(6, 'A');
        const newUrl = `${window.location.pathname}?room=${room}`;
        window.history.replaceState({ path: newUrl }, '', newUrl);
    }
    return room;
}

export function getDeviceName(deviceId) {
    const ua = navigator.userAgent;
    let os = 'Dispositivo';
    let browser = '';

    if (/android/i.test(ua)) {
        os = 'Android';
    } else if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
        os = 'iOS';
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
        os = 'macOS';
    } else if (/Windows/i.test(ua)) {
        os = 'Windows';
    } else if (/Linux/i.test(ua)) {
        os = 'Linux';
    }

    if (/chrome|crios/i.test(ua) && !/edge|edg/i.test(ua) && !/opr/i.test(ua)) {
        browser = 'Chrome';
    } else if (/firefox|fxios/i.test(ua)) {
        browser = 'Firefox';
    } else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) {
        browser = 'Safari';
    } else if (/edge|edg/i.test(ua)) {
        browser = 'Edge';
    } else if (/opr/i.test(ua)) {
        browser = 'Opera';
    }

    const browserStr = browser ? ` (${browser})` : '';
    const suffix = deviceId ? `-${deviceId.substr(-4)}` : '';
    return `${os}${browserStr}${suffix}`;
}
