import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/ui";

// Public page: Meta asks for a terms of service URL for the WhatsApp app.
export const metadata: Metadata = { title: "Terms of use" };

const CONTACT = "veriart.tec@gmail.com";

export default function TermsPage() {
  return (
    <main className="report">
      <div className="report__brand">
        <span className="brand" style={{ fontSize: 16 }}>
          <Mark size={20} />
          <span>VeriHO</span>
        </span>
      </div>

      <section className="stack-2">
        <h1 className="tn-title">Terms of use</h1>
        <p>
          VeriHO is an operations system made by VeriART Tec and run for each company that uses it (for example, Design
          Matrix). By sending messages to a company&apos;s VeriHO WhatsApp number, you agree to these terms.
        </p>
        <ul className="stack-2">
          <li>Use VeriHO only for work for the company that gave you your code.</li>
          <li>Send only what you are allowed to share: site photos, notes, voice notes and locations.</li>
          <li>The company decides who sees your updates. VeriHO keeps them as described in the privacy policy.</li>
          <li>VeriHO is provided as is, and may change or stop. We are not liable for losses from using it.</li>
        </ul>
        <p>
          Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. <Link href="/privacy">Privacy policy</Link> ·{" "}
          <Link href="/delete">Delete your data</Link>
        </p>
      </section>
    </main>
  );
}
