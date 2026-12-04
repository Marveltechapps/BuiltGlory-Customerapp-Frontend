import { apiRequest } from '../api';
import type { AppConfigApi } from '../api/types';
import { localAppConfig, throwIfAborted, USE_LOCAL_SAMPLE } from '../config/localPreview';

export async function getAppConfig(signal?: AbortSignal): Promise<AppConfigApi> {
  if (USE_LOCAL_SAMPLE) {
    throwIfAborted(signal);
    return localAppConfig();
  }
  const { data } = await apiRequest<AppConfigApi>('/app/config', {
    signal,
    skipAuthRefresh: true,
  });
  return data;
}
