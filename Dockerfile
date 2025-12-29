
FROM node:20-bookworm

WORKDIR /app

# --- System Dependencies ---
# Install OpenJDK 17 and other essential tools for Android SDK
RUN apt-get update && apt-get install -y \
    openjdk-17-jdk \
    unzip \
    wget \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set JAVA_HOME
ENV JAVA_HOME /usr/lib/jvm/java-17-openjdk-amd64
ENV PATH $JAVA_HOME/bin:$PATH

# --- Android SDK Setup ---
ENV ANDROID_HOME /opt/android-sdk
ENV PATH ${PATH}:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools:${ANDROID_HOME}/emulator

# Download and install Android Command Line Tools
# Version: commandlinetools-linux-11076708_latest.zip (Standard latest as of late 2024/2025)
RUN mkdir -p ${ANDROID_HOME}/cmdline-tools && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O android_tools.zip && \
    unzip -q android_tools.zip -d ${ANDROID_HOME}/cmdline-tools && \
    mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest && \
    rm android_tools.zip

# Accept Licenses
RUN yes | sdkmanager --licenses

# Install Android Platforms and Build Tools
# Installing platform-34 (Android 14) and build-tools 34.0.0
RUN sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"

# Install global NPM tools
RUN npm install -g eas-cli

# --- Web App Setup (next/ folder) ---
COPY next/package.json next/package-lock.json* ./next/
RUN cd next && npm install --legacy-peer-deps

# --- Mobile App Setup ---
COPY mobile_app/package.json mobile_app/package-lock.json* ./mobile_app/
RUN cd mobile_app && npm install --legacy-peer-deps

# --- Source Code ---
RUN rm -rf mobile_app/.expo
COPY . .

# --- Ports ---
EXPOSE 3000 8084 3001

# Enable Expo Debugging
ENV EXPO_DEBUG=true
ENV EXPO_WEB=1
ENV EXPO_NO_DOTENV=1
ENV EXPO_USE_METRO_WORKSPACE_ROOT=1

# --- Startup ---
CMD sh -c "cd next && node log-server.js & cd mobile_app && npx expo start --web --lan --port 8084 & cd next && npm run dev -- --hostname 0.0.0.0"
