import { Component as AiLoader } from "@/components/ui/ai-loader";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#040614] px-6">
      <AiLoader label="Syncing" subtitle="Loading Follow Matrix dashboard..." />
    </div>
  );
}
