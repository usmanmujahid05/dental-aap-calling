import { useEffect, useState } from "react";
import { fetchApi } from "../../lib/api/client";
import { Search, Bell, Mail, MessageSquare, AlertCircle, RefreshCw } from "lucide-react";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await fetchApi('/notifications/history');
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleRetry = async (id: string) => {
    try {
      await fetchApi(`/notifications/${id}/retry`, { method: 'POST' });
      loadNotifications();
    } catch (err) {
      console.error("Failed to retry notification:", err);
      alert("Failed to retry notification");
    }
  };

  const filteredNotifs = notifications.filter(n => 
    n.recipient?.includes(search) || 
    n.body?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search recipient or content..."
              className="w-full pl-9 pr-4 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button 
            onClick={loadNotifications}
            className="flex items-center gap-2 px-4 py-2 bg-white border text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>
      
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs">
            <tr>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Recipient</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Message Preview</th>
              <th className="px-6 py-4">Scheduled For</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">Loading notifications...</td>
              </tr>
            ) : filteredNotifs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">No notifications found.</td>
              </tr>
            ) : (
              filteredNotifs.map((notif) => (
                <tr key={notif.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      notif.status === 'delivered' ? 'bg-green-100 text-green-800' : 
                      notif.status === 'failed' ? 'bg-rose-100 text-rose-800' :
                      notif.status === 'cancelled' ? 'bg-slate-100 text-slate-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {notif.status}
                    </span>
                    {notif.status === 'failed' && (
                      <div className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Retry count: {notif.retry_count}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900">{notif.recipient}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {notif.type === 'email' ? <Mail className="h-4 w-4 text-slate-400" /> : <MessageSquare className="h-4 w-4 text-slate-400" />}
                      <span className="capitalize">{notif.type}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="line-clamp-1 max-w-xs">{notif.body}</p>
                  </td>
                  <td className="px-6 py-4">
                    {new Date(notif.scheduled_for).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {notif.status === 'failed' ? (
                      <button 
                        onClick={() => handleRetry(notif.id)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-sm inline-flex items-center gap-1"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    ) : '-'}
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