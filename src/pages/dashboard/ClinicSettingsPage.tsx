import { useEffect, useState } from "react";
import { fetchApi } from "../../lib/api/client";
import { Save, Building, Clock, Users, Phone } from "lucide-react";

export default function ClinicSettingsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await fetchApi('/settings/clinic');
        setSettings(data);
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      await fetchApi('/settings/clinic', {
        method: 'PUT',
        body: JSON.stringify({
          business_hours: settings.business_hours,
          service_types: settings.service_types,
          insurance_providers: settings.insurance_providers,
          notification_settings: settings.notification_settings
        })
      });
      alert("Settings saved successfully");
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Clinic Settings</h1>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid gap-6">
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <Clock className="h-5 w-5 text-blue-500" />
            <h2 className="text-lg font-semibold text-slate-900">Business Hours</h2>
          </div>
          <div className="p-6">
            <textarea 
              className="w-full h-32 p-3 border rounded-md font-mono text-sm"
              value={JSON.stringify(settings?.business_hours || {}, null, 2)}
              onChange={(e) => {
                try {
                  const val = JSON.parse(e.target.value);
                  setSettings({ ...settings, business_hours: val });
                } catch (e) {}
              }}
            />
            <p className="mt-2 text-xs text-slate-500">Edit JSON configuration for business hours.</p>
          </div>
        </div>

        <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <Phone className="h-5 w-5 text-blue-500" />
            <h2 className="text-lg font-semibold text-slate-900">Notification Preferences</h2>
          </div>
          <div className="p-6">
            <textarea 
              className="w-full h-32 p-3 border rounded-md font-mono text-sm"
              value={JSON.stringify(settings?.notification_settings || {}, null, 2)}
              onChange={(e) => {
                try {
                  const val = JSON.parse(e.target.value);
                  setSettings({ ...settings, notification_settings: val });
                } catch (e) {}
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}