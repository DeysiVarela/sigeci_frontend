import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import DataTable from "react-data-table-component";
import Badge from "../../components/badges/Badge";
import Modal from "../../components/modals/Modal";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import HandlerApp from "../../utils/HandlerApp";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";

const UserScreen = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();
    const { app } = useContext(AppContext);

    const [users, setUsers] = useState([]);
    const [profiles, setProfiles] = useState([]);
    const [nameFilter, setNameFilter] = useState("");
    const [profileFilter, setProfileFilter] = useState("");
    const [activeFilter, setActiveFilter] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    const currentUserId = Number(localStorage.getItem("id"));

    useEffect(() => {
        let isMounted = true;
        api.get("profiles/")
            .then((res) => {
                if (isMounted && res.success && Array.isArray(res.data)) {
                    setProfiles(res.data);
                }
            })
            .catch(() => {
                if (isMounted) setProfiles([]);
            });

        return () => {
            isMounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const getUsers = useCallback(() => {
        const params = {};
        if (profileFilter !== "") {
            params.profile = profileFilter;
        }
        if (activeFilter !== "") {
            params.active = activeFilter;
        }

        handlerApp.setLoader(true);
        api.get("users/", params)
            .then((res) => {
                if (res.success && Array.isArray(res.data)) {
                    setUsers(res.data);
                } else {
                    setUsers([]);
                    handlerApp.showError(i18n.t("feedback.users.loadError"));
                }
            })
            .catch(() => {
                setUsers([]);
                handlerApp.showError(i18n.t("feedback.users.loadError"));
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profileFilter, activeFilter, app?.profile]);

    useEffect(() => {
        getUsers();
    }, [getUsers]);

    const filteredUsers = useMemo(() => {
        const term = nameFilter.trim().toLowerCase();
        if (term === "") return users;
        return users.filter((u) => {
            const fullName = `${u.user_name} ${u.user_lastname}`.toLowerCase();
            return fullName.includes(term);
        });
    }, [users, nameFilter]);

    const handleClearFilters = () => {
        setNameFilter("");
        setProfileFilter("");
        setActiveFilter("");
    };

    const handleConfirmDelete = async () => {
        if (!selectedUser) return;
        const targetId = selectedUser.user_id;
        handlerApp.setLoader(true);
        try {
            const res = await api.deleteMethod(`users/${targetId}/`);
            setDeleteModalOpen(false);
            setSelectedUser(null);
            if (res.success) {
                handlerApp.showOk(t("feedback.users.deleteSuccess"));
                getUsers();
            } else {
                handlerApp.showError(t("feedback.users.deleteError"));
            }
        } catch {
            setDeleteModalOpen(false);
            setSelectedUser(null);
            handlerApp.showError(t("feedback.users.deleteError"));
        } finally {
            handlerApp.setLoader(false);
        }
    };

    const columns = [
        {
            name: t("userScreen.table.id"),
            selector: (row) => row.user_id,
            sortable: true,
            center: true,
            grow: 0.5,
            cell: (row) => `#${row.user_id}`,
        },
        {
            name: t("userScreen.table.user"),
            selector: (row) => `${row.user_name} ${row.user_lastname}`,
            sortable: true,
            grow: 2.5,
            cell: (row) => {
                const fullName = `${row.user_name} ${row.user_lastname}`.trim();
                return (
                    <div className="w-100 overflow-hidden py-1">
                        <Link
                            to={`/users/${row.user_id}`}
                            className="d-block text-primary text-truncate text-decoration-none"
                            title={fullName}
                        >
                            {fullName}
                        </Link>
                        <small className="text-muted d-block text-truncate" title={row.user_email}>
                            {row.user_email}
                        </small>
                    </div>
                );
            },
        },
        {
            name: t("userScreen.table.profiles"),
            selector: (row) => row.profiles_names,
            sortable: true,
            grow: 1.8,
            cell: (row) => {
                const label = Array.isArray(row.profiles) && row.profiles.length > 0
                    ? row.profiles.map((p) => p.profile_name).join(", ")
                    : "—";
                return (
                    <span
                        className="badge bg-light text-dark border text-truncate d-inline-block mw-100"
                        title={label}
                    >
                        {label}
                    </span>
                );
            },
        },
        {
            name: t("userScreen.table.status"),
            selector: (row) => row.user_active,
            sortable: true,
            center: true,
            grow: 1,
            cell: (row) =>
                row.user_active
                    ? <Badge type="Success" text={t("userScreen.status.active")} pill />
                    : <Badge type="Danger" text={t("userScreen.status.inactive")} pill />,
        },
        {
            name: t("userScreen.table.actions"),
            ignoreRowClick: true,
            center: true,
            grow: 1.5,
            cell: (row) => (
                <div className="table-actions">
                    {app?.permissions?.["users"]?.includes("view") && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-view"
                            title={t("userScreen.actions.view")}
                            aria-label={t("userScreen.actions.view")}
                            onClick={() => navigate(`/users/${row.user_id}`)}
                        >
                            <i className="bi bi-eye"></i>
                        </button>
                    )}
                    {(app?.permissions?.["users"]?.includes("update") || Number(row.user_id) === currentUserId) && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-edit"
                            title={t("userScreen.actions.edit")}
                            aria-label={t("userScreen.actions.edit")}
                            onClick={() => navigate(`/users/edit/${row.user_id}`)}
                        >
                            <i className="bi bi-pencil"></i>
                        </button>
                    )}
                    {app?.permissions?.["users"]?.includes("delete") && Number(row.user_id) !== currentUserId && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-delete"
                            title={t("userScreen.actions.delete")}
                            aria-label={t("userScreen.actions.delete")}
                            onClick={() => {
                                setSelectedUser(row);
                                setDeleteModalOpen(true);
                            }}
                        >
                            <i className="bi bi-trash"></i>
                        </button>
                    )}
                </div>
            ),
        },
    ];

    const hasActiveFilters = nameFilter.trim() !== "" || profileFilter !== "" || activeFilter !== "";

    return (
        <div className="container-fluid p-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-3">
                <div>
                    <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
                        <i className="bi bi-people-fill text-primary"></i>
                        {t("userScreen.title")}
                    </h2>
                    <p className="text-secondary mb-0">
                        {t("userScreen.description")}
                    </p>
                </div>
                {app?.permissions?.["users"]?.includes("create") && (
                    <div className="d-flex gap-2">
                        <button
                            type="button"
                            className="btn btn-primary shadow-sm d-flex align-items-center gap-2"
                            onClick={() => navigate("/users/create")}
                        >
                            <i className="bi bi-plus-circle"></i>
                            <span>{t("userScreen.newUser")}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Barra de filtros combinables (Nombre + Perfil + Estado) */}
            <div className="card shadow-sm mb-3">
                <div className="card-body py-3">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-4 col-lg-3">
                            <label htmlFor="filter-name" className="form-label fw-semibold small mb-1">
                                {t("userScreen.filters.nameLabel")}
                            </label>
                            <div className="input-group">
                                <span className="input-group-text bg-white">
                                    <i className="bi bi-search text-muted"></i>
                                </span>
                                <input
                                    id="filter-name"
                                    type="text"
                                    className="form-control"
                                    placeholder={t("userScreen.filters.namePlaceholder")}
                                    value={nameFilter}
                                    onChange={(e) => setNameFilter(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="col-12 col-md-4 col-lg-3">
                            <label htmlFor="filter-profile" className="form-label fw-semibold small mb-1">
                                {t("userScreen.filters.profileLabel")}
                            </label>
                            <select
                                id="filter-profile"
                                className="form-select"
                                value={profileFilter}
                                onChange={(e) => setProfileFilter(e.target.value)}
                            >
                                <option value="">{t("userScreen.filters.allProfiles")}</option>
                                {profiles.map((p) => (
                                    <option key={p.profile_id} value={String(p.profile_id)}>
                                        {p.profile_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-4 col-lg-2">
                            <label htmlFor="filter-active" className="form-label fw-semibold small mb-1">
                                {t("userScreen.filters.activeLabel")}
                            </label>
                            <select
                                id="filter-active"
                                className="form-select"
                                value={activeFilter}
                                onChange={(e) => setActiveFilter(e.target.value)}
                            >
                                <option value="">{t("userScreen.filters.allStatuses")}</option>
                                <option value="true">{t("userScreen.filters.active")}</option>
                                <option value="false">{t("userScreen.filters.inactive")}</option>
                            </select>
                        </div>

                        <div className="col-12 col-lg-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary d-flex align-items-center gap-1"
                                    onClick={handleClearFilters}
                                >
                                    <i className="bi bi-x-circle"></i>
                                    <span>{t("userScreen.filters.clear")}</span>
                                </button>
                            ) : (
                                <span />
                            )}

                            <span className="text-muted small ms-auto">
                                {t("userScreen.filters.foundCount", { count: filteredUsers.length })}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="border rounded bg-white">
                <DataTable
                    columns={columns}
                    data={filteredUsers}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 50, 100]}
                    paginationComponentOptions={{
                        rowsPerPageText: t("tablePagination.rowsPerPage"),
                        rangeSeparatorText: t("tablePagination.of")
                    }}
                    localization={{
                        pagination: {
                            navigationAriaLabel: t("tablePagination.navigation"),
                            firstPageAriaLabel: t("tablePagination.first"),
                            previousPageAriaLabel: t("tablePagination.previous"),
                            nextPageAriaLabel: t("tablePagination.next"),
                            lastPageAriaLabel: t("tablePagination.last")
                        }
                    }}
                    responsive
                    highlightOnHover
                    noDataComponent={
                        <div className="py-5 text-center text-muted">
                            <i className="bi bi-people fs-1 d-block mb-2 text-secondary opacity-50"></i>
                            <p className="mb-0">
                                {hasActiveFilters
                                    ? t("userScreen.empty.noResults")
                                    : t("userScreen.empty.noUsers")}
                            </p>
                        </div>
                    }
                />
            </div>

            <Modal
                show={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                title={t("userScreen.deleteModal.title")}
                size="md"
                footer={
                    <>
                        <ButtonSecondary label={t("userScreen.deleteModal.cancel")} onClick={() => setDeleteModalOpen(false)} />
                        <button
                            type="button"
                            className="btn btn-danger d-flex align-items-center gap-1 shadow-sm"
                            onClick={handleConfirmDelete}
                        >
                            <i className="bi bi-trash-fill"></i>
                            <span>{t("userScreen.deleteModal.confirm")}</span>
                        </button>
                    </>
                }
            >
                {selectedUser && (
                    <div className="text-center py-3">
                        <div className="text-danger mb-3">
                            <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: "3rem" }}></i>
                        </div>
                        <h5 className="fw-bold text-dark">{t("userScreen.deleteModal.question")}</h5>
                        <p className="text-muted px-3 mb-0">
                            {t("userScreen.deleteModal.warningPrefix")}{" "}
                            <strong>{`${selectedUser.user_name} ${selectedUser.user_lastname}`.trim()}</strong>{" "}
                            (<code>{selectedUser.user_email}</code>).
                        </p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default UserScreen;