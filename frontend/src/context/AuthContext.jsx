import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  deleteUser,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  githubProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "../firebase/firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState("");
  const [bio, setBio] = useState("");
  const [isGuest, setIsGuest] = useState(() => {
    try {
      return sessionStorage.getItem("cinedna_guest") === "true";
    } catch {
      return false;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsGuest(false);
        try {
          sessionStorage.removeItem("cinedna_guest");
          const userRef = doc(db, "users", firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            setProfilePhoto(data.photoData || firebaseUser.photoURL || "");
            setBio(data.bio || "");
          } else {
            setProfilePhoto(firebaseUser.photoURL || "");
            setBio("");
            await setDoc(userRef, {
              name:
                firebaseUser.displayName ||
                firebaseUser.email?.split("@")[0] ||
                firebaseUser.phoneNumber ||
                "Cinephile",
              email: firebaseUser.email || "",
              phone: firebaseUser.phoneNumber || "",
              photoData: firebaseUser.photoURL || "",
              bio: "",
              watchlist: [],
              recentlyViewed: [],
              recentSearches: [],
              createdAt: new Date().toISOString(),
            });
          }
        } catch {
          setProfilePhoto(firebaseUser.photoURL || "");
        }
      } else {
        setProfilePhoto("");
        setBio("");
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signupWithEmail = async (name, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const cleanName = name?.trim() || email.split("@")[0];
    await updateProfile(cred.user, { displayName: cleanName });
    await setDoc(
      doc(db, "users", cred.user.uid),
      {
        name: cleanName,
        email,
        photoData: "",
        bio: "",
        watchlist: [],
        recentlyViewed: [],
        recentSearches: [],
        createdAt: new Date().toISOString(),
      },
      { merge: true },
    );
    setUser({ ...cred.user, displayName: cleanName });
    setIsGuest(false);
    return { ...cred.user, displayName: cleanName };
  };

  const loginWithEmail = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    setIsGuest(false);
    return cred.user;
  };

  const loginWithProvider = async (providerName) => {
    const providerMap = {
      google: googleProvider,
      github: githubProvider,
    };
    const provider = providerMap[providerName];
    if (!provider) throw new Error("Unsupported sign-in provider");
    const cred = await signInWithPopup(auth, provider);
    setIsGuest(false);
    return cred.user;
  };

  const setupRecaptcha = (containerId) => {
    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
      } catch {
        // Ignore clear error
      }
    }
    window.recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
    });
    return window.recaptchaVerifier;
  };

  const sendPhoneOtp = async (
    phoneNumber,
    containerId = "cinedna-recaptcha",
  ) => {
    const verifier = setupRecaptcha(containerId);
    return signInWithPhoneNumber(auth, phoneNumber, verifier);
  };

  const verifyPhoneOtp = async (
    confirmationResult,
    otpCode,
    customName = "",
  ) => {
    const cred = await confirmationResult.confirm(otpCode);
    const cleanName =
      customName?.trim() ||
      cred.user.displayName ||
      cred.user.phoneNumber ||
      "Member";
    if (customName?.trim() && !cred.user.displayName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    await setDoc(
      doc(db, "users", cred.user.uid),
      {
        name: cleanName,
        phone: cred.user.phoneNumber || "",
      },
      { merge: true },
    );
    setIsGuest(false);
    return { ...cred.user, displayName: cleanName };
  };

  const updateUserProfileDetails = async ({ name, newBio, photoData }) => {
    if (!auth.currentUser) throw new Error("Please sign in to update profile.");
    const updates = {};
    if (typeof name === "string" && name.trim()) {
      await updateProfile(auth.currentUser, { displayName: name.trim() });
      updates.name = name.trim();
    }
    if (typeof newBio === "string") {
      updates.bio = newBio.trim();
      setBio(newBio.trim());
    }
    if (typeof photoData === "string") {
      updates.photoData = photoData;
      setProfilePhoto(photoData);
    }
    await setDoc(doc(db, "users", auth.currentUser.uid), updates, {
      merge: true,
    });
    setUser({
      ...auth.currentUser,
      displayName: updates.name || auth.currentUser.displayName,
    });
  };

  const changeUserPassword = async (currentPassword, newPassword) => {
    if (!auth.currentUser || !auth.currentUser.email) {
      throw new Error("Password change is available for email accounts.");
    }
    const credential = EmailAuthProvider.credential(
      auth.currentUser.email,
      currentPassword,
    );
    await reauthenticateWithCredential(auth.currentUser, credential);
    await updatePassword(auth.currentUser, newPassword);
  };

  const sendResetEmail = async () => {
    if (!auth.currentUser?.email) {
      throw new Error("No email address associated with this account.");
    }
    await sendPasswordResetEmail(auth, auth.currentUser.email);
  };

  const deleteUserAccount = async (password = "") => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("No active account found.");

    const providerId = currentUser.providerData?.[0]?.providerId;

    if (providerId === "password" && currentUser.email) {
      if (!password.trim()) {
        throw new Error("Please enter your password to confirm deletion.");
      }
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        password,
      );
      await reauthenticateWithCredential(currentUser, credential);
    } else if (providerId === "google.com") {
      googleProvider.setCustomParameters({ prompt: "select_account" });
      const result = await reauthenticateWithPopup(currentUser, googleProvider);
      const selectedEmail = (result.user.email || "").toLowerCase();
      const registeredEmail = (currentUser.email || "").toLowerCase();
      if (
        result.user.uid !== currentUser.uid ||
        (registeredEmail && selectedEmail !== registeredEmail)
      ) {
        throw new Error(
          "Please select your registered CineDNA account to delete. This is not your registered CineDNA account.",
        );
      }
    } else if (providerId === "github.com") {
      const result = await reauthenticateWithPopup(currentUser, githubProvider);
      const selectedEmail = (result.user.email || "").toLowerCase();
      const registeredEmail = (currentUser.email || "").toLowerCase();
      if (
        result.user.uid !== currentUser.uid ||
        (registeredEmail && selectedEmail && selectedEmail !== registeredEmail)
      ) {
        throw new Error(
          "Please select your registered CineDNA account to delete. This is not your registered CineDNA account.",
        );
      }
    }

    const uid = currentUser.uid;
    try {
      await deleteDoc(doc(db, "users", uid));
    } catch {
      // Proceed with auth deletion even if user doc does not exist
    }

    await deleteUser(currentUser);

    setUser(null);
    setProfilePhoto("");
    setBio("");
    setIsGuest(false);
    try {
      sessionStorage.removeItem("cinedna_guest");
      sessionStorage.removeItem("cinedna_entered");
    } catch {
      // Ignore storage error
    }
  };

  const enterAsGuest = useCallback(() => {
    setIsGuest(true);
    try {
      sessionStorage.setItem("cinedna_guest", "true");
    } catch {
      // Ignore storage error
    }
  }, []);

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfilePhoto("");
    setBio("");
    setIsGuest(false);
    try {
      sessionStorage.removeItem("cinedna_guest");
      sessionStorage.removeItem("cinedna_entered");
    } catch {
      // Ignore storage error
    }
  };

  const displayName = user
    ? user.displayName ||
      user.email?.split("@")[0] ||
      user.phoneNumber ||
      "Member"
    : isGuest
      ? "Guest"
      : "";

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest,
        authLoading,
        displayName,
        profilePhoto,
        bio,
        signupWithEmail,
        loginWithEmail,
        loginWithProvider,
        sendPhoneOtp,
        verifyPhoneOtp,
        updateUserProfileDetails,
        changeUserPassword,
        sendResetEmail,
        deleteUserAccount,
        enterAsGuest,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
