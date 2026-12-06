export interface ProjectFile {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
  storagePath?: string;
  pendingUpload?: boolean;
}
