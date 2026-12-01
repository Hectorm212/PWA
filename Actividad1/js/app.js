const feedStatus = document.getElementById("firebase-status");
const postsList = document.getElementById("posts-list");
const postForm = document.getElementById("form-firestore-test");
const postModal = document.getElementById("modal-post");
const saveButton = document.getElementById("btn-guardar-firestore");

function setFeedStatus(message, isError) {
    feedStatus.textContent = message;
    feedStatus.classList.toggle("text-red-600", isError);
    feedStatus.classList.toggle("text-gray-500", !isError);
}

function renderPosts(snapshot) {
    postsList.replaceChildren();

    if (snapshot.empty) {
        setFeedStatus("Aún no hay publicaciones. ¡Comparte la primera!", false);
        return;
    }

    setFeedStatus("", false);
    snapshot.forEach((postDocument) => {
        const post = postDocument.data();
        const article = document.createElement("article");
        article.className = "bg-white rounded-xl shadow-sm p-4 mb-3";

        const author = document.createElement("h2");
        author.className = "font-semibold text-gray-800";
        author.textContent = post.autor || "Autor desconocido";

        const message = document.createElement("p");
        message.className = "text-gray-700 mt-2 whitespace-pre-wrap";
        message.textContent = post.mensaje || "";

        const timestamp = document.createElement("p");
        timestamp.className = "text-xs text-gray-500 mt-3";
        const createdAt = post.createdAt;
        timestamp.textContent = createdAt && typeof createdAt.toDate === "function"
            ? createdAt.toDate().toLocaleString()
            : postDocument.metadata.hasPendingWrites
                ? "Guardando..."
                : "";

        article.append(author, message, timestamp);
        postsList.append(article);
    });
}

function connectToFirestore() {
    const firestore = window.dbFirestore;
    if (!firestore) {
        const detail = window.firebaseInitializationError?.message;
        setFeedStatus(
            detail ? `Firebase no está disponible: ${detail}` : "Firebase no está disponible.",
            true
        );
        return;
    }

    const persistenceReady = window.firebasePersistenceReady || Promise.resolve(false);
    persistenceReady.then((persistenceEnabled) => {
        if (!persistenceEnabled) {
            console.warn("[Firebase] La app funcionará online sin persistencia local.");
        }

        firestore.collection("posts")
            .orderBy("createdAt", "desc")
            .onSnapshot(
                renderPosts,
                (error) => {
                    console.error("[Firebase] No se pudieron cargar las publicaciones:", error);
                    setFeedStatus(`No se pudieron cargar las publicaciones: ${error.message}`, true);
                }
            );
    });
}

document.getElementById("btn-nuevo-post").addEventListener("click", () => {
    postModal.classList.remove("hidden");
    document.getElementById("input-autor").focus();
});

document.getElementById("btn-cerrar-modal").addEventListener("click", () => {
    postModal.classList.add("hidden");
});

postModal.addEventListener("click", (event) => {
    if (event.target === postModal) {
        postModal.classList.add("hidden");
    }
});

postForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const firestore = window.dbFirestore;
    if (!firestore) {
        const detail = window.firebaseInitializationError?.message;
        setFeedStatus(detail ? `Firebase no está disponible: ${detail}` : "Firebase no está disponible.", true);
        return;
    }

    const autor = document.getElementById("input-autor").value.trim();
    const mensaje = document.getElementById("input-mensaje").value.trim();
    if (!autor || !mensaje) {
        return;
    }

    saveButton.disabled = true;
    saveButton.setAttribute("aria-busy", "true");
    setFeedStatus("Guardando publicación en Firebase...", false);

    try {
        const savePromise = firestore.collection("posts").add({
            autor,
            mensaje,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        postForm.reset();
        postModal.classList.add("hidden");
        setFeedStatus("Publicación guardada localmente; sincronizando con Firebase...", false);

        savePromise.then(() => {
            setFeedStatus("Publicación guardada correctamente en Firebase.", false);
        }).catch((error) => {
            console.error("[Firebase] No se pudo guardar la publicación:", error);
            setFeedStatus(`No se pudo guardar la publicación: ${error.message}`, true);
        });
    } catch (error) {
        console.error("[Firebase] No se pudo guardar la publicación:", error);
        setFeedStatus(`No se pudo guardar la publicación: ${error.message}`, true);
    } finally {
        saveButton.disabled = false;
        saveButton.removeAttribute("aria-busy");
    }
});

document.getElementById("btn-sync").addEventListener("click", () => {
    if (navigator.onLine) {
        setFeedStatus("Firebase sincroniza los cambios automáticamente.", false);
    } else {
        setFeedStatus("Sin conexión: los cambios se sincronizarán al reconectarte.", false);
    }
});

window.addEventListener("offline", () => {
    setFeedStatus("Sin conexión. Firebase guardará los cambios pendientes localmente.", false);
});

window.addEventListener("online", () => {
    setFeedStatus("Conexión restablecida. Sincronizando con Firebase...", false);
});

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
        .then((registration) => {
            console.log("[PWA] Service Worker registrado:", registration.scope);
        })
        .catch((error) => {
            console.warn("[PWA] No se pudo registrar el Service Worker:", error);
        });
}

connectToFirestore();
