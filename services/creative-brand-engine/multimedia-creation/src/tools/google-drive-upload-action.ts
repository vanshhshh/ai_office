import type { AssetType } from '../service';

export interface GoogleDriveUploadAction {
  actionType: 'upload_asset_to_drive';
  toolkitSlug: 'google_drive';
  toolSlug: 'GOOGLEDRIVE_UPLOAD_FILE';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createGoogleDriveUploadAction(input: {
  assetId: string;
  type: AssetType;
  fileName: string;
  contentRef: string;
}): GoogleDriveUploadAction {
  return {
    actionType: 'upload_asset_to_drive',
    toolkitSlug: 'google_drive',
    toolSlug: 'GOOGLEDRIVE_UPLOAD_FILE',
    estimatedCost: 24,
    payload: {
      assetId: input.assetId,
      fileName: input.fileName,
      mimeType: input.type,
      contentRef: input.contentRef
    }
  };
}
