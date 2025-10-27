// A simple, fixed-position debug overlay to show logs on the page.

let debugView: HTMLDivElement | null = null;
let logContainer: HTMLUListElement | null = null;
let isVisible = false;

function createDebugView() {
    if (document.getElementById('captures-debug-view')) {
        return;
    }

    debugView = document.createElement('div');
    debugView.id = 'captures-debug-view';
    Object.assign(debugView.style, {
        position: 'fixed',
        bottom: '10px',
        right: '10px',
        width: '350px',
        height: '250px',
        backgroundColor: 'rgba(0,0,0,0.8)',
        color: '#0f0',
        border: '1px solid #333',
        borderRadius: '5px',
        zIndex: '2147483647',
        display: 'none',
        flexDirection: 'column',
        fontFamily: 'monospace',
        fontSize: '11px',
        overflow: 'hidden',
    });

    const header = document.createElement('div');
    Object.assign(header.style, {
        backgroundColor: '#222',
        padding: '4px 8px',
        fontWeight: 'bold',
        cursor: 'move',
    });
    header.textContent = '[Captures Debug]';
    debugView.appendChild(header);

    logContainer = document.createElement('ul');
    Object.assign(logContainer.style, {
        listStyle: 'none',
        padding: '4px 8px',
        margin: 0,
        overflowY: 'auto',
        flex: '1',
    });
    debugView.appendChild(logContainer);
    
    try {
        // Attach as high as possible to avoid SPA client-side routing DOM wipes
        (document.documentElement || document.body).appendChild(debugView);
    } catch {
        document.body.appendChild(debugView);
    }

    // Make it draggable
    let isDragging = false;
    let offsetX = 0, offsetY = 0;
    header.addEventListener('mousedown', (e: MouseEvent) => {
        isDragging = true;
        offsetX = e.clientX - debugView!.offsetLeft;
        offsetY = e.clientY - debugView!.offsetTop;
    });
    document.addEventListener('mousemove', (e: MouseEvent) => {
        if (isDragging && debugView) {
            debugView.style.left = `${e.clientX - offsetX}px`;
            debugView.style.top = `${e.clientY - offsetY}px`;
        }
    });
    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
}

export function log(message: string, data?: any, level?: 'info'|'sync'|'error'|'success') {
    if (!isVisible || !logContainer) {
        return;
    }
    const li = document.createElement('li');
    const timestamp = new Date().toLocaleTimeString();
    const levelPrefix = level === 'sync' ? '[SYNC]' : level === 'error' ? '[ERROR]' : level === 'success' ? '[OK]' : '[INFO]';
    let logMessage = `[${timestamp}] ${levelPrefix} ${message}`;
    if (data) {
        try {
            logMessage += ` | ${JSON.stringify(data)}`;
        } catch {}
    }
    li.textContent = logMessage;
    Object.assign(li.style, {
        borderBottom: '1px solid #222',
        padding: '2px 0',
        color: (level === 'sync') ? '#FFD54F' : (level === 'error') ? '#F06292' : (level === 'success') ? '#66BB6A' : '#0f0',
        fontWeight: (level === 'sync' || level === 'error') ? '600' : '400',
    });

    logContainer.prepend(li);
    // Limit number of log entries
    if (logContainer.children.length > 100) {
        logContainer.removeChild(logContainer.lastChild!);
    }
}

export function setDebugViewVisibility(visible: boolean) {
    if (!debugView) {
        createDebugView();
    }
    isVisible = visible;
    if (debugView) {
        debugView.style.display = visible ? 'flex' : 'none';
    }
}
