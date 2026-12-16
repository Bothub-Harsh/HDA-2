const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Inventory',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        field: 'product_id',
      },
      stockQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'stock_quantity',
        validate: { min: 0 },
      },
      reservedQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'reserved_quantity',
        validate: { min: 0 },
      },
      lowStockThreshold: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 5,
        field: 'low_stock_threshold',
      },
      warehouseLocation: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: 'MAIN-WH-01',
        field: 'warehouse_location',
      },
    },
    {
      tableName: 'inventory',
      underscored: true,
    }
  );
};
