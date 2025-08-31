import { NextApiRequest, NextApiResponse } from 'next';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'uploads');
    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = uuidv4();
    const extension = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${extension}`);
  }
});

// File filter for allowed types
const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, CSV, XLSX files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files at once
  }
});

// API route handler
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  upload.array('files', 10)(req as any, res as any, async (error: any) => {
    if (error) {
      console.error('Upload error:', error);
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({ error: 'Too many files. Maximum 10 files allowed.' });
        }
      }
      return res.status(400).json({ error: error.message || 'File upload failed' });
    }

    const files = (req as any).files;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    try {
      // Process uploaded files
      const processedFiles = await Promise.all(
        files.map(async (file: any) => {
          const fileInfo = {
            id: uuidv4(),
            originalName: file.originalname,
            filename: file.filename,
            mimetype: file.mimetype,
            size: file.size,
            uploadedAt: new Date().toISOString(),
            status: 'uploaded'
          };

          // Simulate AI processing
          await simulateAIProcessing(fileInfo);

          // Create document entry
          const document = {
            id: `doc-${fileInfo.id}`,
            title: path.parse(file.originalname).name,
            date: new Date().toISOString().split('T')[0],
            status: 'Processing',
            preview: `Uploaded document: ${file.originalname}. AI analysis in progress...`,
            source: 'uploaded',
            fileType: path.extname(file.originalname).substring(1).toUpperCase(),
            fileSize: formatFileSize(file.size),
            filePath: file.path,
            metadata: fileInfo
          };

          // Add to mock data (in a real app, this would go to a database)
          await addDocumentToStorage(document);

          return document;
        })
      );

      res.status(200).json({
        success: true,
        message: `Successfully uploaded ${processedFiles.length} file(s)`,
        documents: processedFiles
      });

    } catch (processingError) {
      console.error('Processing error:', processingError);
      res.status(500).json({ error: 'Failed to process uploaded files' });
    }
  });
}

// Simulate AI processing
async function simulateAIProcessing(fileInfo: any): Promise<void> {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Add AI-generated metadata
  fileInfo.aiAnalysis = {
    extractedText: 'Sample extracted text from document...',
    documentType: 'Engineering Report',
    keyTopics: ['Construction', 'Safety', 'Materials'],
    confidence: 0.95,
    processedAt: new Date().toISOString()
  };
}

// Add document to storage (mock implementation)
async function addDocumentToStorage(document: any): Promise<void> {
  try {
    const mockDataPath = path.join(process.cwd(), 'public', 'mock-data.json');
    
    if (fs.existsSync(mockDataPath)) {
      const data = JSON.parse(fs.readFileSync(mockDataPath, 'utf8'));
      data.documents = data.documents || [];
      data.documents.unshift(document);
      
      fs.writeFileSync(mockDataPath, JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error('Failed to update mock data:', error);
  }
}

// Utility function to format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Configure Next.js API route
export const config = {
  api: {
    bodyParser: false, // Disable built-in body parser for multer
  },
};
