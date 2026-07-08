import { Zip, ZipPassThrough } from './fflate.js';

export async function processDataTransfer(items) {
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

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file') {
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

export async function getTotalSize(entries) {
    let total = 0;
    for (const entry of entries) {
        total += await new Promise(resolve => entry.file(f => resolve(f.size)));
    }
    return total;
}

export async function* createZipIterator(entries) {
    let zipResolve = null;
    let pushQueue = [];
    let aborted = false;
    
    const zip = new Zip((err, dat, final) => {
        if (!err && dat.length > 0) {
            pushQueue.push({ dat, final });
        } else if (final) {
            pushQueue.push({ dat: new Uint8Array(0), final: true });
        }
        if (zipResolve) {
            zipResolve();
            zipResolve = null;
        }
    });

    // Background feeder
    (async () => {
        try {
            for (const entry of entries) {
                if (aborted) break;
                const fileStream = new ZipPassThrough(entry.fullPath.replace(/^\//, ''));
                zip.add(fileStream);
                const file = await new Promise((res, rej) => entry.file(res, rej));
                
                const CHUNK_SIZE = 1024 * 512; // 512KB chunks for feeding
                for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
                    if (aborted) break;
                    // Throttle feeding if queue gets too large (prevent RAM spike)
                    while (pushQueue.length > 20 && !aborted) {
                        await new Promise(r => setTimeout(r, 10));
                    }
                    if (aborted) break;
                    const slice = file.slice(offset, offset + CHUNK_SIZE);
                    const chunk = await new Promise((resolve, reject) => {
                        const r = new FileReader();
                        r.onload = e => resolve(new Uint8Array(e.target.result));
                        r.onerror = reject;
                        r.readAsArrayBuffer(slice);
                    });
                    fileStream.push(chunk, false);
                }
                fileStream.push(new Uint8Array(0), true);
            }
            zip.end();
        } catch (err) {
            console.error('Error during zip feeding:', err);
            if (!aborted) {
                pushQueue.push({ dat: new Uint8Array(0), final: true });
                if (zipResolve) zipResolve();
            }
        }
    })();

    // Consume queue
    try {
        while (true) {
            if (pushQueue.length === 0) {
                await new Promise(r => zipResolve = r);
            }
            const { dat, final } = pushQueue.shift();
            if (dat.length > 0) yield dat;
            if (final) break;
        }
    } finally {
        aborted = true; // Signal feeder to stop when iterator breaks
        if (zipResolve) zipResolve();
    }
}
