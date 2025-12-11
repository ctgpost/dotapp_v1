import { Lock } from "lucide-react";
import { InternalMashwaraPage } from "./mashwara/InternalMashwaraPage";

interface MashwaraViewProps {
  unitId: string;
  canAccess: boolean;
}

export function MashwaraView({ unitId, canAccess }: MashwaraViewProps) {
  if (!canAccess) {
    return (
      <div className="card-dark rounded-xl p-8 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-white/10 flex items-center justify-center mb-4">
          <Lock className="w-8 h-8 text-white/70" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Access Restricted</h3>
        <p className="text-white/60 max-w-md mx-auto">
          Internal Mashwara is confidential. Only the Amir and Shura members of this specific unit can access this section.
        </p>
      </div>
    );
  }

  return <InternalMashwaraPage unitId={unitId} />;
}
