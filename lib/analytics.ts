declare global {
  interface Window {
    analytics?: {
      track: (
        name: string,
        properties?: Record<string, string | number>,
      ) => void;
    };
  }
}

export function trackEvent(
  name: 'participant_added' | 'draw_submitted',
  properties: { participant_count: number },
) {
  try {
    window.analytics?.track(name, properties);
  } catch {
    // Analytics must never interrupt adding participants or creating a draw.
  }
}
