/**
 * Jenkins declarative pipeline: Node.js 20 build and Azure Web App (zip) deploy.
 *
 * Prerequisites (Jenkins):
 * - Global Tool Configuration: NodeJS installation named "node20" (Node 20.x).
 * - Azure CLI on agents (PATH includes /usr/local/bin or /opt/homebrew/bin on macOS agents).
 * - Credentials (IDs can be changed below to match your Jenkins store):
 *   - azure-service-principal (Username with password: client ID / client secret)
 *   - azure-tenant-id (Secret text)
 *   - azure-subscription-id (Secret text)
 * - Set RESOURCE_GROUP to the Azure resource group that contains APP_NAME.
 */
pipeline {
    agent any

    tools {
        nodejs 'node20'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        APP_NAME = 'collateralvaluationfrontend'
        RESOURCE_GROUP = 'POC'
        NODE_OPTIONS = '--max-old-space-size=4096'
        PATH = "/opt/homebrew/bin:/usr/local/bin:${env.PATH}"
    }

    triggers {
        githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Preflight Node') {
            steps {
                sh '''
                    set +e
                    echo "NODE_HOME=${NODE_HOME:-}"
                    echo "PATH=$PATH"
                    node -v
                    NODE_STATUS=$?
                    npm -v
                    NPM_STATUS=$?
                    set -e

                    if [ "$NODE_STATUS" -ne 0 ] || [ "$NPM_STATUS" -ne 0 ]; then
                      echo "Node.js/npm not available on this Jenkins node."
                      echo "Configure Manage Jenkins > Tools with NodeJS name 'node20', then re-run."
                      exit 1
                    fi

                    NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo "")
                    if [ -z "$NODE_MAJOR" ] || [ "$NODE_MAJOR" -lt 20 ] || [ "$NODE_MAJOR" -ge 21 ]; then
                      echo "This project requires Node.js 20.x."
                      echo "Current Node major: ${NODE_MAJOR:-unknown}"
                      echo "Fix: Global Tool Configuration > NodeJS named 'node20' (e.g. 20.18.x LTS)."
                      exit 1
                    fi
                '''
            }
        }

        stage('Install') {
            steps {
                sh '''
                    set -eu
                    npm ci
                '''
            }
        }

        stage('Build') {
            steps {
                sh '''
                    set -eu
                    npm run build
                    echo "Build output:"
                    ls -la build/
                '''
            }
        }

        stage('Package for Azure') {
            steps {
                sh '''
                    set -eu
                    rm -f deploy.zip
                    if ! command -v zip >/dev/null 2>&1; then
                      echo "zip(1) is required to build the deployment archive. Install zip on the agent."
                      exit 1
                    fi
                    zip -r deploy.zip build/ \
                      -x '.git/*' \
                      -x '.git/**/*'
                    ls -la deploy.zip
                '''
            }
        }

        stage('Preflight Azure CLI') {
            steps {
                sh '''
                    echo "PATH=$PATH"
                    if command -v az >/dev/null 2>&1; then
                      which az
                      az version
                      exit 0
                    fi

                    echo "Azure CLI not found on this Jenkins runtime PATH."
                    echo "Install Azure CLI on the agent and ensure PATH includes /opt/homebrew/bin or /usr/local/bin."
                    exit 1
                '''
            }
        }

        stage('Deploy to Azure Web App') {
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'azure-service-principal', usernameVariable: 'AZURE_CLIENT_ID', passwordVariable: 'AZURE_CLIENT_SECRET'),
                    string(credentialsId: 'azure-tenant-id', variable: 'AZURE_TENANT_ID'),
                    string(credentialsId: 'azure-subscription-id', variable: 'AZURE_SUBSCRIPTION_ID')
                ]) {
                    sh """
                        az login --service-principal \\
                          --username "\${AZURE_CLIENT_ID}" \\
                          --password "\${AZURE_CLIENT_SECRET}" \\
                          --tenant "\${AZURE_TENANT_ID}"

                        az account set --subscription "\${AZURE_SUBSCRIPTION_ID}"

                        az webapp deploy \\
                          --resource-group "\${RESOURCE_GROUP}" \\
                          --name "\${APP_NAME}" \\
                          --src-path deploy.zip \\
                          --type zip
                    """
                }
            }
        }
    }

    post {
        always {
            sh 'command -v az >/dev/null 2>&1 && az logout || true'
            cleanWs(deleteDirs: true)
        }
    }
}
