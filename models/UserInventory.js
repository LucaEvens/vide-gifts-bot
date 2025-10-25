const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserInventory = sequelize.define('UserInventory', {
    inventory_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    nft_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    acquired_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    is_exchanged: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'user_inventory',
    timestamps: false
  });

  return UserInventory;
};