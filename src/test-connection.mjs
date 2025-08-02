import snowflake from 'snowflake-sdk';

console.log('=== TERMINAL TEST ===');
console.log('Snowflake object type:', typeof snowflake);
console.log('Available methods:', Object.keys(snowflake));
console.log('createConnection type:', typeof snowflake.createConnection);

// Test the actual connection
const connectionOptions = {
  account: 'serko-nonprod',
  username: 'Edgar.Taboada@serko.com',
  authenticator: 'EXTERNALBROWSER',
  database: 'SOURCE_DEV',
  schema: 'GETTHERE',
  warehouse: 'DE_WH',
  role: 'DE_DEV'
};

try {
  console.log('Attempting to create connection...');
  const conn = snowflake.createConnection(connectionOptions);
  console.log('Connection object created:', typeof conn);
  
  conn.connectAsync((err, connection) => {
    if (err) {
      console.error('Connection failed:', err.message);
      process.exit(1);
    } else {
      console.log('✅ Connection successful!');
      connection.destroy(() => process.exit(0));
    }
  });
} catch (error) {
  console.error('❌ Error creating connection:', error.message);
  process.exit(1);
}