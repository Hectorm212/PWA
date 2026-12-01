const firebaseConfig = {
  apiKey: "AIzaSyADDujqdMyJffOzhuumuAC2uibBRi2yy9Y",
  authDomain: "app-resenas-ac227.firebaseapp.com",
  projectId: "app-resenas-ac227",
  storageBucket: "app-resenas-ac227.firebasestorage.app",
  messagingSenderId: "463818385336",
  appId: "1:463818385336:web:343ef425c23d2a2b22d14d"
};

let dbFirestore = null;

try {
  if (typeof firebase === "undefined") {
    throw new Error("No se pudo cargar el SDK de Firebase.");
  }

  const firebaseApp = firebase.apps.length
    ? firebase.app()
    : firebase.initializeApp(firebaseConfig);

  dbFirestore = firebase.firestore(firebaseApp);
  window.dbFirestore = dbFirestore;
  window.firebasePersistenceReady = dbFirestore
    .enablePersistence({ synchronizeTabs: true })
    .then(() => true)
    .catch((error) => {
      console.warn("[Firebase] Persistencia offline no disponible:", error);
      return false;
    });

  console.log("[Firebase] App inicializada para el proyecto:", firebaseConfig.projectId);
} catch (error) {
  window.firebaseInitializationError = error;
  console.error("[Firebase] No se pudo inicializar Firebase:", error);
}