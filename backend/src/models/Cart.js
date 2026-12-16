const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Cart',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        field: 'user_id',
      },
      couponId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'coupon_id',
      },
    },
    {
      tableName: 'carts',
      underscored: true,
    }
  );
};
