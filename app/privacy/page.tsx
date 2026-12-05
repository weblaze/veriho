import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/ui";

// Public page: Meta needs a privacy policy URL before the WhatsApp app can go live.
export const metadata: Metadata = { title: "Privacy policy" };

const CONTACT = "veriart.tec@gmail.com";

export default function PrivacyPage() {
  return (
    <main className="report">
      <div className="report__brand">
        <span className="brand" style={{ fontSize: 16 }}>
          <Mark size={20} />
          <span>VeriHO</span>
        </span>
      </div>

      <section className="stack-2">
        <h1 className="tn-title">Privacy policy</h1>
        <p className="tn-muted">Last updated 5 December 2026</p>
        <p>
          VeriHO is an operations system for construction and fit-out teams. It is made by VeriART Tec and run for each
          company that uses it (for example, Design Matrix). This page explains what VeriHO keeps about the people who use
          it, including through WhatsApp, and how to have it removed.
        </p>
      </section>

      <section className="stack-2">
        <h2 className="tn-heading">What VeriHO keeps</h2>
        <ul className="stack-2">
          <li><strong>About people on a team:</strong> name, role, phone number, WhatsApp number and, for office staff, a username. Passphrases are stored only as one-way hashes.</li>
          <li><strong>Messages sent to VeriHO on WhatsApp:</strong> text, photos, videos, voice notes and shared locations, with the time they were sent. These are site updates and are filed to the project they belong to.</li>
          <li><strong>Work records:</strong> projects, tasks, materials, approvals, and who confirmed or changed what.</li>
          <li><strong>Security records:</strong> sign-in attempts and the network address they came from, to stop password guessing.</li>
        </ul>
        <p>VeriHO does not use cookies for advertising or tracking. Its only cookie keeps you signed in.</p>
      </section>

      <section className="stack-2">
        <h2 className="tn-heading">How it is used</h2>
        <p>
          Only to run the company&apos;s projects: filing site updates, telling the office, procurement and the head of the
          company what needs attention, and sending clients an approved daily report. Information is never sold or used for
          advertising.
        </p>
      </section>

      <section className="stack-2">
        <h2 className="tn-heading">Who else handles it</h2>
        <ul className="stack-2">
          <li><strong>Meta (WhatsApp):</strong> carries the WhatsApp messages between people and VeriHO.</li>
          <li><strong>Supabase:</strong> stores the data and files, in Mumbai, India.</li>
          <li><strong>Cloudflare:</strong> runs the VeriHO website.</li>
          <li><strong>Google (Gemini), only if switched on:</strong> transcribes voice notes and suggests tags for updates.</li>
        </ul>
        <p>Photos and files are private: they open only through links that expire.</p>
      </section>

      <section className="stack-2" id="delete">
        <h2 className="tn-heading">Keeping and deleting data</h2>
        <p>
          Records are kept while the company uses VeriHO, so a project&apos;s history stays complete. To have your
          information removed, or to get a copy of it, ask your company&apos;s VeriHO coordinator or email{" "}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We remove your personal details and your WhatsApp link within 30
          days; the company may keep work records it needs, without your name or number.{" "}
          <Link href="/privacy/delete">How to ask for deletion</Link>.
        </p>
        <p>To stop VeriHO messaging you on WhatsApp, simply stop writing to it: it can only reply within 24 hours of your last message.</p>
      </section>

      <section className="stack-2">
        <h2 className="tn-heading">Contact</h2>
        <p>Questions about this policy: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
      </section>
    </main>
  );
}
