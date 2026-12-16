const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'OrderItem',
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
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'product_id',
      },
      productName: {
        type: DataTypes.STRING(200),
        allowNull: false,
        field: 'product_name',
      },
      productSku: {
        type: DataTypes.STRING(80),
        allowNull: false,
        field: 'product_sku',
      },
      productImageKey: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: 'product_image_key',
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      unitPrice: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        field: 'unit_price',
      },
      totalPrice: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        field: 'total_price',
      },
    },
    {
      tableName: 'order_items',
      underscored: true,
    }
  );
};
