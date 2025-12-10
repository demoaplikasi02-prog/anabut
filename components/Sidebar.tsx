import React from 'react';
import { LayoutDashboard, KeyRound, UserPlus, TrendingUp, ChevronLeft, Rocket, ShieldCheck } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
  activeMenu: string;
  onMenuClick: (menu: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, toggleSidebar, activeMenu, onMenuClick }) => {
  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Input Kunci', icon: KeyRound },
    { name: 'Input Siswa', icon: UserPlus },
    { name: 'Hasil & Analisis', icon: TrendingUp },
    { name: 'Uji Reliabilitas', icon: ShieldCheck },
  ];

  return (
    <aside 
      className={`bg-white h-screen shadow-xl flex flex-col transition-all duration-300 relative z-20 ${isOpen ? 'w-64' : 'w-20'}`}
    >
      {/* Header */}
      <div className="h-16 flex items-center justify-center bg-red-700 text-white relative">
        <div className="flex items-center space-x-2 overflow-hidden px-4">
          <Rocket className="w-6 h-6 flex-shrink-0" />
          <span className={`font-bold text-lg whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
            SmartGrader<span className="text-yellow-300">AI</span>
          </span>
        </div>
        
        {/* Toggle Button */}
        <button 
          onClick={toggleSidebar}
          className="absolute -right-3 top-1/2 transform -translate-y-1/2 bg-white text-gray-600 p-1 rounded-full shadow-md hover:bg-gray-100 border border-gray-200 z-50"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${!isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.name}
            onClick={() => onMenuClick(item.name)}
            className={`flex items-center w-full p-3 rounded-lg transition-all duration-200 group relative
              ${activeMenu === item.name 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-gray-600 hover:bg-gray-100 hover:text-blue-600'
              }`}
            title={!isOpen ? item.name : ''}
          >
            <item.icon className={`w-5 h-5 flex-shrink-0 ${isOpen ? 'mr-3' : 'mx-auto'}`} />
            <span className={`text-sm font-medium whitespace-nowrap transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
              {item.name}
            </span>
            
            {/* Tooltip for collapsed state */}
            {!isOpen && (
              <div className="absolute left-full top-1/2 transform -translate-y-1/2 ml-4 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                {item.name}
              </div>
            )}
          </button>
        ))}
      </nav>

      {/* Footer Status */}
      <div className="p-4 bg-gray-50 border-t border-gray-200">
         <div className={`flex items-center ${isOpen ? 'justify-start' : 'justify-center'}`}>
            <div className="h-2.5 w-2.5 bg-green-500 rounded-full animate-pulse"></div>
            <span className={`ml-2 text-xs font-medium text-gray-500 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
              System Active
            </span>
         </div>
         {isOpen && (
           <p className="text-[10px] text-gray-400 mt-2 text-center">v1.0.3 Reliability Build</p>
         )}
      </div>
    </aside>
  );
};