import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

const key = import.meta.env.VITE_REVERB_APP_KEY as string | undefined;

export const realtimeEnabled = Boolean(key);

if (realtimeEnabled) {
    // pusher-js is the wire protocol Reverb speaks; no Pusher service involved.
    (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;
}

export const echo = realtimeEnabled
    ? new Echo({
          broadcaster: 'reverb',
          key: key as string,
          wsHost: import.meta.env.VITE_REVERB_HOST ?? window.location.hostname,
          wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 80),
          wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
          forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
          enabledTransports: ['ws', 'wss'],
      })
    : null;
