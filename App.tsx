
import React, { useState, useCallback } from 'react';
import { Page } from './types';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ClientsPage from './pages/ClientsPage';

// Placeholder components for other pages
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
    <div className="p-8">
        <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
        <p className="mt-4 text-gray-600">Esta página está en construcción.</p>
    </div>
);

const App: React.FC = () => {
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [activePage, setActivePage] = useState<Page>('DASHBOARD');

    const toggleSidebar = useCallback(() => {
        setSidebarOpen(prev => !prev);
    }, []);

    const navigateTo = useCallback((page: Page) => {
        setActivePage(page);
        setSidebarOpen(false);
    }, []);

    const renderContent = () => {
        switch (activePage) {
            case 'DASHBOARD':
                return <Dashboard />;
            case 'CLIENTES':
                return <ClientsPage />;
            case 'PRESTAMOS':
                return <PlaceholderPage title="Préstamos" />;
            case 'RESUMEN':
                return <PlaceholderPage title="Resumen" />;
            case 'BALANCE':
                return <PlaceholderPage title="Balance" />;
            case 'AJUSTE':
                return <PlaceholderPage title="Ajuste" />;
            default:
                return <Dashboard />;
        }
    };

    return (
        <div className="flex h-screen overflow-hidden bg-gray-100">
            <Sidebar isOpen={isSidebarOpen} navigateTo={navigateTo} activePage={activePage} />
            <div className="flex-1 flex flex-col relative">
                <Header onMenuClick={toggleSidebar} />
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};

export default App;
