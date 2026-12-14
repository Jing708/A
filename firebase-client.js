import { firebaseConfig } from "./firebase-config.js?v=api-key-20261214-1";

const sdkBase = "https://www.gstatic.com/firebasejs/11.10.0";
const isConfigured = Object.values(firebaseConfig).every(value =>
  typeof value === "string" && value && !value.startsWith("YOUR_")
);

async function createClient() {
  if (!isConfigured) return null;

  try {
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import(sdkBase + "/firebase-app.js"),
      import(sdkBase + "/firebase-auth.js"),
      import(sdkBase + "/firebase-firestore.js")
    ]);

    const app = appSdk.initializeApp(firebaseConfig);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    const provider = new authSdk.GoogleAuthProvider();

    async function saveState(state) {
      const user = auth.currentUser;
      if (!user) throw new Error("請先登入 Firebase 帳號。");

      const stateRef = firestoreSdk.doc(db, "users", user.uid, "app", "state");
      const payload = JSON.parse(JSON.stringify(state));
      payload.logged = false;
      payload.updatedAt = Date.now();
      for (const item of payload.wardrobe || []) delete item.image;

      await firestoreSdk.setDoc(stateRef, payload);
    }

    async function loadState() {
      const user = auth.currentUser;
      if (!user) return null;

      const snapshot = await firestoreSdk.getDoc(
        firestoreSdk.doc(db, "users", user.uid, "app", "state")
      );
      return snapshot.exists() ? snapshot.data() : null;
    }

    return {
      ready: true,
      watchAuth: callback => authSdk.onAuthStateChanged(auth, callback),
      signIn: () => authSdk.signInWithRedirect(auth, provider),
      completeSignInRedirect: () => authSdk.getRedirectResult(auth),
      signOut: () => authSdk.signOut(auth),
      saveState,
      loadState
    };
  } catch (error) {
    console.error("Style Me Firebase initialization failed.", error);
    return null;
  }
}

export const firebaseClient = await createClient();
