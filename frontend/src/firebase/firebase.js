import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  OAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBW77cjWjCufnkoEpUbliVlg3Nea2apGGo",
  authDomain: "ml-movie-recommendation-100ac.firebaseapp.com",
  projectId: "ml-movie-recommendation-100ac",
  storageBucket: "ml-movie-recommendation-100ac.firebasestorage.app",
  messagingSenderId: "755373235163",
  appId: "1:755373235163:web:952809979884c72e9a65fe",
  measurementId: "G-3RL9M1C5GH",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();
export const appleProvider = new OAuthProvider("apple.com");

export { RecaptchaVerifier, signInWithPhoneNumber };
