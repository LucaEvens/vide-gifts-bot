const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PromoUse = sequelize.define('PromoUse', {
    use_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    promo_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    used_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'promo_uses',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['promo_id', 'user_id']
      }
    ]
  });

  return PromoUse;
};