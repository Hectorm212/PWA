console.log('App Shell de DevConnect inicializado correctamente.');

const btnSync = document.getElementById('btn-sync');
if (btnSync) {
    btnSync.addEventListener('click', () => {
        alert('Pronto aquí implementaremos la sincronización con Background Sync.');
    });
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(registro => {
            console.log('¡Éxito! Service Worker registrado correctamente.', registro);
        })
        .catch(error => {
            console.warn('Error al registrar el Service Worker:', error);
        });
} else {
    console.error('Este navegador no soporta Service Workers.');
}

document.addEventListener('DOMContentLoaded', () => {
    const formulario = document.getElementById('form-post');
    const contenedorFeed = document.getElementById('feed');
    const campoContenido = document.getElementById('input-contenido');

    actualizarEstadoConexion();
    window.addEventListener('online', actualizarEstadoConexion);
    window.addEventListener('offline', actualizarEstadoConexion);

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const contenido = campoContenido.value.trim();
        if (!contenido) return;

        const nuevoPost = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            autor: 'Desarrollador Local',
            tiempo: new Date().toLocaleString('es-MX'),
            contenido
        };

        try {
            await guardarEnIndexDB('posts', nuevoPost);
            formulario.reset();
            await cargarYRenderizarPosts();
            mostrarMensaje('Publicación guardada en este dispositivo.');
        } catch (error) {
            console.error('No se pudo guardar la publicación en IndexedDB:', error);
            mostrarMensaje('No se pudo guardar la publicación. Revisa la consola.', true);
        }
    });

    contenedorFeed.addEventListener('click', async (evento) => {
        const botonEliminar = evento.target.closest('[data-delete-id]');
        if (!botonEliminar) return;

        try {
            await borrarDeIndexedDB('posts', botonEliminar.dataset.deleteId);
            await cargarYRenderizarPosts();
            mostrarMensaje('Publicación eliminada.');
        } catch (error) {
            console.error('No se pudo eliminar la publicación de IndexedDB:', error);
            mostrarMensaje('No se pudo eliminar la publicación. Revisa la consola.', true);
        }
    });

    cargarYRenderizarPosts().catch((error) => {
        console.error('No se pudieron cargar las publicaciones de IndexedDB:', error);
        mostrarMensaje('No se pudieron cargar las publicaciones. Revisa la consola.', true);
    });
});

async function cargarYRenderizarPosts() {
    const feed = document.getElementById('feed');
    const posts = await obtenerDeIndexedDB('posts');
    feed.replaceChildren();

    if (posts.length === 0) {
        const mensaje = document.createElement('p');
        mensaje.className = 'text-center text-gray-500 py-4';
        mensaje.textContent = 'No hay publicaciones locales todavía.';
        feed.appendChild(mensaje);
        return;
    }

    posts.forEach(post => {
        const tarjeta = document.createElement('article');
        tarjeta.className = 'bg-white p-4 rounded-lg shadow mb-4 flex justify-between items-start';

        const contenidoTarjeta = document.createElement('div');
        const autor = document.createElement('h2');
        autor.className = 'font-bold text-gray-800 text-sm mb-1';
        autor.textContent = post.autor;

        const tiempo = document.createElement('p');
        tiempo.className = 'text-xs text-gray-400 mb-2';
        tiempo.textContent = post.tiempo;

        const texto = document.createElement('p');
        texto.className = 'text-gray-700';
        texto.textContent = post.contenido;

        const botonEliminar = document.createElement('button');
        botonEliminar.type = 'button';
        botonEliminar.dataset.deleteId = post.id;
        botonEliminar.className = 'text-red-500 hover:text-red-700 text-xs p-1';
        botonEliminar.setAttribute('aria-label', `Eliminar publicación de ${post.autor}`);
        botonEliminar.textContent = 'Eliminar';

        contenidoTarjeta.append(autor, tiempo, texto);
        tarjeta.append(contenidoTarjeta, botonEliminar);
        feed.appendChild(tarjeta);
    });
}

function actualizarEstadoConexion() {
    const indicador = document.getElementById('connection-status');
    const conectado = navigator.onLine;
    indicador.textContent = conectado ? 'En línea' : 'Sin conexión';
    indicador.classList.toggle('text-green-200', conectado);
    indicador.classList.toggle('text-yellow-200', !conectado);
}

function mostrarMensaje(mensaje, esError = false) {
    const estado = document.getElementById('app-status');
    estado.textContent = mensaje;
    estado.classList.toggle('text-red-600', esError);
    estado.classList.toggle('text-gray-500', !esError);
}