# FreeWorks

Aplicación para gestionar proyectos, entregables y comentarios de clientes.

## Ejecución local en PowerShell

Con Python y Node.js instalados, inicia Django desde la raíz del repositorio.

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r backend/requirements.txt
.venv\Scripts\python backend/manage.py migrate
.venv\Scripts\python backend/manage.py runserver
```

En otra terminal, inicia Angular desde la raíz.

```powershell
cd frontend
npm ci
npm start
```

Abre http://localhost:4200. Para detener los servidores, pulsa Ctrl+C en ambas terminales.

## Ejecución con Docker Compose

Con Docker Desktop en ejecución y el puerto 4200 libre, ejecuta desde la raíz

```powershell
docker compose up --build -d
```

Abre http://localhost:4200. Django aplica las migraciones al iniciar y guarda los proyectos en un volumen SQLite independiente de `backend/db.sqlite3`.

Para detener y eliminar los contenedores conservando los datos, ejecuta

```powershell
docker compose down
```

El siguiente inicio reutiliza el volumen. Evita añadir `-v` al detener los contenedores, porque elimina el volumen.
