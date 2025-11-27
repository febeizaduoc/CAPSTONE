# Bckshop API

API para la gestión de una tienda, incluyendo productos, categorías, sucursales e inventario.

## Requisitos

- Python 3.10+
- PostgreSQL (u otra base de datos compatible con SQLAlchemy)

## Configuración del Proyecto

1.  **Clonar el repositorio:**
    ```bash
    git clone <URL-del-repositorio>
    cd bckshop
    ```

2.  **Crear y activar un entorno virtual:**
    ```bash
    python -m venv venv
    source venv/bin/activate
    # En Windows usar: venv\Scripts\activate
    ```

3.  **Instalar dependencias:**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Configurar las variables de entorno:**
    Crea un archivo `.env` en la raíz del proyecto con el siguiente contenido, reemplazando los valores con tus credenciales de base de datos:

    ```env
    # Ejemplo para PostgreSQL
    DATABASE_URL="postgresql://user:password@host:port/database"
    ```

## Ejecución de la Aplicación

Para iniciar el servidor de desarrollo, utiliza Uvicorn:

```bash
uvicorn app.main:app --reload
```

El servidor estará disponible en `http://127.0.0.1:8000`.

## Documentación de la API

Una vez que la aplicación esté en funcionamiento, puedes acceder a la documentación interactiva de la API (generada por Swagger UI) en:

[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

También puedes encontrar la documentación alternativa (ReDoc) en:

[http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
