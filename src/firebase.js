// src/firebase.js
// ⚠️ SUBSTITUA PELOS SEUS DADOS DO FIREBASE CONSOLE
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyBPUm2nVrALLdloLtqgWKIb13kKfU-5J1A",
  authDomain: "controle-financeiro-1a03b.firebaseapp.com",
  projectId: "controle-financeiro-1a03b",
  storageBucket: "controle-financeiro-1a03b.firebasestorage.app",
  messagingSenderId: "746052336483",
  appId: "1:746052336483:web:cd3d904e22cf036bf03156",
  measurementId: "G-JPXVQ6RQ4H"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()
