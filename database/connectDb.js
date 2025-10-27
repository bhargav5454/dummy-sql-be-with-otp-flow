const { Sequelize } = require('sequelize');
const { Client } = require('pg');

const dbName = process.env.DB_NAME;
const dbUser = process.env.DB_USER;
const dbPass = process.env.DB_PASS;
const dbPort = process.env.DB_PORT;
const dbHost = 'localhost';

const sequelize = new Sequelize(dbName, dbUser, dbPass, {
  host: dbHost,
  port: dbPort,
  dialect: 'postgres',
  logging: false,
});

async function initializeDatabase() {
  const client = new Client({
    user: dbUser,
    host: dbHost,
    password: dbPass,
    port: dbPort,
    database: 'postgres',
  });

  await client.connect();

  const dbExists = await client
    .query(`SELECT 1 FROM pg_database WHERE datname = '${dbName}'`)
    .then((res) => res.rowCount > 0);

  if (!dbExists) {
    await client.query(`CREATE DATABASE "${dbName}"`);
  }

  await client.end();

  await sequelize.authenticate();

  await sequelize.sync({ alter: true });
}

initializeDatabase().catch(() => {});

module.exports = sequelize;
