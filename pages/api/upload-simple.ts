import { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // For demo purposes, simulate file upload success
    const uploadResults = [
      {
        id: `doc-${Date.now()}`,
        originalName: 'demo-file.pdf',
        status: 'success',
        message: 'File uploaded successfully (demo mode)'
      }
    ];

    // Simulate processing time
    setTimeout(() => {
      res.status(200).json({
        success: true,
        message: 'File upload simulation completed',
        results: uploadResults
      });
    }, 1000);

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed',
      message: 'This is a demo deployment. File upload is simulated.'
    });
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb',
    },
  },
};
