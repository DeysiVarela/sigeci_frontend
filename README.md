# SIGECI frontend

Frontend React con Vite, AdminLTE 4, Bootstrap 5 y React Router.

## Requisitos

- Node.js 20 o superior.
- npm 10 o superior.

## Instalación y desarrollo

```bash
npm install
npm run dev
```

La aplicación estará disponible en la URL que indique Vite, normalmente
`http://localhost:5173`.

## Configuración local

Copia `.env-example` a `.env` y configura la URL del backend y la clave
pública de reCAPTCHA v2:

```env
VITE_BACKEND_URL=http://localhost:8000
VITE_RECAPTCHA_SITE_KEY=tu-clave-publica
```

La clave secreta de reCAPTCHA debe permanecer en el backend. El frontend solo
usa la clave pública para renderizar el widget y envía el token junto con las
credenciales a `POST /api/auth/login`.

## Integración con el backend

El frontend consume los endpoints de autenticación JWT del backend para iniciar
sesión, solicitar el PIN de recuperación y restablecer la contraseña. Las
solicitudes autenticadas envían el encabezado
`Authorization: Bearer <access>`. El access token se renueva automáticamente
con el refresh token cuando el backend responde `401`.

En el backend deben instalarse las dependencias del archivo
`requirements.txt`, incluyendo `djangorestframework-simplejwt` y `PyJWT`. La
configuración de CORS debe permitir el origen del frontend
(`http://localhost:5173` en desarrollo).

## Rutas base

- `/login`: inicio de sesión.
- `/forgot-password`: recuperación de contraseña.
- `/reset-pin`: restablecimiento con PIN.
- `/home`: dashboard.
- `/article`: artículos.
- `/users`: usuarios.

Las rutas se administran con React Router y la navegación ocurre sin recargar
la aplicación. Las rutas no reconocidas muestran una vista 404 controlada.

## Compilación y previsualización

```bash
npm run lint
npm run build
npm run preview
```

La navegación se administra con React Router y la configuración específica del
entorno se gestiona mediante variables Vite. No se incluyen secretos ni
credenciales en el código del cliente.

## Pruebas funcionales con Playwright

Las pruebas E2E usan Chromium contra el frontend y el backend local. Requieren
un usuario de pruebas con permisos para crear, actualizar, consultar y eliminar
eventos, además de tópicos activos en la base de datos. No las ejecutes contra
producción: los eventos creados por la prueba se eliminan al terminar.

1. Instala Chromium una vez:

   ```powershell
   npx playwright install chromium
   ```

2. Copia `.env.e2e.example` a `.env.e2e` y completa el correo y la contraseña de
   un usuario local de pruebas. `.env.e2e` y el estado autenticado de Playwright
   están excluidos de Git.
3. Inicia el backend con una base de datos de desarrollo/pruebas. En otra
   terminal inicia el frontend y captura una sesión E2E:

   ```powershell
   npm run dev
   ```

   ```powershell
   npm run test:e2e:auth
   ```

   El navegador se abre para completar reCAPTCHA y, si aplica, seleccionar el
   perfil. El estado se guarda localmente en `playwright/.auth/admin.json`;
   vuelve a ejecutar este paso si la sesión expira.
4. Ejecuta las pruebas:

   ```powershell
   npm test
   ```

   Las pruebas públicas verifican acceso protegido y validación del login. Las
   pruebas autenticadas crean/actualizan/eliminan un evento y comprueban en el
   endpoint y la interfaz la agenda por fecha. Para grabar el recorrido:

   ```powershell
   npm run test:e2e:video
   ```

   El reporte HTML queda en `playwright-report/` y los videos/capturas en
   `test-results/`. Para abrir el reporte usa `npx playwright show-report`.

La creación de agenda requiere que existan tópicos activos. Las fechas de prueba
se generan dinámicamente con inicio entre lunes y viernes y un rango inclusivo de
tres días.
