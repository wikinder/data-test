import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ServiceWorkerRegistration } from "./service-worker-registration";

export const metadata: Metadata = {
  title: "Data",
  description: "Foundational, calculable data for regular inputs.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.webmanifest`,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {/* MathJax 4 with the Neo Euler font extension (mathjax-euler). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.MathJax={tex:{inlineMath:[['\\\\(','\\\\)']]},output:{fontExtensions:['mathjax-euler']},startup:{typeset:false}};",
          }}
        />
        <script async src="https://cdn.jsdelivr.net/npm/mathjax@4.1/tex-chtml.js" />
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
