import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDNqef89_sq_QaT92Vv8J-U3yOMP3woYnE",
  authDomain: "app-raiz-brasileira.firebaseapp.com",
  projectId: "app-raiz-brasileira",
  storageBucket: "app-raiz-brasileira.firebasestorage.app",
  messagingSenderId: "470507274322",
  appId: "1:470507274322:web:cd70c899ea35fa19609f8b",
  measurementId: "G-CZCBTZF30K"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
