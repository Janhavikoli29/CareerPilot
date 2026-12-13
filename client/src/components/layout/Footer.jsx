import React from 'react';
import { Compass, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-slate-600">
          <Compass className="w-5 h-5 text-primary" />
          <span className="font-semibold text-textPrimary">CareerPilot</span>
          <span className="text-xs text-textSecondary">
            © {new Date().getFullYear()} AI-Powered Job & Placement Management
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-textSecondary">
          <span>Built with</span>
          <Heart className="w-3.5 h-3.5 text-danger fill-danger" />
          <span>for Associate Software Engineer Portfolios</span>
        </div>
      </div>
    </footer>
  );
};
