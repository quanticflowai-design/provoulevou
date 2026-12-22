# 30/11/2026: nginx próprio para mandar headers de segurança (antes: nixpacks sem headers).
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY . /usr/share/nginx/html
RUN rm -f /usr/share/nginx/html/Dockerfile /usr/share/nginx/html/nginx.conf /usr/share/nginx/html/.dockerignore
# confere a config no build: se estiver errada, o deploy para e o site antigo continua no ar
RUN nginx -t
EXPOSE 80
