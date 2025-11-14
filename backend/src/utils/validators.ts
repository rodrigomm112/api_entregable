import { CreateContractPayload, ValidationError } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_DOCUMENT_SIZE = 4.5 * 1024 * 1024; // 4.5 MB in bytes (approximate from base64)

export class ContractValidator {
  static validateContract(payload: CreateContractPayload): ValidationError[] {
    const errors: ValidationError[] = [];

    // Validate title
    if (!payload.title || payload.title.trim().length === 0) {
      errors.push({ field: 'title', message: 'Title is required' });
    } else if (payload.title.length > 255) {
      errors.push({ field: 'title', message: 'Title must be less than 255 characters' });
    }

    // Validate documents
    if (!payload.documents || !Array.isArray(payload.documents)) {
      errors.push({ field: 'documents', message: 'Documents must be an array' });
    } else if (payload.documents.length === 0) {
      errors.push({ field: 'documents', message: 'At least one document is required' });
    } else {
      // Validate each document
      payload.documents.forEach((doc, index) => {
        if (!doc.name || doc.name.trim().length === 0) {
          errors.push({ field: `documents[${index}].name`, message: 'Document name is required' });
        }

        if (!doc.base64 || doc.base64.trim().length === 0) {
          errors.push({ field: `documents[${index}].base64`, message: 'Document content is required' });
        }

        // Approximate size check (base64 is ~1.37x larger than original)
        if (doc.base64 && doc.base64.length * 0.75 > MAX_DOCUMENT_SIZE) {
          errors.push({
            field: `documents[${index}]`,
            message: 'Document size exceeds 4.5 MB limit'
          });
        }
      });
    }

    // Validate users
    if (!payload.users || !Array.isArray(payload.users)) {
      errors.push({ field: 'users', message: 'Users must be an array' });
    } else if (payload.users.length === 0) {
      errors.push({ field: 'users', message: 'At least one user is required' });
    } else {
      // Validate each user
      payload.users.forEach((user, index) => {
        if (!user.name || user.name.trim().length === 0) {
          errors.push({ field: `users[${index}].name`, message: 'User name is required' });
        }

        // Validate email or phone based on notification options
        const notificationOptions = payload.flags?.chosenNotificationOptions || [];
        const needsEmail = notificationOptions.includes('email');
        const needsPhone = notificationOptions.includes('sms') || notificationOptions.includes('whatsapp');

        if (needsEmail && (!user.email || !EMAIL_REGEX.test(user.email))) {
          errors.push({ field: `users[${index}].email`, message: 'Valid email is required for email notifications' });
        }

        if (needsPhone && (!user.phone || user.phone.trim().length === 0)) {
          errors.push({ field: `users[${index}].phone`, message: 'Phone number is required for SMS/WhatsApp notifications' });
        }

        if (!user.groups || !Array.isArray(user.groups) || user.groups.length === 0) {
          errors.push({ field: `users[${index}].groups`, message: 'User must have at least one group' });
        }
      });
    }

    // Validate templateId
    if (!payload.templateId || payload.templateId.trim().length === 0) {
      errors.push({ field: 'templateId', message: 'Template ID is required' });
    }

    // Validate expirationInHours if provided
    if (payload.expirationInHours !== undefined) {
      if (typeof payload.expirationInHours !== 'number' || payload.expirationInHours <= 0) {
        errors.push({ field: 'expirationInHours', message: 'Expiration hours must be a positive number' });
      }
    }

    return errors;
  }

  static hasErrors(errors: ValidationError[]): boolean {
    return errors.length > 0;
  }
}
