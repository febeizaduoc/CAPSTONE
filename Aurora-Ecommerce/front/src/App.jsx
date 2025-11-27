


// POR FAVOR, LEER. LOS COMENTARIOS ESTÁN PUESTOS POR NOSOTROS PARA LA CLARIDAD DEL CÓDIGO.

import React, { useState, useEffect } from 'react';
import { ConfigProvider, Layout, Menu, Select, Button, Badge, List, Card, Spin, Alert, Modal, Typography, Row, Col, InputNumber, message, notification, Radio, Carousel, Form, Input, Result, Dropdown } from 'antd';
import { jwtDecode } from 'jwt-decode';

// Componentes
import Cart from './components/Cart';
import Chatbot from './components/Chatbot';

// Iconos
import { ShoppingCartOutlined, UserOutlined, FacebookOutlined, InstagramOutlined, TwitterOutlined, MailOutlined, LogoutOutlined } from '@ant-design/icons';

// API
import { getProducts, getCategories, getBranches, getProductVariations, getInventarioSucursal, registerUser, loginUser, createPaymentPreference  } from './services/api';

// Layout de Ant Design
const { Header, Content, Footer } = Layout;
const { Title, Text, Link } = Typography;
const { Option } = Select;

// Componente principal de la aplicación
const App = () => {

  const [products, setProducts] = useState([]); 
  const [categories, setCategories] = useState([]); 
  const [coupons, setCoupons] = useState([
      { codigo: "BIENVENIDA2025", porcentaje_descuento: 20 },
      { codigo: "VERANO2026", porcentaje_descuento: 15 },
  ]);
  const [branches, setBranches] = useState([]); 
  const [loading, setLoading] = useState(true); 
  const [paymentLoading, setPaymentLoading] = useState(false); 
  const [error, setError] = useState(null); 
  const [selectedProduct, setSelectedProduct] = useState(null); 
  const [isModalVisible, setIsModalVisible] = useState(false); 
  const [selectedCategory, setSelectedCategory] = useState(null); 
  const [selectedBranch, setSelectedBranch] = useState(null); 
  const [variations, setVariations] = useState([]); 
  const [inventory, setInventory] = useState([]); 
  const [selectedColor, setSelectedColor] = useState(null); 
  const [selectedSize, setSelectedSize] = useState(null); 
  const [selectedQuantity, setSelectedQuantity] = useState(1); 
  const [cart, setCart] = useState([]); 
  const [isCartVisible, setIsCartVisible] = useState(false); 
  const [loginVisible, setLoginVisible] = useState(false); 
  const [registerVisible, setRegisterVisible] = useState(false); 
  const [currentUser, setCurrentUser] = useState(null); 
  const [authToken, setAuthToken] = useState(localStorage.getItem('authToken')); 
  const [api, contextHolder] = notification.useNotification(); 
  const [discount, setDiscount] = useState(0);
  const [faqVisible, setFaqVisible] = useState(false);
  const [shippingVisible, setShippingVisible] = useState(false);
  const [contactVisible, setContactVisible] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);

  const [shippingInfoVisible, setShippingInfoVisible] = useState(false);
 

  // Mapea los nombres de colores a colores CSS válidos
  const mapColor = (color) => {
    const colorMap = {
      rojo: 'red',
      verde: 'green',
      azul: 'blue',
      black: 'black',
      grey: 'grey',
    };
    return colorMap[color.toLowerCase()] || color;
  };

  // Calcula la distancia entre dos coordenadas geográficas (fórmula de Haversine)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radio de la Tierra en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };







  // Carga el usuario desde el token al iniciar la aplicación
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      const decodedToken = jwtDecode(token);
      setCurrentUser({ nombre: decodedToken.sub });
    }
  }, []);

  // Carga los datos iniciales de la aplicación (productos, categorías, sucursales)
  useEffect(() => {
    const fetchData = async () => {
      try {
        setError(null);
        setLoading(true);
        const [productsResponse, categoriesResponse, branchesResponse] = await Promise.all([
          getProducts(),
          getCategories(),
          getBranches(),
        ]);
        setProducts(productsResponse.data);
        setCategories(categoriesResponse.data);
        setBranches(branchesResponse.data);
      } catch (err) {
        setError('No se pudieron cargar los datos. Asegúrate de que la API esté funcionando en http://localhost:8000.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Efecto para geolocalización y selección de sucursal más cercana
  useEffect(() => {
    if (branches.length > 0 && !selectedBranch) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            let closestBranch = null;
            let minDistance = Infinity;

            branches.forEach(branch => {
              // Asegúrate de que tus objetos 'branch' tengan 'latitud' y 'longitud'
              // Usamos 'lat' y 'long' según la estructura de datos de la API.
              if (branch.lat && branch.long) {
                const distance = calculateDistance(latitude, longitude, branch.lat, branch.long);
                if (distance < minDistance) {
                  minDistance = distance;
                  closestBranch = branch;
                }
              }
            });

            if (closestBranch) {
              setSelectedBranch(closestBranch.id);
              message.success(`Hemos seleccionado la sucursal más cercana para ti: ${closestBranch.nombre}.`);
            }
          },
          (error) => {
            console.warn('No se pudo obtener la ubicación:', error.message);
            message.info('No pudimos detectar tu ubicación para sugerirte una sucursal.');
          }
        );
      }
    }
  }, [branches]); // Se ejecuta cuando las sucursales están cargadas

  // Carga el inventario de un producto cuando se selecciona una sucursal o un producto
  useEffect(() => {
    const fetchInventory = async () => {
      if (selectedBranch && selectedProduct) {
        try {
          const inventoryResponse = await getInventarioSucursal(selectedBranch, selectedProduct.id);
          setInventory(inventoryResponse.data);
        } catch (error) {
          console.error('Error fetching inventory:', error);
        }
      }
    };
    fetchInventory();
  }, [selectedBranch, selectedProduct]);

  // Muestra el modal de un producto y carga sus variaciones e inventario
  const showModal = async (product) => {
    setSelectedProduct(product);
    setIsModalVisible(true);
    try {
      const variationsResponse = await getProductVariations(product.id);
      setVariations(variationsResponse.data);
      if (selectedBranch) {
        const inventoryResponse = await getInventarioSucursal(selectedBranch, product.id);
        setInventory(inventoryResponse.data);
      }
      setSelectedColor(null);
      setSelectedSize(null);
      setSelectedQuantity(1);
    } catch (error) {
      console.error('Error fetching variations or inventory:', error);
    }
  };

  // Cierra el modal de producto y resetea los estados
  const handleCancel = () => {
    setIsModalVisible(false);
    setSelectedProduct(null);
    setVariations([]);
    setInventory([]);
    setSelectedColor(null);
    setSelectedSize(null);
    setSelectedQuantity(1);
  };

  // Añade un producto al carrito
  const handleAddToCart = () => {
    const variation = variations.find(v => v.color === selectedColor && v.talla === selectedSize);
    if (!variation) {
      message.error('Variación no encontrada');
      return;
    }

    const stock = getStock(selectedColor, selectedSize);
    if (selectedQuantity > stock) {
      message.error('No hay suficiente stock disponible.');
      return;
    }

    const existingItem = cart.find(item => item.id === variation.id);

    if (existingItem) {
      const newQuantity = existingItem.quantity + selectedQuantity;
      if (newQuantity > stock) {
        message.error('La cantidad total en el carrito excede el stock disponible.');
        return;
      }
      setCart(cart.map(item => item.id === variation.id ? { ...item, quantity: newQuantity } : item));
    } else {
      setCart([...cart, {
        ...selectedProduct,
        ...variation,
        quantity: selectedQuantity,
        stock: stock
      }]);
    }
    api.success({
      message: 'Producto agregado al carrito',
      description: `${selectedProduct.nombre} ha sido agregado al carrito.`,
      placement: 'topRight',
    });
    handleCancel();
  };

  // Elimina un producto del carrito
  const handleRemoveFromCart = (variationId) => {
    setCart(cart.filter(item => item.id !== variationId));
  };

  // Actualiza la cantidad de un producto en el carrito
  const handleUpdateQuantity = (variationId, quantity) => {
    setCart(cart.map(item => item.id === variationId ? { ...item, quantity: quantity } : item));
  };

  // Maneja el inicio de sesión
  const onFinishLogin = async (values) => {
    try {
      const response = await loginUser({ username: values.username, password: values.password });
      const token = response.data.access_token;
      localStorage.setItem('authToken', token);
      setAuthToken(token);
      const decodedToken = jwtDecode(token);
      setCurrentUser({ nombre: decodedToken.sub });
      setLoginVisible(false);
      message.success('¡Inicio de sesión exitoso!');
    } catch (error) {
      console.error('Error en el inicio de sesión:', error);
      message.error(error.response?.data?.detail || 'Error al iniciar sesión. Verifica tus credenciales.');
    }
  };

  // Maneja el registro de un nuevo usuario
  const onFinishRegister = async (values) => {
    try {
      await registerUser(values);
      setRegisterVisible(false);
      api.success({
        message: 'Te has registrado correctamente',
        placement: 'topRight',
        duration: 2
      });
    } catch (error) {
      console.error('Error en el registro:', error);
      message.error(error.response?.data?.detail || 'Error al registrar el usuario. Inténtalo de nuevo.');
    }
  };

  // Maneja el cierre de sesión
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setAuthToken(null);
    setCurrentUser(null);
    message.info('Has cerrado sesión.');
  };

  // Muestra el modal de registro
  const showRegister = () => {
    setLoginVisible(false);
    setRegisterVisible(true);
  };

  // Muestra el formulario de envío
  const showShippingForm = () => {
    if (cart.length === 0) {
      message.error('Tu carrito está vacío.');
      return;
    }
    if (!currentUser) {
      message.error('Debes iniciar sesión para continuar con la compra.');
      showLogin();
      return;
    }
    setIsCartVisible(false); // Cierra el carrito
    setShippingInfoVisible(true); // Abre el modal de envío
  };

  const handleFinalizePayment = async (shippingValues) => {
    setPaymentLoading(true);

    // Marcar el cupón como usado si se aplicó un descuento
    if (discount > 0) {
      const couponCode = discount === 0.15 ? 'VERANO2026' : 'BIENVENIDA2025';
      const usedCoupons = JSON.parse(localStorage.getItem('usedCoupons')) || {};
      const userId = jwtDecode(authToken).user_id;

      if (!usedCoupons[userId]) {
        usedCoupons[userId] = [];
      }
      if (!usedCoupons[userId].includes(couponCode)) {
        usedCoupons[userId].push(couponCode);
        localStorage.setItem('usedCoupons', JSON.stringify(usedCoupons));
      }
    }

    const itemsToPay = cart.map(item => ({
      id: item.id,
      nombre: item.nombre,
      quantity: item.quantity,
      precio_base: item.precio_base * (1 - discount),
    }));

    try {
      // Aquí podrías pasar la información de envío (shippingValues) a tu backend si es necesario
      const { data } = await createPaymentPreference(itemsToPay);
      window.location.href = data.init_point;
    } catch (error) {
      console.error('Error al crear la preferencia de pago:', error);
      message.error('No se pudo iniciar el proceso de pago. Inténtalo de nuevo.');
      setPaymentLoading(false);
    }
  };

  // Muestra el modal de inicio de sesión
  const showLogin = () => {
    setRegisterVisible(false);
    setLoginVisible(true);
  };

  // Aplica un cupón de descuento
  const handleApplyCoupon = (coupon) => {
    if (!currentUser) {
      message.error('Debes iniciar sesión para aplicar un cupón.');
      return 'Debes iniciar sesión para aplicar un cupón.';
    }

    const couponData = coupons.find(c => c.codigo.toUpperCase() === coupon.toUpperCase());

    if (!couponData) {
      setDiscount(0);
      message.error('El cupón que ingresaste no existe o no está activo.');
      return 'El cupón que ingresaste no existe o no está activo';
    }

    const usedCoupons = JSON.parse(localStorage.getItem('usedCoupons')) || {};
    const userId = jwtDecode(authToken).user_id;

    if (usedCoupons[userId] && usedCoupons[userId].includes(couponData.codigo)) {
      setDiscount(0);
      message.error('Este cupón ya ha sido utilizado.');
      return 'Este cupón ya ha sido utilizado.';
    }
    
    setDiscount(couponData.porcentaje_descuento / 100);
    message.success(`Cupón del ${couponData.porcentaje_descuento}% aplicado.`);

    return '';
  };

 

  // Formulario de inicio de sesión
  const loginForm = (
    <Form
      name="normal_login"
      onFinish={onFinishLogin}
    >
      <Form.Item
        name="username"
        rules={[{ required: true, message: 'Por favor ingresa tu usuario!' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="Correo electronico" />
      </Form.Item>
      <Form.Item
        name="password"
        rules={[{ required: true, message: 'Por favor ingresa tu contraseña!' }]}
      >
        <Input.Password prefix={<UserOutlined />} placeholder="Contraseña" />
      </Form.Item>

      <Form.Item>
        <Button type="primary" htmlType="submit" style={{ width: '100%' }}>
          Iniciar Sesión
        </Button>
        <div style={{ textAlign: 'center', marginTop: '10px' }}>
          ¿No tienes una cuenta? <a href="#" onClick={showRegister}>Regístrate</a>
        </div>
      </Form.Item>
    </Form>
  );

  // Formulario de registro
  const registerForm = (
    <Form
      name="register"
      onFinish={onFinishRegister}
    >
      <Form.Item
      name="nombre"
      rules={[{ required: true, message: 'Por favor ingresa tu nombre y apellido!' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="Nombre y Apellido" />
      </Form.Item>
      <Form.Item
        name="email"
        rules={[{ required: true, type: 'email', message: 'Por favor ingresa un email válido!' }]}
      >
        <Input prefix={<MailOutlined />} placeholder="Email" />
      </Form.Item>
      <Form.Item
        name="password"
        rules={[{ required: true, message: 'Por favor ingresa tu contraseña!' }]}
      >
        <Input.Password prefix={<UserOutlined />} placeholder="Contraseña" />
      </Form.Item>

      <Form.Item>
        <Button type="primary" htmlType="submit" style={{ width: '100%' }}>
          Registrarse
        </Button>
        <div style={{ textAlign: 'center', marginTop: '10px' }}>
          ¿Ya tienes una cuenta? <a href="#" onClick={showLogin}>Inicia Sesión</a>
        </div>
      </Form.Item>
    </Form>
  );

  // Menú de usuario
  const userMenu = (
    <Menu>
      <Menu.Item key="1">Mis compras</Menu.Item>
      <Menu.Item key="2">Mi cuenta</Menu.Item>
      <Menu.Item key="3" onClick={handleLogout}>Cerrar sesión</Menu.Item>
    </Menu>
  );

  // Filtra los productos por categoría
  const filteredProducts = selectedCategory
    ? products.filter((product) => product.categoria_id === selectedCategory)
    : products;

  // Obtiene los colores y tallas disponibles para el producto seleccionado
  const availableColors = [...new Set(variations.map(v => v.color))];
  const availableSizes = [...new Set(variations.map(v => v.talla))];

  // Maneja la redirección de Mercado Pago
  const path = window.location.pathname;
  if (path.startsWith('/payment/')) {
    const status = path.split('/')[2];
    let feedback = {};
    if (status === 'success') {
        feedback = {
            status: 'success',
            title: '¡Pago exitoso!',
            subTitle: 'Tu pedido ha sido procesado correctamente. Recibirás un email con los detalles.',
        };
    } else if (status === 'failure') {
        feedback = {
            status: 'error',
            title: 'Pago fallido',
            subTitle: 'Hubo un problema al procesar tu pago. Por favor, intenta de nuevo o contacta a soporte.',
        };
    } else {
        feedback = {
            status: 'info',
            title: 'Pago pendiente',
            subTitle: 'Tu pago está pendiente de confirmación. Te notificaremos cuando se complete.',
        };
    }
    return (
        <Layout style={{ minHeight: '100vh', justifyContent: 'center', alignItems: 'center' }}>
            <Result
                status={feedback.status}
                title={feedback.title}
                subTitle={feedback.subTitle}
                extra={[<Button type="primary" key="console" onClick={() => window.location.href = '/'}>Volver a la tienda</Button>]}
            />
        </Layout>
    );
  }

  // Formulario de información de envío
  const shippingForm = (
    <Form
      name="shipping"
      layout="vertical"
      onFinish={handleFinalizePayment}
      initialValues={{ remember: true }}
    >
      <Form.Item
        name="nombre"
        label="Nombre y Apellido del Destinatario"
        rules={[{ required: true, message: 'Por favor ingresa el nombre de quien recibe.' }]}
      >
        <Input placeholder="Ej: Jane Doe" />
      </Form.Item>
      <Form.Item
        name="celular"
        label="Celular de Contacto"
        rules={[{ required: true, message: 'Por favor ingresa un número de celular.' }]}
      >
        <Input placeholder="Ej: +56912345678" />
      </Form.Item>
      <Form.Item
        name="region"
        label="Región"
        rules={[{ required: true, message: 'Por favor ingresa tu región.' }]}
      >
        {/* En el futuro, esto podría ser un Select cargado desde una API */}
        <Input placeholder="Ej: Metropolitana" />
      </Form.Item>
      <Form.Item
        name="comuna"
        label="Comuna"
        rules={[{ required: true, message: 'Por favor ingresa tu comuna.' }]}
      >
        {/* En el futuro, esto podría ser un Select que dependa de la región */}
        <Input placeholder="Ej: Santiago" />
      </Form.Item>
      <Form.Item
        name="calle"
        label="Calle y Número"
        rules={[{ required: true, message: 'Por favor ingresa tu calle y número.' }]}
      >
        <Input placeholder="Ej: Av. Siempre Viva 742" />
      </Form.Item>
      <Form.Item
        name="indicaciones"
        label="Indicaciones Adicionales (Opcional)"
      >
        <Input.TextArea rows={2} placeholder="Ej: Casa con rejas blancas, tocar el timbre." />
      </Form.Item>
      <Form.Item>
        <Button type="primary" htmlType="submit" loading={paymentLoading} style={{ width: '100%' }}>
          Continuar al Pago
        </Button>
      </Form.Item>
    </Form>
  );

  // Obtiene el stock de una variación de producto
  const getStock = (color, size) => {
    if (!color || !size) return 0;
    const variation = variations.find(v => v.color === color && v.talla === size);
    if (variation) {
      const inventoryItem = inventory.find(item => item.variacion_id === variation.id);
      return inventoryItem ? inventoryItem.stock : 0;
    }
    return 0;
  };

  // Muestra un spinner mientras se cargan los datos
  if (loading) {
    return (
      <Layout style={{ minHeight: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <Spin size="large" />
      </Layout>
    );
  }

  return (
    <ConfigProvider theme={{ token: { fontFamily: 'Montserrat' } }}>
      <Layout style={{ minHeight: '100vh' }}>
        {contextHolder}
        <Header style={{ backgroundColor: 'white' }}>
          <Row justify="space-between" align="middle">
            <Col flex="auto">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Title level={3} style={{ margin: 0, marginRight: 50 }}>Aurora</Title>
                <Menu onClick={(e) => setSelectedCategory(Number(e.key))} selectedKeys={[selectedCategory]} mode="horizontal" theme="light" style={{ borderBottom: 'none', flex: 1 }}>
                  <Menu.Item key={null}>Todas</Menu.Item>
                  {categories.map((category) => (
                    <Menu.Item key={category.id}>{category.nombre}</Menu.Item>
                  ))}
                </Menu>
              </div>
            </Col>
            <Col style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <Select
                placeholder="Selecciona una sucursal"
                style={{ width: 200 }}
                onChange={(value) => setSelectedBranch(value)}
                value={selectedBranch}
              >
                {branches.map((branch) => (
                  <Option key={branch.id} value={branch.id}>{branch.nombre}</Option>
                ))}
              </Select>
              {currentUser ? (
                <Dropdown overlay={userMenu} placement="bottomRight">
                  <Button type="text">Hola, {currentUser.nombre}</Button>
                </Dropdown>
              ) : (
                <Button type="text" icon={<UserOutlined style={{ fontSize: 20 }} />} onClick={() => setLoginVisible(true)} />
              )}
              <Button onClick={() => setIsCartVisible(true)} icon={<Badge count={cart.reduce((acc, item) => acc + item.quantity, 0)} size="small"><ShoppingCartOutlined /></Badge>}>
                Carrito
              </Button>
            </Col>
          </Row>
        </Header>
        <Content style={{ padding: '50px' }}>
          <Carousel autoplay arrows dots={{ className: 'carousel-dots' }} style={{ marginBottom: 50 }}>
            <div>
              <img src="https://imagenes-carrusel.s3.us-east-2.amazonaws.com/1016090-Bannerparaweboblognuevacoleccio_nderopaeleganteblancoynegro_zip1_1+(1).jpg" alt="Nueva Colección" style={{ width: '100%', height: 400, objectFit: 'cover' }} />
            </div>
            <div>
              <img src="https://imagenes-carrusel.s3.us-east-2.amazonaws.com/1004403-Sale_invierno_desktop.jpeg" alt="Ofertas de Verano" style={{ width: '100%', height: 400, objectFit: 'cover' }} />
            </div>
          </Carousel>

          <Title
  level={3}
  style={{
    textAlign: 'center',
    fontWeight: 600,
    marginBottom: 30,
    fontSize: '22px',
  }}
>
  Nuestros Productos
</Title>

{error && (
  <Alert
    message={error}
    type="error"
    style={{ marginBottom: 20 }}
    showIcon
  />
)}

<List
  grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4, xl: 4, xxl: 5 }}
  dataSource={filteredProducts}
  renderItem={(product) => (
    <List.Item>
                <Card
                  hoverable
                  onClick={() => showModal(product)}
                  cover={<img alt={product.nombre} src={product.imagen_url || `https://placehold.co/600x400/F3F4F6/9CA3AF?text=${product.nombre.replace(/ /g, '+')}`} style={{ height: 200, objectFit: 'cover' }}/>}
                >
                  <Card.Meta 
                    title={product.nombre}
                    description={<Text strong>${product.precio_base}</Text>}
                  />
                </Card>
    </List.Item>
  )}
/>


          {selectedProduct && (
            <Modal
              title={selectedProduct.nombre}
              open={isModalVisible}
              width={800}
              onCancel={handleCancel}
              footer={[
                <Button key="back" onClick={handleCancel}>
                  Cancelar
                </Button>,
                <Button key="submit" type="primary" onClick={handleAddToCart} disabled={!selectedColor || !selectedSize || getStock(selectedColor, selectedSize) === 0}>
                  Agregar al carrito
                </Button>,
              ]}
            >
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <div className="zoomable-image-container">
                    <img
                      src={selectedProduct.imagen_url || `https://placehold.co/600x400/3498DB/FFFFFF?text=${selectedProduct.nombre.replace(/ /g, '+')}`}
                      alt={selectedProduct.nombre}
                      className="zoomable-image"
                      style={{ width: '100%', marginBottom: '16px' }}
                    />
                  </div>
                </Col>
                <Col xs={24} md={12}>
                  <p><Text strong>Descripción:</Text> {selectedProduct.descripcion || 'No disponible'}</p>
                  <p><Text strong>Precio Base:</Text> ${selectedProduct.precio_base}</p>
                  <p><Text strong>SKU:</Text> {selectedProduct.sku}</p>
                  <Title level={5}>Variaciones</Title>
                  <div style={{ marginBottom: 16 }}>
                    <Text strong style={{ marginRight: 8 }}>Sucursal:</Text>
                    <Select
                      placeholder="Selecciona una sucursal"
                      style={{ width: '100%' }}
                      onChange={(value) => setSelectedBranch(value)}
                      value={selectedBranch}
                    >
                      {branches.map((branch) => (
                        <Option key={branch.id} value={branch.id}>{branch.nombre}</Option>
                      ))}
                    </Select>
                  </div>                  {selectedBranch && variations.length > 0 ? (
                    <div>
                      <div style={{ marginBottom: 16 }}>
                        <Text strong>Color: </Text>
                        <Radio.Group
                          onChange={(e) => {
                            setSelectedColor(e.target.value);
                            setSelectedSize(null);
                          }}
                          value={selectedColor}
                        >
                          {availableColors.map(color => (
                            <Radio.Button key={color} value={color} style={{ padding: 4 }}>
                              <div
                                style={{
                                  width: 20,
                                  height: 20,
                                  backgroundColor: mapColor(color),
                                  border: '1px solid #d9d9d9',
                                }}
                              />
                            </Radio.Button>
                          ))}
                        </Radio.Group>
                      </div>
                      <div style={{ marginBottom: 16 }}>
                        <Text strong>Talla: </Text>
                        <Radio.Group onChange={(e) => setSelectedSize(e.target.value)} value={selectedSize}>
                          {availableSizes.map(size => {
                            const stock = getStock(selectedColor, size);
                            return (
                              <Radio.Button key={size} value={size} disabled={!selectedColor || stock === 0}>
                                {size}
                              </Radio.Button>
                            );
                          })}
                        </Radio.Group>
                      </div>
                      {selectedColor && selectedSize && (
                        <div style={{ display: 'flex', alignItems: 'center', marginTop: 16 }}>
                          <Text strong style={{ marginRight: 8 }}>Stock:</Text>
                          <Text style={{ marginRight: 16 }}>{getStock(selectedColor, selectedSize)}</Text>
                          <Text strong style={{ marginRight: 8 }}>Cantidad:</Text>
                          <InputNumber
                            min={1}
                            max={getStock(selectedColor, selectedSize)}
                            value={selectedQuantity}
                            onChange={setSelectedQuantity}
                            disabled={getStock(selectedColor, selectedSize) === 0}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    selectedBranch ? <Text>No hay variaciones disponibles para este producto.</Text> : <Alert message="Selecciona una sucursal para ver el stock." type="info" showIcon />
                  )}
                </Col>
              </Row>
            </Modal>
          )}
          <Modal
            title="Iniciar Sesión"
            open={loginVisible}
            onCancel={() => setLoginVisible(false)}
            footer={null}
          >
            {loginForm}
          </Modal>
          <Modal
            title="Crear Cuenta"
            open={registerVisible}
            onCancel={() => setRegisterVisible(false)}
            footer={null}
          >
            {registerForm}
          </Modal>

          <Modal
            title="Información de Envío"
            open={shippingInfoVisible}
            onCancel={() => setShippingInfoVisible(false)}
            footer={null}
          >
            {shippingForm}
          </Modal>

          <Modal
            title="Contacto"
            open={contactVisible}
            onCancel={() => setContactVisible(false)}
            footer={[
              <Button key="close" onClick={() => setContactVisible(false)}>
                Cerrar
              </Button>,
            ]}
          >
            <Card title="Nuestros Canales de Contacto" style={{ marginBottom: 16 }}>
              <p><strong>Atención al Cliente (Fijo):</strong> 600 390 5600</p>
              <p>Para consultas generales sobre productos, estado de pedidos y devoluciones.</p>
              <p style={{ marginTop: '16px' }}><strong>Soporte por WhatsApp (Móvil):</strong> +569 88030191</p>
              <p>Para soporte técnico y consultas rápidas a través de WhatsApp.</p>
            </Card>
          </Modal>
          <Modal
            title="Preguntas Frecuentes"
            open={faqVisible}
            onCancel={() => setFaqVisible(false)}
            footer={[
              <Button key="close" onClick={() => setFaqVisible(false)}>
                Cerrar
              </Button>,
            ]}
          >
            <Card title="¿Cuáles son los métodos de pago aceptados?" style={{ marginBottom: 16 }}>
              <p>Aceptamos todas las tarjetas de crédito y débito a través de Mercado Pago.</p>
            </Card>
            <Card title="¿Puedo cancelar mi pedido?" style={{ marginBottom: 16 }}>
              <p>Sí, puedes cancelar tu pedido siempre que no haya sido enviado. Contáctanos lo antes posible.</p>
            </Card>
            <Card title="¿Cómo hago el seguimiento de mi pedido?">
              <p>Una vez que tu pedido sea enviado, recibirás un correo electrónico con el número de seguimiento.</p>
            </Card>
          </Modal>

          <Modal
            title=""
            open={historyVisible}
            onCancel={() => setHistoryVisible(false)}
            footer={[
              <Button key="close" onClick={() => setHistoryVisible(false)}>
                Cerrar
              </Button>,
            ]}
          >
            <Card title="🌟 Nuestra Historia: Aurora">
              <p>Aurora nació en 2010 con una visión: que la moda debe ser una celebración de la feminidad auténtica, no una imposición.</p>
              <Title level={5}>El Corazón en Santiago</Title>
              <p>Todo comenzó en el bohemio Barrio Lastarria, Santiago. Nuestra fundadora, Elena, creó un espacio donde la ropa se sentía como un consejo de una amiga: honesto, inspirador y siempre a favor de la comodidad. Nos dedicamos a diseñar colecciones que fusionan la elegancia atemporal con toques modernos, inspirados en la luz y los paisajes de Chile.</p>
              <Title level={5}>Creciendo Contigo, en Chile</Title>
              <p>Gracias a la confianza de nuestras clientas, hemos crecido de forma orgánica, llevando la experiencia Aurora a más rincones del país. Hoy, contamos con 4 sucursales físicas estratégicamente ubicadas que nos permiten entender de cerca las necesidades de la mujer chilena en diferentes regiones:</p>
              <ul>
                <li>Santiago (Manuel Montt, Vitacura)</li>
                <li>Viña del Mar</li>
                <li>Valparaíso</li>
              </ul>
              <Title level={5}>El Compromiso Online</Title>
              <p>Al lanzar nuestra e-commerce, nuestro mayor desafío fue replicar la calidez y la asesoría experta de la tienda física en el mundo digital. Por eso, nuestra plataforma te ofrece: <strong>Envíos con Alma:</strong> Cuidado especial en el packaging para que la experiencia de recibir un Aurora sea un regalo personal.</p>
              <p style={{marginTop: '16px'}}>En Aurora, creemos que la ropa es un lienzo para tu luz interior. Te invitamos a visitarnos en cualquiera de nuestras tiendas o a descubrir tu próximo look con la comodidad de un clic.</p>
              <p style={{textAlign: 'right', marginTop: '16px'}}>— El Equipo de Aurora</p>
            </Card>
          </Modal>

          <Modal
            title="Envíos y Devoluciones"
            open={shippingVisible}
            onCancel={() => setShippingVisible(false)}
            footer={[
              <Button key="close" onClick={() => setShippingVisible(false)}>
                Cerrar
              </Button>,
            ]}
          >
            <Card title="Política de Envíos" style={{ marginBottom: 16 }}>
              <p>Realizamos envíos a todo el país. El tiempo de entrega estimado es de 3 a 7 días hábiles.</p>
              <p>El costo de envío se calculará al momento de la compra.</p>
            </Card>
            <Card title="Política de Devoluciones">
              <p>Puedes devolver cualquier artículo comprado en un plazo de 30 días desde la fecha de entrega, siempre que se encuentre en su estado original.</p>
              <p>Para iniciar una devolución, por favor contáctanos a través de nuestro formulario de contacto.</p>
            </Card>
          </Modal>

          <Modal
            title="Términos y Condiciones"
            open={termsVisible}
            onCancel={() => setTermsVisible(false)}
            footer={[
              <Button key="close" onClick={() => setTermsVisible(false)}>
                Cerrar
              </Button>,
            ]}
            width={800}
            bodyStyle={{ maxHeight: '70vh', overflowY: 'auto' }}
          >
            <Card>
              <p>Bienvenido/a a Aurora. Al acceder y utilizar nuestro sitio web y realizar compras a través de él, usted acepta los siguientes Términos y Condiciones (T&C).</p>
              
              <Title level={5}>1. Aceptación de los Términos</Title>
              <p>Estos T&C rigen el uso del Sitio y los servicios ofrecidos por Aurora SPA con domicilio legal en Chile. Al realizar una compra o navegar por el Sitio, el Usuario declara haber leído, entendido y aceptado plenamente estos T&C, obligándose a cumplirlos.</p>
              
              <Title level={5}>2. Registro y Uso del Sitio</Title>
              <ul>
                <li><strong>Registro:</strong> El registro en el Sitio es voluntario y requiere que el Usuario complete un formulario proporcionando información personal exacta y veraz.</li>
                <li><strong>Clave Secreta:</strong> El Usuario es responsable de mantener la confidencialidad de su clave de acceso. Aurora no será responsable por el uso indebido de la clave por parte de terceros.</li>
                <li><strong>Capacidad Legal:</strong> Los servicios de Aurora están disponibles solo para personas que tengan capacidad legal para contratar según la legislación chilena.</li>
              </ul>

              <Title level={5}>3. Precios, Stocks y Medios de Pago</Title>
              <ul>
                <li><strong>Precios:</strong> Los precios de los productos publicados están expresados en pesos chilenos (CLP) e incluyen el Impuesto al Valor Agregado (IVA). Los precios pueden cambiar sin previo aviso, pero el precio cobrado será el vigente al momento de la compra.</li>
                <li><strong>Stocks:</strong> Los productos publicados están sujetos a disponibilidad de stock. Si un producto no está disponible después de realizada la compra, Aurora informará al Usuario y procederá a la anulación de la transacción y reembolso del dinero.</li>
                <li><strong>Medios de Pago:</strong> Aceptamos pagos a través de plataformas seguras (ej. Webpay Plus, Mercado Pago), que incluyen tarjetas de crédito y débito bancarias, o mediante transferencia bancaria directa (sujeto a validación).</li>
                <li><strong>Confirmación de Compra:</strong> La compra se considerará perfeccionada una vez que Aurora haya enviado un correo electrónico de confirmación de pedido al Usuario.</li>
              </ul>

              <Title level={5}>4. Políticas de Despacho y Entrega</Title>
              <p>Realizamos envíos a todo el territorio nacional de Chile. Los tiempos de procesamiento son de 1 a 3 días hábiles y los de tránsito varían según el destino. Es responsabilidad del Usuario revisar el paquete al momento de la entrega.</p>

              <Title level={5}>5. Derecho a Retracto Legal (Exclusión)</Title>
              <p>De conformidad con la Ley N° 19.496, Aurora se acoge a la exclusión del derecho a retracto para compras electrónicas debido a la naturaleza de las prendas. Por lo tanto, la compra no otorga derecho a retracto.</p>

              <Title level={5}>6. Garantía Legal y Satisfacción (Cambios y Devoluciones)</Title>
              <p>El Usuario tiene 6 meses de garantía legal por fallas del producto. Adicionalmente, ofrecemos 30 días para cambios por satisfacción (talla, color) si el producto está sin uso y con etiquetas. Ciertos productos como ropa interior están excluidos por higiene.</p>

              <Title level={5}>7. Propiedad Intelectual</Title>
              <p>Todo el contenido del Sitio es propiedad exclusiva de Aurora y está protegido por las leyes de derechos de autor.</p>

              <Title level={5}>8. Modificaciones y Ley Aplicable</Title>
              <p>Aurora se reserva el derecho de modificar estos T&C en cualquier momento. Estos términos se rigen por la ley chilena y cualquier controversia será sometida a los tribunales de Santiago.</p>
            </Card>
          </Modal>

          <Modal
            title="Política de Privacidad"
            open={privacyVisible}
            onCancel={() => setPrivacyVisible(false)}
            footer={[
              <Button key="close" onClick={() => setPrivacyVisible(false)}>
                Cerrar
              </Button>,
            ]}
            width={800}
            bodyStyle={{ maxHeight: '70vh', overflowY: 'auto' }}
          >
            <Card title="🛡️ POLÍTICA DE PRIVACIDAD Y PROTECCIÓN DE DATOS - AURORA">
              <p>Aurora se compromete a proteger la privacidad y seguridad de sus datos personales. Esta Política describe cómo recopilamos, utilizamos, almacenamos y protegemos la información personal de nuestros clientes y usuarios, en cumplimiento con la legislación vigente chilena.</p>
              
              <Title level={5}>Información que Recopilamos</Title>
              <p>Recopilamos información que usted nos proporciona directamente y de forma automática al utilizar nuestro Sitio Web y servicios:</p>
              <List>
                <List.Item><strong>Identificación:</strong> Nombre completo, RUT.</List.Item>
                <List.Item><strong>Contacto:</strong> Correo electrónico, número de teléfono, dirección de envío/facturación.</List.Item>
                <List.Item><strong>Comercial y Transaccional:</strong> Historial de compras, preferencias de productos, detalles de pago (parciales/cifrados).</List.Item>
                <List.Item><strong>Navegación (Automática):</strong> Dirección IP, tipo de navegador, datos de geolocalización, cookies y actividad en el Sitio.</List.Item>
                <List.Item><strong>Marketing (Opcional):</strong> Preferencias de newsletter.</List.Item>
              </List>

              <Title level={5}>Finalidad del Tratamiento de Datos</Title>
              <p>Utilizamos sus datos personales solo para los fines específicos para los que fueron recopilados, los cuales incluyen:</p>
              <ul>
                <li><strong>Procesamiento de Pedidos:</strong> Gestionar la compra, el pago y el despacho de los productos.</li>
                <li><strong>Comunicación:</strong> Responder a consultas, enviar confirmaciones de pedido y notificaciones de seguimiento.</li>
                <li><strong>Mejora del Servicio:</strong> Analizar datos de navegación para mejorar la funcionalidad y el contenido de nuestro e-commerce.</li>
                <li><strong>Marketing Directo:</strong> Enviar comunicaciones promocionales (solo si usted ha dado su consentimiento expreso).</li>
                <li><strong>Cumplimiento Legal:</strong> Cumplir con obligaciones legales, fiscales y contables en Chile.</li>
              </ul>

              <Title level={5}>4. Consentimiento</Title>
              <p>El tratamiento de sus datos personales se realiza con base en su consentimiento expreso al aceptar esta Política y los Términos y Condiciones al momento del registro o la compra. Usted puede revocar su consentimiento en cualquier momento, lo cual puede limitar la prestación de ciertos servicios.</p>

              <Title level={5}>5. Derechos del Titular de los Datos (Derechos ARCOP + Portabilidad y Bloqueo)</Title>
              <p>Como titular de los datos, usted tiene derechos sobre su información personal, que puede ejercer en cualquier momento contactando a [Correo específico para privacidad] o visitando nuestra sección de contacto.</p>
              <ul>
                <li><strong>Acceso:</strong> Solicitar y obtener información sobre cuáles de sus datos personales estamos tratando.</li>
                <li><strong>Rectificación:</strong> Solicitar la corrección de datos incompletos o erróneos.</li>
                <li><strong>Cancelación/Supresión:</strong> Solicitar la eliminación de sus datos personales de nuestros registros.</li>
                <li><strong>Oposición:</strong> Oponerse a que se utilice su información para fines específicos, como el marketing directo.</li>
                <li><strong>Portabilidad:</strong> Solicitar una copia de sus datos en un formato estructurado y de uso común.</li>
                <li><strong>Bloqueo:</strong> Solicitar la suspensión temporal del tratamiento de sus datos.</li>
              </ul>

              <Title level={5}>6. Transferencia a Terceros</Title>
              <p>Aurora no vende, alquila ni intercambia sus datos personales con terceros para fines de marketing. Solo compartiremos su información personal cuando sea estrictamente necesario para la prestación del servicio con: Transportistas, Proveedores de Pago y Proveedores de Servicios Tecnológicos.</p>

              <Title level={5}>7. Uso de Cookies</Title>
              <p>Nuestro Sitio utiliza cookies para mejorar la experiencia de navegación, personalizar el contenido y analizar nuestro tráfico. Usted puede aceptar o rechazar el uso de cookies a través de la configuración de su navegador. Tenga en cuenta que deshabilitar las cookies puede afectar la funcionalidad del Sitio.</p>

              <Title level={5}>8. Seguridad de los Datos</Title>
              <p>Aurora ha implementado medidas de seguridad técnicas, administrativas y físicas para proteger sus datos personales contra el acceso no autorizado, el uso indebido o la divulgación.</p>

              <Title level={5}>9. Plazo de Conservación de los Datos</Title>
              <p>Sus datos personales serán conservados por el tiempo necesario para cumplir con los fines descritos en esta Política, o hasta que usted solicite su supresión y no exista una obligación legal que requiera su conservación.</p>
            </Card>
          </Modal>

          <Cart
            cartItems={cart}
            onRemove={handleRemoveFromCart}
            onUpdateQuantity={handleUpdateQuantity}
            visible={isCartVisible}
            onClose={() => setIsCartVisible(false)}
            onCheckout={showShippingForm}
            checkoutLoading={paymentLoading}
            onApplyCoupon={handleApplyCoupon}
            discount={discount}

          />
        </Content>
        <Footer style={{ textAlign: 'center', backgroundColor: '#f0f2f5' }}>
          <Row gutter={[16, 48]} justify="center">
            <Col xs={24} sm={12} md={6}>
              <Title level={5}>Atención al Cliente</Title>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setContactVisible(true)}>Contacto</Link></div>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setFaqVisible(true)}>Preguntas Frecuentes</Link></div>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setShippingVisible(true)}>Envíos y Devoluciones</Link></div>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Title level={5}>Sobre Aurora</Title>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setHistoryVisible(true)}>Nuestra Historia</Link></div>

            </Col>
            <Col xs={24} sm={12} md={6}>
              <Title level={5}>Legal</Title>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setTermsVisible(true)}>Términos y Condiciones</Link></div>
              <div><Link href="#" style={{ color: 'black' }} onClick={() => setPrivacyVisible(true)}>Política de Privacidad</Link></div>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Title level={5}>Redes Sociales</Title>
              <div style={{ fontSize: '24px' }}>
                <Link href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'black', marginRight: 16 }}><FacebookOutlined /></Link>
                <Link href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'black', marginRight: 16 }}><InstagramOutlined /></Link>
                <Link href="https://x.com" target="_blank" rel="noopener noreferrer"style={{ color: 'black' }}><TwitterOutlined /></Link>
              </div>
            </Col>
          </Row>
          <div style={{ marginTop: 48, paddingTop: 24, borderTop: '1px solid #d9d9d9' }}>
            Aurora ©2025
          </div>
        </Footer>
        <Chatbot coupons={coupons} />
      </Layout>
    </ConfigProvider>
  );
};

export default App;