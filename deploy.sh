#!/bin/bash
# ETL GUI Application - Build and Deploy Script for Snowpark Container Services

set -e

# ============================================
# Configuration - UPDATE THESE VALUES
# ============================================
# Get your image repository URL by running:
#   SHOW IMAGE REPOSITORIES IN SCHEMA <your_database>.<your_schema>;
IMAGE_REPO="<ACCOUNT>.registry.snowflakecomputing.com/<database>/<schema>/<repo>"
IMAGE_NAME="etl-gui-app"
IMAGE_TAG="latest"
FULL_IMAGE="${IMAGE_REPO}/${IMAGE_NAME}:${IMAGE_TAG}"

echo "========================================"
echo "ETL GUI Application - Build & Deploy"
echo "========================================"

# Validate configuration
if [[ "$IMAGE_REPO" == *"<ACCOUNT>"* ]]; then
    echo "ERROR: Please update IMAGE_REPO in this script with your actual values."
    echo "Run the following SQL to get your repository URL:"
    echo "  SHOW IMAGE REPOSITORIES IN SCHEMA <your_database>.<your_schema>;"
    exit 1
fi

# Step 1: Build Docker image
echo ""
echo "[1/4] Building Docker image for linux/amd64..."
docker build --platform linux/amd64 -t ${IMAGE_NAME}:${IMAGE_TAG} .

# Step 2: Tag image for Snowflake registry
echo ""
echo "[2/4] Tagging image for Snowflake registry..."
docker tag ${IMAGE_NAME}:${IMAGE_TAG} ${FULL_IMAGE}

# Step 3: Login to Snowflake registry
echo ""
echo "[3/4] Logging in to Snowflake registry..."
echo "If not logged in, run: snow spcs image-registry login --connection <CONNECTION_NAME>"
read -p "Press Enter to continue after logging in..."

# Step 4: Push image
echo ""
echo "[4/4] Pushing image to Snowflake registry..."
docker push ${FULL_IMAGE}

echo ""
echo "========================================"
echo "Image pushed successfully!"
echo ""
echo "To create the service, run the following SQL in Snowflake:"
echo ""
echo "CREATE SERVICE <DB>.<SCHEMA>.ETL_GUI_SERVICE"
echo "  IN COMPUTE POOL <COMPUTE_POOL>"
echo "  FROM SPECIFICATION \$\$"
echo "spec:"
echo "  containers:"
echo "    - name: etl-gui"
echo "      image: /${IMAGE_NAME}:${IMAGE_TAG}"
echo "      resources:"
echo "        requests:"
echo "          memory: 2G"
echo "          cpu: 1"
echo "        limits:"
echo "          memory: 4G"
echo "          cpu: 2"
echo "  endpoints:"
echo "    - name: app"
echo "      port: 80"
echo "      public: true"
echo "\$\$;"
echo ""
echo "To get the service URL:"
echo "  SHOW ENDPOINTS IN SERVICE <DB>.<SCHEMA>.ETL_GUI_SERVICE;"
echo "========================================"
