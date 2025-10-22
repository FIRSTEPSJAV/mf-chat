# Etapa de construcción
FROM node:22-alpine AS build

# Establecer el directorio de trabajo
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el código fuente
COPY . .

# Construir la aplicación
RUN npm run build

# Etapa de producción
FROM httpd:alpine

# Copiar configuración de Apache
COPY httpd.conf /usr/local/apache2/conf/httpd.conf

# Copiar los archivos construidos al directorio de Apache
COPY --from=build /app/dist/mf_chat/browser /usr/local/apache2/htdocs/mf-chat

# Exponer el puerto 80
EXPOSE 80

# Comando para ejecutar Apache
CMD ["httpd-foreground"]
