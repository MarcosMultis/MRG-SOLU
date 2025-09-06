export interface UploadedFile {
  name: string;
  type: string;
  url: string;
}

export interface Client {
  id: number;
  firstName: string;
  lastName: string;
  idCard: string;
  address: string;
  phone: string;
  file?: UploadedFile;
  registrationDate: string;
}

export type LoanModality = 'Diario' | 'Semanal' | 'Quincenal' | 'Mensual';

export interface PaymentInstallment {
  installmentNumber: number;
  dueDate: string;
  paymentAmount: number;
  principal: number;
  interest: number;
  remainingBalance: number;
  status: 'Pendiente' | 'Pagado';
}

export interface Loan {
  id: number;
  clientId: number;
  amount: number;
  interestRate: number;
  modality: LoanModality;
  term: number;
  date: string;
  status: 'Activo' | 'Pagado';
  payments: PaymentInstallment[];
}

export type Page = 'DASHBOARD' | 'CLIENTES' | 'PRESTAMOS' | 'RESUMEN' | 'BALANCE' | 'AJUSTE';
