"use client";

import { useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";

export default function Home() {

  const testFirebase = async () => {
    try {
      await addDoc(collection(db, "test"), {
        message: "Firebase works!",
        createdAt: new Date(),
      });
      alert("🔥 Firebase Connected Successfully!");
    } catch (error) {
      console.error(error);
      alert("❌ Firebase Error");
    }
  };

  return (
    <div style={{ padding: 50 }}>
      <h1>Aqsat SaaS</h1>
      <button onClick={testFirebase}>
        Test Firebase
      </button>
    </div>
  );
}