"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      alert("Please enter name, email, and password");
      return;
    }

    try {
      setLoading(true);

      // 1) Create auth user
      const cred = await createUserWithEmailAndPassword(auth, email, password);

      // 2) Save user profile to Firestore
      await setDoc(doc(db, "users", cred.user.uid), {
        name,
        email,
        role: "user",
        createdAt: serverTimestamp(),
      });

      alert("✅ Account created successfully!");
      router.push("/dashboard");
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 50, color: "white" }}>
      <h1>Register</h1>

      <input
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{ display: "block", marginBottom: 10 }}
      />

      <input
        type="email"
        placeholder="Enter email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ display: "block", marginBottom: 10 }}
      />

      <input
        type="password"
        placeholder="Create password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ display: "block", marginBottom: 10 }}
      />

      <button onClick={handleRegister} disabled={loading}>
        {loading ? "Creating..." : "Create Account"}
      </button>

      <p style={{ marginTop: 20 }}>
        Already have an account?{" "}
        <a href="/login" style={{ color: "lightblue" }}>
          Login
        </a>
      </p>
    </div>
  );
}