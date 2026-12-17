import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import { AppContext } from "../../context/AppContext";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";

const AdminDashboardSection = () => {
    const { t, i18n: i18nInstance } = useTranslation();
    const api = useFetch();
    const { app } = useContext(AppContext);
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
        labels: [t("dashboardScreen.admin.labelApproved"), t("dashboardScreen.admin.labelRejected")],
        legend: {
            position: "bottom",
        },
        dataLabels: {
            enabled: true,
        },
        noData: {
            text: t("dashboardScreen.admin.noArticles"),
        },
    }), [t]);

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
            categories: byTopic.map(item => topicName(t, item.topic_subject)),
            min: 0,
            forceNiceScale: true,
            labels: {
                formatter: value => Math.round(value),
            },
        },
        noData: {
            text: t("dashboardScreen.admin.noTopicArticles"),
        },
    }), [byTopic, t]);

    const topicSeries = [{
        name: t("dashboardScreen.admin.seriesArticles"),
        data: byTopic.map(item => Number(item.total_articles) || 0),
    }];

    return (
        <div className="row">
            <div className="col-12 mb-3 d-flex justify-content-between align-items-center">
                <div>
                    <h4 className="mb-1">{t("dashboardScreen.admin.title")}</h4>
                    <p className="text-secondary mb-0">
                        {t("dashboardScreen.admin.subtitle")}
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={loadAdminData}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>
                    {t("dashboardScreen.refresh")}
                </button>
            </div>

            <div className="col-lg-4 col-md-6 mb-3">
                <div className="small-box text-bg-primary">
                    <div className="inner">
                        <h3>{summary.total_articles}</h3>
                        <p>{t("dashboardScreen.admin.totalArticles")}</p>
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
                        <p>{t("dashboardScreen.admin.authors")}</p>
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
                        <p>{t("dashboardScreen.admin.reviewers")}</p>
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
                        <p>{t("dashboardScreen.admin.approved")}</p>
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
                        <p>{t("dashboardScreen.admin.rejected")}</p>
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
                            {t("dashboardScreen.admin.chartStatusTitle")}
                        </h3>
                    </div>
                    <div className="card-body">
                        <Chart
                            key={i18nInstance.language}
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
                            {t("dashboardScreen.admin.chartTopicTitle")}
                        </h3>
                    </div>
                    <div className="card-body">
                        <Chart
                            key={i18nInstance.language}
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