import type { ReactNode } from "react";
import Script from "next/script";
import { AdminShell } from "@/components/admin/AdminShell";
import "leaflet/dist/leaflet.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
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
      <link rel="stylesheet" href="/admin/vendor/loaders.css/loaders.css" />
      <link rel="stylesheet" href="/admin/vendor/@fullcalendar/core/main.css" />
      <link rel="stylesheet" href="/admin/vendor/@fullcalendar/daygrid/main.css" />
      <link rel="stylesheet" href="/admin/vendor/@fullcalendar/timegrid/main.css" />
      <link rel="stylesheet" href="/admin/vendor/@fullcalendar/list/main.css" />
      <link rel="stylesheet" href="/admin/vendor/@fullcalendar/bootstrap/main.css" />
      <link rel="stylesheet" href="/admin/vendor/chosen-js/chosen.css" />
      <link rel="stylesheet" href="/admin/css/theme-e.css" />

      <Script src="/admin/vendor/modernizr/modernizr.custom.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/js-storage/js.storage.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/screenfull/dist/screenfull.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/i18next/i18next.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/i18next-xhr-backend/i18nextXHRBackend.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/jquery/dist/jquery.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/popper.js/dist/umd/popper.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/bootstrap/dist/js/bootstrap.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/chosen-js/chosen.jquery.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/core/main.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/interaction/main.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/daygrid/main.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/timegrid/main.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/list/main.js" strategy="afterInteractive" />
      <Script src="/admin/vendor/@fullcalendar/bootstrap/main.js" strategy="afterInteractive" />
      <Script src="/admin/js/app.js" strategy="afterInteractive" />

      <AdminShell>{children}</AdminShell>
    </>
  );
}
