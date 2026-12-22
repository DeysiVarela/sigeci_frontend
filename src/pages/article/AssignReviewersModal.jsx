import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/modals/Modal";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";

// Modal para que el Administrador asigne o edite exactamente 3 jurados (manual o aleatoriamente).
const AssignReviewersModal = ({
    show,
    onClose,
    articleId,
    articleAttachedId,
    articleAttachedVersion,
    authorId,
    initialReviewerIds = [],
    isEdit = false,
    onAssigned,
}) => {
    const { t } = useTranslation();
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [reviewers, setReviewers] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);

    const canPickManually = articleAttachedVersion === "1.0" || isEdit;

    useEffect(() => {
        if (!show) return;
        setSelectedIds(
            Array.isArray(initialReviewerIds)
                ? initialReviewerIds.map((uid) => Number(uid))
                : []
        );
        if (!canPickManually) return;

        handlerApp.setLoader(true);
        api.get("users?profile=2&active=true")
            .then((res) => {
                if (res.success && Array.isArray(res.data)) {
                    setReviewers(
                        res.data.filter((user) => Number(user.user_id) !== Number(authorId))
                    );
                } else {
                    setReviewers([]);
                    handlerApp.showError(t("assignReviewers.loadError"));
                }
            })
            .catch(() => {
                setReviewers([]);
                handlerApp.showError(t("assignReviewers.loadError"));
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    }, [show, canPickManually, authorId]);

    const toggleReviewer = (userId) => {
        setSelectedIds((prev) => {
            if (prev.includes(userId)) {
                return prev.filter((id) => id !== userId);
            }
            if (prev.length >= 3) {
                return prev;
            }
            return [...prev, userId];
        });
    };

    const submitAssignment = (payload) => {
        handlerApp.setLoader(true);
        const request = isEdit
            ? api.put(`article/${articleId}/reviewers/update`, payload)
            : api.post(`article/${articleId}/reviewers/assign`, payload);

        request
            .then((res) => {
                if (res.success) {
                    handlerApp.showOk(
                        isEdit ? t("assignReviewers.updateSuccess") : t("assignReviewers.success")
                    );
                    onAssigned();
                    onClose();
                } else {
                    handlerApp.showError(res.message);
                }
            })
            .catch((error) => {
                handlerApp.showError(error?.message);
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    };

    const handleManualAssign = () => {
        submitAssignment({
            article_attached_id: articleAttachedId,
            ...(canPickManually ? { reviewer_ids: selectedIds } : {}),
        });
    };

    const handleRandomAssign = () => {
        submitAssignment({
            article_attached_id: articleAttachedId,
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={
                isEdit
                    ? t("assignReviewers.editTitle", { version: articleAttachedVersion })
                    : t("assignReviewers.title", { version: articleAttachedVersion })
            }
            size="md"
            footer={
                <>
                    <ButtonSecondary label={t("assignReviewers.cancel")} onClick={onClose} />
                    {canPickManually && (
                        <ButtonSecondary
                            label={t("assignReviewers.random")}
                            disabled={reviewers.length < 3}
                            onClick={handleRandomAssign}
                        />
                    )}
                    <ButtonPrimary
                        label={
                            isEdit
                                ? t("assignReviewers.saveEdit")
                                : canPickManually
                                  ? t("assignReviewers.submit")
                                  : t("assignReviewers.replicate")
                        }
                        disabled={canPickManually && selectedIds.length !== 3}
                        onClick={handleManualAssign}
                    />
                </>
            }
        >
            {canPickManually ? (
                <>
                    <p className="text-muted small mb-2">
                        {t("assignReviewers.description")}
                    </p>
                    <div className="small fw-semibold mb-2">
                        {t("assignReviewers.selectedCount", { count: selectedIds.length })}
                    </div>
                    {reviewers.length < 3 ? (
                        <div className="alert alert-warning mb-0" role="alert">
                            {t("assignReviewers.notEnough")}
                        </div>
                    ) : (
                        <div className="list-group" style={{ maxHeight: "320px", overflowY: "auto" }}>
                            {reviewers.map((reviewer) => {
                                const checked = selectedIds.includes(reviewer.user_id);
                                const disabled = !checked && selectedIds.length >= 3;
                                return (
                                    <label
                                        key={reviewer.user_id}
                                        className={`list-group-item d-flex align-items-center gap-2 ${
                                            checked ? "list-group-item-primary" : ""
                                        }`}
                                        style={{ cursor: disabled ? "not-allowed" : "pointer" }}
                                    >
                                        <input
                                            type="checkbox"
                                            className="form-check-input mt-0"
                                            checked={checked}
                                            disabled={disabled}
                                            onChange={() => toggleReviewer(reviewer.user_id)}
                                        />
                                        <div className="overflow-hidden">
                                            <div className="fw-semibold text-truncate">
                                                {`${reviewer.user_name} ${reviewer.user_lastname}`.trim()}
                                            </div>
                                            <small className="text-muted d-block text-truncate">
                                                {reviewer.user_email}
                                            </small>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </>
            ) : (
                <p className="text-muted small mb-0">
                    {t("assignReviewers.replicateDescription", { version: articleAttachedVersion })}
                </p>
            )}
        </Modal>
    );
};

export default AssignReviewersModal;
