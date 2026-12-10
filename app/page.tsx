import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-14">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold border border-white/15 bg-white/5 text-gray-300 mb-4">
          100% Browser-Local · No Password Required
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold bg-gradient-to-r from-ig1 via-ig2 to-ig3 bg-clip-text text-transparent">
          FOLLOWMATRIX
        </h1>
        <p className="text-gray-400 mt-3 text-sm sm:text-base">
          See who doesn&apos;t follow you back &amp; who you don&apos;t follow back right
          inside your Chrome extension or web dashboard — with Free Bar Charts and Pro
          Cosmic Orbit Analytics.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
          <a
            href="/followmatrix-extension.zip"
            download
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-ig1 via-ig2 to-ig3 font-semibold text-sm text-white shadow-lg"
          >
            Download Chrome Extension (.zip)
          </a>
          <Link
            href="/dashboard"
            prefetch={true}
            className="px-5 py-2.5 rounded-xl border border-white/20 text-sm font-semibold hover:bg-white/10"
          >
            Open Interactive Dashboard →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
        <div className="border border-white/15 rounded-2xl p-6 bg-white/[0.03] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">FREE VERSION</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                ₹0 / month
              </span>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-gray-300">
              <li>• Full follower &amp; following lists + live search bar</li>
              <li>• 5 scans per month (limited checks)</li>
              <li>• Clean comparison bar graph</li>
              <li>• 1 Instagram account profile</li>
              <li>• Runs locally inside Chrome extension</li>
            </ul>
          </div>
          <a
            href="/followmatrix-extension.zip"
            download
            className="mt-6 text-center px-4 py-2 rounded-lg border border-white/20 text-sm font-semibold hover:bg-white/10"
          >
            Start Free
          </a>
        </div>

        <div className="border border-amber-500/40 rounded-2xl p-6 bg-gradient-to-b from-amber-500/10 to-white/[0.02] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">PRO VERSION</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Starts at ₹9
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-gray-300">1 Week</span>
                <span className="font-bold text-amber-300">₹9</span>
              </div>
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-gray-200">1 Month</span>
                <span className="font-bold text-amber-300">₹29</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-gray-300">3 Months</span>
                <span className="font-bold text-amber-300">₹79</span>
              </div>
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-gray-200">6 Months</span>
                <span className="font-bold text-emerald-300">₹149</span>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-gray-200">
              <li>• Unlimited monthly scans</li>
              <li>• Cosmic Orbit Dashboard, Distribution &amp; Trends</li>
              <li>• Previous scan history &amp; new unfollowers diff</li>
              <li>• Download dated PDF analytics reports</li>
              <li>• Multiple Instagram account profiles</li>
              <li>• Detailed dashboard + 5 custom themes</li>
            </ul>
          </div>
          <Link
            href="/dashboard"
            className="mt-6 text-center px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 text-sm font-bold text-white"
          >
            Preview Pro Dashboard →
          </Link>
        </div>
      </div>

      <footer className="mt-12 text-xs text-gray-500 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-6">
        <span>FOLLOWMATRIX — No Instagram password ever leaves your browser</span>
        <Link href="/privacy" className="underline hover:text-gray-300">
          Privacy Policy
        </Link>
      </footer>
    </main>
  );
}
