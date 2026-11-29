import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import Chart from "react-apexcharts";
import DataTable from "react-data-table-component";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";

// IN_REVIEW es el estado inicial de una asignación: sigue pendiente para el jurado
const isPendingStatus = (s) => ["PENDING", "IN_REVIEW"].includes((s || "PENDING").toUpperCase());

const STATUS_BADGE = {
    PENDING: { label: "Pendiente", className: "bg-warning text-dark" },
    IN_REVIEW: { label: "En revisión", className: "bg-info text-dark" },
    APPROVED: { label: "Aprobado", className: "bg-success text-white" },
    APROBADO: { label: "Aprobado", className: "bg-success text-white" },
    REJECTED: { label: "Rechazado", className: "bg-danger text-white" },
    RECHAZADO: { label: "Rechazado", className: "bg-danger text-white" },
};

const ReviewerDashboardSection = () => {
    const api = useFetch();
    const handlerApp = HandlerApp();
    const navigate = useNavigate();

    const [dashboardData, setDashboardData] = useState(null);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [search, setSearch] = useState("");

    const loadReviewerData = useCallback(() => {
        handlerApp.setLoader(true);
        api.get("dashboard/reviewer")
            .then((res) => {
                if (res?.success && res.data) {
                    setDashboardData(res.data);
                } else {
                    setDashboardData(null);
                    if (res?.message) handlerApp.showError(res.message);
                }
            })
            .catch((err) => {
                setDashboardData(null);
                handlerApp.showError(err.message);
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    }, []);

    useEffect(() => {
        loadReviewerData();
    }, [loadReviewerData]);

    const summary = dashboardData?.summary || {
        total_assigned: 0,
        pending_count: 0,
        completed_count: 0,
        approved_count: 0,
        rejected_count: 0,
        overdue_count: 0,
        due_soon_count: 0,
        completion_rate: 0,
    };

    const byTopic = Array.isArray(dashboardData?.by_topic) ? dashboardData.by_topic : [];
    const byMonth = Array.isArray(dashboardData?.by_month) ? dashboardData.by_month : [];
    const assignments = Array.isArray(dashboardData?.assignments) ? dashboardData.assignments : [];

    const monthlyChartOptions = useMemo(
        () => ({
            chart: {
                id: "reviewer-assigned-by-month",
                type: "line",
                toolbar: { show: false },
                zoom: { enabled: false },
            },
            stroke: {
                curve: "smooth",
                width: 3,
            },
            markers: {
                size: 5,
                hover: { size: 7 },
            },
            colors: ["#0d6efd"],
            dataLabels: {
                enabled: true,
            },
            xaxis: {
                categories: byMonth.map((m) => m.label),
                labels: { style: { fontSize: "12px" } },
            },
            yaxis: {
                min: 0,
                forceNiceScale: true,
                labels: {
                    formatter: (val) => Math.round(val),
                },
            },
            grid: {
                borderColor: "#e9ecef",
                strokeDashArray: 4,
            },
            tooltip: {
                y: {
                    formatter: (val) => `${val} artículo(s)`,
                },
            },
        }),
        [byMonth]
    );

    const monthlyChartSeries = useMemo(
        () => [
            {
                name: "Artículos asignados",
                data: byMonth.map((m) => m.assigned),
            },
        ],
        [byMonth]
    );

    const filteredAssignments = useMemo(() => {
        const term = search.trim().toLowerCase();
        return assignments.filter((item) => {
            const normStatus = (item.status || "PENDING").toUpperCase();
            if (statusFilter === "PENDING" && !isPendingStatus(normStatus)) return false;
            if (statusFilter === "COMPLETED" && isPendingStatus(normStatus)) return false;
            if (statusFilter === "OVERDUE" && !item.is_overdue) return false;

            if (!term) return true;
            return (
                (item.article_subject || "").toLowerCase().includes(term) ||
                (item.topic_subject || "").toLowerCase().includes(term) ||
                (item.author_name || "").toLowerCase().includes(term)
            );
        });
    }, [assignments, statusFilter, search]);

    const columns = [
        {
            name: "ID",
            selector: (row) => row.article_id,
            sortable: true,
            center: true,
            grow: 0.4,
            cell: (row) => `#${row.article_id}`,
        },
        {
            name: "Artículo Asignado",
            selector: (row) => row.article_subject,
            sortable: true,
            grow: 2.5,
            cell: (row) => (
                <div className="w-100 overflow-hidden py-1">
                    <Link
                        to={`/article/${row.article_id}`}
                        className="d-block text-primary fw-semibold text-truncate text-decoration-none"
                        title={row.article_subject}
                    >
                        {row.article_subject}
                    </Link>
                    <small className="text-muted d-block text-truncate" title={row.article_description || ""}>
                        {row.article_description || "Sin resumen disponible"}
                    </small>
                </div>
            ),
        },
        {
            name: "Tópico",
            selector: (row) => row.topic_subject,
            sortable: true,
            grow: 1.4,
            cell: (row) => (
                <span className="badge bg-light text-dark border text-truncate d-inline-block mw-100" title={row.topic_subject}>
                    {row.topic_subject}
                </span>
            ),
        },
        {
            name: "Autor",
            selector: (row) => row.author_name,
            sortable: true,
            grow: 1.2,
            cell: (row) => (
                <span className="text-truncate d-block w-100" title={row.author_name}>
                    {row.author_name || "—"}
                </span>
            ),
        },
        {
            name: "Fecha Límite",
            selector: (row) => row.evaluation_deadline || "9999-12-31",
            sortable: true,
            grow: 1.3,
            cell: (row) => {
                if (!row.evaluation_deadline) {
                    return <span className="text-muted small">Sin fecha límite</span>;
                }
                if (row.is_overdue) {
                    return (
                        <span className="badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25">
                            <i className="bi bi-exclamation-circle-fill me-1"></i>
                            {row.evaluation_deadline} (Vencido)
                        </span>
                    );
                }
                if (row.is_due_soon) {
                    return (
                        <span className="badge bg-warning bg-opacity-25 text-dark border border-warning">
                            <i className="bi bi-clock-history me-1"></i>
                            {row.evaluation_deadline} ({row.days_remaining}d)
                        </span>
                    );
                }
                return (
                    <span className="small text-secondary text-nowrap">
                        <i className="bi bi-calendar-check me-1 text-success"></i>
                        {row.evaluation_deadline}
                    </span>
                );
            },
        },
        {
            name: "Estado",
            selector: (row) => row.status,
            sortable: true,
            center: true,
            grow: 1,
            cell: (row) => {
                const norm = (row.status || "PENDING").toUpperCase();
                const cfg = STATUS_BADGE[norm] || { label: norm, className: "bg-secondary text-white" };
                return <span className={`badge ${cfg.className}`}>{cfg.label}</span>;
            },
        },
        {
            name: "Acciones",
            ignoreRowClick: true,
            center: true,
            grow: 1.1,
            cell: (row) => (
                <div className="table-actions">
                    <button
                        type="button"
                        className="btn-table-action btn-table-view"
                        title="Ver detalle del artículo"
                        onClick={() => navigate(`/article/${row.article_id}`)}
                    >
                        <i className="bi bi-eye"></i>
                    </button>
                    {row.article_attached_url && (
                        <a
                            href={row.article_attached_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-table-action btn-table-edit"
                            title="Abrir PDF del artículo"
                        >
                            <i className="bi bi-file-earmark-pdf"></i>
                        </a>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            {/* KPI Boxes */}
            <div className="row">
                <div className="col-lg-3 col-6">
                    <div className="small-box text-bg-primary">
                        <div className="inner">
                            <h3>{summary.total_assigned}</h3>
                            <p>Artículos Asignados ({summary.completion_rate}% avance)</p>
                        </div>
                        <i className="bi bi-journal-text small-box-icon" style={{ fontSize: "3.5rem", opacity: 0.25 }}></i>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("ALL")}
                            className="small-box-footer btn btn-link text-white text-decoration-none w-100 text-center"
                        >
                            Ver todos <i className="bi bi-arrow-right-circle"></i>
                        </button>
                    </div>
                </div>

                <div className="col-lg-3 col-6">
                    <div className="small-box text-bg-warning">
                        <div className="inner">
                            <h3>{summary.pending_count}</h3>
                            <p>Pendientes por Evaluar</p>
                        </div>
                        <i className="bi bi-hourglass-split small-box-icon" style={{ fontSize: "3.5rem", opacity: 0.25 }}></i>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("PENDING")}
                            className="small-box-footer btn btn-link text-dark text-decoration-none w-100 text-center"
                        >
                            Filtrar pendientes <i className="bi bi-arrow-right-circle"></i>
                        </button>
                    </div>
                </div>

                <div className="col-lg-3 col-6">
                    <div className="small-box text-bg-success">
                        <div className="inner">
                            <h3>{summary.completed_count}</h3>
                            <p>
                                Evaluados ({summary.approved_count} aprob. / {summary.rejected_count} rech.)
                            </p>
                        </div>
                        <i className="bi bi-check2-circle small-box-icon" style={{ fontSize: "3.5rem", opacity: 0.25 }}></i>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("COMPLETED")}
                            className="small-box-footer btn btn-link text-white text-decoration-none w-100 text-center"
                        >
                            Ver evaluados <i className="bi bi-arrow-right-circle"></i>
                        </button>
                    </div>
                </div>

                <div className="col-lg-3 col-6">
                    <div className="small-box text-bg-danger">
                        <div className="inner">
                            <h3>{summary.overdue_count}</h3>
                            <p>Plazos Vencidos ({summary.due_soon_count} próximos)</p>
                        </div>
                        <i className="bi bi-exclamation-octagon small-box-icon" style={{ fontSize: "3.5rem", opacity: 0.25 }}></i>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("OVERDUE")}
                            className="small-box-footer btn btn-link text-white text-decoration-none w-100 text-center"
                        >
                            Revisar vencidos <i className="bi bi-arrow-right-circle"></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* Gráfico de Líneas por Mes + Progreso General */}
            <div className="row mb-4 g-3">
                <div className="col-lg-8">
                    <div className="card h-100 shadow-sm">
                        <div className="card-header bg-white d-flex justify-content-between align-items-center">
                            <h5 className="card-title mb-0 fw-bold">
                                <i className="bi bi-graph-up text-primary me-2"></i>
                                Artículos Asignados por Mes
                            </h5>
                            <span className="badge bg-light text-dark border">
                                Últimos {byMonth.length} mes(es)
                            </span>
                        </div>
                        <div className="card-body">
                            <Chart
                                options={monthlyChartOptions}
                                series={monthlyChartSeries}
                                type="line"
                                height={240}
                            />
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="card h-100 shadow-sm border-primary">
                        <div className="card-header bg-primary text-white">
                            <h5 className="card-title mb-0">
                                <i className="bi bi-speedometer2 me-2"></i>
                                Progreso General del Jurado
                            </h5>
                        </div>
                        <div className="card-body d-flex flex-column justify-content-between">
                            <div>
                                <div className="display-6 fw-bold text-primary mb-1">
                                    {summary.completion_rate}%
                                </div>
                                <p className="text-muted small mb-3">
                                    Has dictaminado <strong>{summary.completed_count}</strong> de{" "}
                                    <strong>{summary.total_assigned}</strong> artículos asignados.
                                </p>
                                <div className="progress mb-3" style={{ height: "14px" }}>
                                    <div
                                        className="progress-bar progress-bar-striped bg-primary"
                                        role="progressbar"
                                        style={{ width: `${summary.completion_rate}%` }}
                                    />
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm w-100"
                                onClick={loadReviewerData}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>Actualizar métricas
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Carga de Evaluación por Tópico */}
            <div className="row mb-4">
                <div className="col-12">
                    <div className="card shadow-sm">
                        <div className="card-header bg-white d-flex justify-content-between align-items-center">
                            <h5 className="card-title mb-0 fw-bold">
                                <i className="bi bi-bar-chart-steps text-primary me-2"></i>
                                Carga de Evaluación por Tópico
                            </h5>
                            <span className="badge bg-light text-dark border">
                                {byTopic.length} tópico(s)
                            </span>
                        </div>
                        <div className="card-body">
                            {byTopic.length === 0 ? (
                                <p className="text-muted small mb-0">
                                    Aún no tienes artículos asignados en ninguna línea temática.
                                </p>
                            ) : (
                                <div className="d-flex flex-column gap-3">
                                    {byTopic.map((topic) => {
                                        const pct =
                                            topic.total > 0
                                                ? Math.round((topic.completed / topic.total) * 100)
                                                : 0;
                                        return (
                                            <div key={topic.topic_id ?? "sin-topico"}>
                                                <div className="d-flex justify-content-between small mb-1">
                                                    <span className="fw-semibold">{topic.topic_subject}</span>
                                                    <span className="text-muted">
                                                        {topic.completed}/{topic.total} evaluados ({pct}%)
                                                    </span>
                                                </div>
                                                <div className="progress" style={{ height: "10px" }}>
                                                    <div
                                                        className="progress-bar bg-success"
                                                        role="progressbar"
                                                        style={{ width: `${pct}%` }}
                                                        aria-valuenow={pct}
                                                        aria-valuemin="0"
                                                        aria-valuemax="100"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabla de Artículos Asignados */}
            <div className="card shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h5 className="card-title mb-0 fw-bold">
                        <i className="bi bi-list-check text-primary me-2"></i>
                        Mis Artículos Asignados para Revisión
                    </h5>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <div className="btn-group btn-group-sm" role="group">
                            {[
                                { key: "ALL", label: "Todos" },
                                { key: "PENDING", label: "Pendientes" },
                                { key: "COMPLETED", label: "Evaluados" },
                                { key: "OVERDUE", label: "Vencidos" },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={`btn ${
                                        statusFilter === tab.key ? "btn-primary" : "btn-outline-primary"
                                    }`}
                                    onClick={() => setStatusFilter(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <input
                            type="text"
                            className="form-control form-control-sm"
                            style={{ width: "230px" }}
                            placeholder="Buscar artículo, tópico o autor..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="card-body p-0">
                    <DataTable
                        columns={columns}
                        data={filteredAssignments}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 25, 50]}
                        responsive
                        highlightOnHover
                        noDataComponent={
                            <div className="py-5 text-center text-muted">
                                <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary opacity-50"></i>
                                <p className="mb-0">No hay artículos asignados bajo el filtro seleccionado.</p>
                            </div>
                        }
                    />
                </div>
            </div>
        </>
    );
};

export default ReviewerDashboardSection;