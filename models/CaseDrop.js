const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CaseDrop = sequelize.define('CaseDrop', {
    case_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false
    },
    nft_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false
    },
    drop_chance: {
      type: DataTypes.FLOAT,
      allowNull: false
    }
  }, {
    tableName: 'case_drops',
    timestamps: false
  });

  return CaseDrop;
};