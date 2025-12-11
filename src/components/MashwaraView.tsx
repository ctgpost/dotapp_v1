import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Calendar, FileText, DollarSign, Lock } from "lucide-react";

interface MashwaraViewProps {
  unitId: string;
  canAccess: boolean;
}

interface Mashwara {
  id: string;
  mashwara_date: string;
  agenda: string | null;
  decisions: string | null;
  fund_balance: number | null;
}

export function MashwaraView({ unitId, canAccess }: MashwaraViewProps) {
  const [mashwaras, setMashwaras] = useState<Mashwara[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMashwaras = async () => {
      if (!canAccess) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const { data, error } = await supabase
        .from("internal_mashwara")
        .select("*")
        .eq("unit_id", unitId)
        .order("mashwara_date", { ascending: false })
        .limit(10);
      
      if (!error) {
        setMashwaras((data as Mashwara[]) || []);
      }
      setIsLoading(false);
    };

    if (unitId) {
      fetchMashwaras();
    }
  }, [unitId, canAccess]);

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

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading mashwara records...</div>;
  }

  if (mashwaras.length === 0) {
    return (
      <div className="card-white rounded-xl p-8 text-center">
        <p className="text-muted-foreground">No mashwara records available yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {mashwaras.map((mashwara, index) => (
        <div 
          key={mashwara.id} 
          className="card-dark rounded-xl p-5 animate-fade-up opacity-0"
          style={{ animationDelay: `${index * 50}ms`, animationFillMode: "forwards" }}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="font-semibold text-white">
                  {new Date(mashwara.mashwara_date).toLocaleDateString('en-US', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-xs text-white/50">Confidential Mashwara</p>
              </div>
            </div>
            {mashwara.fund_balance !== null && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 rounded-full">
                <DollarSign className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-semibold text-amber-400">
                  ৳{mashwara.fund_balance.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {mashwara.agenda && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-1">Agenda</p>
              <p className="text-white/80">{mashwara.agenda}</p>
            </div>
          )}

          {mashwara.decisions && (
            <div className="p-3 bg-white/5 rounded-lg">
              <div className="flex items-start gap-2">
                <FileText className="w-4 h-4 text-white/50 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-1">Decisions</p>
                  <p className="text-white/80 text-sm">{mashwara.decisions}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
