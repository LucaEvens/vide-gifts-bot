const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Referral = sequelize.define('Referral', {
    referral_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    referrer_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    referred_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      unique: true
    },
    bonus_claimed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'referrals',
    timestamps: false,
    indexes: [
      {
        fields: ['referrer_id']
      },
      {
        fields: ['referred_id']
      }
    ]
  });

  return Referral;
};