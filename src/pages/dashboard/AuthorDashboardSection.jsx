
import { useCallback, useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";

const AuthorDashboardSection = () => {
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [dashboardData, setDashboardData] = useState(null);

    const loadAuthorData = useCallback(() => {
        handlerApp.setLoader(true);

        api.get("dashboard/author")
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
        loadAuthorData();
    }, [loadAuthorData]);

    const summary = dashboardData?.summary || {
        total_applications: 0,
        published_articles: 0,
        approved_articles: 0,
        rejected_articles: 0,
        assigned_articles: 0,
    };

    const byMonth = Array.isArray(dashboardData?.by_month)
        ? dashboardData.by_month : [];

    const byTopic = Array.isArray(dashboardData?.by_topic)
        ? dashboardData.by_topic : [];

    const monthlyOptions = useMemo(() => ({
        chart: {
            id: "author-applications-monthly",
            type: "bar",
            toolbar: { show: false },
        },
        plotOptions: {
            bar: { borderRadius: 5, columnWidth: "45%" },
        },
        dataLabels: { enabled: true },
        xaxis: {
            categories: byMonth.map(item => item.label || item.month),
        },
        yaxis: {
            min: 0,
            forceNiceScale: true,
            labels: { formatter: value => Math.round(value) },
        },
        noData: { text: "Sin postulaciones registradas" },
    }), [byMonth]);

    const monthlySeries = [{
        name: "Postulaciones",
        data: byMonth.map(item => Number(item.total) || 0),
    }];

    const topicOptions = useMemo(() => ({
        chart: {
            id: "author-applications-by-topic",
            type: "donut",
            toolbar: { show: false },
        },
        labels: byTopic.map(item => item.topic_subject),
        legend: {
            position: "bottom",
            fontSize: "13px",
        },
        dataLabels: {
            enabled: true,
            formatter: (value) => `${value.toFixed(1)}%`,
        },
        stroke: {
            width: 2,
        },
        noData: {
            text: "Aún no tienes postulaciones por línea temática",
        },
        responsive: [{
            breakpoint: 576,
            options: {
                chart: { height: 280 },
                legend: { position: "bottom" },
            },
        }],
    }), [byTopic]);

    const topicSeries = byTopic.map(
        item => Number(item.total_applications) || 0
    );


    return (
        <div className="row">
            <div className="col-12 mb-3 d-flex justify-content-between align-items-center">
                <div>
                    <h4 className="mb-1">Resumen de actividad</h4>
                    <p className="text-secondary mb-0">
                        Consulta tus artículos y postulaciones.
                    </p>
                </div>
                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={loadAuthorData}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>
                    Actualizar
                </button>
            </div>

            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-primary">
                    <div className="inner">
                        <h3>{summary.published_articles}</h3>
                        <p>Artículos publicados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-file-earmark-check"></i>
                    </div>
                </div>
            </div>

            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-success">
                    <div className="inner">
                        <h3>{summary.total_applications}</h3>
                        <p>Postulaciones realizadas</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-send"></i>
                    </div>
                </div>
            </div>


            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-info">
                    <div className="inner">
                        <h3>{summary.approved_articles}</h3>
                        <p>Artículos aprobados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-check-circle"></i>
                    </div>
                </div>
            </div>

            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-danger">
                    <div className="inner">
                        <h3>{summary.rejected_articles}</h3>
                        <p>Artículos rechazados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-x-circle"></i>
                    </div>
                </div>
            </div>

            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-warning">
                    <div className="inner">
                        <h3>{summary.assigned_articles}</h3>
                        <p>Artículos asignados a jurados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-clipboard-check"></i>
                    </div>
                </div>
            </div>

            <div className="col-lg-6 mb-3">
                <div className="card h-100">
                    <div className="card-header">
                        <h3 className="card-title">
                            Postulaciones por mes
                        </h3>
                    </div>
                    <div className="card-body">
                        {byMonth.length > 0 ? (
                            <Chart
                                options={monthlyOptions}
                                series={monthlySeries}
                                type="bar"
                                height={300}
                            />
                        ) : (
                            <div className="d-flex flex-column justify-content-center align-items-center text-secondary py-5">
                                <i className="bi bi-bar-chart-line fs-1 mb-3"></i>
                                <h6>No hay actividad mensual</h6>
                                <p className="small mb-0">
                                    Tus postulaciones aparecerán aquí cuando registres alguna.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="col-lg-6 mb-3">
                <div className="card h-100">
                    <div className="card-header">
                        <h3 className="card-title">
                            Postulaciones por línea temática
                        </h3>
                    </div>
                    <div className="card-body">
                        {topicSeries.length > 0 && topicSeries.some(value => value > 0) ? (
                            <Chart
                                options={topicOptions}
                                series={topicSeries}
                                type="donut"
                                height={300}
                            />
                        ) : (
                            <div className="d-flex flex-column justify-content-center align-items-center text-secondary py-5">
                                <i className="bi bi-pie-chart fs-1 mb-3"></i>
                                <h6>No hay postulaciones por temática</h6>
                                <p className="small mb-0">
                                    Aquí verás la distribución de tus postulaciones por línea temática.
                                </p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AuthorDashboardSection;
