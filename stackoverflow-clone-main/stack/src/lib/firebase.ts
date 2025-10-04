import { initializeApp, getApps, getApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyDD_ypmxG6Ud2q8sNs3Gn5udCSf64CvUC0",
  authDomain: "mitul-3ff9f.firebaseapp.com",
  projectId: "mitul-3ff9f",
  storageBucket: "mitul-3ff9f.firebasestorage.app",
  messagingSenderId: "125420502081",
  appId: "1:125420502081:web:791e1aec2335ccfd745ac0",
};

export const firebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

