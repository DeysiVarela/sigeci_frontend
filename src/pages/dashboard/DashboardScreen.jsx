import { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router";
import { useTranslation } from "react-i18next";
import { AppContext } from "../../context/AppContext";
import ReviewerDashboardSection from "./ReviewerDashboardSection";
import AuthorDashboardSection from "./AuthorDashboardSection";
import AdminDashboardSection from "./AdminDashboardSection";

const REVIEWER_PROFILES = ["ADMIN", "REVIEWER", "JURADO", "COMMITTEE", "COMITE"];

const DashboardScreen = ({ defaultTab = null }) => {
  const { t } = useTranslation();
  const { app } = useContext(AppContext);

const profiles = Array.isArray(app?.profiles) ? app.profiles : [];

const activeProfileId = Number(
    app?.profile || localStorage.getItem("profile") || 0
);

const activeProfile = profiles.find(
    (profile) => Number(profile.id) === activeProfileId
);

const profileName = String(activeProfile?.name || "")
    .trim()
    .toUpperCase();

  // Solo perfiles de jurado/comité/admin (o usuarios con permisos del módulo evaluation) pueden ver Panel Jurado
  const hasEvaluationPermission =
    Array.isArray(app?.permissions?.["evaluation"]) &&
    app.permissions["evaluation"].length > 0;

  const canAccessReviewerDashboard =
    hasEvaluationPermission || REVIEWER_PROFILES.includes(profileName);
   
  const isAuthor = ["AUTHOR"].includes(profileName);  

  const isAdmin = ["ADMIN"].includes(profileName);

  const [activeTab, setActiveTab] = useState(
    canAccessReviewerDashboard ? defaultTab || "reviewer" : "general"
  );

  useEffect(() => {
    if (!canAccessReviewerDashboard) {
      setActiveTab("general");
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    } else {
      setActiveTab("reviewer");
    }
  }, [defaultTab, canAccessReviewerDashboard]);

  // Si un AUTHOR intenta entrar directo por URL a /dashboard/reviewer, lo redirigimos a /home
  if (defaultTab === "reviewer" && !canAccessReviewerDashboard) {
    return <Navigate to="/home" replace />;
  }

  const effectiveTab = canAccessReviewerDashboard ? activeTab : "general";

  return (
    <>
      {/* App Content Header */}
      <div className="app-content-header">
        <div className="container-fluid">
          <div className="row align-items-center">
            <div className="col-sm-6">
              <h1 className="mb-0 fs-3">
                {effectiveTab === "reviewer"
                  ? t("dashboardScreen.titleReviewer")
                  : isAuthor
                    ? t("dashboardScreen.titleAuthor")
                    : t("dashboardScreen.titleGeneral")}
              </h1>
            </div>
            {canAccessReviewerDashboard && (
              <div className="col-sm-6 d-flex justify-content-sm-end mt-2 mt-sm-0">
                <div className="btn-group btn-group-sm shadow-sm" role="group" aria-label={t("dashboardScreen.tabsLabel")}>
                  <button
                    type="button"
                    className={`btn ${effectiveTab === "reviewer" ? "btn-primary" : "btn-outline-primary"}`}
                    onClick={() => setActiveTab("reviewer")}
                  >
                    <i className="bi bi-award me-1"></i>{t("dashboardScreen.tabReviewer")}
                  </button>
                  <button
                    type="button"
                    className={`btn ${effectiveTab === "general" ? "btn-primary" : "btn-outline-primary"}`}
                    onClick={() => setActiveTab("general")}
                  >
                    <i className="bi bi-grid-1x2 me-1"></i>{t("dashboardScreen.tabGeneral")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* App Content */}
      <div className="app-content">
        <div className="container-fluid">
          {effectiveTab === "reviewer" ? (
            <ReviewerDashboardSection />
          ) : isAdmin && app?.permissions?.["home"]?.includes("view") ? (
            <AdminDashboardSection />
          ) : isAuthor && app?.permissions?.["home"]?.includes("view") ? (
            <AuthorDashboardSection />
          ) : (
            <>
              {/* Small boxes (Stat box) */}
              <div className="row">
                {/* Box 1 */}
                <div className="col-lg-3 col-6">
                  <div className="small-box text-bg-primary">
                    <div className="inner">
                      <h3>150</h3>
                      <p>New Orders</p>
                    </div>
                    <svg
                      className="small-box-icon"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path d="M2.25 2.25a.75.75 0 000 1.5h1.386c.17 0 .318.114.362.278l2.558 9.592a3.752 3.752 0 00-2.806 3.63c0 .414.336.75.75.75h15.75a.75.75 0 000-1.5H5.378A2.25 2.25 0 017.5 15h11.218a.75.75 0 00.674-.421 60.358 60.358 0 002.96-7.228.75.75 0 00-.525-.965A60.864 60.864 0 005.68 4.509l-.232-.867A1.875 1.875 0 003.636 2.25H2.25zM3.75 20.25a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0zM16.5 20.25a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0z" />
                    </svg>
                    <a
                      href="#"
                      className="small-box-footer link-light link-underline-opacity-0 link-underline-opacity-50-hover"
                    >
                      More info <i className="bi bi-link-45deg"></i>
                    </a>
                  </div>
                </div>

                {/* Box 2 */}
                <div className="col-lg-3 col-6">
                  <div className="small-box text-bg-success">
                    <div className="inner">
                      <h3>53<sup className="fs-5">%</sup></h3>
                      <p>Bounce Rate</p>
                    </div>
                    <svg
                      className="small-box-icon"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path d="M18.375 2.25c-1.035 0-1.875.84-1.875 1.875v15.75c0 1.035.84 1.875 1.875 1.875h.75c1.035 0 1.875-.84 1.875-1.875V4.125c0-1.036-.84-1.875-1.875-1.875h-.75zM9.75 8.625c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875 1.875h-.75a1.875 1.875 0 01-1.875-1.875V8.625zM3 13.125c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v6.75c0 1.035-.84 1.875-1.875 1.875h-.75A1.875 1.875 0 013 19.875v-6.75z" />
                    </svg>
                    <a
                      href="#"
                      className="small-box-footer link-light link-underline-opacity-0 link-underline-opacity-50-hover"
                    >
                      More info <i className="bi bi-link-45deg"></i>
                    </a>
                  </div>
                </div>

                {/* Box 3 */}
                <div className="col-lg-3 col-6">
                  <div className="small-box text-bg-warning">
                    <div className="inner">
                      <h3>44</h3>
                      <p>User Registrations</p>
                    </div>
                    <svg
                      className="small-box-icon"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path d="M6.25 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM3.25 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM19.75 7.5a.75.75 0 00-1.5 0v2.25H16a.75.75 0 000 1.5h2.25v2.25a.75.75 0 001.5 0v-2.25H22a.75.75 0 000-1.5h-2.25V7.5z" />
                    </svg>
                    <a
                      href="#"
                      className="small-box-footer link-dark link-underline-opacity-0 link-underline-opacity-50-hover"
                    >
                      More info <i className="bi bi-link-45deg"></i>
                    </a>
                  </div>
                </div>

                {/* Box 4 */}
                <div className="col-lg-3 col-6">
                  <div className="small-box text-bg-danger">
                    <div className="inner">
                      <h3>65</h3>
                      <p>Unique Visitors</p>
                    </div>
                    <svg
                      className="small-box-icon"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        clipRule="evenodd"
                        fillRule="evenodd"
                        d="M2.25 13.5a8.25 8.25 0 018.25-8.25.75.75 0 01.75.75v6.75H18a.75.75 0 01.75.75 8.25 8.25 0 01-16.5 0z"
                      />
                      <path
                        clipRule="evenodd"
                        fillRule="evenodd"
                        d="M12.75 3a.75.75 0 01.75-.75 8.25 8.25 0 018.25 8.25.75.75 0 01-.75.75h-7.5a.75.75 0 01-.75-.75V3z"
                      />
                    </svg>
                    <a
                      href="#"
                      className="small-box-footer link-light link-underline-opacity-0 link-underline-opacity-50-hover"
                    >
                      More info <i className="bi bi-link-45deg"></i>
                    </a>
                  </div>
                </div>
              </div>

              {/* Direct Chat & Sales Info */}
              <div className="row">
                <div className="col-lg-7">
                  <div className="card mb-4">
                    <div className="card-header">
                      <h3 className="card-title">{t("dashboardScreen.activityTitle")}</h3>
                    </div>
                    <div className="card-body">
                      <p className="text-secondary">{t("dashboardScreen.welcome")}</p>
                    </div>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div className="card text-white bg-primary bg-gradient border-primary mb-4">
                    <div className="card-header border-0">
                      <h3 className="card-title">{t("dashboardScreen.systemInfo")}</h3>
                    </div>
                    <div className="card-body">
                      <p>{t("dashboardScreen.systemStatus")}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default DashboardScreen;