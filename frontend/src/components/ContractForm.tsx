import React, { useState } from 'react';
import { ContractUser, ContractDocument } from '../types';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import ExcelJS from 'exceljs';

interface ContractFormProps {
  onSubmit: (data: {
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
  }) => void;
  loading: boolean;
}

interface ValidationErrors {
  title?: string;
  description?: string;
  documents?: string;
  duplicateDocument?: string;
  users?: { [key: number]: { name?: string; email?: string; phone?: string } };
}

interface CountryCode {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
}

const COUNTRIES: CountryCode[] = [
  { code: 'PE', name: 'Perú', flag: '🇵🇪', dialCode: '+51' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', dialCode: '+1' },
  { code: 'MX', name: 'México', flag: '🇲🇽', dialCode: '+52' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴', dialCode: '+57' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', dialCode: '+54' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', dialCode: '+56' },
  { code: 'EC', name: 'Ecuador', flag: '🇪🇨', dialCode: '+593' },
  { code: 'ES', name: 'España', flag: '🇪🇸', dialCode: '+34' },
];

const ContractForm: React.FC<ContractFormProps> = ({ onSubmit, loading }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [notificationMethod, setNotificationMethod] = useState<string>('email');
  const [countryCode, setCountryCode] = useState<string>('PE');
  const [addSignatureOnAllDocs, setAddSignatureOnAllDocs] = useState<boolean>(false);
  const [templateSelected, setTemplateSelected] = useState<boolean>(true); // Por defecto viene seleccionada la plantilla de Perú
  const [reminderFrequency, setReminderFrequency] = useState<string>('none');
  const [reminderAttempts, setReminderAttempts] = useState<number>(1);
  const [users, setUsers] = useState<ContractUser[]>([
    { name: '', email: '', groups: ['signers'] }
  ]);
  const [documents, setDocuments] = useState<ContractDocument[]>([]);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [expirationOption, setExpirationOption] = useState<string>('none');
  const [showCustomExpiration, setShowCustomExpiration] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('12:00');
  const [customExpirationError, setCustomExpirationError] = useState('');
  const [customExpirationLabel, setCustomExpirationLabel] = useState('');
  const [emailValidationStatus, setEmailValidationStatus] = useState<{ [key: number]: 'valid' | 'invalid' | null }>({});
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showBulkPreview, setShowBulkPreview] = useState(false);
  const [bulkSigners, setBulkSigners] = useState<ContractUser[]>([]);

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    // Validación básica: solo dígitos, mínimo 6 y máximo 15 caracteres
    const cleanPhone = phone.replace(/\D/g, '');
    return cleanPhone.length >= 6 && cleanPhone.length <= 15;
  };

  const formatPhoneNumber = (phone: string): string => {
    // Quitamos todo lo que no sea número
    const cleanPhone = phone.replace(/\D/g, '');

    // Formateamos con espacios cada 3 dígitos
    const formatted = cleanPhone.match(/.{1,3}/g)?.join(' ') || cleanPhone;
    return formatted;
  };

  const parsePhoneInput = (input: string): string => {
    // Extraemos solo los números del input
    return input.replace(/\D/g, '');
  };

  const needsEmail = () => {
    return notificationMethod === 'email' ||
           notificationMethod === 'email-sms' ||
           notificationMethod === 'email-whatsapp';
  };

  const needsPhone = () => {
    return notificationMethod === 'sms' ||
           notificationMethod === 'whatsapp' ||
           notificationMethod === 'email-sms' ||
           notificationMethod === 'email-whatsapp';
  };

  const getNotificationOptions = (): string[] => {
    switch (notificationMethod) {
      case 'email':
        return ['email'];
      case 'sms':
        return ['sms'];
      case 'whatsapp':
        return ['whatsapp'];
      case 'email-sms':
        return ['email', 'sms'];
      case 'email-whatsapp':
        return ['email', 'whatsapp'];
      default:
        return ['email'];
    }
  };

  const getSelectedCountry = () => {
    return COUNTRIES.find(c => c.code === countryCode) || COUNTRIES[0];
  };

  const handleNotificationMethodChange = (method: string) => {
    setNotificationMethod(method);
    // Reiniciamos los usuarios para que coincidan con el nuevo método de notificación
    setUsers([{
      name: '',
      ...(needsEmail() ? { email: '' } : {}),
      ...(needsPhone() ? { phone: '' } : {}),
      groups: ['signers']
    }]);
    setErrors({});
  };

  const getFrequencyInMinutes = (frequency: string): number => {
    switch (frequency) {
      case '2h': return 120;
      case '5h': return 300;
      case '10h': return 600;
      case '24h': return 1440;
      case '72h': return 4320;
      default: return 0;
    }
  };

  const calculateExpirationHours = (): number | undefined => {
    if (expirationOption === 'none') {
      return undefined;
    }
    if (expirationOption === 'custom') {
      if (!customDate || !customTime) return 720; // Por defecto 30 días si no hay fecha

      const selectedDateTime = new Date(`${customDate}T${customTime}`);
      const now = new Date();
      const diffMs = selectedDateTime.getTime() - now.getTime();
      const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));

      return diffHours > 0 ? diffHours : 1; // Mínimo 1 hora
    }
    return parseInt(expirationOption);
  };

  const handleExpirationChange = (value: string) => {
    setExpirationOption(value);
    if (value === 'custom') {
      setShowCustomExpiration(true);
      setCustomExpirationError('');
      // Configuramos por defecto mañana al mediodía
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setCustomDate(tomorrow.toISOString().split('T')[0]);
    } else {
      setShowCustomExpiration(false);
      setCustomExpirationLabel('');
    }
  };

  const handleConfirmCustomExpiration = () => {
    if (!customDate || !customTime) {
      setCustomExpirationError('Debes seleccionar una fecha y hora');
      return;
    }

    const selectedDateTime = new Date(`${customDate}T${customTime}`);
    const now = new Date();

    // Validamos que la fecha sea mayor a la actual
    if (selectedDateTime <= now) {
      setCustomExpirationError('Fecha de expiración inválida');
      return;
    }

    // Si es válida, formateamos la fecha y cerramos el modal
    const day = selectedDateTime.getDate().toString().padStart(2, '0');
    const month = (selectedDateTime.getMonth() + 1).toString().padStart(2, '0');
    const year = selectedDateTime.getFullYear().toString().slice(-2);
    const hours = selectedDateTime.getHours().toString().padStart(2, '0');
    const minutes = selectedDateTime.getMinutes().toString().padStart(2, '0');

    const formattedLabel = `${day}/${month}/${year} - ${hours}:${minutes}`;
    setCustomExpirationLabel(formattedLabel);
    setCustomExpirationError('');
    setShowCustomExpiration(false);
  };

  const generateTimeOptions = () => {
    const times = [];
    for (let hour = 0; hour < 24; hour++) {
      times.push(`${hour.toString().padStart(2, '0')}:00`);
      times.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    return times;
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    // Validamos el título
    if (!title.trim()) {
      newErrors.title = 'El título es requerido';
    } else if (title.length > 255) {
      newErrors.title = 'El título no debe exceder 255 caracteres';
    }

    // Validamos la descripción
    if (!description.trim()) {
      newErrors.description = 'La descripción es requerida';
    }

    // Validamos que haya documentos
    if (documents.length === 0) {
      newErrors.documents = 'Debes agregar al menos un documento PDF';
    }

    // Validamos cada firmante según el método de notificación elegido
    const userErrors: { [key: number]: { name?: string; email?: string; phone?: string } } = {};
    users.forEach((user, index) => {
      const userError: { name?: string; email?: string; phone?: string } = {};

      if (!user.name.trim()) {
        userError.name = 'Nombre requerido';
      }

      // Validamos email solo si el método de notificación lo requiere
      if (needsEmail()) {
        if (!user.email?.trim()) {
          userError.email = 'Email requerido';
        } else if (!validateEmail(user.email)) {
          userError.email = 'Email inválido';
        }
      }

      // Validamos teléfono solo si el método de notificación lo requiere
      if (needsPhone()) {
        if (!user.phone?.trim()) {
          userError.phone = 'Teléfono requerido';
        } else if (!validatePhone(user.phone)) {
          userError.phone = 'Teléfono inválido (mínimo 6 dígitos)';
        }
      }

      if (Object.keys(userError).length > 0) {
        userErrors[index] = userError;
      }
    });

    if (Object.keys(userErrors).length > 0) {
      newErrors.users = userErrors;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddUser = () => {
    setUsers([...users, {
      name: '',
      ...(needsEmail() ? { email: '' } : {}),
      ...(needsPhone() ? { phone: '' } : {}),
      groups: ['signers']
    }]);
  };

  const handleRemoveUser = (index: number) => {
    if (users.length > 1) {
      setUsers(users.filter((_, i) => i !== index));

      // Limpiamos los errores de este usuario
      if (errors.users) {
        const newUserErrors = { ...errors.users };
        delete newUserErrors[index];
        setErrors({ ...errors, users: newUserErrors });
      }

      // Limpiamos el estado de validación del email
      const newEmailValidationStatus = { ...emailValidationStatus };
      delete newEmailValidationStatus[index];
      setEmailValidationStatus(newEmailValidationStatus);
    }
  };

  const handleUserChange = (index: number, field: keyof ContractUser, value: string | string[]) => {
    const newUsers = [...users];
    newUsers[index] = { ...newUsers[index], [field]: value };
    setUsers(newUsers);

    // Quitamos el error del campo cuando el usuario empieza a escribir
    if (errors.users?.[index]?.[field as 'name' | 'email' | 'phone']) {
      const newUserErrors = { ...errors.users };
      delete newUserErrors[index][field as 'name' | 'email' | 'phone'];
      if (Object.keys(newUserErrors[index]).length === 0) {
        delete newUserErrors[index];
      }
      setErrors({ ...errors, users: Object.keys(newUserErrors).length > 0 ? newUserErrors : undefined });
    }
  };

  const handlePhoneChange = (index: number, phoneValue: string) => {
    // PhoneInput ya nos devuelve el teléfono con código de país pero sin el signo +
    // Lo guardamos tal cual (ejemplo: "51992999999")
    handleUserChange(index, 'phone', phoneValue);
  };

  const getFormattedPhoneDisplay = (phone: string | undefined): string => {
    if (!phone) return '';
    const country = getSelectedCountry();
    const prefix = country.dialCode.replace('+', '');

    // Quitamos el prefijo del país si ya está incluido
    let phoneWithoutPrefix = phone;
    if (phone.startsWith(prefix)) {
      phoneWithoutPrefix = phone.substring(prefix.length);
    }

    // Formateamos con espacios pero sin el prefijo en el input
    const formatted = formatPhoneNumber(phoneWithoutPrefix);
    return formatted;
  };

  const handleValidateEmail = (index: number) => {
    const user = users[index];
    if (!user.email) {
      setEmailValidationStatus({ ...emailValidationStatus, [index]: 'invalid' });
      return;
    }

    const isValid = validateEmail(user.email);
    setEmailValidationStatus({ ...emailValidationStatus, [index]: isValid ? 'valid' : 'invalid' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newDocuments: ContractDocument[] = [];
    const errors: string[] = [];
    const duplicateFiles: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Verificamos si ya existe un documento con el mismo nombre
      const isDuplicate = documents.some(doc => doc.name === file.name);
      if (isDuplicate) {
        duplicateFiles.push(file.name);
        continue;
      }

      // Validamos que sea un archivo PDF
      if (file.type !== 'application/pdf') {
        errors.push(`${file.name} no es un archivo PDF`);
        continue;
      }

      // Verificamos que no supere el tamaño máximo de 4.5MB
      if (file.size > 4.5 * 1024 * 1024) {
        errors.push(`${file.name} excede el límite de 4.5MB`);
        continue;
      }

      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
      });

      reader.readAsDataURL(file);
      const base64 = await base64Promise;

      newDocuments.push({
        name: file.name,
        base64
      });
    }

    if (errors.length > 0) {
      alert(errors.join('\n'));
    }

    const updatedDocuments = [...documents, ...newDocuments];
    setDocuments(updatedDocuments);

    // Mostramos el error de duplicados si hay alguno
    if (duplicateFiles.length > 0) {
      setErrors({
        ...errors,
        duplicateDocument: duplicateFiles.length === 1
          ? `El documento "${duplicateFiles[0]}" ya existe`
          : `Los documentos ${duplicateFiles.map(f => `"${f}"`).join(', ')} ya existen`
      });
    } else {
      // Limpiamos el error de duplicados si no hay ninguno
      if (errors.duplicateDocument) {
        setErrors({ ...errors, duplicateDocument: undefined });
      }
    }

    // Quitamos el error de documentos si se agregaron archivos
    if (updatedDocuments.length > 0 && errors.documents) {
      setErrors({ ...errors, documents: undefined });
    }

    // Reseteamos el input para poder subir el mismo archivo de nuevo
    e.target.value = '';
  };

  const handleRemoveDocument = (index: number) => {
    const newDocuments = documents.filter((_, i) => i !== index);
    setDocuments(newDocuments);

    // Limpiamos el error de duplicados al eliminar documentos
    if (errors.duplicateDocument) {
      setErrors({ ...errors, duplicateDocument: undefined });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Marcamos todos los campos como "tocados" para mostrar errores
    const touchedFields: { [key: string]: boolean } = {
      title: true,
      description: true,
      documents: true
    };

    users.forEach((_, i) => {
      touchedFields[`user-${i}-name`] = true;
      if (needsEmail()) {
        touchedFields[`user-${i}-email`] = true;
      }
      if (needsPhone()) {
        touchedFields[`user-${i}-phone`] = true;
      }
    });

    setTouched(touchedFields);

    if (!validateForm()) {
      // Hacemos scroll al primer error que encontremos
      setTimeout(() => {
        const firstError = document.querySelector('.form-input.error, .form-error');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return;
    }

    const expirationInHours = calculateExpirationHours();

    // Preparamos los datos de los firmantes según el método de notificación
    const preparedUsers = users.map(user => {
      const userData: ContractUser = {
        name: user.name,
        groups: user.groups
      };

      if (needsEmail() && user.email) {
        userData.email = user.email;
      }

      if (needsPhone() && user.phone) {
        userData.phone = user.phone;
      }

      return userData;
    });

    // Configuramos los recordatorios si fueron activados
    const remindersData = reminderFrequency !== 'none' ? {
      frequency: getFrequencyInMinutes(reminderFrequency),
      maxAttempts: reminderAttempts
    } : undefined;

    onSubmit({
      title,
      description,
      reference,
      users: preparedUsers,
      documents,
      expirationInHours,
      notificationOptions: getNotificationOptions(),
      addSignatureOnAllDocs,
      remindersData
    });
  };

  const handleBlur = (field: string) => {
    setTouched({ ...touched, [field]: true });
  };

  const handleShowJsonPreview = () => {
    // Marcamos todos los campos como "tocados" para mostrar errores
    const touchedFields: { [key: string]: boolean } = {
      title: true,
      description: true,
      documents: true
    };

    users.forEach((_, i) => {
      touchedFields[`user-${i}-name`] = true;
      if (needsEmail()) {
        touchedFields[`user-${i}-email`] = true;
      }
      if (needsPhone()) {
        touchedFields[`user-${i}-phone`] = true;
      }
    });

    setTouched(touchedFields);

    if (!validateForm()) {
      // Hacemos scroll al primer error que encontremos
      setTimeout(() => {
        const firstError = document.querySelector('.form-input.error, .form-error');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return;
    }

    // Si todas las validaciones pasan, mostramos el modal
    setShowJsonModal(true);
  };

  const generateJsonPreview = () => {
    const expirationInHours = calculateExpirationHours();

    // Preparamos los datos de los usuarios según el método de notificación
    const preparedUsers = users.map(user => {
      const userData: ContractUser = {
        name: user.name,
        groups: user.groups
      };

      if (needsEmail() && user.email) {
        userData.email = user.email;
      }

      if (needsPhone() && user.phone) {
        userData.phone = user.phone;
      }

      return userData;
    });

    // Preparamos la configuración de recordatorios
    const remindersData = reminderFrequency !== 'none' ? {
      frequency: getFrequencyInMinutes(reminderFrequency),
      maxAttempts: reminderAttempts
    } : undefined;

    const flags: any = {
      chosenNotificationOptions: getNotificationOptions()
    };

    // Agregamos la configuración de firma en todos los docs si está activa
    if (addSignatureOnAllDocs) {
      flags.PDFData = {
        addSignatureOnAllDocs: true
      };
    }

    // Agregamos los recordatorios si están configurados
    if (remindersData) {
      flags.remindersData = remindersData;
    }

    return {
      title,
      description,
      reference,
      documents,
      templateId: 'keynua-peru-default',
      expirationInHours,
      users: preparedUsers,
      flags
    };
  };

  const handleBulkImportClick = () => {
    // Marcamos los campos como tocados para mostrar los errores
    const newTouched = {
      ...touched,
      title: true,
      description: true,
      documents: true
    };
    setTouched(newTouched);

    const newErrors: ValidationErrors = {};

    // Validamos que estén llenos los campos obligatorios antes de abrir el modal
    if (!title.trim()) {
      newErrors.title = 'El título es requerido';
    }
    if (!description.trim()) {
      newErrors.description = 'La descripción es requerida';
    }
    if (documents.length === 0) {
      newErrors.documents = 'Debes agregar al menos un documento PDF';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // Llevamos al usuario al primer error que encontremos
      setTimeout(() => {
        const firstError = document.querySelector('.form-input.error, .form-error');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return;
    }

    setShowBulkModal(true);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(data);
      const worksheet = workbook.worksheets[0];

      // Leemos desde la fila 2 donde están los headers reales (Nombre, Email, Teléfono, Referencia)
      // La fila 2 tiene los headers, los datos empiezan en la fila 3
      const jsonData: any[] = [];
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 2) { // Saltamos las filas 1 y 2 (la 2 son los headers)
          const rowData: any = {};
          row.eachCell((cell, colNumber) => {
            const header = worksheet.getRow(2).getCell(colNumber).value?.toString() || '';
            // Convertimos el valor de la celda a texto plano
            const cellValue = cell.value;
            if (cellValue && typeof cellValue === 'object' && 'text' in cellValue) {
              rowData[header] = cellValue.text;
            } else if (cellValue !== null && cellValue !== undefined) {
              rowData[header] = cellValue.toString();
            } else {
              rowData[header] = '';
            }
          });
          jsonData.push(rowData);
        }
      });

      // Procesamos el Excel y filtramos solo las filas que tengan nombre válido
      const signers: ContractUser[] = jsonData
        .map((row: any) => {
          const name = row.Nombre || row.nombre || row.NOMBRE || row.NOMBRES || row.nombres || row.Nombres || '';

          // Omitimos las filas que no tengan nombre
          if (!name || !name.toString().trim()) {
            return null;
          }

          const signer: ContractUser = {
            name: name.toString().trim(),
            groups: ['signers']
          };

          const email = row.Email || row.email || row.EMAIL || row.CORREO || row.correo || row.Correo || '';
          if (email && email.toString().trim()) {
            signer.email = email.toString().trim();
          }

          const phone = row.Teléfono || row.telefono || row.Telefono || row.TELÉFONO || row.TELEFONO || row.CELULAR || row.celular || row.Celular || '';
          if (phone) {
            signer.phone = phone.toString().trim();
          }

          const reference = row.Referencia || row.referencia || row.REFERENCIA || '';
          if (reference && reference.toString().trim()) {
            signer.reference = reference.toString().trim();
          }

          return signer;
        })
        .filter((signer): signer is ContractUser => signer !== null);

      // Verificamos que haya al menos un firmante válido
      if (signers.length === 0) {
        alert('El archivo Excel no contiene firmantes válidos. Asegúrate de que haya al menos una fila con nombre.');
        return;
      }

      // Validamos que no sean más de 100 firmantes por envío
      if (signers.length > 100) {
        alert('El archivo contiene más de 100 firmantes. Por favor divide la lista en bloques de hasta 100 firmantes.');
        return;
      }

      setBulkSigners(signers);
      setShowBulkModal(false);
      setShowBulkPreview(true);
    } catch (error) {
      console.error('Error parsing Excel:', error);
      alert('Error al leer el archivo Excel. Por favor verifica que el formato sea correcto.');
    }

    // Reseteamos el input para poder subir el mismo archivo de nuevo si es necesario
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const link = document.createElement('a');
    link.href = '/template.xlsx';
    link.download = 'template.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkSubmit = () => {
    const expirationInHours = calculateExpirationHours();

    // Preparamos los firmantes del Excel según el método de notificación elegido
    const preparedUsers = bulkSigners.map(user => {
      const userData: ContractUser = {
        name: user.name,
        groups: user.groups
      };

      // Agregamos el email solo si el método de notificación lo requiere
      if (needsEmail()) {
        userData.email = user.email || '';
      }

      // Agregamos el teléfono solo si el método de notificación lo requiere
      if (needsPhone()) {
        userData.phone = user.phone || '';
      }

      // Agregamos la referencia si está presente en el Excel
      if (user.reference) {
        userData.reference = user.reference;
      }

      return userData;
    });

    // Configuramos los recordatorios si están activados
    const remindersData = reminderFrequency !== 'none' ? {
      frequency: getFrequencyInMinutes(reminderFrequency),
      maxAttempts: reminderAttempts
    } : undefined;

    onSubmit({
      title,
      description,
      reference,
      users: preparedUsers,
      documents,
      expirationInHours,
      notificationOptions: getNotificationOptions(),
      addSignatureOnAllDocs,
      remindersData
    });
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <div className="card-header">
        <h2 className="card-title">Crear Contrato</h2>
        <p className="card-subtitle">Complete el formulario para crear un nuevo contrato digital</p>
      </div>

      {/* Section 1: Datos del documento */}
      <div className="form-section">
        <div className="section-title">
          <span className="section-number">1.</span>
          <div>
            <h3>Datos del documento</h3>
            <p>Ingresa los datos correspondientes al documento.</p>
          </div>
        </div>

        <div className="form-row-three">
          <div className="form-group">
            <label className="form-label form-label-required">Título del documento</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors({ ...errors, title: undefined });
              }}
              onBlur={() => handleBlur('title')}
              className={`form-input ${errors.title && touched.title ? 'error' : ''}`}
              placeholder="Ingresa el título del documento"
              disabled={loading}
              maxLength={255}
            />
            {errors.title && touched.title && (
              <div className="form-error">⚠ {errors.title}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Referencia</label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="form-input"
              placeholder="Ingresa una referencia para encontrar el documento"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Agregar tiempo de expiración (opcional)</label>
            <select
              value={expirationOption}
              onChange={(e) => handleExpirationChange(e.target.value)}
              onMouseDown={(e) => {
                // Si ya está en 'custom', reseteamos temporalmente para permitir que onChange se dispare de nuevo
                if (expirationOption === 'custom') {
                  setExpirationOption('');
                }
              }}
              className="form-input"
              disabled={loading}
            >
              <option value="none">Ninguno</option>
              <option value="24">24 horas</option>
              <option value="72">72 horas</option>
              <option value="96">4 días</option>
              <option value="120">5 días</option>
              <option value="360">15 días</option>
              <option value="720">30 días</option>
              <option value="custom">
                {customExpirationLabel ? `Fecha Personalizada (${customExpirationLabel})` : 'Fecha Personalizada'}
              </option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label form-label-required">Descripción</label>
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors({ ...errors, description: undefined });
            }}
            onBlur={() => handleBlur('description')}
            className={`form-textarea ${errors.description && touched.description ? 'error' : ''}`}
            placeholder="Ejemplo: Contrato por servicios prestados de contabilidad"
            disabled={loading}
            rows={4}
          />
          {errors.description && touched.description && (
            <div className="form-error">⚠ {errors.description}</div>
          )}
        </div>
      </div>

      {showCustomExpiration && (
        <div className="modal-overlay" onClick={() => setShowCustomExpiration(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Seleccionar fecha y hora de expiración</h3>
              <button
                type="button"
                onClick={() => setShowCustomExpiration(false)}
                className="btn btn-sm"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Fecha</label>
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => {
                    setCustomDate(e.target.value);
                    setCustomExpirationError('');
                  }}
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hora (formato 24h)</label>
                <select
                  value={customTime}
                  onChange={(e) => {
                    setCustomTime(e.target.value);
                    setCustomExpirationError('');
                  }}
                  className="form-input"
                >
                  {generateTimeOptions().map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>
              {customExpirationError && (
                <div className="form-error" style={{ marginTop: '0.5rem' }}>
                  ⚠ {customExpirationError}
                </div>
              )}
              <div className="form-hint" style={{ marginTop: customExpirationError ? '0.5rem' : '0' }}>
                Fecha y hora seleccionada: {customDate && customTime &&
                  new Date(`${customDate}T${customTime}`).toLocaleString('es-ES', {
                    dateStyle: 'full',
                    timeStyle: 'short'
                  })}
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={handleConfirmCustomExpiration}
                className="btn btn-primary"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Subir documento */}
      <div className="form-section">
        <div className="section-title">
          <span className="section-number">2.</span>
          <div>
            <h3>Subir documento</h3>
            <p>Sube los documentos a firmar.</p>
          </div>
        </div>

        {documents.length > 0 && (
          <div className="file-list">
            {documents.map((doc, index) => (
              <div key={index} className="file-item">
                <span className="file-item-icon">📄</span>
                <span className="file-item-name">{doc.name}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveDocument(index)}
                  className="btn btn-danger btn-sm"
                  disabled={loading}
                  title="Eliminar documento"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="file-upload-area">
          <div className={`upload-box ${errors.documents && touched.documents ? 'upload-box-error' : ''}`}>
            <p>Arrastra los archivos aquí</p>
            <label className="btn btn-primary">
              📤 Subir documento
              <input
                type="file"
                accept="application/pdf"
                multiple
                onChange={handleFileChange}
                className="file-input-hidden"
                disabled={loading}
              />
            </label>
            <p className="upload-hint">Solo se aceptan documentos en PDF, Word, Excel y PPT con un peso total que no exceda de los 4.5 Mb</p>
            {errors.documents && touched.documents && (
              <div className="form-error" style={{ marginTop: '0.5rem' }}>⚠ {errors.documents}</div>
            )}
          </div>
          {errors.duplicateDocument && (
            <div className="form-error" style={{ marginTop: '0.5rem', color: '#dc2626' }}>⚠ {errors.duplicateDocument}</div>
          )}
        </div>

        <div className="signature-option">
          <div className="signature-option-text">
            <p className="signature-option-title">Agregar la firma de keynua a los documentos que se firmarán por separado.</p>
            <p className="signature-option-description">
              Cuando todos los participantes hayan firmado, se generará un certificado por cada documento y uno adicional con todos los documentos concatenados
            </p>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={addSignatureOnAllDocs}
              onChange={(e) => setAddSignatureOnAllDocs(e.target.checked)}
              disabled={loading}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      {/* Section 3: Este es tu proceso de firma */}
      <div className="form-section">
        <div className="section-title">
          <span className="section-number">3.</span>
          <div>
            <h3>Este es tu proceso de firma</h3>
            <p>Selecciona el proceso de firma que más te convenga.</p>
          </div>
        </div>

        {/* Template selector */}
        <div className="template-box">
          <div className="template-icon">📄</div>
          <div className="template-content">
            <h4>Contratos con Firmas Peru</h4>
            <p>Este proceso permite subir y enviar contratos para firma con verificación de identidad de los firmantes contra RENIEC.</p>
          </div>
          <button
            type="button"
            className={`btn ${templateSelected ? 'btn-success' : 'btn-primary'} btn-sm`}
            disabled={loading || templateSelected}
          >
            {templateSelected ? '✓ Configurado' : 'Elegir'}
          </button>
        </div>

        {/* Reminder alerts */}
        <div className="reminder-box">
          <div className="reminder-icon">🔔</div>
          <div className="reminder-content">
            <h4>Alertas de recordatorio.</h4>
            <p>Elige la frecuencia y número de alertas para enviar recordatorios si los firmantes aún no han finalizado el proceso de firma. Solo para Email</p>
          </div>
          <div className="reminder-select">
            <select
              value={reminderFrequency}
              onChange={(e) => {
                setReminderFrequency(e.target.value);
                if (e.target.value === 'none') {
                  setReminderAttempts(1);
                }
              }}
              className="form-input"
              disabled={loading}
            >
              <option value="none">Frecuencia de alertas</option>
              <option value="2h">Cada 2 horas</option>
              <option value="5h">Cada 5 horas</option>
              <option value="10h">Cada 10 horas</option>
              <option value="24h">Cada 24 horas</option>
              <option value="72h">Cada 72 horas</option>
            </select>
            {reminderFrequency !== 'none' && (
              <select
                value={reminderAttempts}
                onChange={(e) => setReminderAttempts(parseInt(e.target.value))}
                className="form-input"
                disabled={loading}
                style={{ marginTop: '0.5rem' }}
              >
                <option value={1}>1 sola vez</option>
                {Array.from({ length: 19 }, (_, i) => i + 2).map(num => (
                  <option key={num} value={num}>{num} veces</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Notification method */}
        <div className="notification-row">
          <label className="notification-label">Notificar a los firmantes por:</label>
          <select
            value={notificationMethod}
            onChange={(e) => handleNotificationMethodChange(e.target.value)}
            className="form-input notification-select"
            disabled={loading}
          >
            <option value="email">Email</option>
            <option value="sms">SMS</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email-sms">Email + SMS</option>
            <option value="email-whatsapp">Email + WhatsApp</option>
          </select>
        </div>

        {/* Envío masivo */}
        <div className="bulk-box">
          <div className="bulk-content">
            <h4>Envío masivo</h4>
            <p>Envía copias de este documento a muchas personas a la vez para firmar.</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading}
            onClick={handleBulkImportClick}
          >
            Importar lista masiva
          </button>
        </div>
      </div>

      {/* Section 4: Firmantes */}
      <div className="form-section">
        <div className="section-title">
          <span className="section-number">4.</span>
          <div>
            <h3>Firmantes</h3>
            <p>Agrega firmantes para el documento.</p>
          </div>
        </div>

        <div className="user-fields">
          {users.map((user, index) => (
            <div key={index} className="user-field-container">
              {/* First row: Name, Email, Action buttons */}
              <div className="user-field-row">
                <input
                  type="text"
                  value={user.name}
                  onChange={(e) => handleUserChange(index, 'name', e.target.value)}
                  onBlur={() => handleBlur(`user-${index}-name`)}
                  placeholder="Nombre completo"
                  className={`form-input ${errors.users?.[index]?.name && touched[`user-${index}-name`] ? 'error' : ''}`}
                  disabled={loading}
                />

                {needsEmail() && (
                  <div className="email-field-container">
                    <div className="email-input-wrapper">
                      <input
                        type="email"
                        value={user.email || ''}
                        onChange={(e) => {
                          handleUserChange(index, 'email', e.target.value);
                          // Limpiamos el estado de validación cuando el usuario empieza a escribir
                          if (emailValidationStatus[index]) {
                            setEmailValidationStatus({ ...emailValidationStatus, [index]: null });
                          }
                        }}
                        onBlur={(e) => {
                          handleBlur(`user-${index}-email`);
                          // Validamos automáticamente cuando el usuario sale del campo si hay algo escrito
                          const emailValue = e.target.value;
                          if (emailValue && emailValue.trim() !== '') {
                            setTimeout(() => handleValidateEmail(index), 100);
                          }
                        }}
                        placeholder="Correo electrónico"
                        className={`form-input ${errors.users?.[index]?.email && touched[`user-${index}-email`] ? 'error' : ''}`}
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => handleValidateEmail(index)}
                        className="btn-validate-email"
                        disabled={loading}
                        title="Validar email"
                      >
                        ✓
                      </button>
                    </div>
                    {emailValidationStatus[index] === 'valid' && (
                      <div className="email-validation-message success">
                        ✓ Email válido
                      </div>
                    )}
                    {emailValidationStatus[index] === 'invalid' && (
                      <div className="email-validation-message error">
                        ✗ Email no es válido
                      </div>
                    )}
                  </div>
                )}

                <div className="user-actions">
                  {users.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveUser(index)}
                      className="btn-icon-close"
                      disabled={loading}
                      title="Eliminar firmante"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Second row: Phone (if needed) */}
              {needsPhone() && (
                <div className="user-field-row">
                  <PhoneInput
                    country={'pe'}
                    value={user.phone || ''}
                    onChange={(phone) => handlePhoneChange(index, phone)}
                    onBlur={() => handleBlur(`user-${index}-phone`)}
                    placeholder="999 999 999"
                    disabled={loading}
                    inputClass={errors.users?.[index]?.phone && touched[`user-${index}-phone`] ? 'error' : ''}
                    containerClass="react-tel-input"
                    inputProps={{
                      name: `phone-${index}`,
                      required: true
                    }}
                  />
                </div>
              )}

              {/* Error messages */}
              {errors.users?.[index]?.name && touched[`user-${index}-name`] && (
                <div className="form-error">⚠ {errors.users[index].name}</div>
              )}
              {errors.users?.[index]?.email && touched[`user-${index}-email`] && (
                <div className="form-error">⚠ {errors.users[index].email}</div>
              )}
              {errors.users?.[index]?.phone && touched[`user-${index}-phone`] && (
                <div className="form-error">⚠ {errors.users[index].phone}</div>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddUser}
          className="btn btn-secondary btn-sm"
          disabled={loading}
          style={{ marginTop: '1rem' }}
        >
          Agregar otro
        </button>
      </div>

      <div className="form-actions">
        <button
          type="button"
          onClick={handleShowJsonPreview}
          className="btn btn-secondary btn-lg"
          disabled={loading}
        >
          📄 Ver JSON
        </button>
        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          {loading && <span className="spinner" />}
          {loading ? 'Creando Contrato...' : 'Crear Contrato'}
        </button>
      </div>

      {/* JSON Preview Modal */}
      {showJsonModal && (
        <div className="modal-overlay" onClick={() => setShowJsonModal(false)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Vista Previa del JSON</h3>
              <button
                type="button"
                onClick={() => setShowJsonModal(false)}
                className="btn btn-sm"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <pre className="json-preview">
                {JSON.stringify(generateJsonPreview(), null, 2)}
              </pre>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(generateJsonPreview(), null, 2));
                  alert('JSON copiado al portapapeles');
                }}
                className="btn btn-secondary"
              >
                📋 Copiar JSON
              </button>
              <button
                type="button"
                onClick={() => setShowJsonModal(false)}
                className="btn btn-primary"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Importar lista masiva</h3>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="btn btn-sm"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="bulk-modal-content">
                <p className="bulk-modal-question">¿Necesitas enviar los mismos documentos a varias personas?</p>
                <p className="bulk-modal-description">
                  Ahorra tiempo con envío masivo. Simplemente sube una lista de destinatarios en Excel y cada uno recibirá una copia única de los documentos para firmar.
                </p>
                <p className="bulk-modal-template">
                  ¿No tienes el archivo Excel?{' '}
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="link-button"
                  >
                    Descargar plantilla aquí
                  </button>
                </p>
                <div className="bulk-upload-area">
                  <label className="btn btn-primary btn-lg">
                    ↑ Subir Excel
                    <input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleExcelUpload}
                      className="file-input-hidden"
                    />
                  </label>
                </div>
                <p className="bulk-modal-hint">Los envíos se pueden realizar en bloques de hasta 100 firmantes.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Preview Modal */}
      {showBulkPreview && (
        <div className="bulk-preview-container">
          <div className="bulk-preview-header">
            <button
              type="button"
              onClick={() => {
                setShowBulkPreview(false);
                setBulkSigners([]);
              }}
              className="btn btn-secondary"
            >
              ← Regresar
            </button>
            <div>
              <h2>Vista previa del envío masivo</h2>
              <p>Revisa la lista de firmantes adjuntados en archivo excel</p>
            </div>
            <button
              type="button"
              onClick={handleBulkSubmit}
              className="btn btn-primary btn-lg"
              disabled={loading}
            >
              {loading && <span className="spinner" />}
              {loading ? 'Enviando...' : 'Enviar lista masiva para firma'}
            </button>
          </div>

          <div className="bulk-preview-content">
            <div className="bulk-preview-left">
              <h3>Lista de firmantes ({bulkSigners.length})</h3>
              <div className="bulk-signers-table">
                <table>
                  <thead>
                    <tr>
                      <th>NOMBRES</th>
                      <th>CORREO</th>
                      <th>CELULAR</th>
                      <th>REFERENCIA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkSigners.map((signer, index) => (
                      <tr key={index}>
                        <td>{signer.name}</td>
                        <td>{signer.email || '-'}</td>
                        <td>{signer.phone || '-'}</td>
                        <td>{signer.reference || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bulk-preview-right">
              <h3>Resumen</h3>
              <div className="bulk-summary">
                <div className="bulk-summary-item">
                  <label>Título del contrato</label>
                  <p>{title}</p>
                </div>
                <div className="bulk-summary-item">
                  <label>Fecha de expiración</label>
                  <p>{expirationOption === 'none' ? 'Ninguno' : `${calculateExpirationHours()} horas`}</p>
                </div>
                <div className="bulk-summary-item">
                  <label>Documento o plantilla</label>
                  <div className="bulk-summary-docs">
                    {documents.map((doc, index) => (
                      <div key={index} className="bulk-summary-doc">
                        <p>{doc.name}</p>
                        <span className="bulk-summary-doc-size">
                          {(doc.base64.length * 0.75 / 1024).toFixed(2)} kB
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bulk-summary-item">
                  <label>Proceso de firma</label>
                  <div className="bulk-summary-box">
                    <p>Contratos con Firmas Peru</p>
                  </div>
                </div>
                <div className="bulk-summary-item">
                  <label>🔔 {reminderFrequency !== 'none' ? 'Con recordatorios' : 'Ninguno'}</label>
                </div>
                <div className="bulk-summary-item">
                  <label>Se notificará a los firmantes por <strong>{notificationMethod === 'email' ? 'email' : notificationMethod === 'sms' ? 'SMS' : notificationMethod === 'whatsapp' ? 'WhatsApp' : 'email + ' + notificationMethod.split('-')[1]}</strong></label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default ContractForm;
