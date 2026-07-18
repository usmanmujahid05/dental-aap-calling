import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { 
  PhoneCall, Calendar as CalendarIcon, PhoneMissed, 
  Bot, DollarSign, Activity, Percent
} from "lucide-react";

export default function DashboardPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    todayAppointments: 0,
    liveCalls: 0,
    missedCalls: 0,
    aiCalls: 0,
    revenue: 0,
    successRate: 0,
    smsCount: 0,
    aiPerformance: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchStats = async () => {
      const clinicId = profile.clinics.id;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayIso = today.toISOString();

      try {
        // Appointments today
        const { count: appointmentsCount } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('clinic_id', clinicId)
          .gte('starts_at', todayIso);

        // Calls
        const { data: calls } = await supabase
          .from('calls')
          .select('status, outcome')
          .eq('clinic_id', clinicId)
          .gte('started_at', todayIso);

        const liveCalls = calls?.filter(c => c.status === 'in-progress').length || 0;
        const missedCalls = calls?.filter(c => c.outcome === 'missed').length || 0;
        const aiCalls = calls?.filter(c => c.status === 'completed').length || 0;

        // SMS / Notifications
        const { count: smsCount } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('clinic_id', clinicId)
          .eq('type', 'sms')
          .gte('created_at', todayIso);

        setStats({
          todayAppointments: appointmentsCount || 0,
          liveCalls,
          missedCalls,
          aiCalls,
          revenue: (appointmentsCount || 0) * 150, // rough estimate
          successRate: calls?.length ? Math.round((aiCalls / calls.length) * 100) : 100,
          smsCount: smsCount || 0,
          aiPerformance: 98 // mock for now
        });
      } catch (err) {
        console.error("Failed to fetch dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [profile]);

  if (loading) {
    return <div className="animate-pulse space-y-6">
      <div className="h-8 w-48 bg-slate-200 rounded"></div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>)}
      </div>
    </div>;
  }

  const statCards = [
    { label: "Today's Appointments", value: stats.todayAppointments, icon: <CalendarIcon className="text-blue-500" /> },
    { label: "Live Calls", value: stats.liveCalls, icon: <Activity className="text-emerald-500" /> },
    { label: "Missed Calls", value: stats.missedCalls, icon: <PhoneMissed className="text-rose-500" /> },
    { label: "AI Answered Calls", value: stats.aiCalls, icon: <Bot className="text-purple-500" /> },
    { label: "Est. Revenue", value: `$${stats.revenue}`, icon: <DollarSign className="text-emerald-500" /> },
    { label: "Success Rate", value: `${stats.successRate}%`, icon: <Percent className="text-blue-500" /> },
    { label: "SMS Sent", value: stats.smsCount, icon: <PhoneCall className="text-amber-500" /> },
    { label: "AI Performance", value: `${stats.aiPerformance}%`, icon: <Activity className="text-indigo-500" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => (
          <div key={i} className="rounded-xl border bg-white p-6 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-500">{stat.label}</div>
              <div className="mt-2 text-3xl font-bold">{stat.value}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-full">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-6 shadow-sm min-h-80 flex flex-col">
          <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
          <div className="flex-1 flex items-center justify-center text-slate-400">
            No recent activity to display.
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm min-h-80 flex flex-col">
          <h2 className="text-lg font-semibold mb-4">Upcoming Schedule</h2>
          <div className="flex-1 flex items-center justify-center text-slate-400">
            No upcoming appointments today.
          </div>
        </div>
      </div>
    </div>
  );
}
