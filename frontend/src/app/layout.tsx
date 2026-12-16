import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { TelegramProvider } from '@/providers/TelegramProvider';
import { ToastProvider } from '@/components/ui/Toast';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Aqua Plus — Toza suv',
  description:
    "Suv tozalash qurilmalarini sotish, o'rnatish, filtr almashtirish va texnik xizmat. Aqua Plus Telegram Mini App.",
  applicationName: 'Aqua Plus',
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className={inter.variable} suppressHydrationWarning>
      <head>
        {/*
          Telegram SDK va ochilish buyruqlari React'dan OLDIN ishga tushadi.
          Avval ular useEffect ichida edi — ya'ni ilova avval yarim ekranda
          ochilib, React yuklangach sakrab kengayardi. Endi oyna darhol
          to'liq ochiladi va Telegram yuklanish aylanasini darrov olib tashlaydi.
        */}
        <script src="https://telegram.org/js/telegram-web-app.js" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var w=window.Telegram&&window.Telegram.WebApp;if(!w)return;w.ready();w.expand();if(w.disableVerticalSwipes)w.disableVerticalSwipes();document.documentElement.classList.add('tg');}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <TelegramProvider>
          <ToastProvider>{children}</ToastProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
