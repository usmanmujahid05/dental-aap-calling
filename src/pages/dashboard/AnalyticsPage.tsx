import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function AnalyticsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [callData, setCallData] = useState<any[]>([]);
  const [outcomeData, setOutcomeData] = useState<any[]>([]);

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchAnalytics = async () => {
      try {
        const { data: calls } = await supabase
          .from('calls')
          .select('started_at, outcome')
          .eq('clinic_id', profile.clinics.id);

        if (calls) {
          // Group by day for the last 7 days
          const last7Days = [...Array(7)].map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - i);
            return d.toISOString().split('T')[0];
          }).reverse();

          const dailyStats = last7Days.map(dateStr => {
            const dayCalls = calls.filter(c => c.started_at?.startsWith(dateStr));
            return {
              date: new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' }),
              total: dayCalls.length,
              booked: dayCalls.filter(c => c.outcome === 'booked').length,
              missed: dayCalls.filter(c => c.outcome === 'missed').length,
            };
          });
          setCallData(dailyStats);

          // Outcomes Pie
          const outcomes = calls.reduce((acc: any, call) => {
            const out = call.outcome || 'unknown';
            acc[out] = (acc[out] || 0) + 1;
            return acc;
          }, {});

          setOutcomeData(Object.keys(outcomes).map(key => ({
            name: key,
            value: outcomes[key]
          })));
        }
      } catch (err) {
        console.error("Failed to load analytics:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [profile]);

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-6">Call Volume (Last 7 Days)</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={callData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Legend />
                <Bar dataKey="total" name="Total Calls" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="booked" name="Booked" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border bg-white shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-6">Call Outcomes</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={outcomeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {outcomeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border bg-white shadow-sm p-6 md:col-span-2">
          <h2 className="text-lg font-semibold mb-6">AI Response Time (Mock)</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={callData.map(d => ({...d, ms: Math.floor(Math.random() * 300) + 500}))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} domain={[0, 1000]} />
                <Tooltip cursor={{stroke: '#e2e8f0'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Line type="monotone" dataKey="ms" name="Latency (ms)" stroke="#8b5cf6" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}