-- ETL GUI Application - Snowflake Setup Script
-- Run this script to set up the complete SPCS environment

-- ==============================================
-- 1. Create Database and Schemas
-- ==============================================
CREATE DATABASE IF NOT EXISTS SPCS_GUI_APP;

USE DATABASE SPCS_GUI_APP;

CREATE SCHEMA IF NOT EXISTS APP;
CREATE SCHEMA IF NOT EXISTS DATA;
CREATE SCHEMA IF NOT EXISTS WORKFLOWS;

-- ==============================================
-- 2. Create Image Repository
-- ==============================================
CREATE IMAGE REPOSITORY IF NOT EXISTS SPCS_GUI_APP.APP.IMAGE_REPO;

-- Get repository URL (use this for docker push)
SHOW IMAGE REPOSITORIES IN SCHEMA SPCS_GUI_APP.APP;

-- ==============================================
-- 3. Create Compute Pool
-- ==============================================
CREATE COMPUTE POOL IF NOT EXISTS SPCS_GUI_APP_POOL
    MIN_NODES = 1
    MAX_NODES = 1
    INSTANCE_FAMILY = CPU_X64_XS
    AUTO_RESUME = TRUE
    AUTO_SUSPEND_SECS = 3600;

-- Check compute pool status
DESCRIBE COMPUTE POOL SPCS_GUI_APP_POOL;

-- ==============================================
-- 4. Create Workflow Storage Table
-- ==============================================
CREATE TABLE IF NOT EXISTS SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS (
    ID VARCHAR PRIMARY KEY,
    NAME VARCHAR NOT NULL,
    DESCRIPTION VARCHAR,
    WORKFLOW_JSON VARIANT NOT NULL,
    CREATED_AT TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
    UPDATED_AT TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
    CREATED_BY VARCHAR
);

-- ==============================================
-- 5. Create Jobs Management Table
-- ==============================================
CREATE TABLE IF NOT EXISTS SPCS_GUI_APP.WORKFLOWS.JOBS (
    ID VARCHAR PRIMARY KEY,
    NAME VARCHAR NOT NULL,
    DESCRIPTION VARCHAR,
    WORKFLOW_ID VARCHAR NOT NULL REFERENCES SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS(ID),
    JOB_TYPE VARCHAR NOT NULL,  -- 'scheduled' or 'triggered'
    STATUS VARCHAR DEFAULT 'suspended',  -- 'suspended', 'running', 'failed'
    
    -- Schedule configuration (for scheduled jobs)
    SCHEDULE_TYPE VARCHAR,  -- 'interval' or 'cron'
    INTERVAL_VALUE INTEGER,
    INTERVAL_UNIT VARCHAR,  -- 'SECONDS', 'MINUTES', 'HOURS'
    CRON_EXPRESSION VARCHAR,
    TIMEZONE VARCHAR DEFAULT 'Asia/Tokyo',
    
    -- Trigger configuration (for triggered jobs)
    TRIGGER_TYPE VARCHAR,  -- 'stream'
    SOURCE_DATABASE VARCHAR,
    SOURCE_SCHEMA VARCHAR,
    SOURCE_TABLE VARCHAR,
    STREAM_TYPE VARCHAR DEFAULT 'standard',  -- 'standard' or 'append_only'
    CHECK_INTERVAL_MINUTES INTEGER DEFAULT 5,
    
    -- Snowflake object references
    TASK_NAME VARCHAR,
    STREAM_NAME VARCHAR,
    WAREHOUSE VARCHAR,
    SERVERLESS_SIZE VARCHAR DEFAULT 'XSMALL',
    
    -- Timestamps
    CREATED_AT TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
    UPDATED_AT TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
    LAST_RUN_AT TIMESTAMP_NTZ,
    NEXT_RUN_AT TIMESTAMP_NTZ,
    CREATED_BY VARCHAR
);

-- Create index for faster lookups
CREATE OR REPLACE INDEX IF NOT EXISTS IDX_JOBS_WORKFLOW_ID 
    ON SPCS_GUI_APP.WORKFLOWS.JOBS(WORKFLOW_ID);

-- ==============================================
-- 6. Copy Sample Data (Optional)
-- ==============================================
-- Uncomment if you want to copy sample data
-- CREATE TABLE IF NOT EXISTS SPCS_GUI_APP.DATA.FIN_CUSTOMERS AS 
--     SELECT * FROM GUI_APPS.IMPORT_DATA.FIN_CUSTOMERS;
-- CREATE TABLE IF NOT EXISTS SPCS_GUI_APP.DATA.FIN_TRANSACTION AS 
--     SELECT * FROM GUI_APPS.IMPORT_DATA.FIN_TRANSACTION;

-- ==============================================
-- 7. Create Service (After pushing Docker image)
-- ==============================================
-- Run after: docker push <repository_url>/etl-gui:latest

CREATE SERVICE IF NOT EXISTS SPCS_GUI_APP.APP.ETL_GUI_SERVICE
  IN COMPUTE POOL SPCS_GUI_APP_POOL
  FROM SPECIFICATION $$
spec:
  containers:
    - name: etl-gui
      image: /spcs_gui_app/app/image_repo/etl-gui:latest
      env:
        SNOWFLAKE_DATABASE: SPCS_GUI_APP
        SNOWFLAKE_SCHEMA: DATA
        SNOWFLAKE_WAREHOUSE: COMPUTE_WH
      resources:
        requests:
          memory: 1Gi
          cpu: 1
        limits:
          memory: 2Gi
          cpu: 2
  endpoints:
    - name: app
      port: 8080
      public: true
$$
  MIN_INSTANCES=1
  MAX_INSTANCES=1;

-- ==============================================
-- 8. Check Service Status and Get URL
-- ==============================================
-- Check service status
SELECT SYSTEM$GET_SERVICE_STATUS('SPCS_GUI_APP.APP.ETL_GUI_SERVICE');

-- Get service logs
CALL SYSTEM$GET_SERVICE_LOGS('SPCS_GUI_APP.APP.ETL_GUI_SERVICE', '0', 'etl-gui', 100);

-- Get endpoint URL
SHOW ENDPOINTS IN SERVICE SPCS_GUI_APP.APP.ETL_GUI_SERVICE;

-- ==============================================
-- 9. Cleanup (If needed)
-- ==============================================
-- DROP SERVICE IF EXISTS SPCS_GUI_APP.APP.ETL_GUI_SERVICE;
-- DROP COMPUTE POOL IF EXISTS SPCS_GUI_APP_POOL;
