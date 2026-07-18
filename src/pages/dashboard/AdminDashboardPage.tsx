import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { fetchApi } from "../../lib/api/client";
import { Building, Activity, XCircle, CheckCircle, Database } from "lucide-react";

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const [clinics, setClinics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Basic authorization check - in a real app, use RLS or a system_admin flag
    const loadClinics = async () => {
      try {
        const data = await fetchApi('/admin/clinics');
        setClinics(data || []);
      } catch (err) {
        console.error("Failed to load clinics:", err);
      } finally {
        setLoading(false);
      }
    };

    if (profile) loadClinics();
  }, [profile]);

  const toggleClinicStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
      await fetchApi(`/admin/clinics/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      
      setClinics(clinics.map(c => c.id === id ? { ...c, status: newStatus } : c));
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">System Admin</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <div className="rounded-xl border bg-white shadow-sm p-6">
          <div className="text-slate-500 font-medium mb-2 flex items-center gap-2">
            <Building className="h-4 w-4" /> Total Clinics
          </div>
          <div className="text-3xl font-bold text-slate-900">{clinics.length}</div>
        </div>
        <div className="rounded-xl border bg-white shadow-sm p-6">
          <div className="text-slate-500 font-medium mb-2 flex items-center gap-2">
            <Activity className="h-4 w-4" /> Active Subs
          </div>
          <div className="text-3xl font-bold text-green-600">
            {clinics.filter(c => c.subscriptions?.[0]?.status === 'active').length}
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-slate-900">Registered Clinics</h2>
        </div>
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs">
            <tr>
              <th className="px-6 py-4">Clinic Name</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Subscription</th>
              <th className="px-6 py-4">Twilio #</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">Loading clinics...</td>
              </tr>
            ) : clinics.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No clinics found.</td>
              </tr>
            ) : (
              clinics.map((clinic) => (
                <tr key={clinic.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900">{clinic.name}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      clinic.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {clinic.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {clinic.subscriptions?.[0] ? (
                      <div>
                        <span className="capitalize font-medium text-blue-600">{clinic.subscriptions[0].plan || 'pro'}</span>
                        <div className="text-xs text-slate-500 mt-1">{clinic.subscriptions[0].status}</div>
                      </div>
                    ) : (
                      <span className="text-slate-400 text-xs">None (Trial)</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">{clinic.twilio_phone_number || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => toggleClinicStatus(clinic.id, clinic.status)}
                      className={`text-sm font-medium ${
                        clinic.status === 'suspended' ? 'text-green-600 hover:text-green-800' : 'text-rose-600 hover:text-rose-800'
                      }`}
                    >
                      {clinic.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </button>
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
