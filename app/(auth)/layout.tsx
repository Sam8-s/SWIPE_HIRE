import React from 'react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    // This fixed wrapper completely covers the screen and centers the form
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0c0e14] p-6">
      
      {/* Optional: A shared logo at the top of both pages */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Swipe<span className="text-primary">Hire</span>
        </h1>
      </div>

      {/* The Shared Form Card */}
      <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900/50 border border-slate-800 shadow-2xl flex flex-col items-center text-center">
        {/* Next.js will swap this out for either the Login or Signup page content! */}
        {children}
      </div>
      
    </div>
  );
}