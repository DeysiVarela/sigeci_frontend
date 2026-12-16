import { useCallback, useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";

const AdminDashboardSection = () => {
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [dashboardData, setDashboardData] = useState(null);

    const loadAdminData = useCallback(() => {
        handlerApp.setLoader(true);

        api.get("dashboard/admin")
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
        loadAdminData();
    }, [loadAdminData]);

    const summary = dashboardData?.summary || {
        total_articles: 0,
        approved_articles: 0,
        rejected_articles: 0,
        total_authors: 0,
        total_reviewers: 0,
    };

    const byTopic = Array.isArray(dashboardData?.by_topic)
        ? dashboardData.by_topic
        : [];

    const statusOptions = useMemo(() => ({
        chart: {
            id: "admin-articles-status",
            type: "donut",
        },
        labels: ["Aprobados", "Rechazados"],
        legend: {
            position: "bottom",
        },
        dataLabels: {
            enabled: true,
        },
        noData: {
            text: "Sin artículos registrados",
        },
    }), []);

    const statusSeries = [
        Number(summary.approved_articles) || 0,
        Number(summary.rejected_articles) || 0,
    ];

    const topicOptions = useMemo(() => ({
        chart: {
            id: "admin-articles-by-topic",
            type: "bar",
            toolbar: { show: false },
        },
        plotOptions: {
            bar: {
                horizontal: true,
                borderRadius: 5,
            },
        },
        dataLabels: {
            enabled: true,
        },
        xaxis: {
            categories: byTopic.map(item => item.topic_subject),
            min: 0,
            forceNiceScale: true,
            labels: {
                formatter: value => Math.round(value),
            },
        },
        noData: {
            text: "Sin artículos por línea temática",
        },
    }), [byTopic]);

    const topicSeries = [{
        name: "Artículos",
        data: byTopic.map(item => Number(item.total_articles) || 0),
    }];

    return (
        <div className="row">
            <div className="col-12 mb-3 d-flex justify-content-between align-items-center">
                <div>
                    <h4 className="mb-1">Panel de administración</h4>
                    <p className="text-secondary mb-0">
                        Resumen general de la gestión de artículos y usuarios.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={loadAdminData}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>
                    Actualizar
                </button>
            </div>

            <div className="col-lg-4 col-md-6 mb-3">
                <div className="small-box text-bg-primary">
                    <div className="inner">
                        <h3>{summary.total_articles}</h3>
                        <p>Artículos totales</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-file-earmark-text"></i>
                    </div>
                </div>
            </div>

            <div className="col-lg-4 col-md-6 mb-3">
                <div className="small-box text-bg-success">
                    <div className="inner">
                        <h3>{summary.total_authors}</h3>
                        <p>Autores registrados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-people"></i>
                    </div>
                </div>
            </div>

            <div className="col-lg-4 col-md-6 mb-3">
                <div className="small-box text-bg-info">
                    <div className="inner">
                        <h3>{summary.total_reviewers}</h3>
                        <p>Jurados registrados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-person-check"></i>
                    </div>
                </div>
            </div>

            <div className="col-lg-6 col-md-6 mb-3">
                <div className="small-box text-bg-success">
                    <div className="inner">
                        <h3>{summary.approved_articles}</h3>
                        <p>Artículos aprobados</p>
                    </div>
                    <div className="small-box-icon">
                        <i className="bi bi-check-circle"></i>
                    </div>
                </div>
            </div>

            <div className="col-lg-6 col-md-6 mb-3">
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

            <div className="col-lg-6 mb-3">
                <div className="card h-100">
                    <div className="card-header">
                        <h3 className="card-title">
                            Artículos aprobados vs rechazados
                        </h3>
                    </div>
                    <div className="card-body">
                        <Chart
                            options={statusOptions}
                            series={statusSeries}
                            type="donut"
                            height={300}
                        />
                    </div>
                </div>
            </div>

            <div className="col-lg-6 mb-3">
                <div className="card h-100">
                    <div className="card-header">
                        <h3 className="card-title">
                            Artículos por línea temática
                        </h3>
                    </div>
                    <div className="card-body">
                        <Chart
                            options={topicOptions}
                            series={topicSeries}
                            type="bar"
                            height={300}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboardSection;