import axios from 'axios';

import { API_BASE_URL } from '@/api/http';
import { getToken } from '@/auth/tokenStore';

/**
 * Generate the current reader page audio on the server. Web browsers often
 * have no installed SpeechSynthesis voices, so the reader uses this endpoint
 * instead of relying on local system voices.
 */
export async function synthesizePageAudio(
  text: string,
  language?: string | null,
): Promise<Blob> {
  const token = await getToken();
  const response = await axios.post(
    `${API_BASE_URL}/api/reader/tts`,
    { text, language: language ?? null },
    {
      responseType: 'blob',
      timeout: 120000,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  return response.data as Blob;
}
