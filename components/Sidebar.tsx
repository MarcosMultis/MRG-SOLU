
import React from 'react';
import { Page } from '../types';

interface SidebarProps {
    isOpen: boolean;
    navigateTo: (page: Page) => void;
    activePage: Page;
}

const menuItems: Page[] = ['DASHBOARD', 'CLIENTES', 'PRESTAMOS', 'RESUMEN', 'BALANCE', 'AJUSTE'];

const Sidebar: React.FC<SidebarProps> = ({ isOpen, navigateTo, activePage }) => {
    return (
        <aside className={`absolute inset-y-0 left-0 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out bg-gray-800 text-white w-64 z-30 flex flex-col`}>
            <div className="flex items-center justify-center h-16 border-b border-gray-700">
                <h2 className="text-2xl font-bold">
                    <span className="text-blue-400">MRG</span> Soluciones
                </h2>
            </div>
            <nav className="flex-1 px-2 py-4 space-y-2">
                {menuItems.map((item) => (
                    <button
                        key={item}
                        onClick={() => navigateTo(item)}
                        className={`w-full text-left flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
                            activePage === item
                                ? 'bg-blue-600 text-white'
                                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`}
                    >
                        {item.charAt(0).toUpperCase() + item.slice(1).toLowerCase()}
                    </button>
                ))}
            </nav>
            <div className="p-4 border-t border-gray-700 text-xs text-gray-400">
                &copy; {new Date().getFullYear()} MRG Soluciones
            </div>
        </aside>
    );
};

export default Sidebar;
