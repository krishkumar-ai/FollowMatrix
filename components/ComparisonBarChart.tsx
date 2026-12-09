"use client";

type BarRow = {
  label: string;
  value: number;
  gradient: string;
};

export default function ComparisonBarChart({
  followers,
  following,
  mutuals,
  notFollowingBack,
  youDontFollowBack,
  lightMode = false,
}: {
  followers: number;
  following: number;
  mutuals: number;
  notFollowingBack: number;
  youDontFollowBack: number;
  lightMode?: boolean;
}) {
  const max = Math.max(
    followers,
    following,
    mutuals,
    notFollowingBack,
    youDontFollowBack,
    1
  );

  const rows: BarRow[] = [
    {
      label: "Followers",
      value: followers,
      gradient: "from-violet-500 to-fuchsia-500",
    },
    {
      label: "Following",
      value: following,
      gradient: "from-pink-500 to-rose-500",
    },
    {
      label: "Mutuals",
      value: mutuals,
      gradient: "from-emerald-500 to-green-400",
    },
    {
      label: "Don't follow back",
      value: notFollowingBack,
      gradient: "from-red-500 to-orange-400",
    },
    {
      label: "You don't follow back",
      value: youDontFollowBack,
      gradient: "from-sky-500 to-cyan-300",
    },
  ];

  return (
    <div
      className={`rounded-xl border p-5 ${
        lightMode
          ? "bg-white border-slate-200 text-slate-900"
          : "bg-white/[0.04] border-white/10 text-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-semibold text-sm">
            Follower vs Following Comparison Graph
          </h3>
          <p className={`text-xs ${lightMode ? "text-slate-500" : "text-gray-400"}`}>
            Visual breakdown of your follow reciprocity
          </p>
        </div>
        <span
          className={`text-xs px-2.5 py-1 rounded-full border ${
            lightMode
              ? "border-slate-200 text-slate-600 bg-slate-50"
              : "border-white/15 text-gray-300 bg-white/5"
          }`}
        >
          Bar Chart
        </span>
      </div>

      <div className="space-y-3">
        {rows.map((row) => {
          const pct = Math.max(Math.round((row.value / max) * 100), row.value > 0 ? 3 : 0);
          return (
            <div
              key={row.label}
              className="grid grid-cols-[140px_1fr_56px] items-center gap-3 text-xs"
            >
              <span className={lightMode ? "text-slate-600" : "text-gray-300"}>
                {row.label}
              </span>
              <div
                className={`h-3 rounded-full overflow-hidden ${
                  lightMode ? "bg-slate-100" : "bg-white/10"
                }`}
              >
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${row.gradient} transition-all duration-500`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-right font-semibold tabular-nums">
                {row.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
