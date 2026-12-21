import mysql, {
  type ExecuteValues,
  type Pool,
  type RowDataPacket,
} from "mysql2/promise";

const globalForMysql = globalThis as typeof globalThis & {
  __sgMysqlPool?: Pool;
};

function createPool(): Pool {
  return mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "sg_order_place",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

export function getDbPool(): Pool {
  if (!globalForMysql.__sgMysqlPool) {
    globalForMysql.__sgMysqlPool = createPool();
  }
  return globalForMysql.__sgMysqlPool;
}

export async function dbQuery<T extends RowDataPacket[]>(
  sql: string,
  params: ExecuteValues = [],
): Promise<T> {
  const [rows] = await getDbPool().execute<T>(sql, params);
  return rows;
}

export async function dbExecute(
  sql: string,
  params: ExecuteValues = [],
): Promise<void> {
  await getDbPool().execute(sql, params);
}
