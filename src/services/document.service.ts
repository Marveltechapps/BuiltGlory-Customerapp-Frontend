import { apiRequest, apiUpload } from '../api';
import type {
  DocumentOwnerType,
  DocumentPurpose,
  DocumentReadUrl,
  UploadedDocument,
} from '../types/document';
import type { PickedFile } from '../utils/media';

/** POST /documents (multipart `file`): stores the file and returns its document record and URL. */
export async function uploadDocument(
  file: PickedFile,
  meta: {
    ownerType: DocumentOwnerType;
    ownerId: string;
    purpose: DocumentPurpose;
    documentType?: string;
  },
): Promise<UploadedDocument> {
  const { data } = await apiUpload<UploadedDocument>('/documents', {
    uri: file.uri,
    name: file.name,
    type: file.type,
  }, {
    ownerType: meta.ownerType,
    ownerId: meta.ownerId,
    purpose: meta.purpose,
    ...(meta.documentType ? { documentType: meta.documentType } : {}),
  });
  return data;
}

/** GET /documents/:documentId/read-url: short-lived signed URL for private files. */
export async function getDocumentReadUrl(documentId: string): Promise<DocumentReadUrl> {
  const { data } = await apiRequest<DocumentReadUrl>(`/documents/${documentId}/read-url`);
  return data;
}
