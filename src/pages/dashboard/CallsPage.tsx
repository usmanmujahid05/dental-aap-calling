import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { Phone, Calendar, Clock, ArrowUpRight, Search } from "lucide-react";
import { Link } from "react-router-dom";

export default function CallsPage() {
  const { profile } = useAuth();
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchCalls = async () => {
      try {
        const { data, error } = await supabase
          .from('calls')
          .select('*, patients(full_name)')
          .eq('clinic_id', profile.clinics.id)
          .order('started_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        setCalls(data || []);
      } catch (err) {
        console.error("Failed to load calls:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCalls();
  }, [profile]);

  const filteredCalls = calls.filter(c => 
    c.from_number?.includes(search) || 
    c.patients?.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Call History</h1>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search number or patient..."
            className="w-full pl-9 pr-4 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs">
            <tr>
              <th className="px-6 py-4">Date / Time</th>
              <th className="px-6 py-4">Patient / Number</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Outcome</th>
              <th className="px-6 py-4">Duration</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">Loading calls...</td>
              </tr>
            ) : filteredCalls.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">No calls found.</td>
              </tr>
            ) : (
              filteredCalls.map((call) => (
                <tr key={call.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {new Date(call.started_at).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(call.started_at).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">
                      {call.patients?.full_name || "Unknown Patient"}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <Phone className="h-3 w-3" />
                      {call.from_number}
                    </div>
                  </td>
                  <td className="px-6 py-4 capitalize">{call.status}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      call.outcome === 'booked' ? 'bg-green-100 text-green-800' : 
                      call.outcome === 'missed' ? 'bg-rose-100 text-rose-800' :
                      'bg-slate-100 text-slate-800'
                    }`}>
                      {call.outcome || "N/A"}
                    </span>
                  </td>
                  <td className="px-6 py-4">{call.duration_seconds ? `${call.duration_seconds}s` : '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <Link to={`/dashboard/calls/${call.id}`} className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium">
                      Details <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
