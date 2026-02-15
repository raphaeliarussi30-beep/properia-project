import type { ReactNode } from "react";
import Script from "next/script";

export default function LeadsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="/admin/css/bootstrap.css" />
      <link rel="stylesheet" href="/admin/css/app.css" />
      <link
        rel="stylesheet"
        href="/admin/vendor/@fortawesome/fontawesome-free/css/fontawesome.css"
      />
      <link
        rel="stylesheet"
        href="/admin/vendor/@fortawesome/fontawesome-free/css/solid.css"
      />
      <link
        rel="stylesheet"
        href="/admin/vendor/@fortawesome/fontawesome-free/css/brands.css"
      />
      <link
        rel="stylesheet"
        href="/admin/vendor/@fortawesome/fontawesome-free/css/regular.css"
      />
      <link
        rel="stylesheet"
        href="/admin/vendor/simple-line-icons/css/simple-line-icons.css"
      />
        <link rel="stylesheet" href="/admin/vendor/animate.css/animate.css" />
      <link rel="stylesheet" href="/admin/vendor/whirl/dist/whirl.css" />
      <Script src="/admin/vendor/modernizr/modernizr.custom.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/js-storage/js.storage.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/screenfull/dist/screenfull.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/i18next/i18next.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/i18next-xhr-backend/i18nextXHRBackend.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/jquery/dist/jquery.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/popper.js/dist/umd/popper.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/bootstrap/dist/js/bootstrap.js" strategy="afterInteractive" />
      <Script src="/admin/js/app.js" strategy="afterInteractive" />
      {children}
    </>
  );
}
