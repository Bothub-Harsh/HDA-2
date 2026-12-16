const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'WishlistItem',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      wishlistId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'wishlist_id',
      },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'product_id',
      },
    },
    {
      tableName: 'wishlist_items',
      underscored: true,
    }
  );
};
