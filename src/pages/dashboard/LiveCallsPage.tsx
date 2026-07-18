import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { Radio, PhoneCall, Clock } from "lucide-react";

export default function LiveCallsPage() {
  const { profile } = useAuth();
  const [liveCalls, setLiveCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchLiveCalls = async () => {
      try {
        const { data, error } = await supabase
          .from('calls')
          .select('*, patients(full_name)')
          .eq('clinic_id', profile.clinics.id)
          .eq('status', 'in-progress')
          .order('started_at', { ascending: false });

        if (error) throw error;
        setLiveCalls(data || []);
      } catch (err) {
        console.error("Failed to load live calls:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveCalls();
    
    // Set up realtime subscription
    const channel = supabase
      .channel('live-calls')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calls', filter: `clinic_id=eq.${profile.clinics.id}` },
        () => fetchLiveCalls()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Radio className="h-6 w-6 text-rose-500 animate-pulse" />
          Live Calls
        </h1>
      </div>
      
      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-slate-200 rounded-xl"></div>
          <div className="h-32 bg-slate-200 rounded-xl"></div>
        </div>
      ) : liveCalls.length === 0 ? (
        <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
          <Radio className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900">No active calls</h3>
          <p className="mt-1 text-slate-500">There are currently no live calls in progress.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {liveCalls.map((call) => (
            <div key={call.id} className="rounded-xl border border-rose-200 bg-rose-50 p-6 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
              </div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-white rounded-full text-rose-600 shadow-sm">
                  <PhoneCall className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">
                    {call.patients?.full_name || "Unknown Caller"}
                  </div>
                  <div className="text-sm text-slate-600">{call.from_number}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 bg-white p-3 rounded-lg">
                <Clock className="h-4 w-4" />
                Started at {new Date(call.started_at).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}