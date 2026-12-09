import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold bg-gradient-to-r from-ig1 via-ig2 to-ig3 bg-clip-text text-transparent">
        FOLLOWMATRIX
      </h1>
      <p className="text-gray-400 mt-2">
        See who doesn&apos;t follow you back &amp; who you don&apos;t follow back on Instagram —
        100% locally inside the Chrome extension, with a 3D galaxy and zero tab switching.
      </p>

      <div className="mt-10 border border-white/10 rounded-xl p-6 bg-white/5">
        <h2 className="font-semibold text-lg mb-2">Step 1 — Download &amp; load the extension</h2>
        <p className="text-sm text-gray-400 mb-4">
          Download the standalone extension zip, extract it, open{" "}
          <code>chrome://extensions</code>, enable <b>Developer mode</b>, and click{" "}
          <b>Load unpacked</b>.
        </p>
        <a
          href="/followmatrix-extension.zip"
          download
          className="inline-block px-4 py-2 rounded-lg bg-gradient-to-r from-ig1 via-ig2 to-ig3 font-semibold text-sm"
        >
          Download Extension (.zip)
        </a>
      </div>

      <div className="mt-6 border border-white/10 rounded-xl p-6 bg-white/5">
        <h2 className="font-semibold text-lg mb-2">Step 2 — Sync &amp; view 3D dashboard inside the extension</h2>
        <p className="text-sm text-gray-400 mb-4">
          Log in to <code>instagram.com</code> in Chrome, click the <b>FOLLOWMATRIX</b>{" "}
          extension icon, and hit <b>Sync Instagram</b>. Your 3D Galaxy,{" "}
          <b>Don&apos;t follow back</b>, and <b>You don&apos;t follow back</b> lists open right
          inside the popup (or pin them to Chrome&apos;s Side Panel) — no server, no tokens,
          and no tab switching required.
        </p>
        <Link
          href="/dashboard"
          className="inline-block px-4 py-2 rounded-lg border border-white/20 text-sm font-semibold hover:bg-white/10"
        >
          Web Dashboard (Legacy) →
        </Link>
      </div>

      <footer className="mt-8 text-xs text-gray-500 flex items-center justify-between">
        <span>FOLLOWMATRIX — 100% local in-browser analysis</span>
        <Link href="/privacy" className="underline hover:text-gray-300">
          Privacy Policy
        </Link>
      </footer>
    </main>
  );
}
