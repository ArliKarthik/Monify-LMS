import { Heart } from 'lucide-react';

const DashboardFooter = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-r from-green-500 to-green-700 text-black-1000 border-t border-green-700">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left - Copyright */}
          <div className="flex items-center gap-2 text-sm">
            <p>© {currentYear} MONIFY - Loan Management System</p>
          </div>

          {/* Center - Quick Links */}
          <div className="flex items-center gap-6 text-sm">
            <a href="#" className="hover:text-green-400 transition-colors duration-300">
              Privacy
            </a>
            <span className="text-black-600">•</span>
            <a href="#" className="hover:text-green-400 transition-colors duration-300">
              Terms
            </a>
            <span className="text-black-600">•</span>
            <a href="#" className="hover:text-green-400 transition-colors duration-300">
              Help
            </a>
          </div>

          {/* Right - Status */}
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-black-700">All systems operational</span>
          </div>
        </div>

        {/* Bottom - Made with love */}
        <div className="mt-4 pt-4 border-t border-gray-700 text-center text-xs text-black-700">
          <p className="flex items-center justify-center gap-1">
            Made with <Heart size={14} className="text-red-500" /> by MONIFY Team
          </p>
        </div>
      </div>
    </footer>
  );
};

export default DashboardFooter;
