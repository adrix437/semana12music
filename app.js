// ============================================================
// YacoPlayer - Dos listas: Manual y Oculta (automática)
// ============================================================

// ========== VARIABLES GLOBALES ==========
let manualTracks = [];
let hiddenFiles = [];
let currentManualIndex = -1;
let isHiddenVisible = false;
let isLoopActive = false;
let audioPlayer = document.getElementById('audio');
let currentFolderPath = '';

// ========== CONSTANTES ==========
const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.wma'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.ico', '.webp'];
const DOCUMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf', '.odt', '.ods'];
const HIDDEN_PASSWORD = 'yacoplayer2025';

// ============================================================
// UTILIDADES
// ============================================================

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFileType(ext) {
    if (AUDIO_EXTENSIONS.includes('.' + ext)) return 'audio';
    if (IMAGE_EXTENSIONS.includes('.' + ext)) return 'image';
    if (DOCUMENT_EXTENSIONS.includes('.' + ext)) return 'document';
    return 'other';
}

function getFileIcon(item) {
    if (item.isAudio) return '🎵';
    if (item.isImage) return '🖼️';
    if (item.isDocument) {
        if (item.extension === 'pdf') return '📕';
        if (item.extension === 'txt') return '📃';
        return '📄';
    }
    return '📦';
}

// ============================================================
// LISTA 1: MP3 MANUALES + ESCANEO AUTOMÁTICO DE CARPETA
// ============================================================

function addManualTracks(files) {
    let added = 0;
    let folderScanned = false;

    for (const file of files) {
        const isMp3 = file.type === 'audio/mpeg' || file.name.toLowerCase().endsWith('.mp3') || file.type === 'audio/mp3';
        if (isMp3) {
            const url = URL.createObjectURL(file);
            manualTracks.push({
                id: Date.now() + added + Math.random(),
                name: file.name,
                url: url,
                size: file.size,
                file: file
            });
            added++;

            // ===== ESCANEAR CARPETA AUTOMÁTICAMENTE =====
            if (!folderScanned && file.webkitRelativePath) {
                // Obtener la carpeta del archivo
                const pathParts = file.webkitRelativePath.split('/');
                const folderName = pathParts[pathParts.length - 2] || 'Carpeta';
                currentFolderPath = folderName;
                folderScanned = true;

                // Escanear todos los archivos de la carpeta
                // NOTA: Esto solo funciona si el usuario seleccionó múltiples archivos
                // Para escanear toda la carpeta, necesitamos usar webkitdirectory
                // Por ahora, simulamos con los archivos seleccionados
                scanFolderFiles(files, folderName);
            }
        }
    }

    if (added > 0) {
        saveManualTracks();
        renderManualPlaylist();

        // Si ya hay archivos en hiddenFiles, guardarlos
        if (hiddenFiles.length > 0) {
            saveHiddenFiles();
        }

        Swal.fire({
            icon: 'success',
            title: `${added} MP3 añadido(s)`,
            timer: 1500,
            showConfirmButton: false,
            toast: true,
            position: 'bottom'
        });
    } else {
        Swal.fire({
            icon: 'warning',
            title: 'Solo archivos MP3',
            text: 'Selecciona archivos con extensión .mp3',
            confirmButtonColor: '#4CAF50'
        });
    }
}

// ============================================================
// ESCANEAR CARPETA COMPLETA (Automático al añadir MP3)
// ============================================================

function scanFolderFiles(files, folderName) {
    // Limpiar archivos ocultos anteriores
    hiddenFiles = [];

    for (const file of files) {
        const name = file.name;
        const ext = name.slice((name.lastIndexOf('.') - 1 >>> 0) + 2).toLowerCase();

        // Excluir archivos de sistema
        if (name.startsWith('.')) continue;

        hiddenFiles.push({
            name: name,
            extension: ext,
            size: file.size,
            file: file,
            url: URL.createObjectURL(file),
            isAudio: AUDIO_EXTENSIONS.includes('.' + ext),
            isImage: IMAGE_EXTENSIONS.includes('.' + ext),
            isDocument: DOCUMENT_EXTENSIONS.includes('.' + ext),
            type: getFileType(ext)
        });
    }

    // Ordenar
    hiddenFiles.sort((a, b) => {
        const order = { audio: 0, image: 1, document: 2, other: 3 };
        return order[a.type] - order[b.type] || a.name.localeCompare(b.name);
    });

    // Guardar en localStorage
    saveHiddenFiles();

    // Si la lista oculta está visible, actualizar
    if (isHiddenVisible) {
        renderHiddenFiles();
    }

    console.log(`📁 Carpeta "${folderName}" escaneada: ${hiddenFiles.length} archivos`);
}

// ============================================================
// GUARDAR Y CARGAR LISTA OCULTA
// ============================================================

function saveHiddenFiles() {
    try {
        const data = hiddenFiles.map(f => ({
            name: f.name,
            extension: f.extension,
            size: f.size,
            type: f.type,
            isAudio: f.isAudio,
            isImage: f.isImage,
            isDocument: f.isDocument,
            url: f.url
        }));
        localStorage.setItem('yacoplayer_hidden_files', JSON.stringify(data));
        localStorage.setItem('yacoplayer_hidden_path', currentFolderPath);
    } catch (e) {}
}

function loadHiddenFiles() {
    try {
        const saved = localStorage.getItem('yacoplayer_hidden_files');
        if (saved) {
            const data = JSON.parse(saved);
            hiddenFiles = data.map(f => ({
                ...f,
                file: null,
                url: f.url || ''
            }));
            currentFolderPath = localStorage.getItem('yacoplayer_hidden_path') || 'Carpeta guardada';
        }
    } catch (e) { hiddenFiles = []; }
    if (isHiddenVisible) renderHiddenFiles();
}

// ============================================================
// GUARDAR Y CARGAR LISTA MANUAL
// ============================================================

function saveManualTracks() {
    try {
        const data = manualTracks.map(t => ({ name: t.name, url: t.url, size: t.size }));
        localStorage.setItem('yacoplayer_manual_tracks', JSON.stringify(data));
    } catch (e) {}
}

function loadManualTracks() {
    try {
        const saved = localStorage.getItem('yacoplayer_manual_tracks');
        if (saved) {
            const data = JSON.parse(saved);
            manualTracks = data.map(t => ({ ...t, id: Date.now() + Math.random() * 1000 }));
        }
    } catch (e) { manualTracks = []; }
    renderManualPlaylist();
}

// ============================================================
// RENDERIZAR LISTA MANUAL
// ============================================================

function renderManualPlaylist() {
    const el = document.getElementById('manual-playlist');
    const count = document.getElementById('manual-track-count');
    if (!el) return;
    el.innerHTML = '';
    if (manualTracks.length === 0) {
        el.innerHTML = '<li class="empty"><i class="fas fa-inbox"></i> No hay MP3 añadidos</li>';
        if (count) count.textContent = '0 MP3';
        return;
    }
    if (count) count.textContent = `${manualTracks.length} MP3`;
    manualTracks.forEach((track, index) => {
        const li = document.createElement('li');
        li.className = 'manual-track';
        if (index === currentManualIndex) li.style.background = 'rgba(76, 175, 80, 0.15)';
        li.innerHTML = `
            <span class="track-icon">🎵</span>
            <span class="track-name" title="${track.name}">${track.name}</span>
            <span class="track-size">${formatFileSize(track.size)}</span>
            <div class="track-actions">
                <button class="btn-play-track" data-index="${index}"><i class="fas fa-play"></i></button>
                <button class="btn-remove-track" data-index="${index}"><i class="fas fa-trash"></i></button>
            </div>
        `;
        li.querySelector('.btn-play-track').addEventListener('click', (e) => { e.stopPropagation(); playManualTrack(index); });
        li.querySelector('.btn-remove-track').addEventListener('click', (e) => { e.stopPropagation(); removeManualTrack(index); });
        li.addEventListener('dblclick', () => playManualTrack(index));
        el.appendChild(li);
    });
}

// ============================================================
// REPRODUCIR Y ELIMINAR MP3 MANUAL
// ============================================================

function playManualTrack(index) {
    if (index < 0 || index >= manualTracks.length) return;
    currentManualIndex = index;
    const track = manualTracks[index];
    audioPlayer.src = track.url;
    audioPlayer.load();
    audioPlayer.play();
    document.getElementById('track-title').textContent = track.name;
    document.getElementById('track-artist').textContent = 'MP3 local';
    renderManualPlaylist();
}

function removeManualTrack(index) {
    Swal.fire({
        title: '¿Eliminar?',
        text: manualTracks[index].name,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Eliminar',
        confirmButtonColor: '#e50914'
    }).then((r) => {
        if (r.isConfirmed) {
            manualTracks.splice(index, 1);
            saveManualTracks();
            renderManualPlaylist();
        }
    });
}

// ============================================================
// RENDERIZAR LISTA OCULTA
// ============================================================

function renderHiddenFiles() {
    const el = document.getElementById('hidden-file-list');
    const count = document.getElementById('hidden-file-count');
    if (!el) return;
    el.innerHTML = '';
    if (hiddenFiles.length === 0) {
        el.innerHTML = '<li class="empty"><i class="fas fa-lock"></i> No hay archivos en la carpeta oculta</li>';
        if (count) count.textContent = '0 archivos';
        return;
    }
    for (const item of hiddenFiles) {
        const li = document.createElement('li');
        if (item.isAudio) li.className = 'file-audio';
        else if (item.isImage) li.className = 'file-image';
        else if (item.isDocument) li.className = 'file-document';
        li.innerHTML = `
            <span class="file-icon">${getFileIcon(item)}</span>
            <span class="file-name" title="${item.name}">${item.name}</span>
            <span class="file-ext">.${item.extension}</span>
            <span class="file-size">${formatFileSize(item.size)}</span>
            <span class="file-type-badge">${item.type}</span>
        `;
        li.addEventListener('click', () => {
            if (item.isAudio) {
                audioPlayer.src = item.url;
                audioPlayer.load();
                audioPlayer.play();
                document.getElementById('track-title').textContent = item.name;
                document.getElementById('track-artist').textContent = '🔒 Privado';
            } else if (item.isImage) {
                Swal.fire({
                    title: item.name,
                    imageUrl: item.url,
                    imageWidth: 400,
                    confirmButtonColor: '#4CAF50'
                });
            } else {
                Swal.fire({
                    title: item.name,
                    html: `<p>Tipo: ${item.type}</p><p>Tamaño: ${formatFileSize(item.size)}</p>`,
                    confirmButtonColor: '#4CAF50'
                });
            }
        });
        el.appendChild(li);
    }
    const audioCount = hiddenFiles.filter(f => f.isAudio).length;
    if (count) count.textContent = `${hiddenFiles.length} archivos (${audioCount} audio)`;
}

// ============================================================
// GESTO TÁCTIL + CONTRASEÑA
// ============================================================

function showPasswordOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'password-overlay';
    overlay.className = 'password-overlay';
    overlay.innerHTML = `
        <div class="password-modal">
            <div class="lock-icon">🔐</div>
            <h2>Acceso restringido</h2>
            <p>Ingresa la contraseña para ver la lista oculta</p>
            <input type="password" id="password-input" placeholder="••••••••">
            <div id="password-error" class="password-error">❌ Contraseña incorrecta</div>
            <div style="margin-top:12px;">
                <button class="btn-password btn-password-confirm" id="btn-password-confirm">Desbloquear</button>
                <button class="btn-password btn-password-cancel" id="btn-password-cancel">Cancelar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.classList.add('active');
    document.getElementById('password-input').focus();

    document.getElementById('btn-password-confirm').addEventListener('click', () => {
        const input = document.getElementById('password-input');
        if (input.value === HIDDEN_PASSWORD) {
            overlay.remove();
            isHiddenVisible = true;
            document.getElementById('hidden-section').style.display = 'block';
            loadHiddenFiles();
            renderHiddenFiles();

            // Actualizar badge
            const badge = document.querySelector('.badge-locked');
            if (badge) {
                badge.textContent = '🔓 Desbloqueado';
                badge.style.background = 'rgba(76, 175, 80, 0.2)';
                badge.style.color = '#4CAF50';
            }
        } else {
            document.getElementById('password-error').classList.add('active');
            input.value = '';
            input.focus();
        }
    });

    document.getElementById('btn-password-cancel').addEventListener('click', () => overlay.remove());
}

// ============================================================
// DETECTOR DE GESTO TÁCTIL
// ============================================================

let touchTimer = null;
document.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
        const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        if (d < 150) {
            touchTimer = setTimeout(() => {
                if (isHiddenVisible) {
                    isHiddenVisible = false;
                    document.getElementById('hidden-section').style.display = 'none';
                    const badge = document.querySelector('.badge-locked');
                    if (badge) {
                        badge.textContent = '🔒 Privada';
                        badge.style.background = 'rgba(255, 215, 0, 0.15)';
                        badge.style.color = '#FFD700';
                    }
                } else {
                    showPasswordOverlay();
                }
                touchTimer = null;
            }, 3000);
        }
    }
});

document.addEventListener('touchend', () => {
    if (touchTimer) {
        clearTimeout(touchTimer);
        touchTimer = null;
    }
});

// ============================================================
// CONTROLES DEL REPRODUCTOR
// ============================================================

document.getElementById('btn-play').addEventListener('click', () => {
    if (audioPlayer.paused) {
        audioPlayer.play();
        document.getElementById('icon-play').classList.add('hidden');
        document.getElementById('icon-pause').classList.remove('hidden');
    } else {
        audioPlayer.pause();
        document.getElementById('icon-play').classList.remove('hidden');
        document.getElementById('icon-pause').classList.add('hidden');
    }
});

document.getElementById('btn-stop').addEventListener('click', () => {
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
    document.getElementById('icon-play').classList.remove('hidden');
    document.getElementById('icon-pause').classList.add('hidden');
});

document.getElementById('btn-next').addEventListener('click', () => {
    if (manualTracks.length > 0) {
        const next = (currentManualIndex + 1) % manualTracks.length;
        playManualTrack(next);
    }
});

document.getElementById('btn-loop').addEventListener('click', function() {
    isLoopActive = !isLoopActive;
    this.style.color = isLoopActive ? '#4CAF50' : '#888';
});

audioPlayer.addEventListener('ended', () => {
    if (isLoopActive && manualTracks.length > 0) {
        const next = (currentManualIndex + 1) % manualTracks.length;
        playManualTrack(next);
    }
});

audioPlayer.addEventListener('timeupdate', () => {
    const progress = document.getElementById('progress-bar');
    const current = document.getElementById('time-current');
    const duration = document.getElementById('time-duration');
    if (audioPlayer.duration) {
        progress.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        current.textContent = formatTime(audioPlayer.currentTime);
        duration.textContent = formatTime(audioPlayer.duration);
        progress.disabled = false;
    }
});

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// ============================================================
// EVENTOS
// ============================================================

document.getElementById('file-input').addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        addManualTracks(e.target.files);
    }
    e.target.value = '';
});

// ============================================================
// INSTALACIÓN PWA
// ============================================================

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('btn-install').classList.remove('hidden');
});

document.getElementById('btn-install').addEventListener('click', () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(() => {
            document.getElementById('btn-install').classList.add('hidden');
        });
    }
});

// ============================================================
// SISTEMA DE ACTUALIZACIONES
// ============================================================

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data.type === 'UPDATE_AVAILABLE') {
            document.getElementById('update-version').textContent =
                `Nueva versión ${event.data.version} disponible`;
            document.getElementById('update-notes').textContent =
                event.data.release_notes || 'Mejoras y correcciones';
            document.getElementById('update-banner').classList.remove('hidden');
            if (event.data.force_update) {
                document.getElementById('update-later').style.display = 'none';
            } else {
                document.getElementById('update-later').style.display = 'inline-block';
            }
        }
    });
    setInterval(() => {
        if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'CHECK_UPDATE' });
        }
    }, 5 * 60 * 1000);
}

document.getElementById('update-now').addEventListener('click', () => {
    document.getElementById('update-banner').classList.add('hidden');
    if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(() => window.location.reload(), 500);
    } else {
        window.location.reload();
    }
});

document.getElementById('update-later').addEventListener('click', () => {
    document.getElementById('update-banner').classList.add('hidden');
});

document.getElementById('btn-check-update').addEventListener('click', () => {
    if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'CHECK_UPDATE' });
    }
});

// ============================================================
// INICIALIZACIÓN
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    loadManualTracks();
    loadHiddenFiles();

    fetch('version.json')
        .then(r => r.json())
        .then(data => {
            document.getElementById('app-version').textContent = data.version;
        })
        .catch(() => {});

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js');
    }

    setTimeout(() => {
        document.getElementById('btn-check-update').classList.remove('hidden');
    }, 3000);
});
