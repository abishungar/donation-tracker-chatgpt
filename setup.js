import pg from "pg"; import bcrypt from "bcryptjs"; import dotenv from "dotenv"; dotenv.config();
if(!process.env.DATABASE_URL){console.error("Missing DATABASE_URL");process.exit(1)}
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DB_SSL==="true"?{rejectUnauthorized:false}:false});
const reset=process.argv.includes("--reset");
async function main(){const c=await pool.connect();try{await c.query("BEGIN");
if(reset) await c.query("DROP TABLE IF EXISTS activity_logs,donations,contacts,users,groups CASCADE");
await c.query(`CREATE TABLE IF NOT EXISTS groups(id SERIAL PRIMARY KEY,name TEXT NOT NULL,manager_id INTEGER,active BOOLEAN DEFAULT true,created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN('admin','manager','user')),group_id INTEGER REFERENCES groups(id),contact_id INTEGER,active BOOLEAN DEFAULT true,created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS contacts(id SERIAL PRIMARY KEY,first_name TEXT NOT NULL,last_name TEXT NOT NULL,phone TEXT,email TEXT,status TEXT DEFAULT 'active',group_id INTEGER REFERENCES groups(id),created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS donations(id SERIAL PRIMARY KEY,donation_amount NUMERIC(12,2) NOT NULL,contact_id INTEGER REFERENCES contacts(id),group_id_at_donation INTEGER REFERENCES groups(id),donation_date DATE NOT NULL,donation_type TEXT,notes TEXT,added_by INTEGER REFERENCES users(id),created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS activity_logs(id SERIAL PRIMARY KEY,user_id INTEGER,action TEXT,description TEXT,contact_id INTEGER,group_id INTEGER,donation_id INTEGER,created_at TIMESTAMPTZ DEFAULT now());`);
let n=(await c.query("SELECT COUNT(*)::int n FROM users")).rows[0].n;
if(n===0){const hash=await bcrypt.hash("ChangeMe123!",12);
let a=(await c.query("INSERT INTO users(name,email,password_hash,role) VALUES('Test Admin','admin@example.com',$1,'admin') RETURNING id",[hash])).rows[0].id;
let g1=(await c.query("INSERT INTO groups(name) VALUES('Team Alpha') RETURNING id")).rows[0].id;
let g2=(await c.query("INSERT INTO groups(name) VALUES('Team Beta') RETURNING id")).rows[0].id;
let m=(await c.query("INSERT INTO users(name,email,password_hash,role,group_id) VALUES('Test Manager','manager@example.com',$1,'manager',$2) RETURNING id",[hash,g1])).rows[0].id;
await c.query("UPDATE groups SET manager_id=$1 WHERE id=$2",[m,g1]);
let ids=[];for(const [f,l,g] of [["David","Cohen",g1],["Sarah","Levy",g1],["Moshe","Green",g1],["Rachel","Gold",g2],["Aaron","Weiss",g2]]) ids.push((await c.query("INSERT INTO contacts(first_name,last_name,phone,email,group_id) VALUES($1,$2,'555-0100',$3,$4) RETURNING id",[f,l,f.toLowerCase()+"@example.com",g])).rows[0].id);
await c.query("INSERT INTO users(name,email,password_hash,role,group_id,contact_id) VALUES('David Cohen','user@example.com',$1,'user',$2,$3)",[hash,g1,ids[0]]);
for(const d of [[250,ids[0],g1,"2026-08-01","Online",m],[100,ids[0],g1,"2026-08-05","Cash",m],[500,ids[1],g1,"2026-08-06","Check",m],[150,ids[2],g1,"2026-08-08","Online",m],[300,ids[3],g2,"2026-08-10","Online",a],[200,ids[4],g2,"2026-08-12","Cash",a]]) await c.query("INSERT INTO donations(donation_amount,contact_id,group_id_at_donation,donation_date,donation_type,added_by) VALUES($1,$2,$3,$4,$5,$6)",d);
await c.query("INSERT INTO activity_logs(user_id,action,description) VALUES($1,'SYSTEM_SETUP','Sample data and test accounts created')",[a]);
console.log("Setup complete.")}
else console.log("Existing users found. Nothing changed. Use npm run reset-demo to reset.");
await c.query("COMMIT")}catch(e){await c.query("ROLLBACK");throw e}finally{c.release();await pool.end()}}main().catch(e=>{console.error(e);process.exit(1)});