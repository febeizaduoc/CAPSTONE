
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine
from . import models
from .routers import users, auth
from .routers import productos, categorias, variacion_producto, inventario_sucursal, sucursales, payments, chatbot


models.Base.metadata.create_all(bind=engine)
app = FastAPI(title="Bckshop API")

# Configuración de CORS para permitir peticiones desde tu frontend
origins = [
    "http://localhost:5173",  # URL de desarrollo de Vite/React
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir los routers en la aplicación

app.include_router(users.router)
app.include_router(auth.router)
app.include_router(productos.router)
app.include_router(variacion_producto.router)
app.include_router(inventario_sucursal.router)
app.include_router(sucursales.router)
app.include_router(categorias.router)
app.include_router(payments.router)
app.include_router(chatbot.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the Shop API"}

