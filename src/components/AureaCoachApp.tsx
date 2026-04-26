"use client";

import { CallSetupForm } from "@/components/CallSetupForm";
import { FinalReport } from "@/components/FinalReport";
import { LiveCallDashboard } from "@/components/LiveCallDashboard";
import { useCallStore } from "@/lib/callStore";

export function AureaCoachApp() {
  const phase = useCallStore((state) => state.phase);

  return (
    <main className="min-h-[100dvh] bg-[#fbfbfa] text-zinc-950">
      {phase === "setup" && <CallSetupForm />}
      {phase === "live" && <LiveCallDashboard />}
      {phase === "report" && <FinalReport />}
    </main>
  );
}
