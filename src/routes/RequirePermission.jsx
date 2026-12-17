import { useContext } from "react";
import { Navigate, Outlet } from "react-router";
import { AppContext } from "../context/AppContext";

// Protege rutas de escritura: si el perfil activo no tiene el permiso, redirige a la ruta indicada.
const RequirePermission = ({ module, action, redirectTo }) => {
    const { app } = useContext(AppContext);

    return app?.permissions?.[module]?.includes(action)
        ? <Outlet />
        : <Navigate to={redirectTo} replace />;
};

export default RequirePermission;
