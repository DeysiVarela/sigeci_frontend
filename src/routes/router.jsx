import { createBrowserRouter } from "react-router";
import LoginScreen from "../pages/auth/LoginScreen";
import ForgotPasswordScreen from "../pages/auth/ForgotPasswordScreen";
import ResetPinScreen from "../pages/auth/ResetPinScreen";
import RegisterScreen from "../pages/auth/RegisterScreen";
import DashboardScreen from "../pages/dashboard/DashboardScreen";
import ComponentsScreen from "../pages/components/ComponentsScreen";
import Dashboard from "../theme/containers/Dashboard";
import ArticleScreen from "../pages/article/ArticleScreen";
import ArticleViewScreen from "../pages/article/ArticleViewScreen";
import ArticleFormScreen from "../pages/article/ArticleFormScreen";
import UserScreen from "../pages/users/UserScreen";
import UserFormScreen from "../pages/users/UserFormScreen";
import UserViewScreen from "../pages/users/UserViewScreen";
import UserProfileScreen from "../pages/users/UserProfileScreen";
import EventScreen from "../pages/event/EventScreen";
import EventDetailScreen from "../pages/event/EventDetailScreen";
import ApplicationScreen from "../pages/application/ApplicationScreen";
import Container from "../theme/containers/Container";
import RequirePermission from "./RequirePermission";
import ProtectedRoute from "./ProtectedRoute";

const router = createBrowserRouter([
    {
        path: "/login",
        element: <Container />,
        children: [
            {
                index: true,
                element: <LoginScreen />,
            }
        ]
    },
    {
        path: "/forgot-password",
        element: <Container />,
        children: [
            {
                index: true,
                element: <ForgotPasswordScreen />,
            }
        ]
    },
    {
        path: "/reset-pin",
        element: <Container />,
        children: [
            {
                index: true,
                element: <ResetPinScreen />,
            }
        ]
    },
    { path: "/register", element: <Container />, children: [{ index: true, element: <RegisterScreen /> }] },
    {
        path: "/",
        element: <ProtectedRoute />,
        children: [
            {
                element: <Dashboard />, children: [
                    { index: true, element: <ComponentsScreen /> },
                    { path: "/components", element: <ComponentsScreen /> },
                    { path: "/home", element: <DashboardScreen /> },
                    { path: "/dashboard/reviewer", element: <DashboardScreen defaultTab="reviewer" /> },
                    { path: "/article", element: <ArticleScreen /> },
                    { path: "/article/:id", element: <ArticleViewScreen /> },
                    {
                        element: <RequirePermission module="article" action="update" redirectTo="/article" />,
                        children: [{ path: "/article/edit/:id", element: <ArticleFormScreen /> }]
                    },
                    {
                        element: <RequirePermission module="article" action="create" redirectTo="/article" />,
                        children: [{ path: "/article/create", element: <ArticleFormScreen /> }]
                    },
                    {
                        element: <RequirePermission module="users" action="view" redirectTo="/home" />,
                        children: [
                            { path: "/users", element: <UserScreen /> },
                            { path: "/users/:id", element: <UserViewScreen /> },
                            // Editar exige ver usuarios: quien no tiene "users" (p. ej. AUTHOR) no entra; el perfil propio va en /profile.
                            { path: "/users/edit/:id", element: <UserFormScreen /> },
                        ]
                    },
                    {
                        element: <RequirePermission module="users" action="create" redirectTo="/home" />,
                        children: [{ path: "/users/create", element: <UserFormScreen /> }]
                    },
                    { path: "/profile", element: <UserProfileScreen /> },
                    { path: "/event", element: <EventScreen /> },
                    { path: "/event/:id", element: <EventDetailScreen /> },
                    { path: "/application", element: <ApplicationScreen /> },
                ]
            }
        ]
    }
]);

export default router;