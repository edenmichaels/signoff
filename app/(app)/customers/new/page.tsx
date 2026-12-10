import type { Metadata } from "next";
import { HintBar } from "@/components/help";
import { CustomerForm } from "../customer-form";
import { createCustomer } from "../actions";

export const metadata: Metadata = { title: "New customer" };

export default function NewCustomerPage() {
  return (
    <main className="page max-w-2xl">
      <h1 className="page-title">New customer</h1>
      <HintBar id="customer-new" next="After saving, add their site: the address where the signs will go.">
        Add someone you make signs for. Only the name is needed; fill in the rest when you have it.
      </HintBar>
      <CustomerForm action={createCustomer} submitLabel="Save customer" />
    </main>
  );
}
