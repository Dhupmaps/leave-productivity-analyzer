/* Client-side helpers for calling API routes */
'use client';

export async function getSummaries() {
  try {
    console.log('[ACTIONS_DEBUG] Fetching from /api/summaries...');
    const res = await fetch('/api/summaries', { cache: 'no-store' });
    console.log('[ACTIONS_DEBUG] Response status:', res.status, res.statusText);
    
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      console.error('[ACTIONS_ERROR] API error:', errorData);
      throw new Error(errorData.error || `Failed to load summaries: ${res.status} ${res.statusText}`);
    }
    
    const data = await res.json();
    console.log('[ACTIONS_DEBUG] Received data:', data);
    return data;
  } catch (error) {
    console.error('[ACTIONS_ERROR] Fetch error:', error);
    throw error;
  }
}

