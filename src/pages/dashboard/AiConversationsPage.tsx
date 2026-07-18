import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { Search, Bot, Clock, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function AiConversationsPage() {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchConversations = async () => {
      try {
        const { data, error } = await supabase
          .from('ai_conversations')
          .select('*, calls(started_at, from_number, patients(full_name))')
          .eq('clinic_id', profile.clinics.id)
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        setConversations(data || []);
      } catch (err) {
        console.error("Failed to load AI conversations:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [profile]);

  const filteredConversations = conversations.filter(c => 
    c.calls?.from_number?.includes(search) || 
    c.calls?.patients?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.summary?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">AI Conversations</h1>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search summary or patient..."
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
              <th className="px-6 py-4">Caller</th>
              <th className="px-6 py-4">Summary</th>
              <th className="px-6 py-4">Sentiment</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">Loading conversations...</td>
              </tr>
            ) : filteredConversations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No conversations found.</td>
              </tr>
            ) : (
              filteredConversations.map((conv) => (
                <tr key={conv.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      {new Date(conv.created_at).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">
                      {conv.calls?.patients?.full_name || "Unknown"}
                    </div>
                    <div className="text-xs text-slate-500">{conv.calls?.from_number}</div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="line-clamp-2 max-w-md">{conv.summary || "No summary available."}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      conv.sentiment === 'positive' ? 'bg-green-100 text-green-800' : 
                      conv.sentiment === 'negative' ? 'bg-rose-100 text-rose-800' :
                      'bg-slate-100 text-slate-800'
                    }`}>
                      {conv.sentiment || "Neutral"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link to={`/dashboard/calls/${conv.call_id}`} className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium text-sm">
                      View Call <ArrowUpRight className="h-4 w-4" />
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