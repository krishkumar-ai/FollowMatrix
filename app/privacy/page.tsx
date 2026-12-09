import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-16 text-gray-300">
      <Link href="/" className="text-sm text-gray-400 hover:text-white">
        ← Back to FOLLOWMATRIX
      </Link>
      <h1 className="text-3xl font-bold mt-4 text-white">Privacy Policy — FOLLOWMATRIX</h1>
      <p className="text-xs text-gray-500 mt-1">Last updated: December 2026</p>

      <section className="mt-8 space-y-5 text-sm leading-relaxed">
        <div>
          <h2 className="text-base font-semibold text-white mb-1">1. Local-Only Processing</h2>
          <p>
            The FOLLOWMATRIX Chrome extension runs 100% locally inside your browser. Your
            Instagram follower and following lists are computed directly in the extension and
            stored only in your browser&apos;s local storage (<code>chrome.storage.local</code>).
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-white mb-1">
            2. Passwords &amp; Authentication
          </h2>
          <p>
            FOLLOWMATRIX never asks for, reads, or stores your Instagram password. When you
            click Sync, the extension reads your active <code>instagram.com</code> session
            cookies (<code>ds_user_id</code> and <code>csrftoken</code>) strictly in browser
            memory to request your own follower and following lists from Instagram.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-white mb-1">
            3. No Third-Party Sharing or Tracking
          </h2>
          <p>
            We do not sell, transfer, or share any user data with third parties, advertisers,
            or analytics providers. Removing the extension immediately deletes all locally
            stored extension data.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-white mb-1">4. Contact</h2>
          <p>
            Questions or support requests can be opened via the project repository at{" "}
            <a
              href="https://github.com/krishkumar-ai/FollowMatrix"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-white"
            >
              github.com/krishkumar-ai/FollowMatrix
            </a>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
