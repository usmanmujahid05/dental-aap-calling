import { Outlet, Link } from "react-router-dom";
import { Stethoscope } from "lucide-react";

export default function MarketingLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="flex h-16 items-center justify-between px-6 border-b bg-white">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-blue-600">
          <Stethoscope className="h-6 w-6" />
          <span>DentalFlow AI</span>
        </Link>
        <nav className="flex gap-4">
          <Link to="/pricing" className="text-sm font-medium hover:text-blue-600">Pricing</Link>
          <Link to="/login" className="text-sm font-medium hover:text-blue-600">Login</Link>
        </nav>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="py-6 text-center text-sm text-slate-500 border-t bg-white">
        &copy; {new Date().getFullYear()} DentalFlow AI. All rights reserved.
      </footer>
    </div>
  );
}
