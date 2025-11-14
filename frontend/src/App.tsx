import React, { useState } from 'react';
import axios from 'axios';
import ContractForm from './components/ContractForm';
import ContractDetails from './components/ContractDetails';
import { ContractUser, ContractDocument, ContractResponse } from './types';

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contract, setContract] = useState<ContractResponse['contract'] | null>(null);

  const handleSubmit = async (data: {
    title: string;
    description: string;
    reference: string;
    users: ContractUser[];
    documents: ContractDocument[];
    expirationInHours?: number;
    notificationOptions: string[];
    addSignatureOnAllDocs: boolean;
    remindersData?: {
      frequency: number;
      maxAttempts: number;
    };
  }) => {
    setLoading(true);
    setError(null);

    try {
      const flags: any = {
        chosenNotificationOptions: data.notificationOptions
      };

      // Agregamos la configuración de firma si está activada
      if (data.addSignatureOnAllDocs) {
        flags.PDFData = {
          addSignatureOnAllDocs: true
        };
      }

      // Agregamos los recordatorios si están configurados
      if (data.remindersData) {
        flags.remindersData = data.remindersData;
      }

      const response = await axios.post<ContractResponse>('/api/contracts', {
        title: data.title,
        description: data.description,
        reference: data.reference,
        documents: data.documents,
        templateId: 'keynua-peru-default',
        expirationInHours: data.expirationInHours || 720,
        users: data.users,
        flags
      });

      if (response.data.success && response.data.contract) {
        setContract(response.data.contract);
      } else {
        setError(response.data.error || 'Error al crear el contrato');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const errorMessage = err.response?.data?.error || err.message;
        const errorDetails = err.response?.data?.details;

        if (Array.isArray(errorDetails)) {
          const detailsText = errorDetails.map((d: any) => `${d.field}: ${d.message}`).join(', ');
          setError(`${errorMessage}: ${detailsText}`);
        } else {
          setError(`${errorMessage}${errorDetails ? ': ' + JSON.stringify(errorDetails) : ''}`);
        }
      } else {
        setError('Error desconocido al crear el contrato');
      }
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setContract(null);
    setError(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Creador de Contratos Keynua</h1>
        <p>Crea contratos digitales con Keynua API</p>
      </header>

      <main className="app-main">
        {error && (
          <div className="alert alert-error">
            <div className="alert-title">
              <span>⚠</span>
              Error
            </div>
            <div className="alert-message">{error}</div>
            <button onClick={() => setError(null)} className="alert-close">
              Cerrar
            </button>
          </div>
        )}

        {contract ? (
          <ContractDetails contract={contract} onReset={handleReset} />
        ) : (
          <ContractForm onSubmit={handleSubmit} loading={loading} />
        )}
      </main>

      <footer className="app-footer">
        <p>Keynua Reto Técnico - React + Node + TypeScript</p>
      </footer>
    </div>
  );
};

export default App;
