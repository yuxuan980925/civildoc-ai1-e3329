import { NextApiRequest, NextApiResponse } from 'next';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { 
  validateFile, 
  performSecurityScan, 
  sanitizeFilename,
  isFileQuarantined,
  ALLOWED_FILE_TYPES 
} from '../../utils/file-security';

// Secure storage configuration
const secureStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'secure-uploads');
    
    // Create secure uploads directory with restricted permissions
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true, mode: 0o755 });
    }
    
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate secure filename
    const uniqueSuffix = uuidv4();
    const sanitizedName = sanitizeFilename(file.originalname);
    const extension = path.extname(sanitizedName);
    const baseName = path.basename(sanitizedName, extension);
    
    cb(null, `${baseName}_${uniqueSuffix}${extension}`);
  }
});

// Enhanced file filter with security checks
const secureFileFilter = (req: any, file: any, cb: any) => {
  // Check MIME type
  if (!ALLOWED_FILE_TYPES[file.mimetype as keyof typeof ALLOWED_FILE_TYPES]) {
    return cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
  }
  
  // Check file extension
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = Object.values(ALLOWED_FILE_TYPES).map(config => config.ext);
  
  if (!allowedExtensions.includes(extension)) {
    return cb(new Error(`Dangerous file extension: ${extension}`), false);
  }
  
  // Additional filename validation
  if (file.originalname.length > 255) {
    return cb(new Error('Filename too long'), false);
  }
  
  // Check for suspicious filenames
  const suspiciousPatterns = [
    /\.exe$/i, /\.bat$/i, /\.cmd$/i, /\.com$/i, /\.scr$/i,
    /\.vbs$/i, /\.js$/i, /\.jar$/i, /\.dll$/i, /\.sys$/i
  ];
  
  if (suspiciousPatterns.some(pattern => pattern.test(file.originalname))) {
    return cb(new Error('Suspicious filename detected'), false);
  }
  
  cb(null, true);
};

const secureUpload = multer({
  storage: secureStorage,
  fileFilter: secureFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB per file
    files: 5, // Maximum 5 files per request
    fieldSize: 1024 * 1024, // 1MB field size limit
    fields: 10 // Maximum 10 fields
  }
});

// Rate limiting (simple in-memory implementation)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 20; // Max 20 uploads per window

function checkRateLimit(clientIp: string): boolean {
  const now = Date.now();
  const clientData = rateLimitMap.get(clientIp);
  
  if (!clientData || now > clientData.resetTime) {
    rateLimitMap.set(clientIp, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (clientData.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  
  clientData.count++;
  return true;
}

// Security headers
function setSecurityHeaders(res: NextApiResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set security headers
  setSecurityHeaders(res);
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Rate limiting
  const clientIp = req.headers['x-forwarded-for'] as string || 
                   req.headers['x-real-ip'] as string || 
                   req.connection.remoteAddress || 
                   'unknown';
  
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({ 
      error: 'Rate limit exceeded. Please try again later.',
      retryAfter: Math.ceil(RATE_LIMIT_WINDOW / 1000)
    });
  }

  // Process file upload with security checks
  secureUpload.array('files', 5)(req as any, res as any, async (uploadError: any) => {
    if (uploadError) {
      console.error('Secure upload error:', uploadError);
      
      // Handle specific multer errors
      if (uploadError instanceof multer.MulterError) {
        switch (uploadError.code) {
          case 'LIMIT_FILE_SIZE':
            return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
          case 'LIMIT_FILE_COUNT':
            return res.status(400).json({ error: 'Too many files. Maximum 5 files allowed.' });
          case 'LIMIT_UNEXPECTED_FILE':
            return res.status(400).json({ error: 'Unexpected file field.' });
          default:
            return res.status(400).json({ error: 'Upload failed: ' + uploadError.message });
        }
      }
      
      return res.status(400).json({ error: uploadError.message || 'File upload failed' });
    }

    const files = (req as any).files;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const results = [];
    const quarantinedFiles = [];

    try {
      // Process each uploaded file with security validation
      for (const file of files) {
        const fileResult = {
          originalName: file.originalname,
          filename: file.filename,
          size: file.size,
          status: 'processing',
          errors: [],
          warnings: [],
          securityScan: null
        };

        try {
          // Validate file
          const validation = await validateFile(file.path, file.originalname, file.mimetype);
          
          if (!validation.isValid) {
            fileResult.status = 'rejected';
            fileResult.errors = validation.errors;
            fileResult.warnings = validation.warnings;
            
            // Remove rejected file
            fs.unlinkSync(file.path);
            results.push(fileResult);
            continue;
          }

          // Check if file is quarantined
          if (validation.fileInfo && isFileQuarantined(validation.fileInfo.hash)) {
            fileResult.status = 'quarantined';
            fileResult.errors.push('File is in quarantine database');
            quarantinedFiles.push(fileResult);
            
            // Move to quarantine folder
            const quarantineDir = path.join(process.cwd(), 'quarantine');
            if (!fs.existsSync(quarantineDir)) {
              fs.mkdirSync(quarantineDir, { recursive: true, mode: 0o700 });
            }
            fs.renameSync(file.path, path.join(quarantineDir, file.filename));
            
            results.push(fileResult);
            continue;
          }

          // Perform security scan
          const securityScan = await performSecurityScan(file.path);
          fileResult.securityScan = securityScan;

          if (!securityScan.isSafe) {
            fileResult.status = 'threat_detected';
            fileResult.errors.push(...securityScan.threats);
            
            // Move to quarantine
            const quarantineDir = path.join(process.cwd(), 'quarantine');
            if (!fs.existsSync(quarantineDir)) {
              fs.mkdirSync(quarantineDir, { recursive: true, mode: 0o700 });
            }
            fs.renameSync(file.path, path.join(quarantineDir, file.filename));
            
            results.push(fileResult);
            continue;
          }

          // File passed all security checks
          fileResult.status = 'accepted';
          fileResult.warnings = validation.warnings;

          // Create secure document entry
          const document = {
            id: `doc-secure-${uuidv4()}`,
            title: path.parse(file.originalname).name,
            date: new Date().toISOString().split('T')[0],
            status: 'Secure',
            preview: `Securely uploaded document: ${file.originalname}. Passed all security checks.`,
            source: 'secure_upload',
            fileType: path.extname(file.originalname).substring(1).toUpperCase(),
            fileSize: formatFileSize(file.size),
            filePath: file.path,
            securityMetadata: {
              validated: true,
              scanned: true,
              hash: validation.fileInfo?.hash,
              scanResult: securityScan,
              uploadedAt: new Date().toISOString(),
              clientIp: clientIp
            }
          };

          // Store document metadata securely
          await storeSecureDocument(document);
          
          results.push({
            ...fileResult,
            documentId: document.id
          });

        } catch (processingError) {
          console.error(`Error processing file ${file.originalname}:`, processingError);
          fileResult.status = 'error';
          fileResult.errors.push(`Processing error: ${processingError.message}`);
          
          // Clean up file on error
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
          
          results.push(fileResult);
        }
      }

      // Log security events
      await logSecurityEvent({
        eventType: 'file_upload',
        clientIp,
        timestamp: new Date().toISOString(),
        filesProcessed: files.length,
        acceptedFiles: results.filter(r => r.status === 'accepted').length,
        rejectedFiles: results.filter(r => r.status === 'rejected').length,
        quarantinedFiles: quarantinedFiles.length,
        threatFiles: results.filter(r => r.status === 'threat_detected').length
      });

      res.status(200).json({
        success: true,
        message: `Processed ${files.length} file(s)`,
        results,
        summary: {
          total: files.length,
          accepted: results.filter(r => r.status === 'accepted').length,
          rejected: results.filter(r => r.status === 'rejected').length,
          quarantined: quarantinedFiles.length,
          threats: results.filter(r => r.status === 'threat_detected').length
        }
      });

    } catch (error) {
      console.error('Secure upload processing error:', error);
      
      // Clean up uploaded files on error
      files.forEach((file: any) => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      
      res.status(500).json({ error: 'Failed to process uploaded files securely' });
    }
  });
}

async function storeSecureDocument(document: any): Promise<void> {
  try {
    const secureDataPath = path.join(process.cwd(), 'secure-data', 'documents.json');
    const secureDir = path.dirname(secureDataPath);
    
    if (!fs.existsSync(secureDir)) {
      fs.mkdirSync(secureDir, { recursive: true, mode: 0o755 });
    }
    
    let documents = [];
    if (fs.existsSync(secureDataPath)) {
      documents = JSON.parse(fs.readFileSync(secureDataPath, 'utf8'));
    }
    
    documents.unshift(document);
    
    // Keep only last 1000 documents
    if (documents.length > 1000) {
      documents = documents.slice(0, 1000);
    }
    
    fs.writeFileSync(secureDataPath, JSON.stringify(documents, null, 2), { mode: 0o644 });
  } catch (error) {
    console.error('Failed to store secure document:', error);
  }
}

async function logSecurityEvent(event: any): Promise<void> {
  try {
    const logPath = path.join(process.cwd(), 'logs', 'security.log');
    const logDir = path.dirname(logPath);
    
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true, mode: 0o755 });
    }
    
    const logEntry = JSON.stringify(event) + '\n';
    fs.appendFileSync(logPath, logEntry, { mode: 0o644 });
  } catch (error) {
    console.error('Failed to log security event:', error);
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export const config = {
  api: {
    bodyParser: false,
  },
};
