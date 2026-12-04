import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';

export type PickedDocument = {
  uri: string;
  name: string;
  type: string;
  fileSize: number;
};

/** Legal documents accepted by BG-Service validateUpload for every purpose other than photos. */
const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);

function mimeFromName(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  return null;
}

/**
 * Open the Android document picker for one PDF, JPEG, or PNG up to 25 MB.
 * Returns null when the user cancels.
 */
export async function pickLegalDocument(): Promise<PickedDocument | null> {
  let file;
  try {
    const picked = await pick({
      mode: 'import',
      allowMultiSelection: false,
      allowVirtualFiles: false,
      type: [types.pdf, 'image/jpeg', 'image/png'],
    });
    file = picked[0];
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) return null;
    throw error;
  }
  if (!file?.uri) return null;
  if (file.error) throw new Error('That file could not be read. Choose another copy.');
  if (file.isVirtual) throw new Error('Save the file as a PDF, JPEG, or PNG before uploading it.');
  const name = file.name || `document-${Date.now()}`;
  const type = (file.type || mimeFromName(name) || '').toLowerCase();
  if (!ALLOWED.has(type) || file.hasRequestedType === false) {
    throw new Error('Use a PDF, JPEG, or PNG. Other files are not accepted.');
  }
  if (file.size == null) throw new Error('The file size could not be read. Choose the file again.');
  if (file.size <= 0) throw new Error('That file is empty.');
  if (file.size > MAX_BYTES) throw new Error('File must be 25 MB or smaller.');
  return { uri: file.uri, name, type, fileSize: file.size };
}
