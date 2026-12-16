const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Payment',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      orderId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'order_id',
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
      },
      provider: {
        type: DataTypes.STRING(40),
        allowNull: false,
        defaultValue: 'razorpay',
      },
      razorpayOrderId: {
        type: DataTypes.STRING(120),
        allowNull: true,
        unique: true,
        field: 'razorpay_order_id',
      },
      razorpayPaymentId: {
        type: DataTypes.STRING(120),
        allowNull: true,
        unique: true,
        field: 'razorpay_payment_id',
      },
      razorpaySignature: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'razorpay_signature',
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      currency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'INR',
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'created',
        validate: { isIn: [['created', 'authorized', 'captured', 'failed', 'refunded']] },
      },
      failureReason: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'failure_reason',
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      paidAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'paid_at',
      },
    },
    {
      tableName: 'payments',
      underscored: true,
    }
  );
};
