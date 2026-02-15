"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    FullCalendar?: any;
    FullCalendarInteraction?: any;
    FullCalendarDayGrid?: any;
    FullCalendarTimeGrid?: any;
    FullCalendarList?: any;
    FullCalendarBootstrap?: any;
  }
}

const weekDayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sab", "Dom"];

type VisitRow = {
  id: string;
  scheduledAt: string;
  status: string;
  client: { name: string | null };
  listing: { id: string; title: string };
};

type VisitSlot = {
  id: string;
  dayIndex: number;
  time: string;
  scheduledAt: string;
  name: string;
  listing: string;
  listingId: string;
  status: string;
};

type ListingOption = {
  id: string;
  title: string;
};

type NewVisitForm = {
  listingId: string;
  clientEmail: string;
  date: string;
  time: string;
  notes: string;
};

type ListingSummary = {
  id: string;
  title: string;
  location: string;
  address: string;
  price: number;
  rooms: number;
  baths: number;
  area: number;
  images: string[];
};

type AvailabilitySettings = {
  start: string;
  end: string;
  duration: number;
};

const getWeekStart = (date: Date) => {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const buildWeekDays = () => {
  const start = getWeekStart(new Date());
  return weekDayLabels.map((label, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { label, date };
  });
};

const toDayIndex = (date: Date) => {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
};

const buildLocalDateTime = (date: string, time: string) => {
  if (!date || !time) return null;
  const value = new Date(`${date}T${time}:00`);
  return Number.isNaN(value.getTime()) ? null : value;
};

const timeKey = (value: Date) =>
  `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;

const visitStatusLabels: Record<string, string> = {
  REQUESTED: "Solicitado",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
};

const visitStatusTone = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return "bg-sky-100 text-sky-700";
    case "CANCELLED":
      return "bg-rose-100 text-rose-700";
    case "REQUESTED":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-zinc-100 text-zinc-600";
  }
};

const toMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
};

const formatDurationLabel = (minutes: number) => {
  if (minutes >= 60 && minutes % 60 === 0) {
    return `${minutes / 60}h`;
  }
  return `${minutes} min`;
};

const toSlotDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const hoursLabel = String(hours).padStart(2, "0");
  const minutesLabel = String(mins).padStart(2, "0");
  return `${hoursLabel}:${minutesLabel}:00`;
};

const toTimeString = (value: string) => (value.length === 5 ? `${value}:00` : value);

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toDateKey = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toMonthKey = (value: Date) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const startOfDay = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate());

export default function AdvertiserCalendarPage() {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [visits, setVisits] = useState<VisitSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showNewVisit, setShowNewVisit] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [scriptsLoaded, setScriptsLoaded] = useState(0);
  const initialViewRef = useRef(false);
  const [listings, setListings] = useState<ListingOption[]>([]);
  const [form, setForm] = useState<NewVisitForm>({
    listingId: "",
    clientEmail: "",
    date: "",
    time: "",
    notes: "",
  });
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [updatingVisitId, setUpdatingVisitId] = useState<string | null>(null);
  const calendarElRef = useRef<HTMLDivElement | null>(null);
  const calendarRef = useRef<any>(null);
  const visitsByIdRef = useRef<Map<string, VisitSlot>>(new Map());
  const [selectedVisit, setSelectedVisit] = useState<VisitSlot | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<ListingSummary | null>(null);
  const [listingLoading, setListingLoading] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySettings>({
    start: "09:00",
    end: "19:00",
    duration: 60,
  });
  const [availabilityDraft, setAvailabilityDraft] = useState<AvailabilitySettings>({
    start: "09:00",
    end: "19:00",
    duration: 60,
  });
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);

  const weekDays = useMemo(() => buildWeekDays(), []);

  const filteredVisits = useMemo(
    () =>
      visits.filter((visit) => {
        if (statusFilter !== "all" && visit.status !== statusFilter) return false;
        if (clientFilter !== "all" && visit.name !== clientFilter) return false;
        return true;
      }),
    [clientFilter, statusFilter, visits]
  );
  const filtersActive = statusFilter !== "all" || clientFilter !== "all";

  const nextVisits = useMemo(() => filteredVisits.slice(0, 6), [filteredVisits]);

  const clientOptions = useMemo(() => {
    const unique = new Map<string, string>();
    visits.forEach((visit) => {
      if (!unique.has(visit.name)) unique.set(visit.name, visit.name);
    });
    return Array.from(unique.values());
  }, [visits]);

  const slotIsBlocked = (slot: string) => {
    const startMinutes = toMinutes(availability.start);
    const endMinutes = toMinutes(availability.end);
    const slotMinutes = toMinutes(slot);
    const duration = availability.duration;
    if (slotMinutes < startMinutes) return true;
    if (slotMinutes + duration > endMinutes) return true;
    return false;
  };

  const calendarReady = scriptsLoaded >= 6;

  const calendarEvents = useMemo(() => {
    const statusColors: Record<string, string> = {
      CONFIRMED: "#28a745",
      REQUESTED: "#ffc107",
      CANCELLED: "#dc3545",
    };
    return filteredVisits.map((visit) => {
      const start = new Date(visit.scheduledAt);
      const end = new Date(start.getTime() + availability.duration * 60 * 1000);
      const color = statusColors[visit.status] ?? "#17a2b8";
      return {
        id: visit.id,
        title: `${visit.name} · ${visit.listing}`,
        start: start.toISOString(),
        end: end.toISOString(),
        backgroundColor: color,
        borderColor: color,
        textColor: "#fff",
        extendedProps: {
          visitId: visit.id,
        },
      };
    });
  }, [availability.duration, filteredVisits]);

  const handleEventClick = useCallback((info: any) => {
    const visitId = info?.event?.extendedProps?.visitId;
    const visit = visitId ? visitsByIdRef.current.get(visitId) : null;
    if (visit) setSelectedVisit(visit);
  }, []);

  useEffect(() => {
    let active = true;
    const loadVisits = async () => {
      try {
        const response = await fetch("/api/advertiser/visits");
        if (!response.ok) return;
        const data = (await response.json()) as { visits?: VisitRow[] };
          const mapped =
            data.visits?.map((visit) => {
              const scheduled = new Date(visit.scheduledAt);
              return {
                id: visit.id,
                dayIndex: toDayIndex(scheduled),
                time: scheduled.toLocaleTimeString("pt-PT", {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                scheduledAt: visit.scheduledAt,
                name: visit.client.name ?? "Cliente",
                listing: visit.listing.title,
                listingId: visit.listing.id,
                status: visit.status,
              };
            }) ?? [];
        if (active) setVisits(mapped);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    const loadListings = async () => {
      const response = await fetch("/api/advertiser/listings");
      if (!response.ok) return;
      const data = (await response.json()) as {
        listings?: { id: string; title: string }[];
      };
      if (active) setListings(data.listings ?? []);
    };

    loadVisits();
    loadListings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    visitsByIdRef.current = new Map(filteredVisits.map((visit) => [visit.id, visit]));
  }, [filteredVisits]);

  useEffect(() => {
    let active = true;
    const loadAvailability = async () => {
      try {
        const response = await fetch("/api/advertiser/availability");
        if (!response.ok) return;
        const payload = (await response.json()) as {
          availability?: AvailabilitySettings;
        };
        if (payload.availability && active) {
          setAvailability(payload.availability);
          setAvailabilityDraft(payload.availability);
        }
      } catch {
        // ignore
      }
    };
    loadAvailability();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async () => {
    setAvailabilityError(null);
    const scheduled = buildLocalDateTime(form.date, form.time);
    if (!scheduled) return;
    if (slotIsBlocked(form.time)) {
      setAvailabilityError("Horario fora da disponibilidade configurada.");
      return;
    }
    if (!form.listingId) {
      setAvailabilityError("Selecione um imóvel.");
      return;
    }
    const scheduledKey = toDateKey(scheduled);
    const scheduledTime = timeKey(scheduled);
    const hasConflict = visits.some((visit) => {
      if (visit.status !== "CONFIRMED") return false;
      if (visit.listingId !== form.listingId) return false;
      const existingDate = new Date(visit.scheduledAt);
      if (Number.isNaN(existingDate.getTime())) return false;
      return (
        toDateKey(existingDate) === scheduledKey &&
        timeKey(existingDate) === scheduledTime
      );
    });
    if (hasConflict) {
      setAvailabilityError(
        "Já existe uma visita confirmada nesse horário para este imóvel."
      );
      return;
    }
    const response = await fetch("/api/advertiser/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: form.listingId,
        clientEmail: form.clientEmail,
        scheduledAt: scheduled.toISOString(),
        notes: form.notes,
      }),
    });

    if (!response.ok) return;
    const data = (await response.json()) as { visit?: VisitRow };
    if (!data.visit) return;
    const scheduledDate = new Date(data.visit.scheduledAt);
    setVisits((prev) => [
      {
        id: data.visit.id,
        dayIndex: toDayIndex(scheduledDate),
        time: scheduledDate.toLocaleTimeString("pt-PT", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        scheduledAt: data.visit.scheduledAt,
        name: data.visit.client.name ?? "Cliente",
        listing: data.visit.listing.title,
        listingId: data.visit.listing.id,
        status: data.visit.status,
      },
      ...prev,
    ]);
    setForm({ listingId: "", clientEmail: "", date: "", time: "", notes: "" });
    setShowNewVisit(false);
  };

  const updateVisitStatus = async (visitId: string, status: string) => {
    setUpdatingVisitId(visitId);
    const response = await fetch(`/api/advertiser/visits/${visitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      setVisits((prev) =>
        prev.map((visit) =>
          visit.id === visitId ? { ...visit, status } : visit
        )
      );
      setSelectedVisit(null);
      setNotification({
        type: "success",
        message:
          status === "CONFIRMED"
            ? "Visita aprovada com sucesso."
            : "Visita rejeitada.",
      });
      window.setTimeout(() => setNotification(null), 2500);
    } else {
      setNotification({
        type: "danger",
        message: "Não foi possível atualizar a visita.",
      });
      window.setTimeout(() => setNotification(null), 2500);
    }
    setUpdatingVisitId(null);
  };

  const openListingModal = (listingId: string) => {
    setSelectedListingId(listingId);
    setSelectedListing(null);
    setListingLoading(true);
  };

  useEffect(() => {
    if (!selectedListingId) return;
    let active = true;
    const loadListing = async () => {
      try {
        const response = await fetch(`/api/listings/${selectedListingId}`);
        if (!response.ok) return;
        const payload = (await response.json()) as { listing?: ListingSummary };
        if (active && payload.listing) {
          setSelectedListing(payload.listing);
        }
      } finally {
        if (active) setListingLoading(false);
      }
    };
    loadListing();
    return () => {
      active = false;
    };
  }, [selectedListingId]);

  const openAvailabilityModal = () => {
    setAvailabilityDraft(availability);
    setShowAvailabilityModal(true);
  };

  const saveAvailability = async () => {
    const normalizedDuration = Math.max(15, Math.min(240, availabilityDraft.duration));
    const nextAvailability = {
      start: availabilityDraft.start,
      end: availabilityDraft.end,
      duration: normalizedDuration,
    };
    try {
      const response = await fetch("/api/advertiser/availability", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextAvailability),
      });
      if (response.ok) {
        const payload = (await response.json()) as {
          availability?: AvailabilitySettings;
        };
        if (payload.availability) {
          setAvailability(payload.availability);
        } else {
          setAvailability(nextAvailability);
        }
      }
    } catch {
      setAvailability(nextAvailability);
    }
    setShowAvailabilityModal(false);
  };

  useEffect(() => {
    if (!calendarReady || !calendarElRef.current) return;
    const Calendar = window.FullCalendar?.Calendar;
    const interactionPlugin =
      window.FullCalendarInteraction?.default ?? window.FullCalendarInteraction;
    const dayGridPlugin =
      window.FullCalendarDayGrid?.default ?? window.FullCalendarDayGrid;
    const timeGridPlugin =
      window.FullCalendarTimeGrid?.default ?? window.FullCalendarTimeGrid;
    const listPlugin = window.FullCalendarList?.default ?? window.FullCalendarList;
    const bootstrapPlugin =
      window.FullCalendarBootstrap?.default ?? window.FullCalendarBootstrap;
    if (
      !Calendar ||
      !interactionPlugin ||
      !dayGridPlugin ||
      !timeGridPlugin ||
      !listPlugin ||
      !bootstrapPlugin
    ) {
      return;
    }
    if (calendarRef.current) {
      calendarRef.current.destroy();
    }
    calendarRef.current = new Calendar(calendarElRef.current, {
      plugins: [interactionPlugin, dayGridPlugin, timeGridPlugin, listPlugin, bootstrapPlugin],
      themeSystem: "bootstrap",
      header: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
      },
      editable: false,
      droppable: false,
      events: calendarEvents,
      slotMinTime: toTimeString(availability.start),
      slotMaxTime: toTimeString(availability.end),
      slotDuration: toSlotDuration(availability.duration),
      eventClick: handleEventClick,
    });
    calendarRef.current.render();
    return () => {
      calendarRef.current?.destroy();
      calendarRef.current = null;
    };
  }, [availability, calendarEvents, calendarReady, handleEventClick]);

  useEffect(() => {
    if (!calendarRef.current) return;
    calendarRef.current.removeAllEvents();
    calendarRef.current.addEventSource(calendarEvents);
  }, [calendarEvents]);

  useEffect(() => {
    if (!calendarRef.current) return;
    calendarRef.current.setOption("slotMinTime", toTimeString(availability.start));
    calendarRef.current.setOption("slotMaxTime", toTimeString(availability.end));
    calendarRef.current.setOption("slotDuration", toSlotDuration(availability.duration));
  }, [availability]);

  const markScriptLoaded = () => setScriptsLoaded((prev) => prev + 1);

  return (
    <>
      <Script
        src="/admin/vendor/@fullcalendar/core/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />
      <Script
        src="/admin/vendor/@fullcalendar/interaction/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />
      <Script
        src="/admin/vendor/@fullcalendar/daygrid/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />
      <Script
        src="/admin/vendor/@fullcalendar/timegrid/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />
      <Script
        src="/admin/vendor/@fullcalendar/list/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />
      <Script
        src="/admin/vendor/@fullcalendar/bootstrap/main.js"
        strategy="afterInteractive"
        onLoad={markScriptLoaded}
      />

      <div className="content-wrapper">
      {notification ? (
        <div className="position-fixed" style={{ bottom: 16, right: 16, zIndex: 1055 }}>
          <div className={`alert alert-${notification.type} mb-0`}>
            <strong>Notifications</strong>
            <div>{notification.message}</div>
          </div>
        </div>
      ) : null}

      <div className="content-heading d-flex align-items-center flex-wrap">
        <div className="mr-auto">
          Calendário de visitas
          <small>Agenda semanal e confirmações</small>
        </div>
      </div>

      {showNewVisit ? (
        <>
          <div className="modal fade show d-block" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Agendar nova visita</h5>
                  <button
                    type="button"
                    className="close"
                    aria-label="Fechar"
                    onClick={() => setShowNewVisit(false)}
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  <div className="form-row">
                    <div className="form-group col-md-6">
                      <label>Imóvel</label>
                      <select
                        className="form-control"
                        value={form.listingId}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            listingId: event.target.value,
                          }))
                        }
                      >
                        <option value="">Selecione</option>
                        {listings.map((listing) => (
                          <option key={listing.id} value={listing.id}>
                            {listing.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group col-md-6">
                      <label>Email do cliente</label>
                      <input
                        type="email"
                        className="form-control"
                        value={form.clientEmail}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            clientEmail: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group col-md-4">
                      <label>Data</label>
                      <input
                        type="date"
                        className="form-control"
                        value={form.date}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            date: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="form-group col-md-4">
                      <label>Hora</label>
                      <input
                        type="time"
                        className="form-control"
                        value={form.time}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            time: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="form-group col-md-4">
                      <label>Notas</label>
                      <input
                        className="form-control"
                        value={form.notes}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            notes: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  {availabilityError ? (
                    <div className="text-danger text-sm">{availabilityError}</div>
                  ) : null}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowNewVisit(false)}
                  >
                    Cancelar
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleSubmit}>
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}

      <div className="row">
        <div className="col-lg-8">
          <div className="card card-default">
            <div className="card-body">
              <div className="d-flex flex-wrap align-items-end mb-3">
                <div className="form-group mb-2 mr-3">
                  <label className="mb-1">Status</label>
                  <select
                    className="form-control"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                  >
                    <option value="all">Todos</option>
                    <option value="REQUESTED">Solicitado</option>
                    <option value="CONFIRMED">Confirmado</option>
                    <option value="CANCELLED">Cancelado</option>
                  </select>
                </div>
                <div className="form-group mb-2 mr-3">
                  <label className="mb-1">Cliente</label>
                  <select
                    className="form-control"
                    value={clientFilter}
                    onChange={(event) => setClientFilter(event.target.value)}
                  >
                    <option value="all">Todos</option>
                    {clientOptions.map((client) => (
                      <option key={client} value={client}>
                        {client}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => calendarRef.current?.today()}
                  >
                    Hoje
                  </button>
                </div>
              </div>
              <div className="calendar-app">
                <div
                  className={`calendar fc-theme-bootstrap${isLoading ? " opacity-50" : ""}`}
                  ref={calendarElRef}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card card-default mb-4">
            <div className="card-header bg-primary text-white d-flex align-items-center justify-content-between">
              <div>
                <h4 className="m-0">Próximas visitas</h4>
                <small>Visitas confirmadas para os próximos dias.</small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => setShowNewVisit(true)}
              >
                Nova visita
              </button>
            </div>
            <div className="card-body" style={{ maxHeight: 360, overflowY: "auto" }}>
              <div className="list-group">
                {nextVisits.map((visit) => (
                  <div key={visit.id} className="list-group-item">
                    <div className="d-flex align-items-start justify-content-between">
                      <div>
                        <div className="font-weight-bold">{visit.name}</div>
                        <small className="text-muted">
                          {weekDays[visit.dayIndex]?.label}{" "}
                          {weekDays[visit.dayIndex]?.date.getDate()} • {visit.time} •{" "}
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 align-baseline"
                            onClick={() => openListingModal(visit.listingId)}
                          >
                            {visit.listing}
                          </button>
                        </small>
                      </div>
                      <span className={`badge ${visitStatusTone(visit.status)}`}>
                        {visitStatusLabels[visit.status] ?? visit.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="card card-default">
            <div className="card-header bg-primary text-white">
              <h4 className="m-0">Disponibilidade</h4>
              <small>Defina horários e evite conflitos.</small>
            </div>
            <div className="card-body">
              <div className="list-group">
                <div className="list-group-item d-flex align-items-center justify-content-between">
                  <span>Horário comercial</span>
                  <span className="text-muted">
                    {availability.start} - {availability.end}
                  </span>
                </div>
                <div className="list-group-item d-flex align-items-center justify-content-between">
                  <span>Duração média</span>
                  <span className="text-muted">
                    {formatDurationLabel(availability.duration)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-block mt-3"
                onClick={openAvailabilityModal}
              >
                Editar disponibilidade
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-4 z-30 d-flex justify-content-center d-lg-none px-4">
        <Button className="rounded-full" onClick={() => setShowNewVisit((prev) => !prev)}>
          {showNewVisit ? "Fechar" : "Nova visita"}
        </Button>
      </div>

      {selectedVisit ? (
        <>
          <div className="modal fade show d-block" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Visita agendada</h5>
                  <button
                    type="button"
                    className="close"
                    aria-label="Fechar"
                    onClick={() => setSelectedVisit(null)}
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  <p className="mb-1">
                    <strong>{selectedVisit.name}</strong> · {selectedVisit.time}
                  </p>
                  <p className="text-muted mb-2">{selectedVisit.listing}</p>
                  <span className={`badge ${visitStatusTone(selectedVisit.status)}`}>
                    {visitStatusLabels[selectedVisit.status] ?? selectedVisit.status}
                  </span>
                </div>
                <div className="modal-footer">
                  {selectedVisit.status === "REQUESTED" ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={updatingVisitId === selectedVisit.id}
                        onClick={() => updateVisitStatus(selectedVisit.id, "CONFIRMED")}
                      >
                        Aprovar
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={updatingVisitId === selectedVisit.id}
                        onClick={() => updateVisitStatus(selectedVisit.id, "CANCELLED")}
                      >
                        Rejeitar
                      </button>
                    </>
                  ) : null}
                  {selectedVisit.status === "CONFIRMED" ? (
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      disabled={updatingVisitId === selectedVisit.id}
                      onClick={() => updateVisitStatus(selectedVisit.id, "CANCELLED")}
                    >
                      Cancelar visita
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedVisit(null)}
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}

      {selectedListingId ? (
        <>
          <div className="modal fade show d-block" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Detalhes do imóvel</h5>
                  <button
                    type="button"
                    className="close"
                    aria-label="Fechar"
                    onClick={() => {
                      setSelectedListingId(null);
                      setSelectedListing(null);
                    }}
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  {listingLoading ? (
                    <div className="text-muted">A carregar...</div>
                  ) : selectedListing ? (
                    <>
                      <div className="d-flex align-items-start justify-content-between">
                        <div>
                          <h5 className="mb-1">{selectedListing.title}</h5>
                          <small className="text-muted">{selectedListing.location}</small>
                        </div>
                        <span className="badge badge-info">
                          € {selectedListing.price.toLocaleString("pt-PT")}
                        </span>
                      </div>
                      <div className="mt-3 border rounded overflow-hidden">
                        <img
                          src={selectedListing.images?.[0] ?? "/images/listings/listing-01.svg"}
                          alt={selectedListing.title}
                          className="w-100"
                          style={{ height: 200, objectFit: "cover" }}
                        />
                      </div>
                      <div className="mt-3 d-flex flex-wrap">
                        <div className="mr-3 text-muted">
                          {selectedListing.rooms} quartos
                        </div>
                        <div className="mr-3 text-muted">
                          {selectedListing.baths} wc
                        </div>
                        <div className="text-muted">
                          {selectedListing.area} m²
                        </div>
                      </div>
                      <div className="mt-2 text-muted">{selectedListing.address}</div>
                    </>
                  ) : (
                    <p className="text-muted">Não foi possível carregar o imóvel.</p>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSelectedListingId(null);
                      setSelectedListing(null);
                    }}
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}

      {showAvailabilityModal ? (
        <>
          <div className="modal fade show d-block" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Disponibilidade do anunciante</h5>
                  <button
                    type="button"
                    className="close"
                    aria-label="Fechar"
                    onClick={() => setShowAvailabilityModal(false)}
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  <p className="text-muted">
                    Ajuste o horario comercial e a duracao media das visitas.
                  </p>
                  <div className="form-group">
                    <label>Inicio do horario</label>
                    <input
                      type="time"
                      className="form-control"
                      value={availabilityDraft.start}
                      onChange={(event) =>
                        setAvailabilityDraft((prev) => ({
                          ...prev,
                          start: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Fim do horario</label>
                    <input
                      type="time"
                      className="form-control"
                      value={availabilityDraft.end}
                      onChange={(event) =>
                        setAvailabilityDraft((prev) => ({
                          ...prev,
                          end: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Duracao media (min)</label>
                    <input
                      type="number"
                      min={15}
                      max={240}
                      step={15}
                      className="form-control"
                      value={availabilityDraft.duration}
                      onChange={(event) =>
                        setAvailabilityDraft((prev) => ({
                          ...prev,
                          duration: Number(event.target.value),
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAvailabilityModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="button" className="btn btn-primary" onClick={saveAvailability}>
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}
      </div>
    </>
  );
}
