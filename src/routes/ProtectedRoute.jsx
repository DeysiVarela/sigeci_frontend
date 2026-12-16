import { useContext, useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { useFetch } from "../hooks/useFetch";
import { AppContext } from "../context/AppContext";

const ProtectedRoute = () => {
    const { t } = useTranslation();
    const [state, setState] = useState("checking");
    const api = useFetch()

    const { app, setApp } = useContext(AppContext);

    useEffect(() => {
        api.get("auth/me")
        .then(res =>{
            if (!res?.success) {
                setState("anonymous");
                return;
            }
            let permissions = {};
            res.data?.forEach(permission => {
                permissions[permission.profile_action_action] = permission.profile_action_permissions.split("|");
            });
            setApp((prev) => ({ ...prev, menu: res.data, permissions }));
            setState("authenticated"); // solo cuando el backend confirmó la sesión
        })
        .catch(err=>{
            console.log(err, "Error");
            setState("anonymous")
        })
    }, [app.profile]);

    if (state === "checking") {
        return <div className="p-4 text-center">{t("common.verifyingSession")}</div>;
    }
    return state === "authenticated" ? <Outlet/> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
