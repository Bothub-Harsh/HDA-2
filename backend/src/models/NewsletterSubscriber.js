const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'NewsletterSubscriber',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: 'is_active',
      },
    },
    {
      tableName: 'newsletter_subscribers',
      underscored: true,
    }
  );
};
