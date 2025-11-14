import React from 'react';
import { ContractResponse } from '../types';

interface ContractDetailsProps {
  contract: ContractResponse['contract'];
  onReset: () => void;
}

const ContractDetails: React.FC<ContractDetailsProps> = ({ contract, onReset }) => {
  return (
    <div className="card">
      <div className="success-header">
        <svg className="success-checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle className="success-checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
          <path className="success-checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
        <h2 className="card-title" style={{ color: 'var(--success-color)', marginBottom: 0 }}>
          Contrato Creado Exitosamente
        </h2>
      </div>

      {/* General Information */}
      <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <div className="section-header">
          <h3 className="section-title">Información General</h3>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">ID del Contrato</span>
            <span className="info-value info-value-mono">{contract.id}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Título</span>
            <span className="info-value">{contract.title}</span>
          </div>

          {contract.description && (
            <div className="info-item">
              <span className="info-label">Descripción</span>
              <span className="info-value">{contract.description}</span>
            </div>
          )}

          {contract.reference && (
            <div className="info-item">
              <span className="info-label">Referencia</span>
              <span className="info-value">{contract.reference}</span>
            </div>
          )}

          <div className="info-item">
            <span className="info-label">Estado</span>
            <span className="badge badge-primary">{contract.status}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Idioma</span>
            <span className="info-value">{contract.language}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Template ID</span>
            <span className="info-value info-value-mono">{contract.templateId}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Fecha de Creación</span>
            <span className="info-value">
              {new Date(contract.createdAt).toLocaleString('es-PE', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Signers/Users */}
      <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <div className="section-header">
          <h3 className="section-title">Firmantes ({contract.users.length})</h3>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 'var(--spacing-lg)'
        }}>
          {contract.users.map((user) => (
            <div key={user.id} className="user-card">
              <div className="user-card-header">
                <span className="user-card-name">{user.name}</span>
                <span className="badge badge-primary">Grupo {user.group}</span>
              </div>
              <div className="user-card-body">
                <div className="user-card-field">
                  <span className="user-card-field-label">Email:</span>
                  <span>{user.email}</span>
                </div>
                <div className="user-card-field">
                  <span className="user-card-field-label">Estado:</span>
                  <span className="badge badge-success">{user.status}</span>
                </div>
                <div className="user-card-field">
                  <span className="user-card-field-label">ID:</span>
                  <span className="info-value-mono">{user.id}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Documents */}
      <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <div className="section-header">
          <h3 className="section-title">Documentos ({contract.documents.length})</h3>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 'var(--spacing-lg)'
        }}>
          {contract.documents.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="document-icon">📄</div>
              <div className="document-info">
                <div className="document-name">{doc.filename}</div>
                <div className="info-value-mono">ID: {doc.id}</div>
                {doc.url && (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="document-link"
                  >
                    Ver documento →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Items (if present) */}
      {contract.items && contract.items.length > 0 && (
        <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
          <div className="section-header">
            <h3 className="section-title">Items del Contrato</h3>
          </div>
          <div style={{
            backgroundColor: 'var(--gray-50)',
            padding: 'var(--spacing-lg)',
            borderRadius: 'var(--radius-md)',
            overflowX: 'auto'
          }}>
            <pre style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.875rem',
              margin: 0,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}>
              {JSON.stringify(contract.items, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* Action Button */}
      <button onClick={onReset} className="btn btn-primary btn-lg btn-block">
        Crear Nuevo Contrato
      </button>
    </div>
  );
};

export default ContractDetails;
