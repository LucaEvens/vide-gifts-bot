const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const NFTItem = sequelize.define('NFTItem', {
    nft_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    image_url: {
      type: DataTypes.STRING,
      allowNull: false
    },
    rarity: {
      type: DataTypes.STRING,
      allowNull: false
    },
    tg_star_link: {
      type: DataTypes.STRING,
      allowNull: true
    },
    exchange_rate: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'nft_items',
    timestamps: false
  });

  return NFTItem;
};