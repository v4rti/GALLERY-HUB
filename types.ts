
export type FileStatus = 'pending' | 'uploading' | 'success' | 'error' | 'saved';

export interface UploadedImage {
  id: string;
  file: File;
  previewUrl: string;
  timestamp: number;
  status: FileStatus;
  progress: number; // 0 to 100
  serverFilename?: string; // stored name on server/db
}

export interface UploadResponse {
  success: boolean;
  message: string;
  files?: string[];
}

export type SortOption = 'date-desc' | 'date-asc' | 'size-desc' | 'size-asc';

export enum UploadStatus {
  IDLE = 'idle',
  UPLOADING = 'uploading',
  SUCCESS = 'success',
  ERROR = 'error'
}
