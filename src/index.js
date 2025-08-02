#!/usr/bin/env node
"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
var stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
var zod_1 = require("zod");
var snowflake = require("snowflake-sdk");
// Create server instance
var server = new mcp_js_1.McpServer({
    name: "snowflake-mcp-server",
    version: "1.0.0",
    capabilities: {
        resources: {},
        tools: {},
    },
});
// Global connection variable
var connection = null;
// Helper function to get Snowflake configuration from environment
function getSnowflakeConfig() {
    var config = {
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
function createConnection() {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            return [2 /*return*/, new Promise(function (resolve, reject) {
                    var config = getSnowflakeConfig();
                    var connectionOptions = {
                        account: config.account,
                        username: config.username,
                        authenticator: "EXTERNALBROWSER",
                        database: config.database,
                        schema: config.schema,
                        warehouse: config.warehouse,
                        role: config.role,
                    };
                    var conn = snowflake.createConnection(connectionOptions);
                    conn.connect(function (err, conn) {
                        if (err) {
                            console.error("Failed to connect to Snowflake:", err);
                            reject(err);
                        }
                        else {
                            console.error("Successfully connected to Snowflake");
                            resolve(conn);
                        }
                    });
                })];
        });
    });
}
// Helper function to execute SQL query
function executeQuery(sqlText, binds) {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!!connection) return [3 /*break*/, 2];
                    return [4 /*yield*/, createConnection()];
                case 1:
                    connection = _a.sent();
                    _a.label = 2;
                case 2: return [2 /*return*/, new Promise(function (resolve, reject) {
                        connection.execute({
                            sqlText: sqlText,
                            binds: binds,
                            complete: function (err, stmt, rows) {
                                if (err) {
                                    console.error("Query execution failed:", err);
                                    reject(err);
                                }
                                else {
                                    resolve(rows || []);
                                }
                            },
                        });
                    })];
            }
        });
    });
}
// Test connection tool
server.tool("test_connection", "Test the connection to Snowflake", {}, function () { return __awaiter(void 0, void 0, void 0, function () {
    var result, error_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 4, , 5]);
                if (!!connection) return [3 /*break*/, 2];
                return [4 /*yield*/, createConnection()];
            case 1:
                connection = _a.sent();
                _a.label = 2;
            case 2: return [4 /*yield*/, executeQuery("SELECT CURRENT_VERSION() AS VERSION, CURRENT_USER() AS USER, CURRENT_ROLE() AS ROLE")];
            case 3:
                result = _a.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Connection successful!\n".concat(JSON.stringify(result[0], null, 2)),
                            },
                        ],
                    }];
            case 4:
                error_1 = _a.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Connection failed: ".concat(error_1 instanceof Error ? error_1.message : String(error_1)),
                            },
                        ],
                    }];
            case 5: return [2 /*return*/];
        }
    });
}); });
// Execute SQL query tool
server.tool("execute_query", "Execute a SQL query in Snowflake", {
    sql: zod_1.z.string().describe("The SQL query to execute"),
    parameters: zod_1.z.array(zod_1.z.any()).optional().describe("Optional parameters for parameterized queries"),
}, function (_a) { return __awaiter(void 0, [_a], void 0, function (_b) {
    var result, error_2;
    var sql = _b.sql, parameters = _b.parameters;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 2, , 3]);
                return [4 /*yield*/, executeQuery(sql, parameters)];
            case 1:
                result = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    }];
            case 2:
                error_2 = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Query execution failed: ".concat(error_2 instanceof Error ? error_2.message : String(error_2)),
                            },
                        ],
                    }];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Get schemas tool
server.tool("get_schemas", "List available databases and schemas in Snowflake", {}, function () { return __awaiter(void 0, void 0, void 0, function () {
    var databases, schemas, error_3;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 3, , 4]);
                return [4 /*yield*/, executeQuery("SHOW DATABASES")];
            case 1:
                databases = _a.sent();
                return [4 /*yield*/, executeQuery("SHOW SCHEMAS")];
            case 2:
                schemas = _a.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Databases:\n".concat(JSON.stringify(databases, null, 2), "\n\nSchemas:\n").concat(JSON.stringify(schemas, null, 2)),
                            },
                        ],
                    }];
            case 3:
                error_3 = _a.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Failed to get schemas: ".concat(error_3 instanceof Error ? error_3.message : String(error_3)),
                            },
                        ],
                    }];
            case 4: return [2 /*return*/];
        }
    });
}); });
// Get tables tool
server.tool("get_tables", "List tables in a specific database and schema", {
    database: zod_1.z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: zod_1.z.string().optional().describe("Schema name (uses current schema if not specified)"),
}, function (_a) { return __awaiter(void 0, [_a], void 0, function (_b) {
    var query, result, error_4;
    var database = _b.database, schema = _b.schema;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 2, , 3]);
                query = "SHOW TABLES";
                if (database && schema) {
                    query += " IN SCHEMA ".concat(database, ".").concat(schema);
                }
                else if (database) {
                    query += " IN DATABASE ".concat(database);
                }
                else if (schema) {
                    query += " IN SCHEMA ".concat(schema);
                }
                return [4 /*yield*/, executeQuery(query)];
            case 1:
                result = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    }];
            case 2:
                error_4 = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Failed to get tables: ".concat(error_4 instanceof Error ? error_4.message : String(error_4)),
                            },
                        ],
                    }];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Get columns tool
server.tool("get_columns", "Get column information for a specific table", {
    table: zod_1.z.string().describe("Table name"),
    database: zod_1.z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: zod_1.z.string().optional().describe("Schema name (uses current schema if not specified)"),
}, function (_a) { return __awaiter(void 0, [_a], void 0, function (_b) {
    var tableName, result, error_5;
    var table = _b.table, database = _b.database, schema = _b.schema;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 2, , 3]);
                tableName = table;
                if (database && schema) {
                    tableName = "".concat(database, ".").concat(schema, ".").concat(table);
                }
                else if (database) {
                    tableName = "".concat(database, ".").concat(table);
                }
                else if (schema) {
                    tableName = "".concat(schema, ".").concat(table);
                }
                return [4 /*yield*/, executeQuery("SHOW COLUMNS IN TABLE ".concat(tableName))];
            case 1:
                result = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    }];
            case 2:
                error_5 = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Failed to get columns: ".concat(error_5 instanceof Error ? error_5.message : String(error_5)),
                            },
                        ],
                    }];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Describe table tool
server.tool("describe_table", "Get detailed metadata for a specific table", {
    table: zod_1.z.string().describe("Table name"),
    database: zod_1.z.string().optional().describe("Database name (uses current database if not specified)"),
    schema: zod_1.z.string().optional().describe("Schema name (uses current schema if not specified)"),
}, function (_a) { return __awaiter(void 0, [_a], void 0, function (_b) {
    var tableName, result, error_6;
    var table = _b.table, database = _b.database, schema = _b.schema;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 2, , 3]);
                tableName = table;
                if (database && schema) {
                    tableName = "".concat(database, ".").concat(schema, ".").concat(table);
                }
                else if (database) {
                    tableName = "".concat(database, ".").concat(table);
                }
                else if (schema) {
                    tableName = "".concat(schema, ".").concat(table);
                }
                return [4 /*yield*/, executeQuery("DESCRIBE TABLE ".concat(tableName))];
            case 1:
                result = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    }];
            case 2:
                error_6 = _c.sent();
                return [2 /*return*/, {
                        content: [
                            {
                                type: "text",
                                text: "Failed to describe table: ".concat(error_6 instanceof Error ? error_6.message : String(error_6)),
                            },
                        ],
                    }];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Start the server
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var transport;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    transport = new stdio_js_1.StdioServerTransport();
                    return [4 /*yield*/, server.connect(transport)];
                case 1:
                    _a.sent();
                    console.error("DLH Snowflake MCP Server running on stdio");
                    return [2 /*return*/];
            }
        });
    });
}
// Handle graceful shutdown
process.on('SIGINT', function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                console.error("Shutting down DLH Snowflake MCP Server...");
                if (!connection) return [3 /*break*/, 2];
                return [4 /*yield*/, new Promise(function (resolve) {
                        connection.destroy(function (err) {
                            if (err) {
                                console.error("Error closing connection:", err);
                            }
                            resolve();
                        });
                    })];
            case 1:
                _a.sent();
                _a.label = 2;
            case 2:
                process.exit(0);
                return [2 /*return*/];
        }
    });
}); });
main().catch(function (error) {
    console.error("Fatal error in main():", error);
    process.exit(1);
});
