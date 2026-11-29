import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

const toDateKey = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

const EventCalendarView = ({ events = [], canEdit = false, onEditEvent }) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();

    const currentLocale = (i18n.language || "es").startsWith("en") ? "en-US" : "es-CO";
    const weekdays = t("eventScreen.calendar.weekdays", { returnObjects: true }) || [];
    const months = t("eventScreen.calendar.months", { returnObjects: true }) || [];

    const initialDate = useMemo(() => {
        if (events.length > 0 && events[0].event_date) {
            const parsed = new Date(events[0].event_date);
            if (!Number.isNaN(parsed.getTime())) return parsed;
        }
        return new Date();
    }, [events]);

    const [currentMonth, setCurrentMonth] = useState(
        () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
    );
    const [selectedDayKey, setSelectedDayKey] = useState(null);

    const eventsByDate = useMemo(() => {
        const map = {};
        events.forEach((ev) => {
            if (!ev.event_date) return;
            const parsed = new Date(ev.event_date);
            if (Number.isNaN(parsed.getTime())) return;
            const key = toDateKey(parsed);
            if (!map[key]) map[key] = [];
            map[key].push(ev);
        });
        return map;
    }, [events]);

    const calendarDays = useMemo(() => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDayOfMonth = new Date(year, month, 1);
        const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
        const startDate = new Date(year, month, 1 - startOffset);

        const cells = [];
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            const key = toDateKey(date);
            cells.push({
                date,
                key,
                inCurrentMonth: date.getMonth() === month,
                isWeekend: date.getDay() === 0 || date.getDay() === 6,
                dayEvents: eventsByDate[key] || [],
            });
        }
        return cells;
    }, [currentMonth, eventsByDate]);

    const todayKey = toDateKey(new Date());

    const handlePrevMonth = () => {
        setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const handleToday = () => {
        const now = new Date();
        setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
        setSelectedDayKey(toDateKey(now));
    };

    const selectedEvents = selectedDayKey ? (eventsByDate[selectedDayKey] || []) : [];

    return (
        <div className="card border shadow-sm">
            <div className="card-header bg-white py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={handlePrevMonth}
                        title={t("eventScreen.calendar.prevMonth")}
                    >
                        <i className="bi bi-chevron-left"></i>
                    </button>
                    <h5 className="mb-0 fw-bold text-capitalize px-2">
                        {months[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                    </h5>
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={handleNextMonth}
                        title={t("eventScreen.calendar.nextMonth")}
                    >
                        <i className="bi bi-chevron-right"></i>
                    </button>
                    <button
                        type="button"
                        className="btn btn-light border btn-sm ms-1"
                        onClick={handleToday}
                    >
                        {t("eventScreen.calendar.today")}
                    </button>
                </div>

                <div className="small text-muted d-flex align-items-center gap-3">
                    <span>
                        <span className="badge bg-primary me-1">&nbsp;</span> {t("eventScreen.calendar.scheduledEvent")}
                    </span>
                    <span>
                        <span className="badge bg-light border text-muted me-1">&nbsp;</span> {t("eventScreen.calendar.weekend")}
                    </span>
                </div>
            </div>

            <div className="card-body p-0">
                <div className="table-responsive">
                    <table className="table table-bordered mb-0" style={{ tableLayout: "fixed", minWidth: "760px" }}>
                        <thead className="table-light">
                            <tr>
                                {weekdays.map((day) => (
                                    <th key={day} className="text-center py-2 small fw-semibold text-secondary">
                                        {day}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: 6 }).map((_, weekIdx) => (
                                <tr key={weekIdx}>
                                    {calendarDays.slice(weekIdx * 7, weekIdx * 7 + 7).map((cell) => {
                                        const isToday = cell.key === todayKey;
                                        const isSelected = cell.key === selectedDayKey;
                                        return (
                                            <td
                                                key={cell.key}
                                                onClick={() => setSelectedDayKey(cell.key)}
                                                className={`align-top p-2 ${
                                                    !cell.inCurrentMonth
                                                        ? "bg-light text-muted opacity-50"
                                                        : cell.isWeekend
                                                        ? "bg-light bg-opacity-50"
                                                        : "bg-white"
                                                } ${isSelected ? "border-primary border-2" : ""}`}
                                                style={{ height: "115px", cursor: "pointer" }}
                                            >
                                                <div className="d-flex justify-content-between align-items-center mb-1">
                                                    <span
                                                        className={`small fw-semibold ${
                                                            isToday
                                                                ? "badge rounded-pill bg-primary"
                                                                : ""
                                                        }`}
                                                    >
                                                        {cell.date.getDate()}
                                                    </span>
                                                    {cell.dayEvents.length > 0 && (
                                                        <span className="badge bg-info text-dark" style={{ fontSize: "0.68rem" }}>
                                                            {cell.dayEvents.length}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="d-flex flex-column gap-1">
                                                    {cell.dayEvents.slice(0, 2).map((ev) => {
                                                        const timeLabel = ev.event_date
                                                            ? new Date(ev.event_date).toLocaleTimeString(currentLocale, {
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              })
                                                            : "";
                                                        return (
                                                            <div
                                                                key={ev.event_id}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigate(`/event/${ev.event_id}`);
                                                                }}
                                                                className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 text-start text-truncate fw-normal py-1 px-2"
                                                                title={`${timeLabel} - ${ev.event_name}`}
                                                            >
                                                                <strong className="me-1">{timeLabel}</strong>
                                                                {ev.event_name}
                                                            </div>
                                                        );
                                                    })}
                                                    {cell.dayEvents.length > 2 && (
                                                        <small className="text-primary fw-semibold ps-1">
                                                            {t("eventScreen.calendar.moreCount", { count: cell.dayEvents.length - 2 })}
                                                        </small>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedDayKey && (
                <div className="card-footer bg-light py-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <strong className="small text-dark">
                            <i className="bi bi-calendar-check me-1 text-primary"></i>
                            {t("eventScreen.calendar.eventsOnDate", { date: selectedDayKey })}
                        </strong>
                        <button
                            type="button"
                            className="btn-close btn-sm"
                            aria-label="Close"
                            onClick={() => setSelectedDayKey(null)}
                        />
                    </div>
                    {selectedEvents.length === 0 ? (
                        <p className="text-muted small mb-0">{t("eventScreen.calendar.noEventsOnDate")}</p>
                    ) : (
                        <div className="list-group">
                            {selectedEvents.map((ev) => (
                                <div
                                    key={ev.event_id}
                                    className="list-group-item list-group-item-action d-flex flex-wrap justify-content-between align-items-center gap-2"
                                >
                                    <div>
                                        <div className="fw-semibold text-primary">{ev.event_name}</div>
                                        <small className="text-muted">
                                            {ev.event_address || t("eventScreen.calendar.noLocation")} ·{" "}
                                            {t("eventScreen.calendar.slotsInSchedule", { count: ev.schedule_count ?? 0 })}
                                        </small>
                                    </div>
                                    <div className="d-flex gap-2">
                                        {canEdit && (
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary btn-sm"
                                                onClick={() => onEditEvent?.(ev)}
                                            >
                                                <i className="bi bi-pencil me-1"></i>{t("eventScreen.calendar.edit")}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            onClick={() => navigate(`/event/${ev.event_id}`)}
                                        >
                                            <i className="bi bi-list-task me-1"></i>{t("eventScreen.calendar.viewSchedule")}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default EventCalendarView;