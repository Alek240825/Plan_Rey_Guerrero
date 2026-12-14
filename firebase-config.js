// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCKBaWa2nyG3qyFZseZ0zThNKUslGvXzo8",
  authDomain: "plan-guerrero-rey.firebaseapp.com",
  projectId: "plan-guerrero-rey",
  storageBucket: "plan-guerrero-rey.firebasestorage.app",
  messagingSenderId: "1096623023588",
  appId: "1:1096623023588:web:bf62982833345529d6d3f1",
  measurementId: "G-4T87F2NFS5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);