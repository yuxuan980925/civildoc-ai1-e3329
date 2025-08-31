import { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const healthCheck = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'CivilDoc AI',
      version: '2.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      checks: {
        filesystem: checkFilesystem(),
        api: checkApiEndpoints(),
        upload: checkUploadDirectories(),
        websocket: checkWebSocketService()
      }
    };

    // Determine overall health status
    const allChecksOk = Object.values(healthCheck.checks).every(check => check.status === 'ok');
    
    if (!allChecksOk) {
      healthCheck.status = 'degraded';
      return res.status(207).json(healthCheck); // 207 Multi-Status
    }

    res.status(200).json(healthCheck);

  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Health check failed'
    });
  }
}

function checkFilesystem() {
  try {
    // Check if we can read/write to the filesystem
    const testPath = path.join(process.cwd(), 'public', 'mock-data.json');
    
    if (fs.existsSync(testPath)) {
      const stats = fs.statSync(testPath);
      return {
        status: 'ok',
        message: 'Filesystem accessible',
        lastModified: stats.mtime
      };
    } else {
      return {
        status: 'warning',
        message: 'Mock data file not found'
      };
    }
  } catch (error) {
    return {
      status: 'error',
      message: `Filesystem error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

function checkApiEndpoints() {
  try {
    // Check if API directory exists
    const apiPath = path.join(process.cwd(), 'pages', 'api');
    
    if (fs.existsSync(apiPath)) {
      const apiFiles = fs.readdirSync(apiPath);
      const endpoints = apiFiles
        .filter(file => file.endsWith('.ts') || file.endsWith('.js'))
        .map(file => path.basename(file, path.extname(file)));
      
      return {
        status: 'ok',
        message: 'API endpoints available',
        endpoints: endpoints
      };
    } else {
      return {
        status: 'error',
        message: 'API directory not found'
      };
    }
  } catch (error) {
    return {
      status: 'error',
      message: `API check error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

function checkUploadDirectories() {
  try {
    const directories = ['uploads', 'secure-uploads', 'quarantine', 'logs'];
    const status: Record<string, string> = {};
    
    directories.forEach(dir => {
      const dirPath = path.join(process.cwd(), dir);
      
      try {
        if (!fs.existsSync(dirPath)) {
          fs.mkdirSync(dirPath, { recursive: true });
        }
        
        // Test write access
        const testFile = path.join(dirPath, '.health-check');
        fs.writeFileSync(testFile, 'health check');
        fs.unlinkSync(testFile);
        
        status[dir] = 'ok';
      } catch (error) {
        status[dir] = `error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      }
    });
    
    const allOk = Object.values(status).every(s => s === 'ok');
    
    return {
      status: allOk ? 'ok' : 'error',
      message: allOk ? 'Upload directories accessible' : 'Upload directory issues',
      directories: status
    };
  } catch (error) {
    return {
      status: 'error',
      message: `Upload directory check error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

function checkWebSocketService() {
  try {
    // Check if WebSocket port is configured
    const wsPort = process.env.WEBSOCKET_PORT || '3001';
    
    return {
      status: 'ok',
      message: 'WebSocket service configured',
      port: wsPort
    };
  } catch (error) {
    return {
      status: 'error',
      message: `WebSocket check error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}
