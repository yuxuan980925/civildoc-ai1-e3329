import { NextApiRequest, NextApiResponse } from 'next';

// Mock upload status storage (in production, use Redis or database)
const uploadStatusMap = new Map<string, any>();

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return getUploadStatus(req, res);
    case 'POST':
      return updateUploadStatus(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: 'Method not allowed' });
  }
}

function getUploadStatus(req: NextApiRequest, res: NextApiResponse) {
  const { uploadId } = req.query;

  if (!uploadId || typeof uploadId !== 'string') {
    return res.status(400).json({ error: 'Upload ID is required' });
  }

  const status = uploadStatusMap.get(uploadId);
  
  if (!status) {
    return res.status(404).json({ error: 'Upload status not found' });
  }

  res.status(200).json(status);
}

function updateUploadStatus(req: NextApiRequest, res: NextApiResponse) {
  const { uploadId, status, progress, message, step } = req.body;

  if (!uploadId) {
    return res.status(400).json({ error: 'Upload ID is required' });
  }

  const currentStatus = uploadStatusMap.get(uploadId) || {
    uploadId,
    status: 'started',
    progress: 0,
    steps: [],
    createdAt: new Date().toISOString()
  };

  // Update status
  if (status) currentStatus.status = status;
  if (typeof progress === 'number') currentStatus.progress = progress;
  if (message) currentStatus.message = message;
  if (step) {
    currentStatus.steps.push({
      step,
      timestamp: new Date().toISOString(),
      message
    });
  }

  currentStatus.updatedAt = new Date().toISOString();
  uploadStatusMap.set(uploadId, currentStatus);

  res.status(200).json(currentStatus);
}

// Cleanup old statuses (run periodically)
export function cleanupOldStatuses() {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  for (const [uploadId, status] of uploadStatusMap.entries()) {
    const updatedAt = new Date(status.updatedAt);
    if (updatedAt < oneHourAgo) {
      uploadStatusMap.delete(uploadId);
    }
  }
}

// Auto-cleanup every hour
setInterval(cleanupOldStatuses, 60 * 60 * 1000);
