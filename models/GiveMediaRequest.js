const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const GiveMediaRequest = sequelize.define('GiveMediaRequest', {
    request_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    target_user_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    promo_code: {
      type: DataTypes.STRING,
      allowNull: false
    },
    media_link: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending'
    },
    boost_expires: {
      type: DataTypes.DATE,
      allowNull: true
    },
    initial_gems: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    admin_id: {
      type: DataTypes.BIGINT,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'givemedia_requests',
    timestamps: false
  });

  return GiveMediaRequest;
};