import {
  buildSmoothSvgPath,
  computeCosmicMetrics,
  computeYAxisScale,
} from "../../lib/cosmicAnalytics";

const STYLE_ID = "fm-cosmic-bento-style";

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .fm-cosmic {
      position: relative;
      overflow: hidden;
      border-radius: 14px;
      background: radial-gradient(circle at 20% 25%, #121036 0%, #050714 55%, #03040d 100%);
      padding: 14px;
      color: #ffffff;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    .fm-cosmic-glow-1, .fm-cosmic-glow-2 {
      position: absolute;
      border-radius: 999px;
      pointer-events: none;
      filter: blur(55px);
    }
    .fm-cosmic-glow-1 {
      width: 220px; height: 220px; top: -60px; left: 20px;
      background: rgba(139, 92, 246, 0.24);
    }
    .fm-cosmic-glow-2 {
      width: 220px; height: 220px; bottom: -70px; right: 40px;
      background: rgba(236, 72, 153, 0.16);
    }
    .fm-bento-grid {
      position: relative;
      z-index: 2;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    @media (max-width: 600px) {
      .fm-bento-grid { grid-template-columns: 1fr; }
    }
    .fm-orbit-stage {
      position: relative;
      min-height: 270px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border-radius: 14px;
      perspective: 900px;
      transform-style: preserve-3d;
    }
    .fm-orbit-rings {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      transform-style: preserve-3d;
    }
    .fm-ring {
      position: absolute;
      border-radius: 999px;
      transform-style: preserve-3d;
    }
    .fm-ring-1 {
      width: 255px; height: 255px;
      border: 1.6px solid rgba(236, 72, 153, 0.56);
      box-shadow: 0 0 16px rgba(236, 72, 153, 0.35), inset 0 0 14px rgba(56, 189, 248, 0.25);
      animation: fmExtOrbitA 15s linear infinite;
    }
    .fm-ring-2 {
      width: 200px; height: 200px;
      border: 1.5px solid rgba(56, 189, 248, 0.58);
      box-shadow: 0 0 14px rgba(56, 189, 248, 0.3), inset 0 0 12px rgba(34, 197, 94, 0.2);
      animation: fmExtOrbitB 11s linear infinite;
    }
    .fm-ring-3 {
      width: 148px; height: 148px;
      border: 1.3px dashed rgba(167, 139, 250, 0.65);
      box-shadow: 0 0 10px rgba(139, 92, 246, 0.35);
      animation: fmExtOrbitC 8s linear infinite;
    }
    @keyframes fmExtOrbitA {
      from { transform: rotateX(68deg) rotateY(-18deg) rotateZ(0deg); }
      to   { transform: rotateX(68deg) rotateY(-18deg) rotateZ(360deg); }
    }
    @keyframes fmExtOrbitB {
      from { transform: rotateX(64deg) rotateY(22deg) rotateZ(360deg); }
      to   { transform: rotateX(64deg) rotateY(22deg) rotateZ(0deg); }
    }
    @keyframes fmExtOrbitC {
      from { transform: rotateX(72deg) rotateY(-8deg) rotateZ(0deg); }
      to   { transform: rotateX(72deg) rotateY(-8deg) rotateZ(360deg); }
    }
    @keyframes fmExtIgFloat {
      0%, 100% { transform: rotate(-11deg) perspective(500px) rotateX(10deg) translateY(0px); }
      50%      { transform: rotate(-8deg) perspective(500px) rotateX(16deg) translateY(-5px); }
    }
    .fm-ig-core {
      position: relative;
      z-index: 4;
      width: 58px;
      height: 58px;
      border-radius: 16px;
      padding: 2px;
      animation: fmExtIgFloat 4.5s ease-in-out infinite;
      background: linear-gradient(135deg, #4f5bd5 0%, #962fbf 34%, #d62976 64%, #fa7e1e 86%, #feda75 100%);
      box-shadow: 0 10px 28px rgba(214,41,118,0.58), 0 0 42px rgba(139,92,246,0.45), inset 0 2px 5px rgba(255,255,255,0.45);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .fm-node-btn {
      position: absolute;
      z-index: 6;
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;
      text-align: left;
      transition: transform 0.2s ease;
    }
    .fm-node-btn:hover { transform: scale(1.05); }
    .fm-node-pill {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 12px;
      backdrop-filter: blur(10px);
      color: #fff;
    }
    .fm-node-lbl { font-size: 9.5px; color: #e0e7ff; opacity: 0.9; line-height: 1.15; max-width: 90px; }
    .fm-node-val { font-size: 14px; font-weight: 800; line-height: 1.15; margin-top: 1px; }
    .fm-orb {
      position: absolute;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      pointer-events: none;
    }
    .fm-card {
      position: relative;
      border-radius: 14px;
      border: 1px solid rgba(168, 85, 247, 0.34);
      background: rgba(9, 12, 29, 0.86);
      padding: 12px 13px;
      backdrop-filter: blur(10px);
      box-shadow: 0 0 24px rgba(139, 92, 246, 0.14);
      overflow: hidden;
    }
    .fm-card-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .fm-card-title-row { display: flex; align-items: center; gap: 7px; }
    .fm-card-ico {
      width: 22px;
      height: 22px;
      border-radius: 7px;
      background: rgba(168, 85, 247, 0.2);
      border: 1px solid rgba(192, 132, 252, 0.42);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #d8b4fe;
    }
    .fm-card-title { font-size: 13px; font-weight: 700; color: #fff; }
    .fm-stats-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      text-align: center;
      padding: 4px 0;
    }
    .fm-stat-col {
      padding: 4px 4px;
      border: none;
      background: transparent;
      color: #fff;
      cursor: pointer;
      border-radius: 8px;
    }
    .fm-stat-col:hover { background: rgba(255,255,255,0.05); }
    .fm-stat-col + .fm-stat-col { border-left: 1px solid rgba(255,255,255,0.1); }
    .fm-stat-num { font-size: 20px; font-weight: 800; margin-top: 6px; font-variant-numeric: tabular-nums; }
    .fm-stat-name { font-size: 9.5px; color: rgba(199,210,254,0.78); margin-top: 3px; line-height: 1.2; min-height: 23px; }
    .fm-stat-delta { font-size: 10.5px; font-weight: 700; margin-top: 6px; }
    .fm-dist-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .fm-donut-wrap {
      position: relative;
      width: 112px;
      height: 112px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .fm-donut-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      pointer-events: none;
      padding: 0 12px;
    }
    .fm-dist-legend { flex: 1; display: flex; flex-direction: column; gap: 7px; }
    .fm-leg-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 10.5px;
      color: rgba(224,231,255,0.9);
      background: transparent;
      border: none;
      padding: 3px 5px;
      border-radius: 6px;
      cursor: pointer;
      text-align: left;
    }
    .fm-leg-row:hover { background: rgba(255,255,255,0.07); }
    .fm-dot { display: inline-block; width: 8px; height: 8px; border-radius: 999px; margin-right: 6px; flex-shrink: 0; }
    .fm-trend-leg { display: flex; flex-direction: column; gap: 2px; font-size: 9px; color: rgba(224,231,255,0.85); }
  `;
  document.head.appendChild(style);
}

export function mountGalaxy(
  container,
  people,
  tooltipEl,
  _mode = "vortex",
  _accentHex = "#a855f7",
  extra = {}
) {
  ensureStyles();
  container.innerHTML = "";
  if (!people || people.length === 0) return;

  const nfb = people.filter((p) => p.relation === "not_following_back");
  const ydfb = people.filter((p) => p.relation === "you_dont_follow_back");
  const mut = people.filter((p) => p.relation === "mutual");

  const metrics = computeCosmicMetrics(
    nfb.length,
    ydfb.length,
    mut.length,
    extra.snapshots
  );

  const onSelectRelation =
    typeof extra.onSelectRelation === "function" ? extra.onSelectRelation : null;

  // Donut geometry
  const dSize = 112;
  const r = 41;
  const circ = 2 * Math.PI * r;
  const segs = [
    { key: "not_following_back", pct: metrics.nfbPct, color: "#f43f5e", label: "Doesn't Follow You Back" },
    { key: "you_dont_follow_back", pct: metrics.ydfbPct, color: "#3b82f6", label: "You Don't Follow Back" },
    { key: "mutual", pct: metrics.mutualsPct, color: "#22c55e", label: "Mutuals" },
  ].filter((s) => s.pct > 0);
  const gapPx = segs.length > 1 ? 6 : 0;
  let offset = 0;
  const donutCircles = segs
    .map((s) => {
      const rawLen = (s.pct / 100) * circ;
      const drawLen = Math.max(rawLen - gapPx, 2);
      const dashOffset = -offset;
      offset += rawLen;
      return `<circle data-rel="${s.key}" cx="56" cy="56" r="${r}" fill="none" stroke="${s.color}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${drawLen} ${circ - drawLen}" stroke-dashoffset="${dashOffset}" filter="url(#extDonutGlow)" style="cursor:pointer;" />`;
    })
    .join("");

  // Trends geometry
  const tw = 310;
  const th = 112;
  const padL = 28;
  const padR = 10;
  const padT = 8;
  const padB = 18;
  const plotW = tw - padL - padR;
  const plotH = th - padT - padB;
  const maxVal = Math.max(
    ...metrics.trends.flatMap((t) => [t.notFollowingBack, t.youDontFollowBack, t.mutuals]),
    1
  );
  const { max: yMax, ticks } = computeYAxisScale(maxVal);
  const toX = (i) =>
    padL + (metrics.trends.length <= 1 ? plotW / 2 : (i / (metrics.trends.length - 1)) * plotW);
  const toY = (v) => padT + plotH - (v / yMax) * plotH;

  const gridLines = ticks
    .map((tk) => {
      const y = toY(tk);
      return `<line x1="${padL}" y1="${y}" x2="${tw - padR}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-width="1"/><text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="rgba(199,210,254,0.65)" font-size="8.5">${tk}</text>`;
    })
    .join("");

  const xLabels = metrics.trends
    .map((t, i) => {
      if (!t.label) return "";
      const x = toX(i);
      return `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="rgba(255,255,255,0.07)" stroke-width="1"/><text x="${x}" y="${th - 3}" text-anchor="middle" fill="rgba(199,210,254,0.75)" font-size="8.5">${t.label}</text>`;
    })
    .join("");

  const renderLine = (vals, color) => {
    const pts = vals.map((v, i) => [toX(i), toY(v)]);
    const path = buildSmoothSvgPath(pts);
    const dots = pts
      .map(
        ([px, py]) =>
          `<circle cx="${px}" cy="${py}" r="2.8" fill="${color}" stroke="#090c1d" stroke-width="1" filter="url(#extLineGlow)"/>`
      )
      .join("");
    return `<path d="${path}" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" filter="url(#extLineGlow)"/>${dots}`;
  };

  const linesSvg =
    renderLine(metrics.trends.map((t) => t.notFollowingBack), "#ec4899") +
    renderLine(metrics.trends.map((t) => t.youDontFollowBack), "#3b82f6") +
    renderLine(metrics.trends.map((t) => t.mutuals), "#22c55e");

  container.innerHTML = `
    <div class="fm-cosmic">
      <div class="fm-cosmic-glow-1"></div>
      <div class="fm-cosmic-glow-2"></div>
      <div class="fm-bento-grid">
        <!-- Top Left: Cosmic Orbit -->
        <div class="fm-orbit-stage">
          <div class="fm-orbit-rings">
            <div class="fm-ring fm-ring-1">
              <span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);width:13px;height:13px;border-radius:999px;background:radial-gradient(circle at 32% 30%,#fbcfe8,#f43f5e 60%,#881337);box-shadow:0 0 14px rgba(244,63,94,0.95);"></span>
              <span style="position:absolute;bottom:-5px;left:26%;width:9px;height:9px;border-radius:999px;background:#7dd3fc;box-shadow:0 0 10px rgba(56,189,248,0.95);"></span>
            </div>
            <div class="fm-ring fm-ring-2">
              <span style="position:absolute;top:50%;right:-6px;transform:translateY(-50%);width:11px;height:11px;border-radius:999px;background:radial-gradient(circle at 32% 30%,#bbf7d0,#22c55e 60%,#064e3b);box-shadow:0 0 12px rgba(34,197,94,0.95);"></span>
            </div>
            <div class="fm-ring fm-ring-3">
              <span style="position:absolute;left:-5px;top:50%;transform:translateY(-50%);width:8px;height:8px;border-radius:999px;background:#d8b4fe;box-shadow:0 0 10px rgba(192,132,252,0.95);"></span>
            </div>
          </div>

          <div class="fm-ig-core">
            <svg viewBox="0 0 64 64" width="36" height="36">
              <rect x="12" y="12" width="40" height="40" rx="12" fill="none" stroke="#fff" stroke-width="4.5"/>
              <circle cx="32" cy="32" r="10" fill="none" stroke="#fff" stroke-width="4.5"/>
              <circle cx="44.5" cy="19.5" r="2.8" fill="#fff"/>
            </svg>
          </div>

          <button class="fm-node-btn" data-select="mutual" style="top:8px;right:10px;">
            <span class="fm-orb" style="left:-10px;bottom:-8px;background:radial-gradient(circle at 32% 30%,#bbf7d0,#22c55e 55%,#064e3b);box-shadow:0 0 18px rgba(34,197,94,0.85);"></span>
            <div class="fm-node-pill" style="border:1px solid rgba(74,222,128,0.45);background:rgba(6,78,59,0.52);box-shadow:0 0 18px rgba(34,197,94,0.2);">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="#4ade80"><circle cx="12" cy="7.5" r="3.2"/><path d="M6 18.5c0-3 2.6-5 6-5s6 2 6 5v.8H6v-.8z"/></svg>
              <div><div class="fm-node-lbl">Mutuals</div><div class="fm-node-val">${metrics.mutualsCount.toLocaleString()}</div></div>
            </div>
          </button>

          <button class="fm-node-btn" data-select="not_following_back" style="left:6px;bottom:76px;">
            <span class="fm-orb" style="right:-10px;bottom:-8px;background:radial-gradient(circle at 32% 30%,#fbcfe8,#f43f5e 55%,#881337);box-shadow:0 0 18px rgba(244,63,94,0.85);"></span>
            <div class="fm-node-pill" style="border:1px solid rgba(251,113,133,0.45);background:rgba(136,19,55,0.45);box-shadow:0 0 18px rgba(244,63,94,0.2);">
              <span style="width:14px;height:14px;border-radius:999px;background:rgba(244,63,94,0.3);border:1px solid #fb7185;color:#fda4af;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;">×</span>
              <div><div class="fm-node-lbl">Doesn't Follow You Back</div><div class="fm-node-val">${metrics.nfbCount.toLocaleString()}</div></div>
            </div>
          </button>

          <button class="fm-node-btn" data-select="you_dont_follow_back" style="bottom:8px;right:10px;">
            <span class="fm-orb" style="left:-11px;top:-9px;background:radial-gradient(circle at 32% 30%,#bae6fd,#3b82f6 55%,#1e3a8a);box-shadow:0 0 18px rgba(59,130,246,0.85);"></span>
            <div class="fm-node-pill" style="border:1px solid rgba(56,189,248,0.45);background:rgba(30,58,138,0.5);box-shadow:0 0 18px rgba(59,130,246,0.2);">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="#38bdf8"><circle cx="12" cy="7.5" r="3.6"/><path d="M5 19c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.8H5V19z"/></svg>
              <div><div class="fm-node-lbl">You Don't Follow Back</div><div class="fm-node-val">${metrics.ydfbCount.toLocaleString()}</div></div>
            </div>
          </button>
        </div>

        <!-- Top Right: Overall Stats -->
        <div class="fm-card">
          <div class="fm-card-hdr">
            <div class="fm-card-title-row">
              <div class="fm-card-ico">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg>
              </div>
              <span class="fm-card-title">Overall Stats</span>
            </div>
            <span style="font-size:9.5px;color:rgba(199,210,254,0.68);">${metrics.hasRealHistory ? "vs previous scan" : "live snapshot"}</span>
          </div>
          <div class="fm-stats-grid">
            <button class="fm-stat-col" data-select="not_following_back">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="#c084fc" style="filter:drop-shadow(0 0 8px rgba(168,85,247,0.75))"><circle cx="12" cy="7.5" r="3.2"/><path d="M6 18.5c0-3 2.6-5 6-5s6 2 6 5v.8H6v-.8z"/><circle cx="5" cy="9.5" r="2.2" opacity="0.8"/><circle cx="19" cy="9.5" r="2.2" opacity="0.8"/></svg>
              <div class="fm-stat-num">${metrics.nfbCount.toLocaleString()}</div>
              <div class="fm-stat-name">Doesn't Follow<br/>You Back</div>
              <div class="fm-stat-delta" style="color:#fb7185;">${metrics.nfbDelta.positive ? "↗" : "↘"} ${metrics.nfbDelta.text}</div>
            </button>
            <button class="fm-stat-col" data-select="you_dont_follow_back">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="#38bdf8" style="filter:drop-shadow(0 0 8px rgba(56,189,248,0.75))"><circle cx="12" cy="7.5" r="3.8"/><path d="M5 19c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.8H5V19z"/></svg>
              <div class="fm-stat-num">${metrics.ydfbCount.toLocaleString()}</div>
              <div class="fm-stat-name">You Don't<br/>Follow Back</div>
              <div class="fm-stat-delta" style="color:#38bdf8;">${metrics.ydfbDelta.positive ? "↗" : "↘"} ${metrics.ydfbDelta.text}</div>
            </button>
            <button class="fm-stat-col" data-select="mutual">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="#4ade80" style="filter:drop-shadow(0 0 8px rgba(74,222,128,0.75))"><circle cx="12" cy="7.5" r="3.2"/><path d="M6 18.5c0-3 2.6-5 6-5s6 2 6 5v.8H6v-.8z"/><circle cx="5" cy="9.5" r="2.2" opacity="0.8"/><circle cx="19" cy="9.5" r="2.2" opacity="0.8"/></svg>
              <div class="fm-stat-num">${metrics.mutualsCount.toLocaleString()}</div>
              <div class="fm-stat-name">Mutuals</div>
              <div class="fm-stat-delta" style="color:#4ade80;">${metrics.mutualsDelta.positive ? "↗" : "↘"} ${metrics.mutualsDelta.text}</div>
            </button>
          </div>
        </div>

        <!-- Bottom Left: Follow Distribution -->
        <div class="fm-card">
          <div class="fm-card-hdr">
            <div class="fm-card-title-row">
              <div class="fm-card-ico">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M11 2.5A9.5 9.5 0 1 0 21.5 13H11V2.5z"/><path d="M13 2.5V11h8.5A9.5 9.5 0 0 0 13 2.5z" opacity="0.55"/></svg>
              </div>
              <span class="fm-card-title">Follow Distribution</span>
            </div>
          </div>
          <div class="fm-dist-body">
            <div class="fm-donut-wrap">
              <svg viewBox="0 0 ${dSize} ${dSize}" width="112" height="112" style="transform:rotate(-90deg)">
                <defs>
                  <filter id="extDonutGlow" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                  </filter>
                </defs>
                <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="13"/>
                ${donutCircles}
              </svg>
              <div class="fm-donut-center">
                <span id="fmDonutPct" style="font-size:15px;font-weight:800;">${metrics.mutualsPct}%</span>
                <span id="fmDonutLbl" style="font-size:8.5px;color:rgba(199,210,254,0.8);margin-top:2px;">Mutuals</span>
              </div>
            </div>
            <div class="fm-dist-legend">
              <button class="fm-leg-row" data-select="not_following_back" data-pct="${metrics.nfbPct}" data-lbl="Doesn't Follow Back">
                <span style="display:flex;align-items:center;"><span class="fm-dot" style="background:#f43f5e;box-shadow:0 0 8px #f43f5e;"></span>Doesn't Follow Back</span>
                <b>${metrics.nfbPct}%</b>
              </button>
              <button class="fm-leg-row" data-select="you_dont_follow_back" data-pct="${metrics.ydfbPct}" data-lbl="You Don't Follow Back">
                <span style="display:flex;align-items:center;"><span class="fm-dot" style="background:#3b82f6;box-shadow:0 0 8px #3b82f6;"></span>You Don't Follow Back</span>
                <b>${metrics.ydfbPct}%</b>
              </button>
              <button class="fm-leg-row" data-select="mutual" data-pct="${metrics.mutualsPct}" data-lbl="Mutuals">
                <span style="display:flex;align-items:center;"><span class="fm-dot" style="background:#22c55e;box-shadow:0 0 8px #22c55e;"></span>Mutuals</span>
                <b>${metrics.mutualsPct}%</b>
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom Right: Follow Trends -->
        <div class="fm-card">
          <div class="fm-card-hdr" style="align-items:flex-start;">
            <div class="fm-card-title-row">
              <div class="fm-card-ico">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg>
              </div>
              <span class="fm-card-title">Follow Trends</span>
            </div>
            <div class="fm-trend-leg">
              <span style="display:flex;align-items:center;"><span class="fm-dot" style="width:6px;height:6px;background:#ec4899;"></span>Doesn't Follow Back</span>
              <span style="display:flex;align-items:center;"><span class="fm-dot" style="width:6px;height:6px;background:#3b82f6;"></span>You Don't Follow Back</span>
              <span style="display:flex;align-items:center;"><span class="fm-dot" style="width:6px;height:6px;background:#22c55e;"></span>Mutuals</span>
            </div>
          </div>
          <svg viewBox="0 0 ${tw} ${th}" style="width:100%;height:112px;overflow:visible;">
            <defs>
              <filter id="extLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            ${gridLines}
            ${xLabels}
            ${linesSvg}
          </svg>
        </div>
      </div>
    </div>
  `;

  const donutPctEl = container.querySelector("#fmDonutPct");
  const donutLblEl = container.querySelector("#fmDonutLbl");
  const pctMap = {
    not_following_back: { pct: `${metrics.nfbPct}%`, lbl: "Doesn't Follow Back" },
    you_dont_follow_back: { pct: `${metrics.ydfbPct}%`, lbl: "You Don't Follow Back" },
    mutual: { pct: `${metrics.mutualsPct}%`, lbl: "Mutuals" },
  };
  const sampleMap = {
    not_following_back: nfb.slice(0, 4).map((u) => `@${u.username}`).join(" · "),
    you_dont_follow_back: ydfb.slice(0, 4).map((u) => `@${u.username}`).join(" · "),
    mutual: mut.slice(0, 4).map((u) => `@${u.username}`).join(" · "),
  };

  container.querySelectorAll("[data-select], [data-rel]").forEach((el) => {
    const rel = el.getAttribute("data-select") || el.getAttribute("data-rel");
    el.addEventListener("mouseenter", () => {
      if (rel && pctMap[rel] && donutPctEl && donutLblEl) {
        donutPctEl.textContent = pctMap[rel].pct;
        donutLblEl.textContent = pctMap[rel].lbl;
      }
      if (tooltipEl && rel && sampleMap[rel]) {
        tooltipEl.textContent = sampleMap[rel];
        tooltipEl.style.display = "block";
      }
    });
    el.addEventListener("mouseleave", () => {
      if (donutPctEl && donutLblEl) {
        donutPctEl.textContent = pctMap.mutual.pct;
        donutLblEl.textContent = pctMap.mutual.lbl;
      }
      if (tooltipEl) tooltipEl.style.display = "none";
    });
    el.addEventListener("click", () => {
      if (rel && onSelectRelation) onSelectRelation(rel);
    });
  });
}
