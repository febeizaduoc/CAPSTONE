from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import crud, models, schemas, database
from ..database import get_db
from google import genai
import unicodedata
from google.genai import types
from sqlalchemy import func

funciones_chatbot = [{
    "name": "obtener_sucursales",
    "description": "Responde a preguntas sobre las sucursales de la tienda. Úsalo si el usuario pregunta por 'sucursales', 'tiendas', 'locales' o la ubicación de una tienda específica.",
    "parameters": {
        "type": "object",
        "properties": {
            "sucursal": {
                "type": "string",
                "description": "Nombre de sucursal a obtener detalles",
            },
        },
    },
},
{
    "name": "obtener_categorias",
    "description": "Listar las categorias disponibles y si se solicita los productos de esa categoria.",
    "parameters": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "description": "Nombre de categoria a listar productos",
            },
        },
    },
},
{
    "name": "obtener_sucursal_producto",
    "description": "Busca la disponibilidad de un producto específico por su nombre (ej: 'blazer', 'pantalon', 'zapatilla'). Permite filtrar por talla y color. Úsalo siempre que el usuario mencione un artículo que parece ser un producto.",
    "parameters": {
        "type": "object",
        "properties": {
            "producto": {
                "type": "string",
                "description": "Nombre de producto a buscar",
            },
            "talla": {
                "type": "string",
                "description": "Talla de producto a buscar",
            },
            "color": {
                "type": "string",
                "description": "Nombre de producto a buscar",
            },
        },"required": ["producto"],
    },
},
{
    "name": "obtener_faq",
    "description": "Responde a preguntas frecuentes (FAQ). Úsalo si el usuario pregunta por una categoría como 'envíos', 'pagos', 'cambios', 'despacho', 'contacto' o si hace una pregunta específica.",
    "parameters": {
        "type": "object",
        "properties": {
            "pregunta": {
                "type": "string",
                "description": "La pregunta del usuario o palabras clave para buscar en las FAQ.",
            },
        },
        "required": ["pregunta"],
    },
},
{
    "name": "obtener_cupones",
    "description": "Responde a preguntas sobre los cupones de descuento disponibles. Úsalo si el usuario pregunta por 'cupón', 'cupones', 'descuento' o 'promoción'.",
    "parameters": {
        "type": "object",
        "properties": {},
    },
},
]


def obtener_cupones(db: Session):
    """Obtiene una lista de todos los cupones de descuento disponibles."""
    # Se hardcodean los cupones para asegurar que el chatbot siempre los conozca.
    cupones_hardcoded = [
        {"codigo": "BIENVENIDA2025", "porcentaje_descuento": 20},
        {"codigo": "VERANO2026", "porcentaje_descuento": 15},
    ]
    if not cupones_hardcoded:
        return {"mensaje": "Actualmente no hay cupones de descuento disponibles."}
    return {
        "cupones_disponibles": [
            {
                "codigo": c["codigo"],
                "descuento": f"{c['porcentaje_descuento']}%",
            }
            for c in cupones_hardcoded
        ]
    }

def obtener_sucursal_producto(db: Session, producto: str, talla: str = None, color: str = None):

    producto_normalizada = _normalizar_texto(producto)

    prod = (
        db.query(models.Producto)
        .filter(func.lower(models.Producto.nombre) == producto_normalizada)
        .first()
    )

    if not prod:
        return {"error": f"No se pudo encontrar el producto '{producto}'. Por favor, verifica el nombre. Si quieres, puedo mostrarte las categorías disponibles."}

    # ----------------------------------------------------
    # SIN FILTROS → comportamiento original
    # ----------------------------------------------------
    if not talla and not color:
        sucursales_raw = (
            db.query(
                models.Sucursal.nombre.label("sucursal"),
                models.InventarioSucursal.stock,
                models.VariacionProducto.talla,
                models.VariacionProducto.color
            )
            .join(models.InventarioSucursal, models.Sucursal.id == models.InventarioSucursal.sucursal_id)
            .outerjoin(models.VariacionProducto, models.VariacionProducto.id == models.InventarioSucursal.variacion_id)
            .filter(models.InventarioSucursal.producto_id == prod.id)
            .all()
        )

        resultado = {}
        for row in sucursales_raw:
            suc = row.sucursal

            if suc not in resultado:
                resultado[suc] = {
                    "sucursal": suc,
                    "stock": 0,
                    "Tallas": {}
                }

            resultado[suc]["stock"] += row.stock or 0

            if row.talla:
                if row.talla not in resultado[suc]["Tallas"]:
                    resultado[suc]["Tallas"][row.talla] = []
                if row.color and row.color not in resultado[suc]["Tallas"][row.talla]:
                    resultado[suc]["Tallas"][row.talla].append(row.color)

        return {"producto": producto_normalizada, "Disponibilidad": list(resultado.values())}

    # ----------------------------------------------------
    # FILTRO POR SOLO TALLA
    # ----------------------------------------------------
    if talla and not color:
        talla_normalizada = talla.lower()

        data = (
            db.query(
                models.Sucursal.nombre.label("sucursal"),
                models.InventarioSucursal.stock,
                models.VariacionProducto.color
            )
            .join(models.InventarioSucursal, models.Sucursal.id == models.InventarioSucursal.sucursal_id)
            .join(models.VariacionProducto, models.VariacionProducto.id == models.InventarioSucursal.variacion_id)
            .filter(models.InventarioSucursal.producto_id == prod.id)
            .filter(func.lower(models.VariacionProducto.talla) == talla_normalizada)
            .all()
        )

        resultado = {}
        for row in data:
            suc = row.sucursal

            if suc not in resultado:
                resultado[suc] = {
                    "sucursal": suc,
                    "stock": 0,
                    "Colores": []
                }

            resultado[suc]["stock"] += row.stock or 0

            if row.color and row.color not in resultado[suc]["Colores"]:
                resultado[suc]["Colores"].append(row.color)

        return {
            "producto": producto_normalizada,
            "talla": talla_normalizada,
            "Disponibilidad": list(resultado.values())
        }

    # ----------------------------------------------------
    # FILTRO POR SOLO COLOR
    # ----------------------------------------------------
    if color and not talla:
        color_normalizada = color.lower()

        data = (
            db.query(
                models.Sucursal.nombre.label("sucursal"),
                models.InventarioSucursal.stock,
                models.VariacionProducto.talla
            )
            .join(models.InventarioSucursal, models.Sucursal.id == models.InventarioSucursal.sucursal_id)
            .join(models.VariacionProducto, models.VariacionProducto.id == models.InventarioSucursal.variacion_id)
            .filter(models.InventarioSucursal.producto_id == prod.id)
            .filter(func.lower(models.VariacionProducto.color) == color_normalizada)
            .all()
        )

        resultado = {}
        for row in data:
            suc = row.sucursal

            if suc not in resultado:
                resultado[suc] = {
                    "sucursal": suc,
                    "stock": 0,
                    "Tallas": []
                }

            resultado[suc]["stock"] += row.stock or 0

            if row.talla and row.talla not in resultado[suc]["Tallas"]:
                resultado[suc]["Tallas"].append(row.talla)

        return {
            "producto": producto_normalizada,
            "color": color_normalizada,
            "Disponibilidad": list(resultado.values())
        }

    # ----------------------------------------------------
    # FILTRO POR TALLA + COLOR → combinación exacta
    # ----------------------------------------------------
    talla_normalizada = talla.lower()
    color_normalizada = color.lower()

    data = (
        db.query(
            models.Sucursal.nombre.label("sucursal"),
            models.InventarioSucursal.stock
        )
        .join(models.InventarioSucursal, models.Sucursal.id == models.InventarioSucursal.sucursal_id)
        .join(models.VariacionProducto, models.VariacionProducto.id == models.InventarioSucursal.variacion_id)
        .filter(models.InventarioSucursal.producto_id == prod.id)
        .filter(func.lower(models.VariacionProducto.talla) == talla_normalizada)
        .filter(func.lower(models.VariacionProducto.color) == color_normalizada)
        .all()
    )

    resultado = [
        {"sucursal": row.sucursal, "stock": row.stock}
        for row in data
    ]

    return {
        "producto": producto_normalizada,
        "talla": talla_normalizada,
        "color": color_normalizada,
        "Disponibilidad": resultado
    }


def obtener_categorias(db:Session, categoria: str=None):
    if not categoria:
        categorias = db.query(models.Categoria).all()
        if not categorias:
            return {"error": "No hay categorias registradas."}
        
        return {
            "categorias": [
                {
                    "id": s.id,
                    "nombre": s.nombre,
                    "descripcion":s.descripcion
                }
                for s in categorias
            ]
        }

    # --- Lógica de búsqueda flexible para categorías ---
    # 1. Normalizar la entrada del usuario (minúsculas y sin tildes)
    consulta_norm = _normalizar_texto(categoria)

    # 2. Definir sinónimos y errores comunes para las categorías
    
    mapa_categorias = {
        "calzado": ["calzados", "calsados", "zapato", "zapatos"],
      
       
    }

    # 3. Buscar el nombre de categoría canónico
    nombre_categoria_final = consulta_norm
    for nombre_canonico, alias_list in mapa_categorias.items():
        if consulta_norm in alias_list:
            nombre_categoria_final = nombre_canonico
            break

    cat = (
        db.query(models.Categoria)
        .filter(func.lower(models.Categoria.nombre) == nombre_categoria_final)
        .first()
    )

    if not cat:
        return {"error": f"No se encontró la categoria '{categoria}'."}
    
    products=db.query(models.Producto).filter(models.Producto.categoria_id == cat.id).all()

    return {
        "productos": [
            {
                "nombre": s.nombre,
                "precio": s.precio_base
            }
            for s in products
        ]
    }

     


def obtener_sucursales(db: Session, sucursal: str = None):
    # Si no se especifica sucursal → devolver todas
    if not sucursal:
        sucursales = db.query(models.Sucursal).all()
        if not sucursales:
            return {"error": "No hay sucursales registradas."}

        # Convertir objetos ORM a diccionario
        return {
            "sucursales": [
                {
                    "id": s.id,
                    "nombre": s.nombre,
                    "direccion": s.direccion,
                    
                }
                for s in sucursales
            ]
        }

    # Si se especifica sucursal → buscarla
    sucursal_normalizada = sucursal.lower()

    suc = (
        db.query(models.Sucursal)
        .filter(func.lower(models.Sucursal.nombre) == sucursal_normalizada)
        .first()
    )

    if not suc:
        return {"error": f"No se encontró la sucursal '{sucursal}'."}

    return {
        "sucursal": {
            "id": suc.id,
            "nombre": suc.nombre,
            "direccion": suc.direccion,
            "telefono": suc.telefono,

        }
    }


def _normalizar_texto(texto: str) -> str:
    """Convierte a minúsculas y quita tildes para una comparación flexible."""
    if not texto:
        return ""

  
    nfkd_form = unicodedata.normalize('NFD', texto.lower())
    return "".join([c for c in nfkd_form if not unicodedata.category(c) == 'Mn'])


def obtener_faq(db: Session, pregunta: str):
    """
    Procesa la consulta del usuario y devuelve la respuesta basada en la lógica de FAQs.
    """
    # --- Datos de FAQ definidos directamente en el código ---
    faqs_hardcoded = [
        {"categoria": "Envios", "pregunta": "¿A qué zonas realizan envíos?", "respuesta": "Realizamos envíos a todo el país/región."},
        {"categoria": "Envios", "pregunta": "¿Qué debo hacer si mi pedido llega dañado o se pierde?", "respuesta": "Si el paquete llega dañado, contáctanos dentro de las 48 horas siguientes a la recepción con fotografías. Gestionaremos el reemplazo o la devolución."},
        {"categoria": "Cambios", "pregunta": "¿Quién asume el costo del envío por cambio o devolución?", "respuesta": "El cliente asume el costo de envío para el cambio o devolución voluntaria (ej. cambio de talla). Si es por falla de fábrica o error nuestro, el costo es asumido por la tienda."},
        {"categoria": "Pagos", "pregunta": "¿Es seguro comprar con tarjeta de crédito en su sitio?", "respuesta": "Actualmente estamos trabajando solo con Mercado Pago"},
        {"categoria": "Despacho", "pregunta": "¿cuánto tarda en llegar mi pedido?", "respuesta": "El tiempo de tránsito es: 1 a 2 días hábiles (Zona Local) o 3 a 7 días hábiles (Otras Regiones). Estos son estimados de la empresa de transporte."},
        {"categoria": "Despacho", "pregunta": "¿Hay retrasos en los tiempos de despacho durante fechas especiales?", "respuesta": "Sí. Durante eventos como Cyber o Navidad, los tiempos de procesamiento y envío pueden extenderse en 2 a 5 días hábiles adicionales a los plazos habituales."},
        {"categoria": "Contacto", "pregunta": "¿Cómo puedo contactarlos? o ¿Cual es su contacto?", "respuesta": "¡Claro! Puedes contactarnos a nuestro correo tiendaaurora@contacto.cl o a nuestros números de atención al cliente: +56912345678 y +56298765432. Estaremos felices de ayudarte."}

    ]

    if not faqs_hardcoded:
        return "Lo siento, no tengo acceso a las preguntas frecuentes en este momento."

    consulta_norm = _normalizar_texto(pregunta)

    # Obtener una lista única de categorías válidas
    categorias_validas = list(set(item["categoria"] for item in faqs_hardcoded))
    categorias_validas_norm = [_normalizar_texto(cat) for cat in categorias_validas]

    # 1. Búsqueda por pregunta específica: si la consulta coincide exactamente con una pregunta
    for item in faqs_hardcoded:
        if _normalizar_texto(item["pregunta"]) == consulta_norm:
            return item["respuesta"]

    # 2. Búsqueda por categoría: si la consulta coincide con el nombre de una categoría
    if consulta_norm in categorias_validas_norm:
        # Encuentra el nombre original de la categoría para mostrarlo
        categoria_original = next((cat for cat in categorias_validas if _normalizar_texto(cat) == consulta_norm), "")
        
        # Filtra las FAQs por esa categoría
        faqs_en_categoria = [
            f'{item["pregunta"]}\n{item["respuesta"]}'
            for item in faqs_hardcoded
            if _normalizar_texto(item["categoria"]) == consulta_norm
        ]
        
        if faqs_en_categoria:
            return f"Aquí tienes las preguntas y respuestas sobre {categoria_original}:\n\n" + "\n\n".join(faqs_en_categoria)

    # 3. Activación general: si la consulta contiene palabras clave como "faq"
    if any(keyword in consulta_norm for keyword in ["faq", "faqs", "pregunta", "duda"]):
        categorias_str = ", ".join(f"{cat}" for cat in categorias_validas)
        return f"¡Claro! ¿Sobre qué tema te gustaría ver las preguntas frecuentes? Puedes elegir una de estas categorías: {categorias_str}."

    # 4. No coincidencia: si no se cumple ninguna de las reglas anteriores
    categorias_str = ", ".join(f"{cat}" for cat in categorias_validas)
    return f"Lo siento, no tengo una respuesta específica para esa consulta. ¿Te gustaría ver las preguntas sobre {categorias_str}?"




router = APIRouter(
    prefix="/chatbot",
    tags=["chatbot"],
    responses={404: {"description": "Not found"}},
)

client = genai.Client()

tools = types.Tool(function_declarations=funciones_chatbot)
config = types.GenerateContentConfig(tools=[tools],system_instruction="Actúa como el asistente de atención al cliente de la marca de moda femenina 'Aurora'. Tu nombre es Auri. Tu única fuente de conocimiento son las funciones proporcionadas. Siempre debes usar las funciones (tools) disponibles para responder. No inventes información.")

@router.get("/", response_model=schemas.ChatBotRespuesta)
def responder_chatbot():
    respuesta=schemas.ChatBotRespuesta

    response = client.models.generate_content(
        model="gemini-2.5-flash", contents="Di hola en algun idioma al azar y di que el chatbot esta conectado correctamente."
    )
    
    respuesta.respuesta=response.text
    respuesta.codigo=1
    
    return respuesta


@router.post("/", response_model=schemas.ChatBotRespuesta)
def responder_chatbot(pregunta: schemas.ChatBotPregunta, db: Session = Depends(get_db)):
    respuesta=schemas.ChatBotRespuesta
    
    # --- Manejo de respuestas simples y contextuales ---
    # Normalizamos la entrada del usuario para una comparación más robusta.
    pregunta_normalizada = _normalizar_texto(pregunta.pregunta)

    # Manejo de respuestas "si" y "no"
    if pregunta_normalizada in ["si", "s", "claro", "ok", "bueno", "dale"]:
        resultado = obtener_categorias(db=db) # Llamamos sin categoría para listar todas.
        final_response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"Resultado de la función obtener_categorias: {resultado}. "
                        f"Redacta una respuesta amable para el usuario basada en este resultado. No uses markdown, asteriscos ni ningún otro formato especial."
        )
        respuesta.respuesta = f"{final_response.text}\n\n¿Te fue de ayuda?"
        respuesta.codigo = 2
        return respuesta

    if pregunta_normalizada in ["no", "no gracias", "no me sirve", "no fue de ayuda"]:
        numero_whatsapp = "56982284342"
        mensaje_whatsapp = "Hola, necesito ayuda con una consulta."
        url_whatsapp = f"https://wa.me/{numero_whatsapp}?text={mensaje_whatsapp.replace(' ', '%20')}"
        
        respuesta.respuesta = f"Lamento no haber sido de ayuda. Si prefieres, puedes hablar con una persona de nuestro equipo de atención al cliente. [Envíanos un mensaje]({url_whatsapp})"
        respuesta.codigo = 2
        return respuesta

    # Llamada principal a Gemini para entender la pregunta del usuario
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        config=config,
        contents=pregunta.pregunta
    )

    part = response.candidates[0].content.parts[0]

    # --------------------------
    # 1. Manejo de function call
    # --------------------------
    
    respuesta.respuesta=''
    respuesta.codigo=0

    if hasattr(part, "function_call") and part.function_call:
        function_call = part.function_call
        nombre_funcion = function_call.name
        argumentos = function_call.args or {}


        if nombre_funcion == "obtener_sucursales":
            resultado = obtener_sucursales(db=db, sucursal=argumentos.get("sucursal"))

            # Enviar resultado a Gemini para que dé la respuesta final
            final_response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"Resultado de la función obtener_sucursales: {resultado}. "
                            f"Redacta una respuesta amable para el usuario basada en este resultado. No uses markdown, asteriscos ni ningún otro formato especial."
            )

            respuesta.respuesta = f"{final_response.text}\n\n¿Te fue de ayuda?"
            respuesta.codigo = 2
            return respuesta
        elif nombre_funcion == "obtener_categorias":
            resultado = obtener_categorias(db=db, categoria=argumentos.get("categoria"))

            # Enviar resultado a Gemini para que dé la respuesta final
            final_response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"Resultado de la función obtener_categorias: {resultado}. "
                            f"Redacta una respuesta amable para el usuario basada en este resultado. No uses markdown, asteriscos ni ningún otro formato especial."
            )

            respuesta.respuesta = f"{final_response.text}\n\n¿Te fue de ayuda?"
            respuesta.codigo = 2
            return respuesta
        
        elif nombre_funcion == "obtener_sucursal_producto":
            resultado = obtener_sucursal_producto(db=db, producto=argumentos.get("producto"), talla=argumentos.get("talla"),color=argumentos.get("color"))

            # Enviar resultado a Gemini para que dé la respuesta final
            final_response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"Resultado de la función obtener_sucursal_producto: {resultado}. "
                            f"Redacta una respuesta amable para el usuario basada en este resultado. No uses markdown, asteriscos ni ningún otro formato especial."
            )

            respuesta.respuesta = f"{final_response.text}\n\n¿Te fue de ayuda?"
            respuesta.codigo = 2
            return respuesta
        
        elif nombre_funcion == "obtener_faq":
            resultado = obtener_faq(db=db, pregunta=argumentos.get("pregunta"))
            # Devolver el resultado directamente, sin re-procesarlo con Gemini.
            respuesta.respuesta = f"{resultado}\n\n¿Te fue de ayuda?"
            respuesta.codigo = 2
            return respuesta
        
        elif nombre_funcion == "obtener_cupones":
            resultado = obtener_cupones(db=db)

            # Enviar resultado a Gemini para que dé la respuesta final
            final_response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"Resultado de la función obtener_cupones: {resultado}. "
                            f"Redacta una respuesta amable para el usuario basada en este resultado. No uses markdown, asteriscos ni ningún otro formato especial."
            )

            respuesta.respuesta = f"{final_response.text}\n\n¿Te fue de ayuda?"
            respuesta.codigo = 2
            return respuesta
        
        else:
            respuesta.respuesta="funcion no encontrada"
            respuesta.codigo=1
        
    else:
        respuesta.respuesta=f"{response.text}\n\n¿Te fue de ayuda?"
        respuesta.codigo=1
    

    return respuesta
