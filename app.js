
import { initializeApp } from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  sendPasswordResetEmail
} from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  getDocs,
  collection
} from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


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


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);

let isRegister = false;

function showMessage(text) {
  $("message").textContent = text;
}

function updateMode() {
  $("formTitle").textContent =
    isRegister ? "Buat Akun" : "Selamat Datang";

  $("formSubtitle").textContent =
    isRegister ? "Daftar akun baru" : "Login ke akun kamu";

  $("name").hidden = !isRegister;
  $("name").required = isRegister;

  $("submitBtn").textContent =
    isRegister ? "Daftar" : "Login";

  $("switchLabel").textContent =
    isRegister ? "Sudah punya akun?" : "Belum punya akun?";

  $("switchBtn").textContent =
    isRegister ? "Login" : "Daftar";

  $("forgotBtn").hidden = isRegister;
  showMessage("");
}

$("switchBtn").onclick = () => {
  isRegister = !isRegister;
  $("authForm").reset();
  updateMode();
};

function errorText(error) {
  const errors = {
    "auth/email-already-in-use": "Email sudah digunakan.",
    "auth/invalid-email": "Email tidak valid.",
    "auth/weak-password": "Password minimal 6 karakter.",
    "auth/invalid-credential": "Email atau password salah.",
    "auth/too-many-requests": "Terlalu banyak percobaan."
  };

  return errors[error.code] || error.message;
}

$("authForm").onsubmit = async e => {
  e.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;
  const name = $("name").value.trim();

  $("submitBtn").disabled = true;

  try {
    if (isRegister) {
      if (!name) throw new Error("Nama wajib diisi.");

      const result = await createUserWithEmailAndPassword(
        auth, email, password
      );

      await updateProfile(result.user, {
        displayName: name
      });

      await setDoc(doc(db, "users", result.user.uid), {
        uid: result.user.uid,
        name: name,
        email: email,
        createdAt: new Date().toISOString()
      });

    } else {
      await signInWithEmailAndPassword(
        auth, email, password
      );
    }

  } catch (error) {
    showMessage(errorText(error));
  } finally {
    $("submitBtn").disabled = false;
  }
};

$("forgotBtn").onclick = async () => {
  const email = $("email").value.trim();

  if (!email) {
    showMessage("Masukkan email terlebih dahulu.");
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("Link reset password sudah dikirim.");
  } catch (error) {
    showMessage(errorText(error));
  }
};

async function loadUsers() {
  $("usersTable").textContent = "";
  $("adminMessage").textContent = "Memuat data...";

  try {
    const snapshot = await getDocs(collection(db, "users"));

    $("totalUsers").textContent = snapshot.size;

    snapshot.forEach(item => {
      const user = item.data();
      const row = document.createElement("tr");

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
      "Gagal memuat: " + error.message;
  }
}

onAuthStateChanged(auth, async user => {
  if (!user) {
    $("loginPage").hidden = false;
    $("userDashboard").hidden = true;
    $("adminDashboard").hidden = true;
    return;
  }

  try {
    const token = await user.getIdTokenResult(true);
    const isAdmin = token.claims.admin === true;

    $("loginPage").hidden = true;
    $("userDashboard").hidden = isAdmin;
    $("adminDashboard").hidden = !isAdmin;

    if (isAdmin) {
      await loadUsers();
    } else {
      $("userName").textContent =
        user.displayName || "Pengguna";

      $("userEmail").textContent = user.email || "";
      $("userUid").textContent = user.uid;
    }

  } catch (error) {
    console.error(error);
    await signOut(auth);
  }
});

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

$("userLogout").onclick = () => signOut(auth);
$("adminLogout").onclick = () => signOut(auth);

updateMode();
