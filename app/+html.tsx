import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Web & iOS Safari PWA HTML shell ("Ana Ekrana Ekle" tam ekran desteği)
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="tr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <title>YDS Pratik — Çevrimdışı Akademik Kelime, Bulmaca ve Çeviri</title>
        <meta
          name="description"
          content="YDS adayları için çevrimdışı çengel bulmaca, 80 bağlaç sorusu, 50 çeviri eleme testi ve 240 kelime bilgi kartı."
        />
        <meta name="theme-color" content="#1E3A8A" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="YDS Pratik" />
        <link rel="manifest" href="/yds-pratik/manifest.json" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
