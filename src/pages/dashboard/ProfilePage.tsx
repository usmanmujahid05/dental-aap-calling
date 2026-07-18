import { useAuth } from "../../contexts/AuthContext";
import { User, Mail, Shield, Building, Edit2 } from "lucide-react";

export default function ProfilePage() {
  const { profile, user } = useAuth();

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
      
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <div className="bg-slate-50 p-6 border-b flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-2xl font-bold">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{profile?.full_name || 'Anonymous User'}</h2>
              <p className="text-sm text-slate-500 capitalize">{profile?.role || 'Staff'}</p>
            </div>
          </div>
          <button className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1">
            <Edit2 className="h-4 w-4" /> Edit
          </button>
        </div>
        
        <div className="p-6 space-y-6 text-sm">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="text-slate-500 font-medium flex items-center gap-2">
              <Mail className="h-4 w-4" /> Email Address
            </div>
            <div className="sm:col-span-2 text-slate-900 font-medium">
              {user?.email}
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="text-slate-500 font-medium flex items-center gap-2">
              <Shield className="h-4 w-4" /> Account Role
            </div>
            <div className="sm:col-span-2 text-slate-900 font-medium capitalize">
              {profile?.role}
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="text-slate-500 font-medium flex items-center gap-2">
              <Building className="h-4 w-4" /> Clinic
            </div>
            <div className="sm:col-span-2 text-slate-900 font-medium">
              {profile?.clinics?.name || 'Not assigned'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}