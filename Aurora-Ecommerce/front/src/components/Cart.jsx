import React, { useState } from 'react';
import { Drawer, List, Button, InputNumber, Typography, Empty, Input } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

const Cart = ({ cartItems, onRemove, onUpdateQuantity, visible, onClose, onCheckout, checkoutLoading, onApplyCoupon, discount }) => {
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');

  const subtotal = cartItems.reduce((acc, item) => acc + item.precio_base * item.quantity, 0);
  const total = subtotal * (1 - discount);

  const handleApplyCoupon = () => {
    const error = onApplyCoupon(coupon);
    setCouponError(error);
  };

  return (
    <Drawer
      title="Carrito de Compras"
      width={400}
      onClose={onClose}
      open={visible}
      footer={
        cartItems.length > 0 ? (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Input
                placeholder="Código de cupón"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              {couponError && <Text style={{ color: 'red', marginBottom: 8, display: 'block' }}>{couponError}</Text>}
              <Button onClick={handleApplyCoupon} style={{ width: '100%' }}>
                Aplicar Cupón
              </Button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text>Subtotal:</Text>
              <Text>${subtotal.toLocaleString('es-CL')}</Text>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ color: 'green' }}>Descuento ({discount * 100}%):</Text>
                <Text style={{ color: 'green' }}>-${(subtotal * discount).toLocaleString('es-CL')}</Text>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Title level={4} style={{ margin: 0 }}>Total:</Title>
              <Title level={4} style={{ margin: 0 }}>
                ${total.toLocaleString('es-CL')}
              </Title>
            </div>
            <Button
              type="primary"
              size="large"
              style={{ width: '100%' }}
              onClick={onCheckout}
              loading={checkoutLoading}
            >
              Proceder al Pago
            </Button>
          </div>
        ) : null
      }
    >
      {cartItems.length === 0 ? (
        <Empty description="Tu carrito está vacío" />
      ) : (
        <List
          dataSource={cartItems}
          renderItem={item => (
            <List.Item
              key={item.id}
              actions={[
                <InputNumber
                  min={1}
                  max={item.stock}
                  value={item.quantity}
                  onChange={(value) => onUpdateQuantity(item.id, value)}
                />,
                <Button 
                  icon={<DeleteOutlined />} 
                  type="text" 
                  danger 
                  onClick={() => onRemove(item.id)} 
                />
              ]}
            >
              <List.Item.Meta
                title={item.nombre}
                description={`${item.talla} - ${item.color}`}
              />
              <Text strong>${(item.precio_base * item.quantity).toLocaleString('es-CL')}</Text>
            </List.Item>
          )}
        />
      )}
    </Drawer>
  );
};

export default Cart;