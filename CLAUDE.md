# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Development Commands

```bash
# Build the TypeScript project
npm run build

# Start the server (requires build first)
npm start

# Development workflow (builds and runs)
npm run dev

# Clean build directory
npm run clean
```

## Environment Setup

This MCP server requires Snowflake connection details via environment variables:

1. Copy `.env.example` to `.env`
2. Configure required variables: `SNOWFLAKE_ACCOUNT` and `SNOWFLAKE_USERNAME`
3. Optional variables: `SNOWFLAKE_DATABASE`, `SNOWFLAKE_SCHEMA`, `SNOWFLAKE_WAREHOUSE`, `SNOWFLAKE_ROLE`

Authentication uses Snowflake's `EXTERNALBROWSER` method, which opens a web browser for login.

## Architecture Overview

This is a Model Context Protocol (MCP) server that provides Snowflake database integration tools. Key architectural patterns:

### Core Structure
- **Single-file architecture**: All logic is in `src/index.ts`
- **MCP SDK**: Uses `@modelcontextprotocol/sdk` for server implementation
- **Connection management**: Global connection variable with lazy initialization
- **Query tag tracking**: Centralized query tagging for audit/monitoring

### MCP Tools Provided
1. `test_connection` - Verify Snowflake connectivity and get session info
2. `execute_query` - Execute arbitrary SQL queries with optional parameters
3. `get_schemas` - List available databases and schemas
4. `get_tables` - List tables in specific database/schema
5. `get_columns` - Get column information for a table
6. `describe_table` - Get detailed table metadata

### Key Patterns
- **Connection reuse**: Single global connection shared across tools
- **Query tag management**: All queries tagged with `SNOWFLAKE_QUERY_TAG` environment variable (defaults to 'dlh_mcp_claude')
- **Error handling**: Comprehensive try-catch with detailed error messages
- **Parameter binding**: Support for parameterized queries to prevent injection
- **Graceful shutdown**: SIGINT handler for clean connection termination

### TypeScript Configuration
- Target: ES2022 with ESNext modules
- Output: Transpiled to `build/` directory
- Source maps enabled for debugging
- Strict mode enabled

## Usage with Claude Desktop

Configure in `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "snowflake": {
      "command": "node",
      "args": ["D:\\absolute\\path\\to\\build\\index.js"],
      "env": {
        "SNOWFLAKE_ACCOUNT": "your_account",
        "SNOWFLAKE_USERNAME": "your_username"
      }
    }
  }
}
```

Must use absolute paths to the compiled `build/index.js` file.