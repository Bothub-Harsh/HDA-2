const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Order',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      orderNumber: {
        type: DataTypes.STRING(40),
        allowNull: false,
        unique: true,
        field: 'order_number',
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
      },
      couponId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'coupon_id',
      },
      couponCode: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: 'coupon_code',
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: [[
            'pending',
            'confirmed',
            'processing',
            'shipped',
            'delivered',
            'cancelled',
            'refunded',
          ]],
        },
      },
      paymentStatus: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'pending',
        field: 'payment_status',
        validate: { isIn: [['pending', 'paid', 'failed', 'refunded']] },
      },
      paymentMethod: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'razorpay',
        field: 'payment_method',
        validate: { isIn: [['razorpay', 'cod']] },
      },
      subtotal: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      discountAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
        field: 'discount_amount',
      },
      shippingAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
        field: 'shipping_amount',
      },
      taxAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
        field: 'tax_amount',
      },
      totalAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        field: 'total_amount',
      },
      shippingAddress: {
        type: DataTypes.JSONB,
        allowNull: false,
        field: 'shipping_address',
      },
      customerNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'customer_notes',
      },
      trackingNumber: {
        type: DataTypes.STRING(120),
        allowNull: true,
        field: 'tracking_number',
      },
      carrier: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
    },
    {
      tableName: 'orders',
      underscored: true,
    }
  );
};
