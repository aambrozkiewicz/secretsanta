import { Buffer } from 'node:buffer';

type CreatedExchange = {
  id: string;
  createdAt: Date;
  locale: string;
  appUrl: string;
  people: readonly { name: string; email: string }[];
};

const oneLine = (value: string) =>
  value.replace(/[\r\n\t\u0000-\u001f\u007f]/g, ' ');

/** Best-effort admin alert. Never include assignments or private access tokens. */
export async function notifyExchangeCreated(exchange: CreatedExchange) {
  const topic = process.env.NTFY_TOPIC?.trim();
  if (!topic) return;

  try {
    if (!/^[-_A-Za-z0-9]{1,64}$/.test(topic)) throw new Error('Invalid topic');
    const server = new URL(process.env.NTFY_SERVER_URL || 'https://ntfy.sh');
    if (
      !['http:', 'https:'].includes(server.protocol) ||
      server.username ||
      server.password ||
      server.pathname !== '/' ||
      server.search ||
      server.hash
    )
      throw new Error('Invalid server URL');

    const summary = [
      `ID losowania: ${exchange.id}`,
      `Utworzono: ${new Intl.DateTimeFormat('pl-PL', {
        dateStyle: 'short',
        timeStyle: 'long',
        timeZone: 'Europe/Warsaw',
      }).format(exchange.createdAt)} (Europe/Warsaw)`,
      `Liczba osób: ${exchange.people.length}`,
      `Język losowania: ${exchange.locale.toUpperCase()}`,
      `Aplikacja: ${exchange.appUrl}`,
      `Zaproszenia dodane do kolejki: ${exchange.people.length}`,
    ].join('\n');

    // ntfy allows 4096 UTF-8 bytes per message. Keep complete participant rows
    // and repeat the summary so every part can be identified independently.
    const messages: string[] = [];
    let message = `${summary}\n\nUczestnicy:`;
    for (const [index, person] of exchange.people.entries()) {
      const row = `\n${index + 1}. ${oneLine(person.name)} <${oneLine(person.email)}>`;
      if (Buffer.byteLength(message + row, 'utf8') > 3500) {
        messages.push(message);
        message = `${summary}\n\nUczestnicy (ciąg dalszy):`;
      }
      message += row;
    }
    messages.push(message);

    const token = process.env.NTFY_TOKEN?.trim();
    // Bound total background work, including multi-part lists.
    const signal = AbortSignal.timeout(10_000);
    for (const [index, message] of messages.entries()) {
      const response = await fetch(server, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          topic,
          title: `Nowe losowanie — ${exchange.people.length} osób${
            messages.length > 1 ? ` (${index + 1}/${messages.length})` : ''
          }`,
          message,
          tags: ['santa', 'gift'],
          priority: 3,
          click: exchange.appUrl,
        }),
        signal,
        redirect: 'error',
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error('Publish failed');
    }
  } catch {
    // Do not log the endpoint, credentials, participant details or response body.
    console.warn(
      `[ntfy] Nie udało się wysłać powiadomienia dla ${exchange.id}.`,
    );
  }
}
