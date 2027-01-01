import React, { useState, useRef, useCallback } from 'react';
import { btn, cx } from '../../ui';

interface PdfUploaderProps {
  /** Callback cuando se selecciona un archivo válido */
  onFileSelect: (file: File) => void;
  /** Tamaño máximo en MB (default: 10) */
  maxSizeMB?: number;
  /** Deshabilitar el componente */
  disabled?: boolean;
  /** Mostrar estado de carga */
  isUploading?: boolean;
  /** Nombre del archivo actual (si existe) */
  currentFileName?: string;
  /** Texto de instrucción personalizado */
  instruction?: string;
  /** Clase CSS adicional */
  className?: string;
}

interface ValidationError {
  type: 'size' | 'format';
  message: string;
}

const PdfUploader: React.FC<PdfUploaderProps> = ({
  onFileSelect,
  maxSizeMB = 10,
  disabled = false,
  isUploading = false,
  currentFileName,
  instruction = 'Arrastra el PDF aquí',
  className = ''
}) => {
  // Estado interno
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<ValidationError | null>(null);
  
  // Ref al input de archivo oculto
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Calcular tamaño máximo en bytes
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  /**
   * CONCEPTO: Validación del archivo
   * 
   * Validamos dos cosas:
   * 1. Tipo MIME: Solo aceptamos PDFs
   * 2. Tamaño: No puede exceder el máximo permitido
   */
  const validateFile = useCallback((file: File): ValidationError | null => {
    // Validar tipo MIME
    if (file.type !== 'application/pdf') {
      return {
        type: 'format',
        message: 'Solo se permiten archivos PDF'
      };
    }
    
    // Validar tamaño
    if (file.size > maxSizeBytes) {
      return {
        type: 'size',
        message: `El archivo excede el tamaño máximo de ${maxSizeMB}MB`
      };
    }
    
    return null;
  }, [maxSizeBytes, maxSizeMB]);

  /**
   * Procesar archivo seleccionado
   */
  const handleFile = useCallback((file: File) => {
    setError(null);
    
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }
    
    setSelectedFile(file);
    onFileSelect(file);
  }, [validateFile, onFileSelect]);

  /**
   * CONCEPTO: Drag & Drop API
   * 
   * HTML5 tiene una API nativa para drag & drop.
   * Debemos manejar varios eventos:
   * - dragenter/dragleave: Para mostrar feedback visual
   * - dragover: Necesario para permitir el drop (prevenir default)
   * - drop: Cuando el usuario suelta el archivo
   */
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (disabled || isUploading) return;
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  /**
   * Manejar selección desde input file
   */
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  /**
   * Abrir selector de archivos
   */
  const openFileSelector = () => {
    if (!disabled && !isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  /**
   * Formatear tamaño de archivo
   */
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const fileName = selectedFile?.name || currentFileName;
  const locked = disabled || isUploading;

  return (
    <div
      className={cx(
        'border-2 border-dashed px-6 py-8 text-center',
        isDragging ? 'border-brand-900 bg-gray-100' : error ? 'border-rose-700 bg-white' : fileName ? 'border-gray-500 border-solid bg-white' : 'border-gray-500 bg-gray-50',
        locked && 'opacity-70',
        className,
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleInputChange} className="hidden" disabled={locked} />
      <p className="m-0 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]" role={error ? 'alert' : 'status'}>
        {isUploading ? 'Subiendo el archivo…' : error ? error.message : fileName || instruction}
      </p>
      <p className="m-0 mt-1 text-sm text-gray-600">
        {!error && selectedFile ? formatFileSize(selectedFile.size) : `Un PDF de hasta ${maxSizeMB} MB`}
      </p>
      <button type="button" onClick={openFileSelector} disabled={locked} className={cx(btn.secondary, 'mt-4')}>
        {fileName && !error ? 'Cambiar archivo' : 'Elegir PDF'}
      </button>
    </div>
  );
};

export default PdfUploader;
