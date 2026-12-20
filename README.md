# FreeWorks

Aplicación para gestionar proyectos, entregables y comentarios de clientes.

## Backend local (PowerShell)

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r backend/requirements.txt
.venv\Scripts\python backend/manage.py migrate
.venv\Scripts\python backend/manage.py runserver
```

## Frontend local (otra terminal)

```powershell
cd frontend
npm ci
npm start
```

Abre http://localhost:4200 para comprobar la conexión con Django.
