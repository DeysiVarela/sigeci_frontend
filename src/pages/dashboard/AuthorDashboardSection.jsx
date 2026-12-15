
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
            categories: byMonth.map(item => item.month),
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
            id: "author-articles-by-topic",
            type: "bar",
            toolbar: { show: false },
        },
        plotOptions: {
            bar: { horizontal: true, borderRadius: 5 },
        },
        dataLabels: { enabled: true },
        xaxis: {
            categories: byTopic.map(item => item.topic_subject),
            min: 0,
            forceNiceScale: true,
        },
        noData: { text: "Sin artículos por línea temática" },
    }), [byTopic]);

    const topicSeries = [{
        name: "Artículos",
        data: byTopic.map(item => Number(item.total_articles) || 0),
    }];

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

            <div className="col-lg-6 col-md-6 mb-3">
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

            <div className="col-lg-6 col-md-6 mb-3">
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

            <div className="col-lg-6 mb-3">
                <div className="card h-100">
                    <div className="card-header">
                        <h3 className="card-title">
                            Postulaciones por mes
                        </h3>
                    </div>
                    <div className="card-body">
                        <Chart
                            options={monthlyOptions}
                            series={monthlySeries}
                            type="bar"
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

export default AuthorDashboardSection;
