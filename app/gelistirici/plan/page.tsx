import type { Metadata } from "next";
import DeveloperGate from "@/components/developer/DeveloperGate";
import PlanUsageClient from "@/components/developer/PlanUsageClient";
import { DeveloperHeader } from "@/components/developer/ui";

export const metadata: Metadata = {
  title: "Plan ve kullanım",
  robots: { index: false, follow: false },
};

export default function DeveloperPlanPage() {
  return (
    <DeveloperGate>
      <DeveloperHeader
        title="Plan ve kullanım"
        description="API kotanız planınıza göre belirlenir. Bu kota, sitedeki genel hız sınırından ayrıdır ve yalnızca API anahtarıyla yapılan istekleri sayar."
      />
      <PlanUsageClient />
    </DeveloperGate>
  );
}
