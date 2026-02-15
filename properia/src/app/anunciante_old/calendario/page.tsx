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
    const scheduled = buildLocalDateTime(form.date, form.time);
    if (!scheduled) return;
    if (slotIsBlocked(form.time)) {
      setAvailabilityError("Horario fora da disponibilidade configurada.");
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
      <div className="content-heading">
        <div>
          Calendário de visitas
          <small>Agenda semanal e confirmações</small>
        </div>
        <div className="ml-auto d-flex align-items-center">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowNewVisit((prev) => !prev)}
          >
            {showNewVisit ? "Fechar" : "Nova visita"}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary ml-2"
            onClick={openAvailabilityModal}
          >
            Disponibilidade
          </button>
        </div>
      </div>

      {showNewVisit ? (
        <div className="card card-default mb-4">
          <div className="card-header">
            <h4 className="m-0">Agendar nova visita</h4>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group col-md-6">
                <label>Imóvel</label>
                <select
                  className="form-control"
                  value={form.listingId}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, listingId: event.target.value }))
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
                  className="form-control"
                  placeholder="cliente@email.com"
                  value={form.clientEmail}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, clientEmail: event.target.value }))
                  }
                />
              </div>
              <div className="form-group col-md-6">
                <label>Data</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.date}
                  onChange={(event) => {
                    setAvailabilityError(null);
                    setForm((prev) => ({ ...prev, date: event.target.value }));
                  }}
                />
              </div>
              <div className="form-group col-md-6">
                <label>Hora</label>
                <input
                  type="time"
                  className="form-control"
                  value={form.time}
                  onChange={(event) => {
                    setAvailabilityError(null);
                    setForm((prev) => ({ ...prev, time: event.target.value }));
                  }}
                />
              </div>
              <div className="form-group col-12">
                <label>Observações</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.notes}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, notes: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="d-flex align-items-center">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSubmit}
              >
                Salvar visita
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary ml-2"
                onClick={() => setShowNewVisit(false)}
              >
                Cancelar
              </button>
            </div>
            {availabilityError ? (
              <div className="text-danger text-sm mt-3">{availabilityError}</div>
            ) : null}
          </div>
        </div>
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
            <div className="card-body">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">Proximas visitas</h3>
                  <p className="mt-2 text-xs text-zinc-600">
                    Visitas confirmadas para os proximos dias.
                  </p>
                </div>
                <Button
                  className="rounded-full"
                  onClick={() => setShowNewVisit((prev) => !prev)}
                >
                  {showNewVisit ? "Fechar" : "Nova visita"}
                </Button>
              </div>
              <div className="scroll-sleek mt-4 flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
                {nextVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-zinc-800">{visit.name}</p>
                      <p className="text-xs text-zinc-500">
                        {weekDays[visit.dayIndex]?.label}{" "}
                        {weekDays[visit.dayIndex]?.date.getDate()} • {visit.time} •{" "}
                        <button
                          type="button"
                          className="font-semibold text-sky-700 hover:underline"
                          onClick={() => openListingModal(visit.listingId)}
                        >
                          {visit.listing}
                        </button>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-semibold ${visitStatusTone(
                          visit.status
                        )}`}
                      >
                        {visitStatusLabels[visit.status] ?? visit.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
          <div className="card card-default">
            <div className="card-body">
              <h3 className="text-lg font-semibold">Disponibilidade</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Defina horarios e evite conflitos.
              </p>
              <div className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                  <span>Horario comercial</span>
                  <span className="text-xs text-zinc-500">
                    {availability.start} - {availability.end}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                  <span>Duracao media</span>
                  <span className="text-xs text-zinc-500">
                    {formatDurationLabel(availability.duration)}
                  </span>
                </div>
              </div>
              <Button className="mt-4 w-full rounded-full" onClick={openAvailabilityModal}>
                Editar disponibilidade
              </Button>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/20"
            onClick={() => setSelectedVisit(null)}
            aria-label="Fechar visita"
          />
          <div className="relative w-full max-w-md rounded-3xl border border-sky-100 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-zinc-900">
              Visita agendada
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              {selectedVisit.name} · {selectedVisit.time}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {selectedVisit.listing}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              {visitStatusLabels[selectedVisit.status] ?? selectedVisit.status}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {selectedVisit.status === "REQUESTED" ? (
                <>
                  <Button
                    className="rounded-full"
                    disabled={updatingVisitId === selectedVisit.id}
                    onClick={() => updateVisitStatus(selectedVisit.id, "CONFIRMED")}
                  >
                    Aprovar
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-full"
                    disabled={updatingVisitId === selectedVisit.id}
                    onClick={() => updateVisitStatus(selectedVisit.id, "CANCELLED")}
                  >
                    Rejeitar
                  </Button>
                </>
              ) : null}
              <Button
                variant="ghost"
                className="rounded-full text-zinc-500"
                onClick={() => setSelectedVisit(null)}
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {selectedListingId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/20"
            onClick={() => {
              setSelectedListingId(null);
              setSelectedListing(null);
            }}
            aria-label="Fechar imóvel"
          />
          <div className="relative w-full max-w-lg rounded-3xl border border-sky-100 bg-white p-6 shadow-xl">
            {listingLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-5 w-2/3 rounded-full bg-zinc-200" />
                <div className="h-3 w-1/2 rounded-full bg-zinc-200" />
                <div className="h-44 w-full rounded-2xl bg-zinc-200" />
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="h-8 rounded-2xl bg-zinc-200" />
                  <div className="h-8 rounded-2xl bg-zinc-200" />
                </div>
              </div>
            ) : selectedListing ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-zinc-900">
                      {selectedListing.title}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {selectedListing.location}
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                    € {selectedListing.price.toLocaleString("pt-PT")}
                  </span>
                </div>
                <div className="mt-4 overflow-hidden rounded-2xl border border-sky-100 bg-sky-50/40">
                  <img
                    src={selectedListing.images?.[0] ?? "/images/listings/listing-01.svg"}
                    alt={selectedListing.title}
                    className="h-44 w-full object-cover"
                  />
                </div>
                <div className="mt-4 grid gap-2 text-xs text-zinc-600 sm:grid-cols-2">
                  <div className="rounded-2xl border border-sky-100 bg-white px-3 py-2">
                    {selectedListing.rooms} quartos • {selectedListing.baths} wc
                  </div>
                  <div className="rounded-2xl border border-sky-100 bg-white px-3 py-2">
                    {selectedListing.area} m² • {selectedListing.address}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">
                Não foi possível carregar o imóvel.
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setSelectedListingId(null);
                  setSelectedListing(null);
                }}
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {showAvailabilityModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/20"
            onClick={() => setShowAvailabilityModal(false)}
            aria-label="Fechar disponibilidade"
          />
          <div className="relative w-full max-w-md rounded-3xl border border-sky-100 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-zinc-900">
              Disponibilidade do anunciante
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Ajuste o horario comercial e a duracao media das visitas.
            </p>
            <div className="mt-5 grid gap-4 text-sm">
              <label className="flex flex-col gap-2">
                Inicio do horario
                <input
                  type="time"
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={availabilityDraft.start}
                  onChange={(event) =>
                    setAvailabilityDraft((prev) => ({
                      ...prev,
                      start: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-2">
                Fim do horario
                <input
                  type="time"
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={availabilityDraft.end}
                  onChange={(event) =>
                    setAvailabilityDraft((prev) => ({
                      ...prev,
                      end: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-2">
                Duracao media (min)
                <input
                  type="number"
                  min={15}
                  max={240}
                  step={15}
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={availabilityDraft.duration}
                  onChange={(event) =>
                    setAvailabilityDraft((prev) => ({
                      ...prev,
                      duration: Number(event.target.value),
                    }))
                  }
                />
              </label>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => setShowAvailabilityModal(false)}
              >
                Cancelar
              </Button>
              <Button className="rounded-full" onClick={saveAvailability}>
                Salvar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </>
  );
}
