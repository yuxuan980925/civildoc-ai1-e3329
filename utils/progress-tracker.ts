import { EventEmitter } from 'events';

export interface ProgressStep {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  progress: number; // 0-100
  startTime?: string;
  endTime?: string;
  error?: string;
  metadata?: Record<string, any>;
}

export interface ProcessingJob {
  id: string;
  type: 'file_upload' | 'ai_analysis' | 'compliance_check' | 'data_extraction';
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number; // Overall progress 0-100
  steps: ProgressStep[];
  startTime: string;
  endTime?: string;
  totalFiles: number;
  processedFiles: number;
  metadata: {
    userId?: string;
    sessionId?: string;
    fileIds: string[];
    options?: Record<string, any>;
  };
}

class ProgressTracker extends EventEmitter {
  private jobs = new Map<string, ProcessingJob>();
  private stepTemplates: Record<string, ProgressStep[]> = {
    file_upload: [
      { id: 'validation', name: 'File Validation', description: 'Validating file types and sizes', status: 'pending', progress: 0 },
      { id: 'security_scan', name: 'Security Scan', description: 'Scanning for malicious content', status: 'pending', progress: 0 },
      { id: 'upload', name: 'File Upload', description: 'Uploading files to secure storage', status: 'pending', progress: 0 },
      { id: 'metadata', name: 'Metadata Extraction', description: 'Extracting file metadata', status: 'pending', progress: 0 },
      { id: 'indexing', name: 'Document Indexing', description: 'Adding to document index', status: 'pending', progress: 0 }
    ],
    ai_analysis: [
      { id: 'preprocessing', name: 'Preprocessing', description: 'Preparing document for analysis', status: 'pending', progress: 0 },
      { id: 'text_extraction', name: 'Text Extraction', description: 'Extracting text content', status: 'pending', progress: 0 },
      { id: 'content_analysis', name: 'Content Analysis', description: 'Analyzing document content', status: 'pending', progress: 0 },
      { id: 'ai_processing', name: 'AI Processing', description: 'Running AI models', status: 'pending', progress: 0 },
      { id: 'result_generation', name: 'Result Generation', description: 'Generating analysis results', status: 'pending', progress: 0 },
      { id: 'quality_check', name: 'Quality Check', description: 'Validating analysis quality', status: 'pending', progress: 0 }
    ],
    compliance_check: [
      { id: 'document_parsing', name: 'Document Parsing', description: 'Parsing document structure', status: 'pending', progress: 0 },
      { id: 'regulation_loading', name: 'Regulation Loading', description: 'Loading relevant regulations', status: 'pending', progress: 0 },
      { id: 'compliance_analysis', name: 'Compliance Analysis', description: 'Checking compliance requirements', status: 'pending', progress: 0 },
      { id: 'report_generation', name: 'Report Generation', description: 'Generating compliance report', status: 'pending', progress: 0 }
    ],
    data_extraction: [
      { id: 'format_detection', name: 'Format Detection', description: 'Detecting document format', status: 'pending', progress: 0 },
      { id: 'structure_analysis', name: 'Structure Analysis', description: 'Analyzing document structure', status: 'pending', progress: 0 },
      { id: 'data_extraction', name: 'Data Extraction', description: 'Extracting structured data', status: 'pending', progress: 0 },
      { id: 'data_validation', name: 'Data Validation', description: 'Validating extracted data', status: 'pending', progress: 0 }
    ]
  };

  createJob(type: ProcessingJob['type'], metadata: ProcessingJob['metadata']): string {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const job: ProcessingJob = {
      id: jobId,
      type,
      status: 'queued',
      progress: 0,
      steps: this.stepTemplates[type] ? [...this.stepTemplates[type]] : [],
      startTime: new Date().toISOString(),
      totalFiles: metadata.fileIds.length,
      processedFiles: 0,
      metadata
    };

    this.jobs.set(jobId, job);
    this.emit('job_created', job);
    
    return jobId;
  }

  startJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'queued') {
      return false;
    }

    job.status = 'processing';
    job.startTime = new Date().toISOString();
    
    this.emit('job_started', job);
    return true;
  }

  updateStep(jobId: string, stepId: string, update: Partial<ProgressStep>): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    const stepIndex = job.steps.findIndex(s => s.id === stepId);
    if (stepIndex === -1) return false;

    const step = job.steps[stepIndex];
    
    // Update step properties
    Object.assign(step, update);
    
    if (update.status === 'in_progress' && !step.startTime) {
      step.startTime = new Date().toISOString();
    }
    
    if (update.status === 'completed' || update.status === 'failed') {
      step.endTime = new Date().toISOString();
    }

    // Calculate overall job progress
    this.updateJobProgress(jobId);
    
    this.emit('step_updated', { jobId, step });
    return true;
  }

  updateJobProgress(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    const totalSteps = job.steps.length;
    if (totalSteps === 0) return;

    // Calculate weighted progress based on step completion
    let totalProgress = 0;
    let completedSteps = 0;
    
    job.steps.forEach(step => {
      totalProgress += step.progress;
      if (step.status === 'completed') {
        completedSteps++;
      }
    });

    job.progress = Math.round(totalProgress / totalSteps);

    // Check if job is complete
    if (completedSteps === totalSteps) {
      this.completeJob(jobId);
    }
    
    // Check if any step failed
    const failedStep = job.steps.find(s => s.status === 'failed');
    if (failedStep) {
      this.failJob(jobId, `Step failed: ${failedStep.name}`);
    }

    this.emit('job_progress_updated', job);
  }

  completeJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    job.status = 'completed';
    job.progress = 100;
    job.endTime = new Date().toISOString();
    
    this.emit('job_completed', job);
    return true;
  }

  failJob(jobId: string, error: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    job.status = 'failed';
    job.endTime = new Date().toISOString();
    
    this.emit('job_failed', { job, error });
    return true;
  }

  cancelJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status === 'completed' || job.status === 'failed') {
      return false;
    }

    job.status = 'cancelled';
    job.endTime = new Date().toISOString();
    
    this.emit('job_cancelled', job);
    return true;
  }

  getJob(jobId: string): ProcessingJob | undefined {
    return this.jobs.get(jobId);
  }

  getAllJobs(): ProcessingJob[] {
    return Array.from(this.jobs.values());
  }

  getActiveJobs(): ProcessingJob[] {
    return Array.from(this.jobs.values()).filter(
      job => job.status === 'queued' || job.status === 'processing'
    );
  }

  deleteJob(jobId: string): boolean {
    return this.jobs.delete(jobId);
  }

  // Cleanup old completed jobs
  cleanup(maxAge: number = 24 * 60 * 60 * 1000): number { // Default 24 hours
    const cutoff = new Date(Date.now() - maxAge);
    let deletedCount = 0;

    for (const [jobId, job] of this.jobs.entries()) {
      if (job.endTime && new Date(job.endTime) < cutoff) {
        this.jobs.delete(jobId);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  // Process a file through multiple steps
  async processFile(jobId: string, fileId: string, fileName: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');

    for (const step of job.steps) {
      this.updateStep(jobId, step.id, { status: 'in_progress', progress: 0 });
      
      try {
        // Simulate step processing
        await this.simulateStepProcessing(step, fileName);
        
        this.updateStep(jobId, step.id, { 
          status: 'completed', 
          progress: 100,
          metadata: { processedFile: fileName }
        });
        
      } catch (error) {
        this.updateStep(jobId, step.id, { 
          status: 'failed', 
          progress: 0,
          error: error.message 
        });
        throw error;
      }
    }

    job.processedFiles++;
  }

  // Simulate step processing with realistic timing
  private async simulateStepProcessing(step: ProgressStep, fileName: string): Promise<void> {
    const durations = {
      validation: 500,
      security_scan: 2000,
      upload: 1500,
      metadata: 800,
      indexing: 1200,
      preprocessing: 1000,
      text_extraction: 3000,
      content_analysis: 4000,
      ai_processing: 6000,
      result_generation: 2000,
      quality_check: 1500,
      document_parsing: 2500,
      regulation_loading: 1800,
      compliance_analysis: 5000,
      report_generation: 3000,
      format_detection: 600,
      structure_analysis: 2200,
      data_extraction: 3500,
      data_validation: 1200
    };

    const duration = durations[step.id as keyof typeof durations] || 1000;
    const updateInterval = 100;
    const updates = Math.floor(duration / updateInterval);

    for (let i = 0; i <= updates; i++) {
      const progress = Math.round((i / updates) * 100);
      step.progress = progress;
      
      // Emit progress update
      this.emit('step_progress', { 
        stepId: step.id, 
        progress, 
        fileName 
      });
      
      await new Promise(resolve => setTimeout(resolve, updateInterval));
    }
  }

  // Get job statistics
  getJobStatistics(): {
    total: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;
  } {
    const jobs = Array.from(this.jobs.values());
    
    return {
      total: jobs.length,
      queued: jobs.filter(j => j.status === 'queued').length,
      processing: jobs.filter(j => j.status === 'processing').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      cancelled: jobs.filter(j => j.status === 'cancelled').length
    };
  }
}

// Global progress tracker instance
export const progressTracker = new ProgressTracker();

// Auto-cleanup every hour
setInterval(() => {
  const deletedCount = progressTracker.cleanup();
  if (deletedCount > 0) {
    console.log(`Cleaned up ${deletedCount} old processing jobs`);
  }
}, 60 * 60 * 1000);
