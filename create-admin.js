const { Pool } = require('pg'), bcrypt = require('bcryptjs');
const [name, password] = process.argv.slice(2);
if (!name || !password) { console.log('Give a username and password'); process.exit(1); }
const db = new Pool({ connectionString: process.env.DATABASE_URL });
db.query("INSERT INTO users (name,password,role) VALUES ($1,$2,'admin')", [name, bcrypt.hashSync(password, 10)])
  .then(() => console.log('Admin created')).catch(e => console.log(e.message)).finally(() => db.end());
