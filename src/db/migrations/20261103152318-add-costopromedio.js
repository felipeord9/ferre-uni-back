'use strict';
const { SALES_TABLE, SalesSchema } = require('../models/salesModel')

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn(SALES_TABLE, 'costo_promedio', {
      type: Sequelize.STRING,
      allowNull: true,
    })
  },

  async down (queryInterface, Sequelize) {
    //
  }
};
