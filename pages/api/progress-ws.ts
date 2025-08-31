import { NextApiRequest, NextApiResponse } from 'next';
import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { progressTracker } from '../../utils/progress-tracker';

// WebSocket server instance
let wss: WebSocketServer | null = null;

// Client management
const clients = new Map<string, WebSocket>();

interface ProgressMessage {
  type: 'job_created' | 'job_started' | 'job_progress_updated' | 'job_completed' | 'job_failed' | 'job_cancelled' | 'step_updated' | 'step_progress';
  data: any;
  timestamp: string;
}

function initWebSocketServer(server: any) {
  if (wss) return wss;

  wss = new WebSocketServer({ 
    port: 3001,
    perMessageDeflate: false,
    clientTracking: true
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const clientId = generateClientId();
    clients.set(clientId, ws);

    console.log(`Progress WebSocket client connected: ${clientId}`);

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connection_established',
      data: { clientId },
      timestamp: new Date().toISOString()
    }));

    // Handle client messages
    ws.on('message', (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());
        handleClientMessage(clientId, ws, data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: 'Invalid message format' },
          timestamp: new Date().toISOString()
        }));
      }
    });

    // Handle client disconnect
    ws.on('close', () => {
      clients.delete(clientId);
      console.log(`Progress WebSocket client disconnected: ${clientId}`);
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error(`WebSocket error for client ${clientId}:`, error);
      clients.delete(clientId);
    });

    // Send current active jobs to new client
    const activeJobs = progressTracker.getActiveJobs();
    if (activeJobs.length > 0) {
      ws.send(JSON.stringify({
        type: 'active_jobs',
        data: activeJobs,
        timestamp: new Date().toISOString()
      }));
    }
  });

  // Set up progress tracker event listeners
  setupProgressEventListeners();

  console.log('Progress WebSocket server initialized on port 3001');
  return wss;
}

function setupProgressEventListeners() {
  // Job events
  progressTracker.on('job_created', (job) => {
    broadcastToClients({
      type: 'job_created',
      data: job,
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('job_started', (job) => {
    broadcastToClients({
      type: 'job_started',
      data: job,
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('job_progress_updated', (job) => {
    broadcastToClients({
      type: 'job_progress_updated',
      data: job,
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('job_completed', (job) => {
    broadcastToClients({
      type: 'job_completed',
      data: job,
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('job_failed', ({ job, error }) => {
    broadcastToClients({
      type: 'job_failed',
      data: { job, error },
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('job_cancelled', (job) => {
    broadcastToClients({
      type: 'job_cancelled',
      data: job,
      timestamp: new Date().toISOString()
    });
  });

  // Step events
  progressTracker.on('step_updated', ({ jobId, step }) => {
    broadcastToClients({
      type: 'step_updated',
      data: { jobId, step },
      timestamp: new Date().toISOString()
    });
  });

  progressTracker.on('step_progress', ({ stepId, progress, fileName }) => {
    broadcastToClients({
      type: 'step_progress',
      data: { stepId, progress, fileName },
      timestamp: new Date().toISOString()
    });
  });
}

function handleClientMessage(clientId: string, ws: WebSocket, message: any) {
  switch (message.type) {
    case 'subscribe_job':
      // Subscribe to specific job updates
      handleJobSubscription(clientId, ws, message.data.jobId);
      break;

    case 'get_job_status':
      // Get current status of a job
      handleJobStatusRequest(clientId, ws, message.data.jobId);
      break;

    case 'get_active_jobs':
      // Get all active jobs
      handleActiveJobsRequest(clientId, ws);
      break;

    case 'cancel_job':
      // Cancel a job
      handleJobCancellation(clientId, ws, message.data.jobId);
      break;

    case 'ping':
      // Heartbeat
      ws.send(JSON.stringify({
        type: 'pong',
        data: {},
        timestamp: new Date().toISOString()
      }));
      break;

    default:
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: `Unknown message type: ${message.type}` },
        timestamp: new Date().toISOString()
      }));
  }
}

function handleJobSubscription(clientId: string, ws: WebSocket, jobId: string) {
  const job = progressTracker.getJob(jobId);
  if (job) {
    ws.send(JSON.stringify({
      type: 'job_subscribed',
      data: job,
      timestamp: new Date().toISOString()
    }));
  } else {
    ws.send(JSON.stringify({
      type: 'error',
      data: { message: `Job not found: ${jobId}` },
      timestamp: new Date().toISOString()
    }));
  }
}

function handleJobStatusRequest(clientId: string, ws: WebSocket, jobId: string) {
  const job = progressTracker.getJob(jobId);
  ws.send(JSON.stringify({
    type: 'job_status',
    data: job || null,
    timestamp: new Date().toISOString()
  }));
}

function handleActiveJobsRequest(clientId: string, ws: WebSocket) {
  const activeJobs = progressTracker.getActiveJobs();
  ws.send(JSON.stringify({
    type: 'active_jobs',
    data: activeJobs,
    timestamp: new Date().toISOString()
  }));
}

function handleJobCancellation(clientId: string, ws: WebSocket, jobId: string) {
  const success = progressTracker.cancelJob(jobId);
  ws.send(JSON.stringify({
    type: 'job_cancel_response',
    data: { jobId, success },
    timestamp: new Date().toISOString()
  }));
}

function broadcastToClients(message: ProgressMessage) {
  const messageStr = JSON.stringify(message);
  
  clients.forEach((ws, clientId) => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(messageStr);
      } catch (error) {
        console.error(`Error sending message to client ${clientId}:`, error);
        clients.delete(clientId);
      }
    } else {
      clients.delete(clientId);
    }
  });
}

function generateClientId(): string {
  return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// HTTP API handler (for fallback/polling)
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const { jobId, action } = req.query;

    switch (action) {
      case 'status':
        if (typeof jobId === 'string') {
          const job = progressTracker.getJob(jobId);
          return res.status(200).json({ job });
        }
        return res.status(400).json({ error: 'Job ID required' });

      case 'active':
        const activeJobs = progressTracker.getActiveJobs();
        return res.status(200).json({ jobs: activeJobs });

      case 'stats':
        const stats = progressTracker.getJobStatistics();
        return res.status(200).json({ stats });

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  }

  if (req.method === 'POST') {
    const { action, jobId } = req.body;

    switch (action) {
      case 'cancel':
        if (typeof jobId === 'string') {
          const success = progressTracker.cancelJob(jobId);
          return res.status(200).json({ success });
        }
        return res.status(400).json({ error: 'Job ID required' });

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  }

  if (req.method === 'DELETE') {
    const { jobId } = req.query;
    
    if (typeof jobId === 'string') {
      const success = progressTracker.deleteJob(jobId);
      return res.status(200).json({ success });
    }
    return res.status(400).json({ error: 'Job ID required' });
  }

  res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
  res.status(405).json({ error: 'Method not allowed' });
}

// Initialize WebSocket server if running in development
if (process.env.NODE_ENV === 'development') {
  try {
    initWebSocketServer(null);
  } catch (error) {
    console.error('Failed to initialize WebSocket server:', error);
  }
}
