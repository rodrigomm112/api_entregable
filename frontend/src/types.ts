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

export interface CreateContractRequest {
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

export interface ContractResponse {
  success: boolean;
  contract: {
    id: string;
    accountId: string;
    title: string;
    description?: string;
    status: string;
    language: string;
    templateId: string;
    createdAt: string;
    updatedAt?: string;
    users: Array<{
      id: string;
      name: string;
      email: string;
      group: number;
      status: string;
    }>;
    documents: Array<{
      id: string;
      filename: string;
      url?: string;
    }>;
    items?: Array<any>;
    reference?: string;
  };
  error?: string;
  details?: string;
}
