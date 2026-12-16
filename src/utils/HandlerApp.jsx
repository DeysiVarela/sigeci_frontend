import { useContext } from "react";
import Swal from "sweetalert2";
import { LoaderContext } from "../context/LoaderContext";
import i18n from "../config/i18n";


const HandlerApp = ()=>{

    const {setLoader: setLoaderContext} = useContext(LoaderContext)

    const setLoader = (state) => {
        setLoaderContext(state)
    };

    const showError = (message = i18n.t("common.unexpectedError")) => {
        return Swal.fire({
            text: message,
            icon: "error",
            confirmButtonText: i18n.t("common.accept")
        });
    };

    const showOk = (message = i18n.t("common.operationSuccess")) => {
        return Swal.fire({
            text: message,
            icon: "success",
            confirmButtonText: i18n.t("common.accept")
        });
    };

    return {
        setLoader,
        showError,
        showOk
    }
}

export default HandlerApp;