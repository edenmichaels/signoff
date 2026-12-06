import type { Metadata } from "next";
import { CustomerForm } from "../customer-form";
import { createCustomer } from "../actions";

export const metadata: Metadata = { title: "New customer" };

export default function NewCustomerPage() {
  return (
    <main className="page max-w-2xl">
      <h1 className="page-title">New customer</h1>
      <CustomerForm action={createCustomer} submitLabel="Save customer" />
    </main>
  );
}
