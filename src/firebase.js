import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBOtPFKr3u1AvpQwmiSSm9hzjmss5E5k30",
  authDomain: "novelkava-studio.firebaseapp.com",
  projectId: "novelkava-studio",
  storageBucket: "novelkava-studio.firebasestorage.app",
  messagingSenderId: "550404254437",
  appId: "1:550404254437:web:fea4b11a009d3bb7b8020c",
  measurementId: "G-KJ6BQ4WQB1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);