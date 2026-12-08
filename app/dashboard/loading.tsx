export default function DashboardLoading() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="h-8 w-56 rounded bg-white/10 animate-pulse mb-6" />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-20 rounded-xl bg-white/5 border border-white/10 animate-pulse" />
        ))}
      </div>
      <div className="h-[480px] rounded-xl bg-white/[0.03] border border-white/10 animate-pulse" />
    </main>
  );
}
