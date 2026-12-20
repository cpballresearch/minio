// Builds minio-local:source from this repository and recreates minio_cpb with it.
// Runs on the Docker host itself. Does the steps of deploy-cpb.sh, with the code from GitHub.
// The data folder is a bind mount and is never touched. The real
// credentials are in the Jenkins secret file minio-cpb-env, a copy of .env.cpb.

// Runs docker compose for the project on this host, with the env file from Jenkins.
def compose(String arguments) {
    withCredentials([file(credentialsId: 'minio-cpb-env', variable: 'ENV_FILE')]) {
        sh 'cd "$MINIO_DIR" && docker compose -f docker-compose.yml -f "$WORKSPACE/docker-compose.jenkins.yml" ' + arguments
    }
}

// Waits up to 30 seconds for HTTP 200.
def waitUntilHealthy() {
    sh '''
        set +x
        end=$(($(date +%s) + 30))
        while [ "$(date +%s)" -lt "$end" ]; do
            code=$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:9200/minio/health/live || true)
            if [ "$code" = 200 ]; then echo 'minio_cpb is healthy'; exit 0; fi
            sleep 1
        done
        echo "minio_cpb is not healthy after 30 seconds, last HTTP status: $code"
        exit 1
    '''
}

pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        skipDefaultCheckout()
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 45, unit: 'MINUTES')
    }

    triggers {
        githubPush()
    }

    parameters {
        booleanParam(name: 'BUILD_UI', defaultValue: false, description: 'Build console/web-app first. Otherwise the committed build is used.')
        string(name: 'DEPLOY_DIR', defaultValue: '', trim: true, description: 'Folder of the compose project of minio_cpb. Empty: read it from the running container.')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                // Files that an earlier BUILD_UI run left would be compiled into the server.
                sh 'git clean -fdxq -- console/web-app/build'
            }
        }

        stage('Find deploy folder') {
            steps {
                script {
                    env.MINIO_DIR = params.DEPLOY_DIR ?: sh(
                        returnStdout: true,
                        script: '''docker inspect minio_cpb --format '{{ index .Config.Labels "com.docker.compose.project.working_dir" }}' '''
                    ).trim()
                }
                // Stops here, before the build, if the compose project or the credential does not work.
                // A dry run changes nothing. `compose config` would also read the env files of the other services.
                // The message of compose is hidden because it can quote lines of the env file.
                compose 'up --dry-run -d --no-deps --force-recreate minio_cpb >/dev/null 2>&1 || { echo "Cannot use the compose project in $MINIO_DIR with the credential minio-cpb-env"; exit 1; }'
            }
        }

        stage('Build UI') {
            when { expression { params.BUILD_UI } }
            environment {
                // Jenkins sets CI=true, which turns warnings into errors in react-scripts.
                CI = 'false'
                COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
            }
            steps {
                dir('console/web-app') {
                    sh 'npx --yes corepack yarn install --immutable'
                    sh 'npx react-scripts build'
                }
            }
        }

        stage('Keep rollback image') {
            steps {
                sh '''
                    if docker image inspect minio-local:source >/dev/null 2>&1; then
                        docker tag minio-local:source minio-local:prev
                    fi
                '''
            }
        }

        stage('Build image') {
            steps {
                // Placeholders for variables that the compose file requires. They do not get into the image.
                sh 'MINIO_ROOT_USER=x MINIO_ROOT_PASSWORD=x docker compose -f docker-compose.local.yml build'
            }
        }

        stage('Release') {
            stages {
                stage('Deploy') {
                    steps {
                        compose 'up -d --no-deps --force-recreate minio_cpb'
                    }
                }
                stage('Health check') {
                    steps {
                        waitUntilHealthy()
                    }
                }
            }
            post {
                // Also when the build is stopped or runs out of time in the middle of a release.
                unsuccessful {
                    // With "tty: true" the server logs its root credentials, so those lines are left out.
                    sh 'docker logs --tail 30 minio_cpb 2>&1 | grep -vE "RootUser|RootPass" || true'
                    sh '''
                        docker image inspect minio-local:prev >/dev/null 2>&1 || { echo 'No minio-local:prev, so no rollback'; exit 1; }
                        docker tag minio-local:prev minio-local:source
                    '''
                    compose 'up -d --no-deps --force-recreate minio_cpb'
                    waitUntilHealthy()
                    echo 'Rolled back to minio-local:prev'
                }
            }
        }
    }
}
