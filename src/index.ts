#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import snowflake, { RowStatement, SnowflakeError } from "snowflake-sdk";

// Types for Snowflake configuration
interface SnowflakeConfig {
  account: string;
  username: string;
  database?: string;
  schema?: string;
  warehouse?: string;
  role?: string;
}

// Create server instance
const server = new McpServer({
  name: "dlh-snowflake-mcp-server",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
  },
});

// Global connection variable
let connection: any | null = null;

// Query tag configuration - centralized configuration
const QUERY_TAG = process.env.SNOWFLAKE_QUERY_TAG || 'dlh_mcp_claude';

// Helper function to get Snowflake configuration from environment
function getSnowflakeConfig(): SnowflakeConfig {
  const config: SnowflakeConfig = {
    account: process.env.SNOWFLAKE_ACCOUNT || "",
    username: process.env.SNOWFLAKE_USERNAME || "",
    database: process.env.SNOWFLAKE_DATABASE,
    schema: process.env.SNOWFLAKE_SCHEMA,
    warehouse: process.env.SNOWFLAKE_WAREHOUSE,
    role: process.env.SNOWFLAKE_ROLE,
  };

  if (!config.account || !config.username) {
    throw new Error("SNOWFLAKE_ACCOUNT and SNOWFLAKE_USERNAME environment variables are required");
  }

  return config;
}

// Helper function to create Snowflake connection
async function createConnection(): Promise<any> {
  return new Promise((resolve, reject) => {

    const config = getSnowflakeConfig();

    const connectionOptions: any = {
      account: config.account,
      username: config.username,
      authenticator: "EXTERNALBROWSER",
      database: config.database,
      schema: config.schema,
      warehouse: config.warehouse,
      role: config.role,
    };
    
    try {
      const conn = snowflake.createConnection(connectionOptions);

      conn.connectAsync(async (err, conn) => {
        if (err) {
          console.error("Failed to connect to Snowflake:", err);
          reject(err);
        } else {
          console.error("Successfully connected to Snowflake");
          
          // Set the query tag immediately after connection
          try {
            await setQueryTagOnConnection(conn);
            console.log(`Query tag set to: ${QUERY_TAG}`);
          } catch (tagError) {
            console.warn(`Warning: Failed to set query tag: ${tagError}`);
            // Don't reject connection for query tag failure
          }
          
          resolve(conn);
        }
      });
    } catch (error) {
      console.error("Error calling snowflake.createConnection:", error);
      reject(error);
    }
  });
}

// Helper function to set query tag on a connection
async function setQueryTagOnConnection(conn: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const setTagQuery = `ALTER SESSION SET QUERY_TAG = '${QUERY_TAG}'`;
    
    conn.execute({
      sqlText: setTagQuery,
      complete: (err: SnowflakeError | undefined, stmt: RowStatement, rows?: any[]) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      },
    });
  });
}

// Helper function to ensure query tag is set before executing queries
async function ensureQueryTagSet(): Promise<void> {
  if (!connection) {
    connection = await createConnection();
    return; // Query tag is set during connection creation
  }
  
  // Check if query tag is already set correctly
  try {
    const currentTag = await executeQueryDirect("SELECT CURRENT_QUERY_TAG() AS current_tag");
    if (currentTag[0]?.CURRENT_TAG !== QUERY_TAG) {
      await setQueryTagOnConnection(connection);
    }
  } catch (error) {
    console.warn(`Warning: Could not verify/set query tag: ${error}`);
  }
}

// Direct query execution without query tag management (for internal use)
async function executeQueryDirect(sqlText: string, binds?: any[]): Promise<any[]> {
  if (!connection) {
    connection = await createConnection();
  }

  return new Promise((resolve, reject) => {
    connection!.execute({
      sqlText,
      binds,
      complete: (err: SnowflakeError | undefined, stmt: RowStatement, rows?: any[]) => {
        if (err) {
          console.error("Query execution failed:", err);
          reject(err);
        } else {
          resolve(rows || []);
        }
      },
    });
  });
}

// Helper function to execute SQL query with automatic query tag management
async function executeQuery(sqlText: string, binds?: any[]): Promise<any[]> {
  // Ensure connection exists and query tag is set
  await ensureQueryTagSet();

  // Skip setting query tag for queries that are already setting it
  const trimmedSql = sqlText.trim().toUpperCase();
  const isQueryTagCommand = trimmedSql.startsWith('ALTER SESSION SET QUERY_TAG') || 
                           trimmedSql.includes('CURRENT_QUERY_TAG()');

  if (isQueryTagCommand) {
    // Execute directly for query tag management queries
    return executeQueryDirect(sqlText, binds);
  }

  // For all other queries, ensure they have the proper query tag
  return new Promise((resolve, reject) => {
    connection!.execute({
      sqlText,
      binds,
      complete: (err: SnowflakeError | undefined, stmt: RowStatement, rows?: any[]) => {
        if (err) {
          console.error("Query execution failed:", err);
          reject(err);
        } else {
          resolve(rows || []);
        }
      },
    });
  });
}

// Test connection tool
server.tool(
  "test_connection",
  "Test the connection to Snowflake",
  {},
  async () => {
    try {
      if (!connection) {
        connection = await createConnection();
      }
      
      const result = await executeQuery("SELECT CURRENT_VERSION() AS VERSION, CURRENT_USER() AS USER, CURRENT_ROLE() AS ROLE, CURRENT_QUERY_TAG() AS QUERY_TAG");
      
      return {
        content: [
          {
            type: "text",
            text: `Connection successful!\n${JSON.stringify(result[0], null, 2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Connection failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Execute SQL query tool
server.tool(
  "execute_query",
  "Execute a SQL query in Snowflake",
  {
    sql: z.string().describe("The SQL query to execute"),
    parameters: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])).optional().describe("Optional parameters for parameterized queries"),
  },
  async ({ sql, parameters }) => {
    try {
      const result = await executeQuery(sql, parameters);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Query execution failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Get schemas tool
server.tool(
  "get_schemas",
  "List available databases and schemas in Snowflake",
  {},
  async () => {
    try {
      const databases = await executeQuery("SHOW DATABASES");
      const schemas = await executeQuery("SHOW SCHEMAS");
      
      return {
        content: [
          {
            type: "text",
            text: `Databases:\n${JSON.stringify(databases, null, 2)}\n\nSchemas:\n${JSON.stringify(schemas, null, 2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get schemas: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Get tables tool
server.tool(
  "get_tables",
  "List tables in a specific database and schema",
  {
    database: z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: z.string().optional().describe("Schema name (uses current schema if not specified)"),
  },
  async ({ database, schema }) => {
    try {
      let query = "SHOW TABLES";
      if (database && schema) {
        query += ` IN SCHEMA ${database}.${schema}`;
      } else if (database) {
        query += ` IN DATABASE ${database}`;
      } else if (schema) {
        query += ` IN SCHEMA ${schema}`;
      }
      
      const result = await executeQuery(query);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get tables: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Get columns tool
server.tool(
  "get_columns",
  "Get column information for a specific table",
  {
    table: z.string().describe("Table name"),
    database: z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: z.string().optional().describe("Schema name (uses current schema if not specified)"),
  },
  async ({ table, database, schema }) => {
    try {
      let tableName = table;
      if (database && schema) {
        tableName = `${database}.${schema}.${table}`;
      } else if (database) {
        tableName = `${database}.${table}`;
      } else if (schema) {
        tableName = `${schema}.${table}`;
      }
      
      const result = await executeQuery(`SHOW COLUMNS IN TABLE ${tableName}`);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get columns: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Describe table tool
server.tool(
  "describe_table",
  "Get detailed metadata for a specific table",
  {
    table: z.string().describe("Table name"),
    database: z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: z.string().optional().describe("Schema name (uses current schema if not specified)"),
  },
  async ({ table, database, schema }) => {
    try {
      let tableName = table;
      if (database && schema) {
        tableName = `${database}.${schema}.${table}`;
      } else if (database) {
        tableName = `${database}.${table}`;
      } else if (schema) {
        tableName = `${schema}.${table}`;
      }
      
      const result = await executeQuery(`DESCRIBE TABLE ${tableName}`);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to describe table: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Start the server
async function main() {
  console.log(`Starting dlh-snowflake-mcp-server with query tag: ${QUERY_TAG}`);
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("DLH Snowflake MCP Server running on stdio");
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.error("Shutting down DLH Snowflake MCP Server...");
  if (connection) {
    await new Promise<void>((resolve) => {
      connection!.destroy((err: SnowflakeError | undefined) => {
        if (err) {
          console.error("Error closing connection:", err);
        }
        resolve();
      });
    });
  }
  process.exit(0);
});

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
