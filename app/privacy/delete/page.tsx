import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/ui";

// Public page: Meta needs a data deletion instructions URL before the WhatsApp app can go live.
export const metadata: Metadata = { title: "Delete your data" };

const CONTACT = "veriart.tec@gmail.com";

export default function DeleteDataPage() {
  return (
    <main className="report">
      <div className="report__brand">
        <span className="brand" style={{ fontSize: 16 }}>
          <Mark size={20} />
          <span>VeriHO</span>
        </span>
      </div>

      <section className="stack-2">
        <h1 className="tn-title">Delete your data</h1>
        <p>To have VeriHO remove what it keeps about you:</p>
        <ol className="stack-2">
          <li>
            Email <a href={`mailto:${CONTACT}?subject=Delete%20my%20VeriHO%20data`}>{CONTACT}</a> from your own address, or
            ask your company&apos;s VeriHO coordinator.
          </li>
          <li>Say which company you work with and the WhatsApp number you used with VeriHO.</li>
          <li>
            We remove your personal details and your WhatsApp link within 30 days and reply to confirm. The company may keep
            work records it needs, without your name or number.
          </li>
        </ol>
        <p>
          To stop VeriHO messaging you right away, simply stop writing to it: it can only reply within 24 hours of your last
          message.
        </p>
        <p>
          <Link href="/privacy">Read the full privacy policy</Link>
        </p>
      </section>
    </main>
  );
}
