import Script from 'next/script';

// Mount only on public home and creation pages: Pulse includes location.pathname in every event.
export function PulseAnalytics() {
  return (
    <Script
      id="pulse-analytics"
      src="https://pulse.ambrozkiewicz.com/tracker.js"
      data-site="secretsanta"
      strategy="afterInteractive"
    />
  );
}
