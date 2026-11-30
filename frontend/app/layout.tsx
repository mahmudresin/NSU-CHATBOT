import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Hind_Siliguri } from "next/font/google";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { Toaster } from "@/components/ui/toaster";
import "@/styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NSU AI — Your University Wingman",
  description:
    "Bilingual AI student assistant for North South University. Ask questions in Bangla or English.",
  keywords: ["NSU", "North South University", "AI", "Chatbot", "Bangladesh", "Student Assistant"],
  openGraph: {
    title: "NSU AI — Your University Wingman",
    description: "Bilingual AI student assistant for North South University.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/brand/nsu-logo.png" type="image/png" />
      </head>
      <body className={`${inter.variable} ${hindSiliguri.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
