import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl mb-6">
        The Voice AI for <span className="text-blue-600">Dental Clinics</span>
      </h1>
      <p className="max-w-2xl text-lg text-slate-600 mb-8">
        Automate your front desk, never miss a patient call, and book more appointments with an intelligent voice agent designed specifically for dental practices.
      </p>
      <div className="flex gap-4">
        <Link to="/login" className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 shadow-md">
          Start Free Trial
        </Link>
        <Link to="/dashboard" className="rounded-lg bg-white border border-slate-200 px-6 py-3 font-semibold text-slate-900 hover:bg-slate-50 shadow-sm">
          Enter Dashboard
        </Link>
      </div>
    </div>
  );
}
