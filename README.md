# Creador de Contratos Keynua por Rodrigo Manrique Morante
Aplicación web para crear y gestionar contratos digitales usando la API de Keynua.
---
## Tecnologías Utilizadas
**Backend:**
- Node.js v22
- Express v4
- TypeScript v5
- Axios (Cliente HTTP)
**Frontend:**
- React 18
- TypeScript 5
- Vite 5
- Axios (Cliente HTTP)
**API:**
- Keynua Contracts API v1
---
## Configuración Inicial - Archivo .env

Antes de ejecutar el proyecto, debes crear un archivo .env en la carpeta backend con las credenciales de Keynua:

1. **En la carpeta backend crea el archivo .env**
   
   - Copia el archivo de ejemplo: `_env.example` 
   - Renómbralo a `.env`
   - O crea uno nuevo con el siguiente contenido:

2. **Configura las credenciales**
   ```env
   # Puerto del servidor backend
   PORT=3001

   # Credenciales de Keynua API
   # IMPORTANTE: Usa los valores "Secret", NO los "ID"
   # Obtén estos valores desde tu cuenta de Keynua en el entorno de pruebas
   KEYNUA_API_KEY=tu_api_key_aqui
   KEYNUA_AUTH_TOKEN=tu_token_de_autorizacion_aqui

   # URL del API de Keynua (entorno de pruebas)
   KEYNUA_API_URL=https://api.stg.keynua.com

   # Origin permitido para CORS
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Reemplaza las credenciales**
   - Sustituye `tu_api_key_aqui` con tu API Key real de Keynua
   - Sustituye `tu_token_de_autorizacion_aqui` con tu Auth Token real
   - **⚠️ IMPORTANTE:** Usa los valores "Secret", NO los "ID"

---
## Inicio Rápido - Dos Formas de Ejecutar
### Opción 1: Ejecutar en Windows (con CMD)
**Requisitos:**
- Node.js v22+ instalado ([Descargar aquí](https://nodejs.org/))
- Windows 10/11
#### Pasos:
1. **Abrir CMD en la carpeta del proyecto**
   - Abre la carpeta del proyecto en el Explorador de Archivos
   - Haz clic en la barra de direcciones 
   - Escribe `cmd` y presiona Enter
   (O abre una ventana de CMD y navega hasta la carpeta del proyecto usando cd ruta/del/proyecto)
2. **Ejecutar el Backend**
   ```cmd
   cd backend
   npm install
   npm run dev
   ```
   
   **Espera a ver:** `[INFO] Server started { port: 3001 }`
   
   **⚠️ NO cierres esta ventana**
3. **Abrir una segunda ventana CMD**
   - Repite el paso 1 para abrir otro CMD en la carpeta del proyecto.
4. **Ejecutar el Frontend**
   ```cmd
   cd frontend
   npm install
   npm run dev
   ```
   
   **Espera a ver:** `Local: http://localhost:3000/`
   
   **⚠️ NO cierres esta ventana**
5. **Abrir la Aplicación**
   
   Abre tu navegador y ve a: **http://localhost:3000**
#### Para Detener:
- En cada ventana CMD presiona `Ctrl + C`
- Cierra las ventanas
---
### Opción 2: Ejecutar con Docker (Recomendado para Windows/Linux/Mac)
**Requisitos:**
- Docker Desktop instalado ([Descargar aquí](https://www.docker.com/products/docker-desktop/))
- Docker Desktop debe estar ejecutándose
#### Pasos:
1. **Abrir Terminal en la carpeta del proyecto**
   
   **Windows:**
   - Abre la carpeta del proyecto en el Explorador de Archivos
   - Haz clic en la barra de direcciones
   - Escribe `cmd` y presiona Enter
   (O abre una ventana de CMD y navega hasta la carpeta del proyecto usando cd ruta/del/proyecto)
   
   **Mac/Linux:**
   - Abre Terminal
   - Navega a la carpeta: `cd /ruta/del/proyecto`
2. **Ejecutar Docker Compose**
   ```bash
   docker-compose up --build
   ```
   
   **Espera a ver:**
   ```
   backend_1   | [INFO] Server started { port: 3001 }
   frontend_1  | Local: http://localhost:3000/
   ```
3. **Abrir la Aplicación**
   
   Abre tu navegador y ve a: **http://localhost:3000**
#### Para Detener:
- Presiona `Ctrl + C` en la terminal
- Para limpiar los contenedores: `docker-compose down`
---
## URLs de Acceso
Una vez ejecutado el proyecto, puedes acceder a:
- **Aplicación Frontend:** http://localhost:3000
- **API Backend:** http://localhost:3001
- **Health Check:** http://localhost:3001/api/health
---
## Características de la Aplicación
1. **Crear Contratos:** Formulario intuitivo para crear contratos digitales
2. **Cargar Documentos:** Sube archivos PDF (hasta 4.5MB)
3. **Gestionar Firmantes:** Añade múltiples firmantes con email
4. **Ver Detalles:** Visualiza información completa del contrato creado
---
## Notas
- **Ambiente de pruebas:** Límite de 10 contratos máximo o segun las transacciones pendientes en la cuenta de Keynua.
- **Formato soportado:** Solo archivos PDF
- **Tamaño máximo:** 4.5MB por documento
- **Template:** Se usa keynua-peru-default automáticamente
- **Credenciales:** Deben configurarse en el archivo .env