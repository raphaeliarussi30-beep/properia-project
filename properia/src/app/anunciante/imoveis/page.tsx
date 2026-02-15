"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";

type ListingRow = {
  id: string;
  title: string;
  location?: string | null;
  price?: number | null;
  offerType?: string | null;
  propertyType?: string | null;
  status?: string | null;
  images?: string[] | null;
  createdAt?: string | null;
};

export default function AdvertiserListingsPage() {
  const [rows, setRows] = useState<ListingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dtStep, setDtStep] = useState(0);
  const [dtButtonsStep, setDtButtonsStep] = useState(0);
  const [sweetAlertReady, setSweetAlertReady] = useState(false);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const deleteHandlerRef = useRef<(listingId: string) => void>(() => undefined);
  const dataTableRef = useRef<any>(null);

  const hasData = rows.length > 0;

  const dtOptions = useMemo(
    () => ({
      paging: true,
      ordering: true,
      info: true,
      responsive: true,
      dom: "Bfrtip",
      buttons: [
        { extend: "copy", className: "btn btn-info btn-sm", text: '<em class="fa fa-copy"></em>' },
        { extend: "csv", className: "btn btn-info btn-sm", text: '<em class="fa fa-file-csv"></em>' },
        { extend: "excel", className: "btn btn-info btn-sm", text: '<em class="fa fa-file-excel"></em>' },
        { extend: "pdf", className: "btn btn-info btn-sm", text: '<em class="fa fa-file-pdf"></em>' },
        { extend: "print", className: "btn btn-info btn-sm", text: '<em class="fa fa-print"></em>' },
      ],
      oLanguage: {
        sSearch: '<em class="fa fa-search"></em>',
        sLengthMenu: "_MENU_ registros por página",
        info: "Mostrando página _PAGE_ de _PAGES_",
        zeroRecords: "Nenhum resultado encontrado",
        infoEmpty: "Nenhum registro disponível",
        infoFiltered: "(filtrado de _MAX_ registros)",
        oPaginate: {
          sNext: '<em class="fa fa-caret-right"></em>',
          sPrevious: '<em class="fa fa-caret-left"></em>',
        },
      },
    }),
    []
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/advertiser/listings");
        if (!response.ok) {
          setError("Não foi possível carregar os imóveis.");
          setRows([]);
          return;
        }
        const data = await response.json();
        setRows(Array.isArray(data?.listings) ? data.listings : []);
      } catch {
        setError("Erro ao carregar os imóveis.");
        setRows([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleDelete = async (listingId: string) => {
    if (!sweetAlertReady || !(window as any).swal) {
      const confirmed = window.confirm("Tem certeza que deseja apagar este imóvel?");
      if (!confirmed) return;
      setDeletingId(listingId);
      try {
        const response = await fetch(`/api/advertiser/listings/${listingId}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          setError("Não foi possível apagar o imóvel.");
          return;
        }
        setRows((prev) => prev.filter((item) => item.id !== listingId));
      } catch {
        setError("Erro ao apagar o imóvel.");
      } finally {
        setDeletingId(null);
      }
      return;
    }
    const swal = (window as any).swal;
    const confirmed = await swal({
      title: "Tem certeza?",
      text: "Essa ação vai apagar o imóvel permanentemente.",
      icon: "warning",
      buttons: ["Cancelar", "Apagar"],
      dangerMode: true,
    });
    if (!confirmed) return;
    setDeletingId(listingId);
    try {
      const response = await fetch(`/api/advertiser/listings/${listingId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("Não foi possível apagar o imóvel.");
        return;
      }
      setRows((prev) => prev.filter((item) => item.id !== listingId));
    } catch {
      setError("Erro ao apagar o imóvel.");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    deleteHandlerRef.current = handleDelete;
  }, [handleDelete]);

  useEffect(() => {
    if (!tableRef.current) return;
    if (dtStep < 6) return;
    if (dtButtonsStep < 6) return;
    if (!hasData) return;
    const $ = (window as any).jQuery as any;
    if (!$ || !$.fn?.dataTable) return;
    const table = $(tableRef.current);
    if ($.fn.dataTable.isDataTable(table)) return;

    const instance = table.dataTable({ ...dtOptions, deferRender: true });
    dataTableRef.current = table.DataTable();
    const onDeleteClick = (event: Event) => {
      const target = event.currentTarget as HTMLElement | null;
      const listingId = target?.getAttribute("data-listing-id");
      if (listingId) {
        deleteHandlerRef.current(listingId);
      }
    };
    table.on("click", ".js-delete-listing", onDeleteClick);
    return () => {
      if (instance) {
        table.DataTable().destroy();
      }
      dataTableRef.current = null;
      table.off("click", ".js-delete-listing", onDeleteClick);
    };
  }, [dtOptions, dtStep, dtButtonsStep, hasData]);

  useEffect(() => {
    if (!dataTableRef.current) return;
    dataTableRef.current.rows().invalidate("dom").draw(false);
  }, [rows]);

  return (
    <div className="content-wrapper">
      <link rel="stylesheet" href="/admin/vendor/datatables.net-bs4/css/dataTables.bootstrap4.css" />
      <link rel="stylesheet" href="/admin/vendor/datatables.net-responsive-bs/css/responsive.bootstrap.css" />
      <link rel="stylesheet" href="/admin/vendor/datatables.net-buttons-bs/css/buttons.bootstrap.css" />
      {!sweetAlertReady ? (
        <Script
          src="/admin/vendor/sweetalert/dist/sweetalert.min.js"
          strategy="afterInteractive"
          onLoad={() => setSweetAlertReady(true)}
        />
      ) : null}

      {dtStep === 0 ? (
        <Script
          src="/admin/vendor/datatables.net/js/jquery.dataTables.js"
          strategy="afterInteractive"
          onLoad={() => setDtStep(1)}
        />
      ) : null}
      {dtStep >= 1 ? (
        <Script
          src="/admin/vendor/datatables.net-bs4/js/dataTables.bootstrap4.js"
          strategy="afterInteractive"
          onLoad={() => setDtStep(2)}
        />
      ) : null}
      {dtStep >= 2 ? (
        <Script
          src="/admin/vendor/datatables.net-responsive/js/dataTables.responsive.js"
          strategy="afterInteractive"
          onLoad={() => setDtStep(3)}
        />
      ) : null}
      {dtStep >= 3 ? (
        <Script
          src="/admin/vendor/datatables.net-responsive-bs/js/responsive.bootstrap.js"
          strategy="afterInteractive"
          onLoad={() => setDtStep(4)}
        />
      ) : null}
      {dtStep >= 4 ? (
        <Script
          src="/admin/vendor/jszip/dist/jszip.js"
          strategy="afterInteractive"
          onLoad={() => setDtStep(5)}
        />
      ) : null}
      {dtStep >= 5 ? (
        <Script
          src="/admin/vendor/datatables.net-buttons/js/dataTables.buttons.js"
          strategy="afterInteractive"
          onLoad={() => {
            setDtStep(6);
            setDtButtonsStep(1);
          }}
        />
      ) : null}
      {dtButtonsStep >= 1 ? (
        <Script
          src="/admin/vendor/datatables.net-buttons-bs/js/buttons.bootstrap.js"
          strategy="afterInteractive"
          onLoad={() => setDtButtonsStep(2)}
        />
      ) : null}
      {dtButtonsStep >= 2 ? (
        <Script
          src="/admin/vendor/pdfmake/build/pdfmake.js"
          strategy="afterInteractive"
          onLoad={() => setDtButtonsStep(3)}
        />
      ) : null}
      {dtButtonsStep >= 3 ? (
        <Script
          src="/admin/vendor/pdfmake/build/vfs_fonts.js"
          strategy="afterInteractive"
          onLoad={() => setDtButtonsStep(4)}
        />
      ) : null}
      {dtButtonsStep >= 4 ? (
        <Script
          src="/admin/vendor/datatables.net-buttons/js/buttons.html5.js"
          strategy="afterInteractive"
          onLoad={() => setDtButtonsStep(5)}
        />
      ) : null}
      {dtButtonsStep >= 5 ? (
        <Script
          src="/admin/vendor/datatables.net-buttons/js/buttons.print.js"
          strategy="afterInteractive"
          onLoad={() => setDtButtonsStep(6)}
        />
      ) : null}

      <div className="content-heading d-flex align-items-center justify-content-between">
        <div>
          Imóveis
          <small>Listagem de anúncios publicados</small>
        </div>
        <Link href="/anunciante/imoveis/novo" className="btn btn-primary">
          <em className="fa fa-plus mr-2" />
          Novo imóvel
        </Link>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="card card-default">
          <div className="card-header d-flex align-items-center justify-content-between bg-primary text-white">
            <h4 className="m-0">Imóveis cadastrados</h4>
            <span className="badge badge-info">{rows.length}</span>
          </div>
          <div className="card-body pt-0">
            {loading ? (
              <div className="d-flex align-items-center justify-content-center py-4 text-muted">
                <div className="ball-triangle-path text-primary">
                  <div></div>
                  <div></div>
                  <div></div>
                </div>
                <span className="ml-3">Carregando...</span>
              </div>
            ) : null}
            {error ? <div className="text-danger">{error}</div> : null}
            {!loading && !error && !rows.length ? (
              <div className="text-muted">Nenhum imóvel encontrado.</div>
            ) : null}
          </div>
          <div className="card-body">
            <table ref={tableRef} className="table table-striped table-hover w-100">
              <thead>
                <tr>
                  <th>Imóvel</th>
                  <th>Localização</th>
                  <th>Preço</th>
                  <th>Tipo</th>
                  <th>Status</th>
                  <th>Data</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} data-row-id={item.id}>
                    <td>
                      <div className="d-flex align-items-center">
                        <div className="mr-3">
                          {item.images?.[0] && !item.images[0].startsWith("blob:") ? (
                            <img
                              src={item.images[0]}
                              alt={item.title}
                              style={{ width: 54, height: 40, objectFit: "cover" }}
                              className="rounded"
                              onError={(event) => {
                                (event.currentTarget as HTMLImageElement).src = "/admin/img/dummy.png";
                              }}
                            />
                          ) : (
                            <img
                              src="/admin/img/dummy.png"
                              alt="Sem foto"
                              style={{ width: 54, height: 40, objectFit: "cover" }}
                              className="rounded"
                            />
                          )}
                        </div>
                        <div>
                          <div className="font-weight-semibold">{item.title}</div>
                          <small className="text-muted">
                            {item.propertyType || "—"} · {item.offerType || "—"}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{item.location || "—"}</td>
                    <td>{item.price ? `€ ${item.price.toLocaleString("pt-PT")}` : "—"}</td>
                    <td>{item.propertyType || "—"}</td>
                    <td>
                      <span className={`badge ${item.status === "ACTIVE" ? "badge-success" : "badge-secondary"}`}>
                        {item.status || "—"}
                      </span>
                    </td>
                    <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString("pt-PT") : "—"}</td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-sm btn-outline-primary" type="button" title="Ver">
                          <em className="fa fa-eye" />
                        </button>
                        <Link
                          href={`/anunciante/imoveis/${item.id}`}
                          className="btn btn-sm btn-outline-secondary"
                          title="Editar"
                        >
                          <em className="fa fa-pencil-alt" />
                        </Link>
                        <button
                          className="btn btn-sm btn-outline-danger js-delete-listing"
                          type="button"
                          title="Apagar"
                          disabled={deletingId === item.id}
                          data-listing-id={item.id}
                          onClick={() => handleDelete(item.id)}
                        >
                          <em className="fa fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
