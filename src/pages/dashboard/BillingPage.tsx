import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { fetchApi } from "../../lib/api/client";
import { CreditCard, Download, Clock, DollarSign, ExternalLink } from "lucide-react";

export default function BillingPage() {
  const { profile } = useAuth();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.clinics?.id) return;

    const fetchBillingData = async () => {
      try {
        const { data: subs } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('clinic_id', profile.clinics.id)
          .order('created_at', { ascending: false });

        const { data: events } = await supabase
          .from('billing_events')
          .select('*')
          .eq('clinic_id', profile.clinics.id)
          .order('created_at', { ascending: false });

        setSubscriptions(subs || []);
        setInvoices(events || []);
      } catch (err) {
        console.error("Failed to load billing data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBillingData();
  }, [profile]);

  const handleSubscribe = async (plan: string) => {
    try {
      const { url } = await fetchApi('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan, interval: 'month' })
      });
      window.location.href = url;
    } catch (err) {
      console.error(err);
      alert("Failed to start checkout process");
    }
  };

  const handleManageBilling = async () => {
    try {
      const { url } = await fetchApi('/billing/portal', { method: 'POST' });
      window.location.href = url;
    } catch (err) {
      console.error(err);
      alert("Failed to open billing portal");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Billing & Subscriptions</h1>
        {subscriptions.length > 0 && (
          <button 
            onClick={handleManageBilling}
            className="flex items-center gap-2 px-4 py-2 bg-white border text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Manage in Stripe
          </button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
              <CreditCard className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Current Plan</h2>
              <p className="text-sm text-slate-500">
                {subscriptions[0]?.status === 'active' ? 'Active Subscription' : 
                 subscriptions[0]?.status === 'trialing' ? 'On Trial' : 'No active subscription'}
              </p>
            </div>
          </div>
          
          {subscriptions.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b pb-4">
                <span className="text-slate-600">Plan Tier</span>
                <span className="font-semibold capitalize">{subscriptions[0]?.plan || 'pro'}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-4">
                <span className="text-slate-600">Status</span>
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-green-100 text-green-800 capitalize">
                  {subscriptions[0]?.status}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Current Period End</span>
                <span className="font-medium">
                  {subscriptions[0]?.current_period_end ? new Date(subscriptions[0].current_period_end).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-slate-500 mb-4">You are currently on the free tier.</p>
              <button 
                onClick={() => handleSubscribe('professional')}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
              >
                Upgrade to Pro
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-white shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Available Plans</h2>
          <div className="space-y-4">
            <div className="border rounded-lg p-4 flex items-center justify-between">
              <div>
                <div className="font-medium text-slate-900">Starter Plan</div>
                <div className="text-xs text-slate-500">$49/month • Up to 500 minutes</div>
              </div>
              <button onClick={() => handleSubscribe('starter')} className="text-sm font-medium text-blue-600 hover:text-blue-800">
                Subscribe
              </button>
            </div>
            <div className="border rounded-lg p-4 flex items-center justify-between border-blue-200 bg-blue-50">
              <div>
                <div className="font-medium text-slate-900">Professional Plan</div>
                <div className="text-xs text-slate-500">$149/month • Up to 2000 minutes</div>
              </div>
              <button onClick={() => handleSubscribe('professional')} className="text-sm font-medium text-blue-600 hover:text-blue-800">
                Subscribe
              </button>
            </div>
            <div className="border rounded-lg p-4 flex items-center justify-between">
              <div>
                <div className="font-medium text-slate-900">Enterprise Plan</div>
                <div className="text-xs text-slate-500">$399/month • Unlimited minutes</div>
              </div>
              <button onClick={() => handleSubscribe('enterprise')} className="text-sm font-medium text-blue-600 hover:text-blue-800">
                Subscribe
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden mt-6">
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-slate-900">Billing History</h2>
        </div>
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs">
            <tr>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Amount</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Event Type</th>
              <th className="px-6 py-4 text-right">Invoice</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">Loading history...</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No billing events found.</td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      {new Date(inv.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {inv.amount ? `$${(inv.amount / 100).toFixed(2)}` : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      inv.status === 'succeeded' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
                    }`}>
                      {inv.status || 'Processed'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {inv.event_type}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-slate-400 hover:text-blue-600 transition-colors">
                      <Download className="h-4 w-4" />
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