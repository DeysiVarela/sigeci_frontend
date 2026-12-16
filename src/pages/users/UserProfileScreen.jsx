import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import InputText from "../../components/inputs/InputText";
import InputEmail from "../../components/inputs/InputEmail";
import InputPassword from "../../components/inputs/InputPassword";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import Card from "../../components/cards/Card";
import Modal from "../../components/modals/Modal";
import HandlerApp from "../../utils/HandlerApp";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";

const UserProfileScreen = () => {
    const { t } = useTranslation();
    const handlerApp = HandlerApp();
    const api = useFetch();
    const { app, setApp } = useContext(AppContext);

    const [showPasswordSection, setShowPasswordSection] = useState(false);
    const [profilesLabel, setProfilesLabel] = useState("");
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    const {
        control: profileControl,
        handleSubmit: handleProfileSubmit,
        formState: { errors: profileErrors },
        reset: resetProfile,
    } = useForm({ mode: "onChange" });

    const {
        control: passwordControl,
        handleSubmit: handlePasswordSubmit,
        formState: { errors: passwordErrors },
        reset: resetPassword,
        watch: watchPassword,
    } = useForm({ mode: "onChange" });

    const {
        control: deleteControl,
        handleSubmit: handleDeleteSubmit,
        formState: { errors: deleteErrors },
        reset: resetDelete,
    } = useForm({ mode: "onChange" });

    const newPassword = watchPassword("new_password", "");

    useEffect(() => {
        let cancelled = false;
        handlerApp.setLoader(true);

        api.get("users/me")
            .then((res) => {
                if (cancelled) return;
                if (res.success) {
                    const me = res.data;
                    resetProfile({
                        user_name: me.user_name,
                        user_lastname: me.user_lastname,
                        user_email: me.user_email,
                    });
                    setProfilesLabel(
                        Array.isArray(me.profiles) && me.profiles.length > 0
                            ? me.profiles.map((p) => p.profile_name).join(", ")
                            : ""
                    );
                } else {
                    handlerApp.showError(i18n.t("feedback.profile.loadError"));
                }
            })
            .catch(() => {
                if (!cancelled) handlerApp.showError(i18n.t("feedback.profile.loadError"));
            })
            .finally(() => {
                if (!cancelled) handlerApp.setLoader(false);
            });

        return () => {
            cancelled = true;
        };
    }, [resetProfile]);

    const submitData = async (formData) => {
        handlerApp.setLoader(true);
        try {
            const res = await api.patch("users/me", {
                user_name: formData.user_name.trim(),
                user_lastname: formData.user_lastname.trim(),
                user_email: formData.user_email.trim().toLowerCase(),
            });

            handlerApp.setLoader(false);
            if (res.success) {
                const updated = res.data;
                localStorage.setItem("name", updated.user_name);
                localStorage.setItem("lastname", updated.user_lastname);
                localStorage.setItem("email", updated.user_email);
                setApp((prev) => ({
                    ...prev,
                    name: updated.user_name,
                    email: updated.user_email,
                }));
                resetProfile({
                    user_name: updated.user_name,
                    user_lastname: updated.user_lastname,
                    user_email: updated.user_email,
                });
                handlerApp.showOk(t("feedback.profile.updateSuccess"));
            } else {
                handlerApp.showError(t("feedback.profile.updateError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.profile.updateError"));
        }
    };

    const submitPassword = async ({ current_password, new_password }) => {
        handlerApp.setLoader(true);
        try {
            const res = await api.put("users/me/password/", {
                current_password,
                new_password,
            });
            handlerApp.setLoader(false);

            if (res.success) {
                await handlerApp.showOk(t("feedback.profile.passwordSuccess"));
                setShowPasswordSection(false);
                resetPassword();
            } else {
                handlerApp.showError(t("feedback.profile.passwordError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.profile.passwordError"));
        }
    };

    const closeDeleteModal = () => {
        setDeleteModalOpen(false);
        resetDelete();
    };

    const submitDeleteAccount = async ({ user_password }) => {
        handlerApp.setLoader(true);
        try {
            const res = await api.post("users/me/delete/", {
                user_password,
            });
            handlerApp.setLoader(false);

            if (res.success) {
                closeDeleteModal();
                localStorage.clear();
                await handlerApp.showOk(t("feedback.profile.deleteAccountSuccess"));
                window.location.replace("/login");
            } else {
                handlerApp.showError(t("feedback.profile.deleteAccountError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.profile.deleteAccountError"));
        }
    };

    return (
        <div className="container-fluid pt-4">
            <div className="row justify-content-center">
                <div className="col-md-8 col-lg-7">
                    <Card title={t("profileScreen.title")} outline outlineColor="primary">
                        {profilesLabel && (
                            <div className="mb-3">
                                <span className="text-muted small me-2">{t("profileScreen.assignedProfiles")}</span>
                                <span className="badge bg-light text-dark border">
                                    <i className="bi bi-person-badge me-1 text-primary"></i>
                                    {profilesLabel}
                                </span>
                            </div>
                        )}
                        <form onSubmit={handleProfileSubmit(submitData)}>
                            <div className="row">
                                <div className="col-md-6">
                                    <InputText
                                        control={profileControl}
                                        label={t("profileScreen.firstName")}
                                        name="user_name"
                                        errors={profileErrors.user_name}
                                        required={true}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <InputText
                                        control={profileControl}
                                        label={t("profileScreen.lastName")}
                                        name="user_lastname"
                                        errors={profileErrors.user_lastname}
                                        required={true}
                                    />
                                </div>
                            </div>

                            <InputEmail
                                control={profileControl}
                                label={t("profileScreen.email")}
                                name="user_email"
                                errors={profileErrors.user_email}
                                required={true}
                            />

                            <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                                <ButtonPrimary
                                    label={t("profileScreen.saveChanges")}
                                    type="submit"
                                />
                            </div>
                        </form>
                    </Card>

                    <Card title={t("profileScreen.changePasswordTitle")} outline outlineColor="secondary">
                        {!showPasswordSection ? (
                            <div className="text-center py-3">
                                <p className="text-muted mb-3">
                                    {t("profileScreen.changePasswordDesc")}
                                </p>
                                <ButtonPrimary
                                    label={t("profileScreen.changeMyPassword")}
                                    onClick={() => setShowPasswordSection(true)}
                                />
                            </div>
                        ) : (
                            <form onSubmit={handlePasswordSubmit(submitPassword)}>
                                <InputPassword
                                    control={passwordControl}
                                    label={t("profileScreen.currentPassword")}
                                    name="current_password"
                                    errors={passwordErrors.current_password}
                                    required={true}
                                />
                                <InputPassword
                                    control={passwordControl}
                                    label={t("profileScreen.newPassword")}
                                    name="new_password"
                                    errors={passwordErrors.new_password}
                                    required={true}
                                />
                                <InputPassword
                                    control={passwordControl}
                                    label={t("profileScreen.confirmPassword")}
                                    name="confirm_password"
                                    errors={passwordErrors.confirm_password}
                                    required={true}
                                    rules={{
                                        minLength: { value: 0, message: "" },
                                        pattern: { value: /^[\s\S]*$/, message: "" },
                                        validate: (value) =>
                                            value === newPassword || t("profileScreen.passwordsMismatch"),
                                    }}
                                />
                                <div className="d-flex justify-content-end gap-2 mt-3">
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => {
                                            setShowPasswordSection(false);
                                            resetPassword();
                                        }}
                                    >
                                        {t("profileScreen.cancel")}
                                    </button>
                                    <ButtonPrimary
                                        label={t("profileScreen.updatePassword")}
                                        type="submit"
                                    />
                                </div>
                            </form>
                        )}
                    </Card>

                    {app?.permissions?.["me"]?.includes("delete") && (
                        <Card title={t("profileScreen.dangerZone")} outline outlineColor="danger" className="mt-4">
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                                <div>
                                    <h6 className="fw-bold text-danger mb-1">{t("profileScreen.deleteAccountTitle")}</h6>
                                    <p className="text-muted small mb-0">
                                        {t("profileScreen.deleteAccountDesc")}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={() => setDeleteModalOpen(true)}
                                >
                                    <i className="bi bi-trash me-1"></i> {t("profileScreen.deleteAccountBtn")}
                                </button>
                            </div>
                        </Card>
                    )}
                </div>
            </div>

            <Modal
                show={deleteModalOpen}
                onClose={closeDeleteModal}
                title={t("profileScreen.deleteModalTitle")}
                size="md"
                footer={
                    <>
                        <ButtonSecondary label={t("profileScreen.cancel")} onClick={closeDeleteModal} />
                        <button
                            type="submit"
                            form="delete-account-form"
                            className="btn btn-danger d-flex align-items-center gap-1 shadow-sm"
                        >
                            <i className="bi bi-trash-fill"></i>
                            <span>{t("profileScreen.confirmDeleteBtn")}</span>
                        </button>
                    </>
                }
            >
                <form id="delete-account-form" onSubmit={handleDeleteSubmit(submitDeleteAccount)}>
                    <div className="text-center mb-3">
                        <i className="bi bi-exclamation-triangle-fill text-danger" style={{ fontSize: "2.5rem" }}></i>
                        <p className="text-muted mt-2 mb-0">
                            {t("profileScreen.deleteModalDesc")}
                        </p>
                    </div>
                    <InputPassword
                        control={deleteControl}
                        label={t("profileScreen.currentPassword")}
                        name="user_password"
                        errors={deleteErrors.user_password}
                        required={true}
                        rules={{
                            minLength: { value: 0, message: "" },
                            pattern: { value: /^[\s\S]*$/, message: "" },
                        }}
                    />
                </form>
            </Modal>
        </div>
    );
};

export default UserProfileScreen;