"use client";

import { SplitScreen } from "@/components/layout/split-screen";
import { AgentPanel } from "@/components/panels/agent-panel";
import { EnginePanel } from "@/components/panels/engine-panel";
import { GovernanceProvider } from "@/contexts/governance-context";

export default function Home() {
  return (
    <GovernanceProvider>
      <SplitScreen
        leftPanel={<AgentPanel />}
        rightPanel={<EnginePanel />}
      />
    </GovernanceProvider>
  );
}
