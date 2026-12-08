"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncUrl, setSyncUrl] = useState("/api/sync");
  const [copiedField, setCopiedField] = useState<"url" | "token" | null>(null);

  useEffect(() => {
    setSyncUrl(`${window.location.origin}/api/sync`);
  }, []);

  async function generateToken() {
    setLoading(true);
    try {
      const res = await fetch("/api/generate-token", { method: "POST" });
      const data = await res.json();
      setToken(data.token || null);
    } finally {
      setLoading(false);
    }
  }

  function copyValue(field: "url" | "token", value: string) {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold bg-gradient-to-r from-ig1 via-ig2 to-ig3 bg-clip-text text-transparent">
        FOLLOWMATRIX
      </h1>
      <p className="text-gray-400 mt-2">
        See who doesn&apos;t follow you back &amp; who you don&apos;t follow back — private per
        browser, rendered as a fast 3D galaxy.
      </p>

      <div className="mt-10 border border-white/10 rounded-xl p-6 bg-white/5">
        <h2 className="font-semibold text-lg mb-2">Step 1 — Generate your private sync token</h2>
        <p className="text-sm text-gray-400 mb-4">
          Your token links your browser privately to your own dashboard. No Instagram
          password ever leaves your browser.
        </p>
        <button
          onClick={generateToken}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-ig1 via-ig2 to-ig3 font-semibold disabled:opacity-50"
        >
          {loading ? "Generating..." : "Generate sync token"}
        </button>

        {token && (
          <div className="mt-4 flex items-center justify-between gap-2 p-3 bg-black rounded-lg border border-white/10 font-mono text-sm break-all">
            <span>{token}</span>
            <button
              onClick={() => copyValue("token", token)}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-sans shrink-0"
            >
              {copiedField === "token" ? "Copied ✓" : "Copy"}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 border border-white/10 rounded-xl p-6 bg-white/5">
        <h2 className="font-semibold text-lg mb-2">Step 2 — Install &amp; configure extension</h2>
        <p className="text-sm text-gray-400 mb-3">
          Download the Chrome extension, unzip it, load it via{" "}
          <code>chrome://extensions</code> (Developer mode → Load unpacked), then paste the
          Sync endpoint URL and your token in the extension popup:
        </p>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <a
            href="/followmatrix-extension.zip"
            download
            className="inline-block px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold hover:bg-gray-200"
          >
            Download Extension (.zip)
          </a>
        </div>
        <div className="flex items-center justify-between gap-2 p-3 bg-black rounded-lg border border-white/10 font-mono text-xs break-all text-gray-300">
          <span>{syncUrl}</span>
          <button
            onClick={() => copyValue("url", syncUrl)}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 font-sans shrink-0"
          >
            {copiedField === "url" ? "Copied ✓" : "Copy URL"}
          </button>
        </div>
      </div>

      <div className="mt-6 border border-white/10 rounded-xl p-6 bg-white/5">
        <h2 className="font-semibold text-lg mb-2">Step 3 — Sync &amp; view</h2>
        <p className="text-sm text-gray-400 mb-4">
          Go to instagram.com, click the floating sync button, then open your 3D dashboard.
        </p>
        <Link
          href="/dashboard"
          prefetch={true}
          className="inline-block px-4 py-2 rounded-lg border border-white/20 font-semibold hover:bg-white/10"
        >
          Open 3D Dashboard →
        </Link>
      </div>
    </main>
  );
}
