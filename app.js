import { initializeApp } from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection
} from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyBL8L52MAviiq2rWQ4GuEcFV_LL2Ag1X5k",
  authDomain: "apadahjir-7b771.firebaseapp.com",
  databaseURL: "https://apadahjir-7b771-default-rtdb.firebaseio.com",
  projectId: "apadahjir-7b771",
  storageBucket: "apadahjir-7b771.firebasestorage.app",
  messagingSenderId: "52610492054",
  appId: "1:52610492054:web:8f16f30b9ad115005e04b7",
  measurementId: "G-YGELRQEKLY"
};

// INITIALIZE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();

const $ = id => document.getElementById(id);

// PESAN ERROR
function errorText(error) {
  const errors = {
    "auth/popup-closed-by-user":
      "Login Google dibatalkan.",

    "auth/popup-blocked":
      "Popup diblokir browser. Izinkan popup.",

    "auth/unauthorized-domain":
      "Domain website belum diizinkan di Firebase.",

    "auth/api-key-not-valid":
      "API Key Firebase tidak valid. Periksa konfigurasi Firebase.",

    "auth/network-request-failed":
      "Periksa koneksi internet kamu."
  };

  return errors[error.code] || error.message;
}

// LOGIN GOOGLE
$("googleBtn").onclick = async () => {
  $("googleBtn").disabled = true;
  $("message").textContent = "Menghubungkan ke Google...";

  try {
    await signInWithPopup(auth, googleProvider);
    $("message").textContent = "";

  } catch (error) {
    $("message").textContent = errorText(error);

  } finally {
    $("googleBtn").disabled = false;
  }
};

// BUAT PROFIL FIRESTORE JIKA BELUM ADA
async function createUserProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      name: user.displayName || "Pengguna Google",
      email: user.email || "",
      photo: user.photoURL || "",
      createdAt: new Date().toISOString()
    });
  }
}

// TAMPILKAN DASHBOARD USER
function showUser(user) {
  $("loginPage").hidden = true;
  $("userDashboard").hidden = false;
  $("adminDashboard").hidden = true;

  $("userName").textContent =
    user.displayName || "Pengguna";

  $("userEmail").textContent =
    user.email || "";

  $("userUid").textContent =
    user.uid;

  $("userPhoto").src =
    user.photoURL || "";
}

// DAFTAR PENGGUNA UNTUK ADMIN
async function loadUsers() {
  $("usersTable").textContent = "";
  $("adminMessage").textContent = "Memuat pengguna...";

  try {
    const snapshot = await getDocs(collection(db, "users"));

    $("totalUsers").textContent = snapshot.size;

    snapshot.forEach(item => {
      const user = item.data();
      const row = document.createElement("tr");

      const photoCell = document.createElement("td");
      const photo = document.createElement("img");

      photo.className = "table-photo";
      photo.alt = "Foto";

      if (user.photo) {
        photo.src = user.photo;
      }

      photoCell.appendChild(photo);

      row.appendChild(photoCell);

      [user.name || "-", user.email || "-", user.uid || item.id]
        .forEach(value => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });

      $("usersTable").appendChild(row);
    });

    $("adminMessage").textContent = "";

  } catch (error) {
    $("adminMessage").textContent =
      "Gagal memuat pengguna: " + error.message;
  }
}

// CEK STATUS LOGIN DAN ADMIN
onAuthStateChanged(auth, async user => {
  if (!user) {
    $("loginPage").hidden = false;
    $("userDashboard").hidden = true;
    $("adminDashboard").hidden = true;
    return;
  }

  try {
    await createUserProfile(user);

    const token = await user.getIdTokenResult(true);
    const isAdmin = token.claims.admin === true;

    if (isAdmin) {
      $("loginPage").hidden = true;
      $("userDashboard").hidden = true;
      $("adminDashboard").hidden = false;

      await loadUsers();

    } else {
      showUser(user);
    }

  } catch (error) {
    console.error(error);

    $("message").textContent =
      "Gagal memuat profil: " + error.message;

    await signOut(auth);
  }
});

// REFRESH DATA
$("refreshUsers").onclick = async () => {
  const user = auth.currentUser;

  if (!user) return;

  const token = await user.getIdTokenResult();

  if (token.claims.admin !== true) {
    $("adminMessage").textContent = "Akses ditolak.";
    return;
  }

  await loadUsers();
};

// LOGOUT
$("userLogout").onclick = () => signOut(auth);
$("adminLogout").onclick = () => signOut(auth);
