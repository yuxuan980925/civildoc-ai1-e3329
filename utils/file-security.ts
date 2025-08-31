import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// File type configurations
export const ALLOWED_FILE_TYPES = {
  'application/pdf': { ext: '.pdf', maxSize: 50 * 1024 * 1024 },
  'application/msword': { ext: '.doc', maxSize: 25 * 1024 * 1024 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: '.docx', maxSize: 25 * 1024 * 1024 },
  'text/plain': { ext: '.txt', maxSize: 10 * 1024 * 1024 },
  'text/csv': { ext: '.csv', maxSize: 10 * 1024 * 1024 },
  'application/vnd.ms-excel': { ext: '.xls', maxSize: 25 * 1024 * 1024 },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { ext: '.xlsx', maxSize: 25 * 1024 * 1024 }
};

export const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar',
  '.dll', '.sys', '.ini', '.tmp', '.log', '.msi', '.app', '.deb', '.rpm'
];

export const MAX_FILENAME_LENGTH = 255;
export const MAX_TOTAL_SIZE = 200 * 1024 * 1024; // 200MB total

export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileInfo?: {
    name: string;
    size: number;
    type: string;
    hash: string;
    isEncrypted?: boolean;
    hasPassword?: boolean;
  };
}

export interface SecurityScanResult {
  isSafe: boolean;
  threats: string[];
  riskLevel: 'low' | 'medium' | 'high';
  scannedAt: string;
}

/**
 * Validate file type and basic security checks
 */
export async function validateFile(filePath: string, originalName: string, mimetype: string): Promise<FileValidationResult> {
  const result: FileValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  try {
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      result.errors.push('File not found');
      result.isValid = false;
      return result;
    }

    const stats = fs.statSync(filePath);
    const fileExtension = path.extname(originalName).toLowerCase();

    // Validate filename
    if (originalName.length > MAX_FILENAME_LENGTH) {
      result.errors.push(`Filename too long (max ${MAX_FILENAME_LENGTH} characters)`);
      result.isValid = false;
    }

    // Check for dangerous file extensions
    if (DANGEROUS_EXTENSIONS.includes(fileExtension)) {
      result.errors.push(`Dangerous file type: ${fileExtension}`);
      result.isValid = false;
    }

    // Validate file type
    if (!ALLOWED_FILE_TYPES[mimetype as keyof typeof ALLOWED_FILE_TYPES]) {
      result.errors.push(`Unsupported file type: ${mimetype}`);
      result.isValid = false;
    } else {
      const typeConfig = ALLOWED_FILE_TYPES[mimetype as keyof typeof ALLOWED_FILE_TYPES];
      
      // Check file size
      if (stats.size > typeConfig.maxSize) {
        result.errors.push(`File too large: ${formatFileSize(stats.size)} (max ${formatFileSize(typeConfig.maxSize)})`);
        result.isValid = false;
      }

      // Validate file extension matches MIME type
      if (typeConfig.ext !== fileExtension) {
        result.warnings.push(`File extension (${fileExtension}) doesn't match MIME type (${mimetype})`);
      }
    }

    // Generate file hash for integrity checking
    const fileHash = await generateFileHash(filePath);

    // Basic file content validation
    const contentValidation = await validateFileContent(filePath, mimetype);
    if (!contentValidation.isValid) {
      result.errors.push(...contentValidation.errors);
      result.isValid = false;
    }

    result.fileInfo = {
      name: originalName,
      size: stats.size,
      type: mimetype,
      hash: fileHash,
      isEncrypted: contentValidation.isEncrypted,
      hasPassword: contentValidation.hasPassword
    };

  } catch (error) {
    result.errors.push(`Validation error: ${error.message}`);
    result.isValid = false;
  }

  return result;
}

/**
 * Perform security scan on uploaded file
 */
export async function performSecurityScan(filePath: string): Promise<SecurityScanResult> {
  const result: SecurityScanResult = {
    isSafe: true,
    threats: [],
    riskLevel: 'low',
    scannedAt: new Date().toISOString()
  };

  try {
    // Check file size (potential zip bomb)
    const stats = fs.statSync(filePath);
    if (stats.size > MAX_TOTAL_SIZE) {
      result.threats.push('File size exceeds security limits');
      result.riskLevel = 'high';
      result.isSafe = false;
    }

    // Scan for malicious patterns
    const maliciousPatterns = await scanForMaliciousPatterns(filePath);
    if (maliciousPatterns.length > 0) {
      result.threats.push(...maliciousPatterns);
      result.riskLevel = 'high';
      result.isSafe = false;
    }

    // Check for embedded executables
    const hasEmbeddedExecutables = await checkForEmbeddedExecutables(filePath);
    if (hasEmbeddedExecutables) {
      result.threats.push('Contains embedded executable content');
      result.riskLevel = 'medium';
      result.isSafe = false;
    }

    // Validate file structure integrity
    const structureValid = await validateFileStructure(filePath);
    if (!structureValid) {
      result.threats.push('Invalid or corrupted file structure');
      result.riskLevel = 'medium';
      result.warnings?.push('File may be corrupted or malformed');
    }

  } catch (error) {
    result.threats.push(`Security scan error: ${error.message}`);
    result.riskLevel = 'high';
    result.isSafe = false;
  }

  return result;
}

/**
 * Validate file content based on MIME type
 */
async function validateFileContent(filePath: string, mimetype: string): Promise<{
  isValid: boolean;
  errors: string[];
  isEncrypted?: boolean;
  hasPassword?: boolean;
}> {
  const result = {
    isValid: true,
    errors: [],
    isEncrypted: false,
    hasPassword: false
  };

  try {
    const buffer = fs.readFileSync(filePath, { start: 0, end: 512 }); // Read first 512 bytes

    switch (mimetype) {
      case 'application/pdf':
        if (!buffer.toString('ascii', 0, 4).includes('%PDF')) {
          result.errors.push('Invalid PDF file header');
          result.isValid = false;
        }
        // Check for password protection
        if (buffer.includes(Buffer.from('/Encrypt'))) {
          result.hasPassword = true;
        }
        break;

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
        // Check for ZIP signature (Office Open XML files are ZIP archives)
        if (buffer[0] !== 0x50 || buffer[1] !== 0x4B) {
          result.errors.push('Invalid Office document format');
          result.isValid = false;
        }
        break;

      case 'text/plain':
      case 'text/csv':
        // Check for valid text encoding
        try {
          buffer.toString('utf8');
        } catch {
          result.errors.push('Invalid text encoding');
          result.isValid = false;
        }
        break;
    }

  } catch (error) {
    result.errors.push(`Content validation error: ${error.message}`);
    result.isValid = false;
  }

  return result;
}

/**
 * Generate SHA-256 hash of file
 */
async function generateFileHash(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);

    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

/**
 * Scan for malicious patterns in file
 */
async function scanForMaliciousPatterns(filePath: string): Promise<string[]> {
  const threats: string[] = [];
  
  try {
    const buffer = fs.readFileSync(filePath, { start: 0, end: 1024 * 1024 }); // Read first 1MB
    const content = buffer.toString('binary');

    // Known malicious patterns
    const maliciousPatterns = [
      /eval\s*\(/gi,
      /document\.write/gi,
      /innerHTML\s*=/gi,
      /script\s*>/gi,
      /javascript:/gi,
      /vbscript:/gi,
      /onload\s*=/gi,
      /onerror\s*=/gi
    ];

    maliciousPatterns.forEach((pattern, index) => {
      if (pattern.test(content)) {
        threats.push(`Suspicious pattern detected: ${pattern.source}`);
      }
    });

    // Check for executable signatures
    const executableSignatures = [
      Buffer.from([0x4D, 0x5A]), // MZ header (PE executable)
      Buffer.from([0x7F, 0x45, 0x4C, 0x46]), // ELF header
      Buffer.from([0xCE, 0xFA, 0xED, 0xFE]) // Mach-O header
    ];

    executableSignatures.forEach(signature => {
      if (buffer.indexOf(signature) !== -1) {
        threats.push('Executable code signature detected');
      }
    });

  } catch (error) {
    threats.push(`Pattern scan error: ${error.message}`);
  }

  return threats;
}

/**
 * Check for embedded executables
 */
async function checkForEmbeddedExecutables(filePath: string): Promise<boolean> {
  try {
    const stats = fs.statSync(filePath);
    if (stats.size > 10 * 1024 * 1024) { // Only scan files larger than 10MB
      const buffer = fs.readFileSync(filePath, { start: 0, end: 2048 });
      
      // Look for PE/ELF headers in unexpected locations
      const peHeader = Buffer.from([0x4D, 0x5A]);
      const elfHeader = Buffer.from([0x7F, 0x45, 0x4C, 0x46]);
      
      return buffer.indexOf(peHeader, 100) !== -1 || buffer.indexOf(elfHeader, 100) !== -1;
    }
  } catch (error) {
    console.error('Error checking for embedded executables:', error);
  }
  
  return false;
}

/**
 * Validate file structure integrity
 */
async function validateFileStructure(filePath: string): Promise<boolean> {
  try {
    const stats = fs.statSync(filePath);
    
    // Basic checks
    if (stats.size === 0) return false;
    if (stats.size > MAX_TOTAL_SIZE) return false;
    
    // Try to read the file
    const buffer = fs.readFileSync(filePath, { start: 0, end: 1024 });
    
    // Check for null bytes in text files
    const extension = path.extname(filePath).toLowerCase();
    if (['.txt', '.csv'].includes(extension)) {
      if (buffer.indexOf(0) !== -1) return false;
    }
    
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Format file size for display
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Sanitize filename for safe storage
 */
export function sanitizeFilename(filename: string): string {
  // Remove or replace dangerous characters
  return filename
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, MAX_FILENAME_LENGTH);
}

/**
 * Check if file is quarantined
 */
export function isFileQuarantined(fileHash: string): boolean {
  // In a real application, this would check against a quarantine database
  const quarantinedHashes = new Set([
    // Add known bad file hashes here
  ]);
  
  return quarantinedHashes.has(fileHash);
}
