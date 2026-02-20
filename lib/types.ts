// lib/types.ts
import { Timestamp } from "firebase/firestore";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  createdAt?: Timestamp;
};

export type Plan = {
  id: string;
  ownerId: string;
  name: string;
  totalAmount: number;
  months: number;
  createdAt?: Timestamp;
};

export type Installment = {
  id: string;
  ownerId: string;
  customerId: string;
  planId: string;
  amount: number;
  status: "pending" | "paid";
  dueDate: Timestamp;
  createdAt?: Timestamp;
  paidAt?: Timestamp;
  updatedAt?: Timestamp;
};