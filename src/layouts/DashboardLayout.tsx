import { Outlet, Link, useLocation, useNavigate, Navigate } from "react-router-dom";
import { 
  LayoutDashboard, PhoneCall, Radio, Calendar, CalendarDays, Users, 
  Bot, BookOpen, Bell, BarChart3, Settings, UserCog, CreditCard, User, LogOut, Database
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export default function DashboardLayout() {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!profile?.clinics?.twilio_phone_number && location.pathname !== '/dashboard/onboarding') {
    return <Navigate to="/dashboard/onboarding" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Calls", path: "/dashboard/calls", icon: <PhoneCall className="h-5 w-5" /> },
    { label: "Live Calls", path: "/dashboard/live-calls", icon: <Radio className="h-5 w-5" /> },
    { label: "Patients", path: "/dashboard/patients", icon: <Users className="h-5 w-5" /> },
    { label: "Appointments", path: "/dashboard/appointments", icon: <Calendar className="h-5 w-5" /> },
    { label: "Calendar", path: "/dashboard/calendar", icon: <CalendarDays className="h-5 w-5" /> },
    { label: "AI Conversations", path: "/dashboard/ai-conversations", icon: <Bot className="h-5 w-5" /> },
    { label: "Knowledge Base", path: "/dashboard/knowledge-base", icon: <BookOpen className="h-5 w-5" /> },
    { label: "Notifications", path: "/dashboard/notifications", icon: <Bell className="h-5 w-5" /> },
    { label: "Analytics", path: "/dashboard/analytics", icon: <BarChart3 className="h-5 w-5" /> },
    { label: "Settings", path: "/dashboard/settings", icon: <Settings className="h-5 w-5" /> },
    { label: "Staff", path: "/dashboard/staff", icon: <UserCog className="h-5 w-5" /> },
    { label: "Billing", path: "/dashboard/billing", icon: <CreditCard className="h-5 w-5" /> },
    { label: "System Admin", path: "/dashboard/admin", icon: <Database className="h-5 w-5" /> },
    { label: "Profile", path: "/dashboard/profile", icon: <User className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="w-64 bg-white border-r flex flex-col h-screen sticky top-0 overflow-hidden">
        <div className="h-16 flex items-center px-6 border-b font-bold text-xl text-blue-600 flex-shrink-0">
          DentalFlow AI
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive 
                    ? "bg-blue-50 text-blue-700 font-semibold" 
                    : "hover:bg-slate-50 text-slate-700 font-medium"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="flex-1 flex flex-col min-w-0 h-screen">
        <header className="h-16 flex items-center justify-end px-6 border-b bg-white gap-6 flex-shrink-0">
          <div className="text-sm font-medium text-slate-700">
            {profile?.full_name || user?.email} {profile?.role ? `(${profile.role})` : ''} {profile?.clinics?.name ? `- ${profile.clinics.name}` : ''}
          </div>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </header>
        <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
