import React, { useState, useCallback, useEffect } from 'react';
import type { Client, UploadedFile, LoanModality, Loan, PaymentInstallment } from '../types';

// --- MOCK DATA ---
const initialClients: Client[] = [
    { id: 1, firstName: 'Juan', lastName: 'Pérez', idCard: '001-1234567-8', address: 'Calle Falsa 123', phone: '809-555-1234', registrationDate: '2023-05-15' },
    { id: 2, firstName: 'Maria', lastName: 'Gómez', idCard: '002-9876543-2', address: 'Avenida Siempre Viva 742', phone: '829-555-5678', registrationDate: '2023-06-20' },
];

// Loans will now be populated with their payment schedules via useEffect
const initialLoansData: Omit<Loan, 'payments'>[] = [
    { id: 101, clientId: 1, amount: 50000, interestRate: 5, modality: 'Mensual', term: 12, date: '2023-10-01', status: 'Activo' },
    { id: 102, clientId: 1, amount: 20000, interestRate: 7, modality: 'Quincenal', term: 6, date: '2023-12-15', status: 'Pagado' },
    { id: 103, clientId: 2, amount: 100000, interestRate: 4, modality: 'Mensual', term: 24, date: '2023-11-20', status: 'Activo' },
];


// --- ICONS ---
const UserPlusIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
    </svg>
);
const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
);
const PlusCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const FileIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);
const XIcon: React.FC<{ className?: string }> = ({ className }) => (
     <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);
const CheckCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);


// --- HELPERS ---
const generateAmortizationSchedule = (
    loanData: Pick<Loan, 'amount' | 'interestRate' | 'term' | 'modality' | 'date'>
): PaymentInstallment[] => {
    const { amount, interestRate, term, modality, date } = loanData;
    const schedule: PaymentInstallment[] = [];

    if (term <= 0) return [];

    const totalInterest = amount * (interestRate / 100);
    const totalRepayable = amount + totalInterest;
    const installmentAmount = totalRepayable / term;
    const principalPerInstallment = amount / term;
    const interestPerInstallment = totalInterest / term;
    
    let remainingBalance = totalRepayable;
    const startDate = new Date(date);
    startDate.setMinutes(startDate.getMinutes() + startDate.getTimezoneOffset());

    for (let i = 1; i <= term; i++) {
        const dueDate = new Date(startDate);
        switch (modality) {
            case 'Diario':
                dueDate.setDate(startDate.getDate() + i);
                break;
            case 'Semanal':
                dueDate.setDate(startDate.getDate() + i * 7);
                break;
            case 'Quincenal':
                dueDate.setDate(startDate.getDate() + i * 15);
                break;
            case 'Mensual':
                dueDate.setMonth(startDate.getMonth() + i);
                break;
        }
        
        remainingBalance -= installmentAmount;

        schedule.push({
            installmentNumber: i,
            dueDate: dueDate.toISOString().split('T')[0],
            paymentAmount: installmentAmount,
            principal: principalPerInstallment,
            interest: interestPerInstallment,
            remainingBalance: remainingBalance < 0.01 ? 0 : remainingBalance,
            status: 'Pendiente',
        });
    }
    return schedule;
};


// --- LOAN DETAIL MODAL COMPONENT ---
interface LoanDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    loan: Loan | null;
    client: Client | null;
    onRecordPayment: (loanId: number, installmentNumber: number) => void;
}
const LoanDetailModal: React.FC<LoanDetailModalProps> = ({ isOpen, onClose, loan, client, onRecordPayment }) => {
    if (!isOpen || !loan || !client) return null;

    const formatCurrency = (value: number) => `$${value.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const handlePayment = (installmentNumber: number) => {
        onRecordPayment(loan.id, installmentNumber);
    };

    const firstPendingInstallmentIndex = loan.payments.findIndex(p => p.status === 'Pendiente');

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-6 border-b">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Detalle del Préstamo</h2>
                        <p className="text-sm text-gray-600">Cliente: {client.firstName} {client.lastName}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><XIcon className="h-6 w-6" /></button>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto">
                    {/* Loan Summary */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Monto Prestado</p>
                            <p className="text-xl font-semibold text-gray-800">{formatCurrency(loan.amount)}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Interés</p>
                            <p className="text-xl font-semibold text-gray-800">{loan.interestRate}%</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Cuotas</p>
                            <p className="text-xl font-semibold text-gray-800">{loan.term}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Modalidad</p>
                            <p className="text-xl font-semibold text-gray-800">{loan.modality}</p>
                        </div>
                    </div>
                    
                    {/* Amortization Table */}
                    <div>
                        <h3 className="text-lg font-semibold text-gray-700 mb-3">Plan de Pagos</h3>
                         <div className="overflow-x-auto rounded-lg border border-gray-200">
                            <table className="min-w-full bg-white text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['No.', 'Fecha', 'Monto', 'Capital', 'Interés', 'Balance', 'Estado', 'Acción'].map(header => (
                                            <th key={header} scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {loan.payments.map((p, index) => (
                                        <tr key={p.installmentNumber} className={p.status === 'Pagado' ? 'bg-green-50' : 'hover:bg-gray-50'}>
                                            <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900">{p.installmentNumber}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">{new Date(p.dueDate).toLocaleDateString('es-DO')}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">{formatCurrency(p.paymentAmount)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">{formatCurrency(p.principal)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">{formatCurrency(p.interest)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">{formatCurrency(p.remainingBalance)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${p.status === 'Pagado' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{p.status}</span>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                {p.status === 'Pendiente' ? (
                                                    <button 
                                                        onClick={() => handlePayment(p.installmentNumber)}
                                                        disabled={index !== firstPendingInstallmentIndex}
                                                        className="bg-blue-500 text-white text-xs px-3 py-1 rounded-md hover:bg-blue-600 transition disabled:bg-gray-300 disabled:cursor-not-allowed">
                                                        Registrar Pago
                                                    </button>
                                                ) : (
                                                    <div className="flex items-center text-green-600">
                                                        <CheckCircleIcon className="h-5 w-5" />
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
                <div className="p-4 bg-gray-50 border-t text-right">
                     <button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors">Cerrar</button>
                </div>
            </div>
        </div>
    );
};


// --- ADD LOAN MODAL COMPONENT ---
type LoanFormData = {
    amount: string;
    interestRate: string;
    modality: LoanModality;
    term: string;
};
interface AddLoanModalProps {
    client: Client;
    onClose: () => void;
    onSave: (loanData: LoanFormData) => void;
}
const AddLoanModal: React.FC<AddLoanModalProps> = ({ client, onClose, onSave }) => {
    const [formData, setFormData] = useState<LoanFormData>({
        amount: '',
        interestRate: '',
        modality: 'Diario',
        term: '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.amount || !formData.interestRate || !formData.term) {
            alert('Por favor, complete todos los campos.');
            return;
        }
        onSave(formData);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-md">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-gray-800">Agregar Préstamo para {client.firstName}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><XIcon className="h-6 w-6" /></button>
                </div>
                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">Monto</label>
                        <input type="number" id="amount" name="amount" value={formData.amount} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="50000" required />
                    </div>
                    <div>
                        <label htmlFor="modality" className="block text-sm font-medium text-gray-700 mb-1">Modalidad de Pago</label>
                        <select id="modality" name="modality" value={formData.modality} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white">
                            <option>Diario</option>
                            <option>Semanal</option>
                            <option>Quincenal</option>
                            <option>Mensual</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="term" className="block text-sm font-medium text-gray-700 mb-1">Cantidad de Cuotas</label>
                        <input type="number" id="term" name="term" value={formData.term} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="12" required />
                    </div>
                     <div>
                        <label htmlFor="interestRate" className="block text-sm font-medium text-gray-700 mb-1">Tasa de Interés (%)</label>
                        <input type="number" id="interestRate" name="interestRate" value={formData.interestRate} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="5" required />
                    </div>
                    <div className="flex justify-end space-x-3 pt-4">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors">Cancelar</button>
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">Guardar Préstamo</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// --- ADD CLIENT FORM COMPONENT ---
interface AddClientFormProps {
    onSave: (client: Omit<Client, 'id'>) => void;
    onCancel: () => void;
}
const AddClientForm: React.FC<AddClientFormProps> = ({ onSave, onCancel }) => {
    const [formData, setFormData] = useState({ firstName: '', lastName: '', idCard: '', address: '', phone: '' });
    const [file, setFile] = useState<UploadedFile | undefined>(undefined);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            const reader = new FileReader();
            reader.onload = (event) => {
                if (event.target?.result) {
                    setFile({
                        name: selectedFile.name,
                        type: selectedFile.type,
                        url: event.target.result as string,
                    });
                }
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            ...formData,
            file,
            registrationDate: new Date().toISOString().split('T')[0],
        });
    };

    return (
        <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md">
            <div className="flex items-center mb-6">
                <button onClick={onCancel} className="p-2 rounded-full hover:bg-gray-100 mr-4">
                    <ArrowLeftIcon className="h-6 w-6 text-gray-600" />
                </button>
                <h1 className="text-2xl font-bold text-gray-800">Agregar Nuevo Cliente</h1>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">Nombre</label>
                        <input type="text" name="firstName" id="firstName" value={formData.firstName} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div>
                        <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">Apellido</label>
                        <input type="text" name="lastName" id="lastName" value={formData.lastName} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div>
                        <label htmlFor="idCard" className="block text-sm font-medium text-gray-700">Cédula</label>
                        <input type="text" name="idCard" id="idCard" value={formData.idCard} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                     <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Teléfono</label>
                        <input type="tel" name="phone" id="phone" value={formData.phone} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div className="md:col-span-2">
                        <label htmlFor="address" className="block text-sm font-medium text-gray-700">Dirección</label>
                        <input type="text" name="address" id="address" value={formData.address} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div className="md:col-span-2">
                         <label className="block text-sm font-medium text-gray-700">Cargar Archivo o Imagen</label>
                         <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                            <div className="space-y-1 text-center">
                                {!file ? (
                                    <>
                                        <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
                                        <div className="flex text-sm text-gray-600">
                                            <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                                <span>Subir un archivo</span>
                                                <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange}/>
                                            </label>
                                            <p className="pl-1">o arrastrar y soltar</p>
                                        </div>
                                        <p className="text-xs text-gray-500">PNG, JPG, PDF hasta 10MB</p>
                                    </>
                                ) : (
                                    <div className="text-sm text-gray-900">
                                        <p>Archivo seleccionado:</p>
                                        <p className="font-medium">{file.name}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                    <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-6 py-2 rounded-md hover:bg-gray-300 transition-colors">Cancelar</button>
                    <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors">Guardar Cliente</button>
                </div>
            </form>
        </div>
    );
};


// --- CLIENT DETAIL COMPONENT ---
interface ClientDetailProps {
    client: Client;
    loans: Loan[];
    onBack: () => void;
    onAddLoan: () => void;
    onSelectLoan: (loanId: number) => void;
}
const ClientDetail: React.FC<ClientDetailProps> = ({ client, loans, onBack, onAddLoan, onSelectLoan }) => {
    const activeLoans = loans.filter(loan => loan.status === 'Activo');

    return (
        <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                <div className="flex items-center mb-4 sm:mb-0">
                    <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 mr-4">
                        <ArrowLeftIcon className="h-6 w-6 text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">{client.firstName} {client.lastName}</h1>
                        <p className="text-sm text-gray-500">Cliente desde: {client.registrationDate}</p>
                    </div>
                </div>
                 <button onClick={onAddLoan} className="flex items-center justify-center bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors shadow-sm">
                    <PlusCircleIcon className="h-5 w-5 mr-2" />
                    Agregar Préstamo
                </button>
            </div>

            <div className="border-t border-gray-200 pt-6">
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <div className="sm:col-span-1">
                        <dt className="text-sm font-medium text-gray-500">Cédula</dt>
                        <dd className="mt-1 text-base text-gray-900">{client.idCard}</dd>
                    </div>
                    <div className="sm:col-span-1">
                        <dt className="text-sm font-medium text-gray-500">Teléfono</dt>
                        <dd className="mt-1 text-base text-gray-900">{client.phone}</dd>
                    </div>
                    <div className="sm:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">Dirección</dt>
                        <dd className="mt-1 text-base text-gray-900">{client.address}</dd>
                    </div>
                    {client.file && (
                        <div className="sm:col-span-2">
                            <dt className="text-sm font-medium text-gray-500">Archivo Adjunto</dt>
                            <dd className="mt-1">
                                 <a href={client.file.url} target="_blank" rel="noopener noreferrer" className="flex items-center text-blue-600 hover:text-blue-800 hover:underline">
                                    <FileIcon className="h-5 w-5 mr-2" />
                                    <span>{client.file.name}</span>
                                </a>
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            <div className="mt-8 border-t border-gray-200 pt-6">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">Préstamos Activos</h2>
                {activeLoans.length > 0 ? (
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                        <table className="min-w-full bg-white">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monto</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Modalidad</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cuotas</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interés</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {activeLoans.map(loan => (
                                    <tr key={loan.id} onClick={() => onSelectLoan(loan.id)} className="hover:bg-gray-50 cursor-pointer transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${loan.amount.toLocaleString('es-DO')}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.modality}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.term}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.interestRate}%</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(loan.date).toLocaleDateString('es-DO')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-4 px-6 bg-gray-50 rounded-md">
                        <p className="text-sm text-gray-500">Este cliente no tiene préstamos activos.</p>
                    </div>
                )}
            </div>
        </div>
    );
};


// --- CLIENT LIST COMPONENT ---
interface ClientListProps {
    clients: Client[];
    onAddClient: () => void;
    onSelectClient: (client: Client) => void;
}
const ClientList: React.FC<ClientListProps> = ({ clients, onAddClient, onSelectClient }) => {
    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                <h1 className="text-3xl font-bold text-gray-800 mb-4 sm:mb-0">Clientes</h1>
                <button onClick={onAddClient} className="flex items-center justify-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors shadow-sm">
                    <UserPlusIcon className="h-5 w-5 mr-2" />
                    Agregar Nuevo Cliente
                </button>
            </div>
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <ul role="list" className="divide-y divide-gray-200">
                    {clients.map((client) => (
                        <li key={client.id} onClick={() => onSelectClient(client)} className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-blue-600 truncate">{client.firstName} {client.lastName}</p>
                                    <p className="text-sm text-gray-500">{client.idCard}</p>
                                </div>
                                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

// --- MAIN PAGE COMPONENT ---
const ClientsPage: React.FC = () => {
    const [clients, setClients] = useState<Client[]>(initialClients);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [view, setView] = useState<'list' | 'detail' | 'add'>('list');
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);
    const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
    const [loanInModal, setLoanInModal] = useState<Loan | null>(null);

    useEffect(() => {
        // Initialize loans with their payment schedules from mock data
        const loansWithSchedules = initialLoansData.map(loan => {
            const payments = generateAmortizationSchedule(loan);
            // If all payments in mock data are meant to be paid, update their status
            const finalStatus = loan.status;
            const updatedPayments = finalStatus === 'Pagado' ? payments.map(p => ({...p, status: 'Pagado'} as PaymentInstallment)) : payments;

            return { ...loan, payments: updatedPayments };
        });
        setLoans(loansWithSchedules);
    }, []);

    const handleSelectClient = useCallback((client: Client) => {
        setSelectedClient(client);
        setView('detail');
    }, []);

    const handleAddClient = useCallback((newClientData: Omit<Client, 'id'>) => {
        const newClient: Client = {
            id: Date.now(),
            ...newClientData,
        };
        setClients(prev => [newClient, ...prev]);
        setView('list');
    }, []);
    
    const handleAddLoan = useCallback((loanData: LoanFormData) => {
        if (!selectedClient) return;

        const loanDetails = {
            amount: parseFloat(loanData.amount),
            interestRate: parseFloat(loanData.interestRate),
            modality: loanData.modality,
            term: parseInt(loanData.term, 10),
            date: new Date().toISOString().split('T')[0],
        };

        const newLoan: Loan = {
            id: Date.now(),
            clientId: selectedClient.id,
            ...loanDetails,
            status: 'Activo',
            payments: generateAmortizationSchedule(loanDetails),
        };

        setLoans(prev => [newLoan, ...prev]);
        
        alert(`Préstamo de ${newLoan.amount} (${newLoan.modality}, ${newLoan.term} cuotas) agregado para ${selectedClient?.firstName}`);
    }, [selectedClient]);

    const handleRecordPayment = (loanId: number, installmentNumber: number) => {
        const newLoans = loans.map(loan => {
            if (loan.id === loanId) {
                const updatedPayments = loan.payments.map(p =>
                    p.installmentNumber === installmentNumber ? { ...p, status: 'Pagado' as const } : p
                );
                const allPaid = updatedPayments.every(p => p.status === 'Pagado');
                const newStatus: Loan['status'] = allPaid ? 'Pagado' : 'Activo';
                return { ...loan, payments: updatedPayments, status: newStatus };
            }
            return loan;
        });
    
        setLoans(newLoans);
    
        const updatedLoanForModal = newLoans.find(l => l.id === loanId);
        setLoanInModal(updatedLoanForModal || null);
    };

    const handleSelectLoanForDetail = (loanId: number) => {
        const loan = loans.find(l => l.id === loanId);
        setLoanInModal(loan || null);
    };

    const clientForLoanInModal = loanInModal ? clients.find(c => c.id === loanInModal.clientId) : null;

    const renderView = () => {
        switch (view) {
            case 'add':
                return <AddClientForm onSave={handleAddClient} onCancel={() => setView('list')} />;
            case 'detail':
                return selectedClient ? (
                    <>
                        <ClientDetail 
                          client={selectedClient} 
                          loans={loans.filter(loan => loan.clientId === selectedClient.id)}
                          onBack={() => setView('list')} 
                          onAddLoan={() => setIsLoanModalOpen(true)}
                          onSelectLoan={handleSelectLoanForDetail} 
                        />
                        {isLoanModalOpen && <AddLoanModal client={selectedClient} onClose={() => setIsLoanModalOpen(false)} onSave={handleAddLoan} />}
                    </>
                ) : null;
            case 'list':
            default:
                return <ClientList clients={clients} onAddClient={() => setView('add')} onSelectClient={handleSelectClient} />;
        }
    };

    return (
        <div>
            {renderView()}
            <LoanDetailModal 
                isOpen={!!loanInModal}
                onClose={() => setLoanInModal(null)}
                loan={loanInModal}
                client={clientForLoanInModal || null}
                onRecordPayment={handleRecordPayment}
            />
        </div>
    );
};

export default ClientsPage;