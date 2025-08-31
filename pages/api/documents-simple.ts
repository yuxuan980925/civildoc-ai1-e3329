import { NextApiRequest, NextApiResponse } from 'next';

// Mock data for demo
const mockDocuments = [
  {
    id: "doc-1",
    title: "Highway Design Report",
    date: "2023-10-15",
    status: "Draft",
    preview: "This report outlines the design specifications for the A42 highway extension project..."
  },
  {
    id: "doc-2",
    title: "Structural Analysis - B24 Bridge",
    date: "2023-09-28", 
    status: "Completed",
    preview: "Structural integrity analysis of the B24 bridge over River Thames..."
  },
  {
    id: "doc-3",
    title: "Soil Testing Report - NW Region",
    date: "2023-11-02",
    status: "In Review",
    preview: "Results of soil composition and stability testing in the North West development area..."
  }
];

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      // Return documents list
      res.status(200).json({
        success: true,
        documents: mockDocuments
      });
    } else if (req.method === 'POST') {
      // Add new document
      const newDoc = {
        id: `doc-${Date.now()}`,
        title: req.body.title || 'New Document',
        date: new Date().toISOString().split('T')[0],
        status: 'Draft',
        preview: req.body.preview || 'New document created...'
      };
      
      res.status(201).json({
        success: true,
        document: newDoc
      });
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Documents API error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
