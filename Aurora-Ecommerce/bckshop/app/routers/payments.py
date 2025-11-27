import mercadopago
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from .. import schemas
from ..database import get_db
from ..config import settings

router = APIRouter(
    prefix="/payments",
    tags=["payments"],
)

# 1. Inicializar el SDK de Mercado Pago con tu Access Token
sdk = mercadopago.SDK(settings.mercadopago_access_token)

@router.post("/create_preference")
async def create_preference(cart_items: list[schemas.CartItem], db: Session = Depends(get_db)):
    # En un caso real, aquí crearías un Pedido en tu BD con estado "pending"
    # y le pasarías el ID de ese pedido a Mercado Pago.
    # order = crud.create_order(db, items=cart_items, status="pending")
    # external_reference = str(order.id)

    items_for_preference = []
    for item in cart_items:
        items_for_preference.append({
            "title": item.nombre,
            "quantity": item.quantity,
            "unit_price": int(item.precio_base),
            "currency_id": "CLP",  # Moneda Chilena
        })

    # 2. Crear el objeto de preferencia de pago
    preference_data = {
        "items": items_for_preference,
        "back_urls": {
            "success": "http://localhost:5173/payment/success",
            "pending": "http://localhost:5173/payment/pending",
            "failure": "http://localhost:5173/payment/failure"
        },
        # "auto_return": "approved",
        # "external_reference": external_reference, # Para asociar el pago a tu pedido
        # "notification_url": "https://tu-backend.com/payments/webhook", # URL para webhooks
    }
    try:
        # 3. Enviar la preferencia a Mercado Pago
        preference_response = sdk.preference().create(preference_data)

        # El SDK devuelve un diccionario. Debemos verificar el 'status' de la respuesta.
        # Un 'status' 201 significa que se creó correctamente.
        if preference_response.get("status") == 201:
            preference = preference_response["response"]
            # 4. Devolver la URL de pago al frontend
            return {"init_point": preference["init_point"]}
        else:
            # Si el status no es 201, hubo un error. Imprimimos la respuesta completa
            # de Mercado Pago para poder depurar el problema.
            print("Error al crear preferencia en Mercado Pago:", preference_response)
            error_message = preference_response.get("response", {}).get("message", "Error desconocido de Mercado Pago")
            raise HTTPException(status_code=400, detail=error_message)
            
    except Exception as e:
        # Este 'except' atrapará errores de red o si la respuesta de Mercado Pago
        # no tiene la estructura esperada (ej. no tiene la clave 'status').
        print(f"Error inesperado al conectar con Mercado Pago: {e}")
        raise HTTPException(status_code=500, detail="Error interno al procesar el pago.")

