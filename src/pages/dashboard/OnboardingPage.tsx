import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { fetchApi } from "../../lib/api/client";
import { Building, Phone, Clock, FileText, CheckCircle } from "lucide-react";

export default function OnboardingPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    clinicName: profile?.clinics?.name || "",
    address: "",
    timezone: "America/New_York",
    businessHours: "Mon-Fri 9AM-5PM",
    services: "General Dentistry, Cleaning",
    dentists: "",
    insuranceProviders: "",
    twilioPhoneNumber: "",
    aiGreeting: "Hello, this is DentalFlow Clinic. How can I help you?",
    notificationPreferences: "email,sms"
  });

  // Redirect if already onboarded
  useEffect(() => {
    if (profile?.clinics?.twilio_phone_number && profile?.clinics?.twilio_phone_number !== "") {
      navigate('/dashboard');
    }
  }, [profile, navigate]);

  const handleNext = () => setStep(s => Math.min(4, s + 1));
  const handlePrev = () => setStep(s => Math.max(1, s - 1));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFinish = async () => {
    try {
      setLoading(true);
      await fetchApi('/settings/clinic', {
        method: 'PUT',
        body: JSON.stringify({
          name: formData.clinicName,
          timezone: formData.timezone,
          business_hours: { description: formData.businessHours },
          service_types: formData.services.split(','),
          insurance_providers: formData.insuranceProviders.split(','),
          notification_settings: { preferences: formData.notificationPreferences },
          twilio_phone_number: formData.twilioPhoneNumber,
          ai_config: { greeting: formData.aiGreeting }
        })
      });
      // Force reload to update context
      window.location.href = "/dashboard";
    } catch (err) {
      console.error(err);
      alert("Failed to save settings");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <h2 className="text-center text-3xl font-extrabold text-slate-900">
          Welcome to DentalFlow
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Let's get your clinic set up in a few simple steps.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-2xl">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[1, 2, 3, 4].map(s => (
                <div key={s} className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    step >= s ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {s}
                  </div>
                </div>
              ))}
            </div>
            <div className="relative mt-2 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="absolute top-0 left-0 h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${((step - 1) / 3) * 100}%` }}
              />
            </div>
          </div>

          {/* Form Steps */}
          <div className="space-y-6">
            {step === 1 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2 mb-4">
                  <Building className="h-5 w-5 text-blue-600" />
                  Clinic Details
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Clinic Name</label>
                  <input type="text" name="clinicName" value={formData.clinicName} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Address</label>
                  <input type="text" name="address" value={formData.address} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Timezone</label>
                  <select name="timezone" value={formData.timezone} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm">
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  </select>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2 mb-4">
                  <Clock className="h-5 w-5 text-blue-600" />
                  Operations & Services
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business Hours</label>
                  <input type="text" name="businessHours" value={formData.businessHours} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" placeholder="e.g. Mon-Fri 9AM-5PM" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Services Offered (comma separated)</label>
                  <input type="text" name="services" value={formData.services} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Dentists (comma separated)</label>
                  <input type="text" name="dentists" value={formData.dentists} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" placeholder="Dr. Smith, Dr. Doe" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Insurance Providers (comma separated)</label>
                  <input type="text" name="insuranceProviders" value={formData.insuranceProviders} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2 mb-4">
                  <Phone className="h-5 w-5 text-blue-600" />
                  AI Voice Integration
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Twilio Phone Number</label>
                  <input type="text" name="twilioPhoneNumber" value={formData.twilioPhoneNumber} onChange={handleChange} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" placeholder="+1234567890" />
                  <p className="mt-1 text-xs text-slate-500">The phone number your AI receptionist will use.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">AI Greeting Message</label>
                  <textarea name="aiGreeting" value={formData.aiGreeting} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-slate-300 border p-2 text-sm" />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2 mb-4">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                  Review & Complete
                </div>
                <div className="bg-slate-50 p-4 rounded-md text-sm text-slate-700 space-y-2">
                  <p><strong>Clinic:</strong> {formData.clinicName}</p>
                  <p><strong>Phone:</strong> {formData.twilioPhoneNumber || 'Not set'}</p>
                  <p><strong>Hours:</strong> {formData.businessHours}</p>
                  <p><strong>Services:</strong> {formData.services}</p>
                </div>
                <p className="text-sm text-slate-600">
                  By completing this setup, your AI receptionist will be activated and ready to handle calls according to your preferences.
                </p>
              </div>
            )}

          </div>

          <div className="mt-8 flex justify-between">
            <button
              onClick={handlePrev}
              disabled={step === 1 || loading}
              className="px-4 py-2 border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Back
            </button>
            {step < 4 ? (
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
              >
                Next Step
              </button>
            ) : (
              <button
                onClick={handleFinish}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 flex items-center gap-2"
              >
                {loading ? "Saving..." : "Complete Setup"}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
