
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import { AppContext } from "../../context/AppContext";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";

const AuthorDashboardSection = () => {
    const { t, i18n: i18nInstance } = useTranslation();
    const api = useFetch();
    const { app } = useContext(AppContext);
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
                    if (res?.message) handlerApp.showError(i18n.t("dashboardScreen.loadError"));
                }
            })
            .catch(() => {
                setDashboardData(null);
                handlerApp.showError();
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    }, [app?.profile]);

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
            categories: byMonth.map(item => item.month),
        },
        yaxis: {
            min: 0,
            forceNiceScale: true,
            labels: { formatter: value => Math.round(value) },
        },
        noData: { text: t("dashboardScreen.author.chartNoMonthly") },
    }), [byMonth, t]);

    const monthlySeries = [{
        name: t("dashboardScreen.author.seriesApplications"),
        data: byMonth.map(item => Number(item.total) || 0),
    }];

    const topicOptions = useMemo(() => ({
        chart: {
            id: "author-applications-by-topic",
            type: "donut",
            toolbar: { show: false },
        },
        labels: byTopic.map(item => topicName(t, item.topic_subject)),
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
            text: t("dashboardScreen.author.chartNoTopic"),
        },
        responsive: [{
            breakpoint: 576,
            options: {
                chart: { height: 280 },
                legend: { position: "bottom" },
            },
        }],
    }), [byTopic, t]);

    const topicSeries = byTopic.map(
        item => Number(item.total_applications) || 0
    );


    return (
        <div className="row">
            <div className="col-12 mb-3 d-flex justify-content-between align-items-center">
                <div>
                    <h4 className="mb-1">{t("dashboardScreen.author.title")}</h4>
                    <p className="text-secondary mb-0">
                        {t("dashboardScreen.author.subtitle")}
                    </p>
                </div>
                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={loadAuthorData}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>
                    {t("dashboardScreen.refresh")}
                </button>
            </div>

            <div className="col-xl-4 col-md-6 mb-3">
                <div className="small-box text-bg-primary">
                    <div className="inner">
                        <h3>{summary.published_articles}</h3>
                        <p>{t("dashboardScreen.author.published")}</p>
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
                        <p>{t("dashboardScreen.author.applications")}</p>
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
                        <p>{t("dashboardScreen.author.approved")}</p>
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
                        <p>{t("dashboardScreen.author.rejected")}</p>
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
                        <p>{t("dashboardScreen.author.assigned")}</p>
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
                            {t("dashboardScreen.author.monthlyTitle")}
                        </h3>
                    </div>
                    <div className="card-body">
                        {byMonth.length > 0 ? (
                            <Chart
                                key={i18nInstance.language}
                                options={monthlyOptions}
                                series={monthlySeries}
                                type="bar"
                                height={300}
                            />
                        ) : (
                            <div className="d-flex flex-column justify-content-center align-items-center text-secondary py-5">
                                <i className="bi bi-bar-chart-line fs-1 mb-3"></i>
                                <h6>{t("dashboardScreen.author.noMonthlyTitle")}</h6>
                                <p className="small mb-0">
                                    {t("dashboardScreen.author.noMonthlyHint")}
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
                            {t("dashboardScreen.author.topicTitle")}
                        </h3>
                    </div>
                    <div className="card-body">
                        {topicSeries.length > 0 && topicSeries.some(value => value > 0) ? (
                            <Chart
                                key={i18nInstance.language}
                                options={topicOptions}
                                series={topicSeries}
                                type="donut"
                                height={300}
                            />
                        ) : (
                            <div className="d-flex flex-column justify-content-center align-items-center text-secondary py-5">
                                <i className="bi bi-pie-chart fs-1 mb-3"></i>
                                <h6>{t("dashboardScreen.author.noTopicTitle")}</h6>
                                <p className="small mb-0">
                                    {t("dashboardScreen.author.noTopicHint")}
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
