import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NextFlow Backend API',
  description: 'AI Workflow Engine Backend',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
