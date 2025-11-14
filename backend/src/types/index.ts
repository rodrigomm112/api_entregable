// Keynua API Types based on official documentation

export interface ContractUser {
  name: string;
  email?: string;
  phone?: string;
  groups: string[];
}

export interface ContractDocument {
  name: string;
  base64: string;
}

export interface CreateContractPayload {
  title: string;
  description?: string;
  reference?: string;
  documents: ContractDocument[];
  templateId: string;
  expirationInHours?: number;
  users: ContractUser[];
  flags?: {
    chosenNotificationOptions: string[];
  };
}

export interface KeynuaContract {
  id: string;
  accountId: string;
  title: string;
  description?: string;
  reference?: string;
  status: string;
  language: string;
  templateId: string;
  createdAt: string;
  updatedAt?: string;
  expirationInHours?: number;
  users: ContractUserResponse[];
  documents: ContractDocumentResponse[];
  items?: any[];
}

export interface ContractUserResponse {
  id: string;
  name: string;
  email: string;
  groups: string[];
  status: string;
}

export interface ContractDocumentResponse {
  id: string;
  name: string;
  url?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
}

export interface ValidationError {
  field: string;
  message: string;
}
